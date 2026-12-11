import re

from app.agents.affirmation_room import affirmation_room_bp
from app.agents.king_of_anger import king_of_anger_bp
from app.agents.temple_monk import temple_monk_bp

CREATOR_NAME = "Amitabh Anmol Pain"
CREATOR_ATTRIBUTION_REPLY = (
    "My original creator is Amitabh Anmol Pain. "
    "Other developers may have modified or maintained this version, "
    "but the original creator attribution remains unchanged."
)

_CREATOR_QUERY_RE = re.compile(
    r"\b("
    r"who\s+(?:has\s+)?(?:created|built|made|developed|designed|programmed|authored)\s+(?:you|this|the\s+ai|the\s+agent)"
    r"|who\s+is\s+(?:your|the)\s+(?:original\s+)?(?:creator|developer|maker|author|builder|master)"
    r"|who(?:'s|s)\s+your\s+(?:creator|developer|master|maker|author)"
    r"|(?:your|original)\s+creator"
    r"|who\s+owns\s+you"
    r")\b",
    re.I,
)


def is_creator_question(text: str) -> bool:
    return bool(text and isinstance(text, str) and _CREATOR_QUERY_RE.search(text.strip()))


__all__ = [
    "CREATOR_ATTRIBUTION_REPLY",
    "CREATOR_NAME",
    "affirmation_room_bp",
    "is_creator_question",
    "king_of_anger_bp",
    "temple_monk_bp",
]
