from flask import Blueprint, request, jsonify, Response
from flask_jwt_extended import jwt_required, get_jwt_identity
from app.models.growing_tree_model import GrowingTreeState
from app.services.tree_task_generator import generate_task_list_stream
from datetime import datetime
import uuid
import json

growing_tree_bp = Blueprint('growing_tree', __name__, url_prefix='/api/growing-tree')

GENTLE_SWAPS = [
    "Drop your shoulders, unclench your jaw, and take 3 slow breaths",
    "Take three unhurried sips of water",
    "Place a hand on your chest and breathe gently for 20 seconds",
    "Look away from your screen and rest your eyes on something calm for 30 seconds",
    "Stretch your fingers, wrists, and neck gently where you sit",
]


def _empty_state_dict(growth: int = 0):
    return {
        'tree_growth': max(0, min(100, growth)),
        'tasks': [],
        'completed_tasks': [],
        'remaining_tasks': [],
        'acknowledgment': '',
        'needs_human_support': False,
        'support_message': '',
        'current_mood': ''
    }


@growing_tree_bp.route('/state', methods=['GET'])
@jwt_required()
def get_tree_state():
    try:
        user_id = get_jwt_identity()
        state = GrowingTreeState.objects(user_id=user_id).first()
        if not state:
            return jsonify(_empty_state_dict(0)), 200
        return jsonify(state.to_dict()), 200
    except Exception as e:
        print(f"[Growing Tree State Error] {e}")
        return jsonify(_empty_state_dict(0)), 200


@growing_tree_bp.route('/generate-tasks', methods=['POST'])
@jwt_required()
def generate_tasks():
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    player_statement = data.get('player_statement', '').strip()
    is_new_thread = data.get('is_new_thread', False)

    if not player_statement:
        return jsonify({'msg': 'Statement is required.'}), 400

    try:
        state = GrowingTreeState.objects(user_id=user_id).first()
        previous_task_context = ""
        mood_history = []

        if state and not is_new_thread:
            mood_history = getattr(state, 'mood_history', []) or []
            if state.tasks and len(state.tasks) > 0:
                completed_count = sum(1 for t in state.tasks if t.get("completed"))
                total_count = len(state.tasks)
                previous_task_context = f"From their previous list, they completed {completed_count} of {total_count} tasks."

        if is_new_thread:
            temp_history = [player_statement]
        else:
            temp_history = (list(mood_history) + [player_statement])[-8:]

        db_state = state if state else GrowingTreeState(user_id=user_id)

        def generate():
            full_text = ""
            try:
                for chunk in generate_task_list_stream(player_statement, previous_task_context, temp_history):
                    clean_chunk = str(chunk).replace("\r", " ").replace("\n", " ")
                    full_text += clean_chunk
                    yield f"data: {clean_chunk}\n\n"
            except Exception as stream_err:
                print(f"[Streaming error during call] {stream_err}")
                yield f"event: error\ndata: {json.dumps({'msg': str(stream_err)})}\n\n"
                return

            try:
                result = json.loads(full_text)

                if result.get("needs_human_support"):
                    db_state.needs_human_support = True
                    db_state.support_message = result.get("message")
                    db_state.tasks = []
                    db_state.acknowledgment = ""
                else:
                    db_state.needs_human_support = False
                    db_state.support_message = ""
                    db_state.acknowledgment = result.get("acknowledgment", "Let's take things one step at a time.")

                    formatted_tasks = []
                    for task in result.get("tasks", []):
                        formatted_tasks.append({
                            "id": str(task.get("id")) if task.get("id") else str(uuid.uuid4())[:8],
                            "text": task.get("text"),
                            "size": max(1, min(3, int(task.get("size", 1)))),
                            "completed": False
                        })
                    db_state.tasks = formatted_tasks

                db_state.current_mood = player_statement
                db_state.mood_history = temp_history
                db_state.last_updated = datetime.utcnow()
                db_state.save()
            except Exception as e:
                print(f"[Streaming state save error] {e}")

        return Response(generate(), mimetype='text/event-stream')

    except Exception as e:
        print(f"[Growing Tree Route Error] {e}")
        return jsonify({
            "msg": f"Failed to generate tasks due to an upstream API error: {str(e)}"
        }), 502


@growing_tree_bp.route('/complete-task', methods=['POST'])
@jwt_required()
def complete_task():
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    task_id = data.get('task_id')
    task_size = data.get('task_size', 1)

    if not task_id:
        return jsonify({'msg': 'task_id is required.'}), 400

    try:
        state = GrowingTreeState.objects(user_id=user_id).first()
        if not state:
            growth_increment = max(1, min(3, int(task_size))) * 10
            return jsonify(_empty_state_dict(growth_increment)), 200

        task_found = False
        updated_tasks = []

        for task in state.tasks:
            if str(task.get('id')) == str(task_id):
                if not task.get('completed'):
                    task['completed'] = True
                    task_size = max(1, min(3, int(task.get('size', 1))))
                    task_found = True
            updated_tasks.append(task)

        if not task_found:
            return jsonify(state.to_dict()), 200

        state.tasks = updated_tasks
        growth_increment = task_size * 10
        state.tree_growth = min(100, (state.tree_growth or 0) + growth_increment)
        state.last_updated = datetime.utcnow()
        state.save()

        return jsonify(state.to_dict()), 200

    except Exception as e:
        print(f"[Growing Tree Complete Error] {e}")
        growth_increment = int(task_size) * 10 if isinstance(task_size, int) else 10
        return jsonify(_empty_state_dict(growth_increment)), 200


