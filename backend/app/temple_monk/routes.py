from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from .monk_agent import generate_monk_response

temple_monk_bp = Blueprint("temple_monk", __name__, url_prefix="/api/temple-monk")


@temple_monk_bp.route("/respond", methods=["POST"])
@jwt_required(optional=True)
def respond():
    """
    POST /api/temple-monk/respond
    Body: {"player_statement": str, "history": list (optional)}
    Dedicated endpoint for the serene Temple Monk calming AI agent with temple guardrails.
    """
    try:
        data = request.get_json() or {}
        player_statement = (data.get("player_statement") or "").strip()
        history = data.get("history") or []

        if not player_statement:
            return jsonify({
                "error": "Bad Request",
                "message": "Missing required field 'player_statement'."
            }), 400

        result = generate_monk_response(player_statement, history=history)
        return jsonify(result), 200
    except Exception as e:
        print(f"[Temple Monk Route Exception] {e}")
        return jsonify({
            "error": "Failed to generate monk response",
            "message": "The Monk is in quiet meditation. Please try again in a moment."
        }), 502
