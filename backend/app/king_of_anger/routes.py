from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required
from .king_agent import generate_anger_control_response

king_of_anger_bp = Blueprint("king_of_anger", __name__, url_prefix="/api/king-of-anger")


@king_of_anger_bp.route("/respond", methods=["POST"])
@jwt_required(optional=True)
def respond():
    """
    POST /api/king-of-anger/respond
    Body: {"player_statement": str, "session_id": str (optional)}
    Dedicated endpoint for the King of Anger (BETA) anger-control agent.
    """
    try:
        data = request.get_json() or {}
        player_statement = (data.get("player_statement") or "").strip()

        if not player_statement:
            return jsonify({
                "error": "Bad Request",
                "message": "Missing required field 'player_statement'."
            }), 400

        result = generate_anger_control_response(player_statement)
        return jsonify(result), 200
    except Exception as e:
        print(f"[King of Anger Route Exception] {e}")
        return jsonify({
            "error": "Failed to generate anger control guidance",
            "message": "The King of Anger is in council right now. Please try again."
        }), 502