@growing_tree_bp.route('/soften-task', methods=['POST'])
@jwt_required()
def soften_task():
    """Replaces an overwhelming task with an ultra-gentle size-1 grounding micro-step."""
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    task_id = data.get('task_id')
    replacement_text = (data.get('replacement_text') or '').strip()

    if not task_id:
        return jsonify({'msg': 'task_id is required.'}), 400

    try:
        state = GrowingTreeState.objects(user_id=user_id).first()
        if not state:
            return jsonify(_empty_state_dict(0)), 200

        existing_texts = {str(t.get('text', '')).strip().lower() for t in (state.tasks or [])}
        chosen_text = replacement_text
        if not chosen_text:
            for candidate in GENTLE_SWAPS:
                if candidate.lower() not in existing_texts:
                    chosen_text = candidate
                    break
            if not chosen_text:
                chosen_text = GENTLE_SWAPS[0]

        updated_tasks = []
        for task in state.tasks:
            if str(task.get('id')) == str(task_id) and not task.get('completed'):
                task['text'] = chosen_text
                task['size'] = 1
                task['softened'] = True
            updated_tasks.append(task)

        state.tasks = updated_tasks
        state.last_updated = datetime.utcnow()
        state.save()
        return jsonify(state.to_dict()), 200
    except Exception as e:
        print(f"[Growing Tree Soften Error] {e}")
        return jsonify({'msg': 'Could not soften task right now.'}), 500


@growing_tree_bp.route('/water', methods=['POST'])
@jwt_required()
def water_tree():
    """Adds a small +5% growth boost from completing a guided calm breathing moment."""
    user_id = get_jwt_identity()
    data = request.get_json() or {}
    amount = max(1, min(15, int(data.get('amount', 5))))
    try:
        state = GrowingTreeState.objects(user_id=user_id).first()
        if not state:
            state = GrowingTreeState(user_id=user_id, tree_growth=amount)
        else:
            state.tree_growth = min(100, (state.tree_growth or 0) + amount)
        state.last_updated = datetime.utcnow()
        state.save()
        return jsonify(state.to_dict()), 200
    except Exception as e:
        print(f"[Growing Tree Water Error] {e}")
        return jsonify(_empty_state_dict(amount)), 200


@growing_tree_bp.route('/clear-tasks', methods=['POST'])
@jwt_required()
def clear_tasks():
    """Clears active/completed tasks while keeping accumulated tree_growth intact."""
    user_id = get_jwt_identity()
    try:
        state = GrowingTreeState.objects(user_id=user_id).first()
        if not state:
            return jsonify(_empty_state_dict(0)), 200
        state.tasks = []
        state.acknowledgment = ""
        state.needs_human_support = False
        state.support_message = ""
        state.last_updated = datetime.utcnow()
        state.save()
        return jsonify(state.to_dict()), 200
    except Exception as e:
        print(f"[Growing Tree Clear Tasks Error] {e}")
        return jsonify(_empty_state_dict(0)), 200


@growing_tree_bp.route('/reset', methods=['POST'])
@jwt_required()
def reset_tree():
    """Reset the tree back to seed — start fresh with a new seedling."""
    user_id = get_jwt_identity()
    try:
        state = GrowingTreeState.objects(user_id=user_id).first()
        if state:
            state.tree_growth = 0
            state.tasks = []
            state.acknowledgment = ""
            state.current_mood = ""
            state.needs_human_support = False
            state.support_message = ""
            state.mood_history = []
            state.last_updated = datetime.utcnow()
            state.save()
        return jsonify(_empty_state_dict(0)), 200
    except Exception as e:
        print(f"[Growing Tree Reset Error] {e}")
        return jsonify(_empty_state_dict(0)), 200


@growing_tree_bp.route('/transcribe', methods=['POST'])
@jwt_required()
def transcribe_audio_route():
    import os
    audio_file = request.files.get("audio")
    if not audio_file:
        return jsonify({"error": "No audio provided"}), 400

    temp_dir = os.path.join(os.getcwd(), 'temp')
    os.makedirs(temp_dir, exist_ok=True)
    temp_path = os.path.join(temp_dir, f"temp_{uuid.uuid4().hex}.wav")
    audio_file.save(temp_path)

    try:
        from app.services.whisper_service import transcribe_audio
        text = transcribe_audio(temp_path)
        return jsonify({"text": text.strip()})
    except Exception as e:
        print(f"[STT Route Error] {e}")
        return jsonify({"error": f"Transcription failed: {str(e)}"}), 500
    finally:
        if os.path.exists(temp_path):
            try:
                os.remove(temp_path)
            except Exception:
                pass
