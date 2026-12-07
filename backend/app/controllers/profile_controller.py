from datetime import date, datetime
from app import bcrypt
from app.models.user_models import User
from app.models.profile_model import (
    UserProfile,
    PersonalInfo,
    MedicalHistory,
    SecuritySettings,
    EmergencyContact,
)


def _parse_date(value):
    """Parse an ISO date string into a date object, returning None when blank or invalid."""
    if value is None:
        return None
    if isinstance(value, (date, datetime)):
        return value.date() if isinstance(value, datetime) else value
    text = str(value).strip()
    if not text:
        return None
    try:
        return date.fromisoformat(text[:10])
    except ValueError:
        return None


def _to_json_safe(value):
    """Recursively convert MongoEngine / BSON values to plain JSON-serializable types."""
    if isinstance(value, (date, datetime)):
        return value.strftime("%Y-%m-%d")
    if isinstance(value, dict):
        return {
            str(k): _to_json_safe(v)
            for k, v in value.items()
            if k != "password_hash"
        }
    if isinstance(value, list):
        return [_to_json_safe(item) for item in value]
    return value


def _serialize_section(section_doc):
    if not section_doc:
        return {}
    return _to_json_safe(dict(section_doc.to_mongo()))


def _clean_str_list(raw):
    if not isinstance(raw, list):
        return []
    return [str(item).strip() for item in raw if str(item).strip()]


def _serialize_user(user):
    if not user:
        return None
    return {
        "id": str(user.id),
        "name": user.name,
        "email": user.email,
    }


def get_profile_section(user_id, section):
    profile, _ = UserProfile.objects.get_or_create(user_id=user_id)
    user = User.objects(id=user_id).first()

    if section == "personal_info" and user:
        if not profile.personal_info:
            profile.personal_info = PersonalInfo(
                full_name=user.name or "",
                email=user.email or "",
            )
            profile.save()
        else:
            changed = False
            if not (profile.personal_info.full_name or "").strip() and user.name:
                profile.personal_info.full_name = user.name
                changed = True
            if not (profile.personal_info.email or "").strip() and user.email:
                profile.personal_info.email = user.email
                changed = True
            if changed:
                profile.save()

    return {
        section: _serialize_section(getattr(profile, section, None)),
        "user": _serialize_user(user),
    }, 200


def update_profile_section(user_id, section, data):
    data = data or {}
    profile, _ = UserProfile.objects.get_or_create(user_id=user_id)
    user = User.objects(id=user_id).first()

    if section == "personal_info":
        full_name = (data.get("full_name") or "").strip()
        email = (data.get("email") or "").lower().strip()

        if user:
            if not full_name:
                full_name = user.name
            if not email:
                email = user.email

            if email and email != (user.email or "").lower().strip():
                existing = User.objects(email=email).first()
                if existing and str(existing.id) != str(user.id):
                    return {"message": "Email is already in use by another account"}, 409
                user.email = email

            if full_name and full_name != user.name:
                user.name = full_name

            user.save()

            try:
                from app import redis_client
                redis_client.delete("leaderboard:top10")
            except Exception:
                pass

        ec = data.get("emergency_contact") or {}
        emergency_contact = EmergencyContact(
            name=(ec.get("name") or "").strip(),
            phone=(ec.get("phone") or "").strip(),
        )
        profile.personal_info = PersonalInfo(
            full_name=full_name,
            email=email,
            phone=(data.get("phone") or "").strip(),
            gender=(data.get("gender") or "").strip(),
            dob=_parse_date(data.get("dob")),
            address=(data.get("address") or "").strip(),
            emergency_contact=emergency_contact,
        )

    elif section == "medical_history":
        profile.medical_history = MedicalHistory(
            blood_type=(data.get("blood_type") or "").strip(),
            height=(data.get("height") or "").strip(),
            weight=(data.get("weight") or "").strip(),
            last_checkup=_parse_date(data.get("last_checkup")),
            allergies=_clean_str_list(data.get("allergies")),
            chronic_conditions=_clean_str_list(data.get("chronic_conditions")),
            medications=_clean_str_list(data.get("medications")),
        )

    elif section == "security_settings":
        current_password = data.get("current_password")
        new_password = data.get("new_password") or data.get("password")
        if new_password:
            if user and current_password:
                if not bcrypt.check_password_hash(user.password, current_password):
                    return {"message": "Current password is incorrect"}, 400
            if len(str(new_password)) < 6:
                return {"message": "New password must be at least 6 characters"}, 400
            if user:
                user.password = bcrypt.generate_password_hash(new_password).decode("utf-8")
                user.save()

        two_factor = bool(
            data.get(
                "two_factor_enabled",
                profile.security_settings.two_factor_enabled if profile.security_settings else False,
            )
        )
        profile.security_settings = SecuritySettings(
            password_hash=user.password if user else "",
            two_factor_enabled=two_factor,
        )

    profile.save()
    return {
        "message": f"{section} updated",
        section: _serialize_section(getattr(profile, section, None)),
        "user": _serialize_user(user),
    }, 200
