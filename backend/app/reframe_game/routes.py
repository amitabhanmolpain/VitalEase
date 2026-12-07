from flask import Blueprint, request, jsonify, send_file
from .gemini_client import evaluate_reframe, generate_receptionist_response
from .art_generator import generate_pixel_art
import uuid
import threading

reframe_game_bp = Blueprint('reframe_game', __name__, url_prefix='/api/reframe-game')

# Fixed set of 5 CBT distortion types
DISTORTION_TYPES = {
    "catastrophizing": "assuming the worst possible outcome will happen",
    "black_and_white": "seeing things as all good or all bad, no middle ground",
    "mind_reading": "assuming you know what others think, usually negatively",
    "overgeneralization": "treating one bad event as a permanent pattern",
    "personalization": "blaming yourself for things outside your control"
}

@reframe_game_bp.route('/distortion-types', methods=['GET'])
def get_distortion_types():
    """
    Returns the fixed list of 5 cognitive distortion types and their descriptions.
    """
    return jsonify(DISTORTION_TYPES), 200

@reframe_game_bp.route('/generate-scenario', methods=['POST'])
def generate_scenario_route():
    from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
    from app.models.question_models import GeneratedQuestion, UserQuestionHistory
    from datetime import datetime

    data = request.get_json() or {}
    level = int(data.get("level", 1))

    # Try to get user_id for history tracking (optional - works without auth too)
    user_id = None
    try:
        verify_jwt_in_request(optional=True)
        user_id = get_jwt_identity()
    except Exception:
        pass

    try:
        # Step 1: Get user's seen question IDs
        seen_ids = []
        if user_id:
            history = UserQuestionHistory.objects(user_id=user_id).first()
            if history:
                seen_ids = history.seen_question_ids or []

        # Step 2: Try to find an unseen question from the bank for this level
        unseen_question = None
        from bson import ObjectId as BsonObjectId
        if seen_ids:
            # Convert string IDs to ObjectIds for proper MongoDB query
            seen_oids = []
            for sid in seen_ids:
                try:
                    seen_oids.append(BsonObjectId(sid))
                except Exception:
                    pass
            # Get all unseen questions for this level, pick a random one
            unseen_questions = list(GeneratedQuestion.objects(
                level=level,
                id__nin=seen_oids
            ))
        else:
            unseen_questions = list(GeneratedQuestion.objects(level=level))

        if unseen_questions:
            import random
            unseen_question = random.choice(unseen_questions)
            # Mark as seen
            if user_id:
                UserQuestionHistory.objects(user_id=user_id).update_one(
                    push__seen_question_ids=str(unseen_question.id),
                    set__updated_at=datetime.utcnow(),
                    upsert=True
                )
            return jsonify(unseen_question.scenario_data), 200

        # Step 3: No unseen questions in bank — generate a new one via AI
        from .gemini_client import generate_battle_scenario
        scenario = generate_battle_scenario(level)

        # Step 4: Store the generated question in MongoDB
        try:
            new_q = GeneratedQuestion(
                level=level,
                difficulty=scenario.get('difficulty', 'easy'),
                enemy=scenario.get('enemy', 'self-doubt-slime'),
                topic=scenario.get('situation', '')[:200],
                scenario_data=scenario
            )
            new_q.save()

            # Mark as seen for this user
            if user_id:
                UserQuestionHistory.objects(user_id=user_id).update_one(
                    push__seen_question_ids=str(new_q.id),
                    set__updated_at=datetime.utcnow(),
                    upsert=True
                )
        except Exception as store_err:
            print(f"[Question Store Error] Non-fatal: {store_err}")

        return jsonify(scenario), 200

    except Exception as e:
        print(f"[Generate Scenario Error] {e}")
        return jsonify({
            "error": "Failed to generate scenario",
            "message": str(e)
        }), 502

@reframe_game_bp.route('/judge-reframe', methods=['POST'])
def judge_reframe():
    """
    Judges whether the player's reframe addresses the cognitive distortion using Gemini.
    """
    data = request.get_json() or {}
    
    distortion_type = data.get("distortion_type")
    monster_statement = data.get("monster_statement")
    player_reframe = data.get("player_reframe")
    
    # 1. Validation: check if all fields are present
    if not distortion_type or not monster_statement or not player_reframe:
        return jsonify({
            "error": "Bad Request",
            "message": "Missing required fields. Please provide 'distortion_type', 'monster_statement', and 'player_reframe'."
        }), 400

    # 2. Validation: check if distortion_type is valid
    if distortion_type not in DISTORTION_TYPES:
        return jsonify({
            "error": "Bad Request",
            "message": f"Invalid distortion_type. Must be one of: {', '.join(DISTORTION_TYPES.keys())}."
        }), 400

    # 3. Call Gemini to judge the reframe
    try:
        result = evaluate_reframe(
            distortion_type=distortion_type,
            monster_statement=monster_statement,
            player_reframe=player_reframe
        )
    except Exception as e:
        # Gracefully handle Gemini failures / missing api key
        print(f"[Gemini Error] {e}")
        return jsonify({
            "error": "Gemini Evaluation Failed",
            "message": "We couldn't evaluate your reframe right now. The monster remains undefeated, but please try again in a moment!"
        }), 502

    # 4. Compute damage
    quality_score = result.get("quality_score", 0)
    if quality_score < 30:
        damage = quality_score * 0.2
    else:
        damage = quality_score * 0.8
        
    result["damage"] = round(damage, 2)

    return jsonify(result), 200

@reframe_game_bp.route('/generate-art', methods=['POST'])
def generate_art():
    """
    POST endpoint for admin/dev to generate pixel art assets.
    Payload: {"prompt": str, "asset_type": "background" | "character"}
    """
    data = request.get_json() or {}
    prompt = data.get("prompt")
    asset_type = data.get("asset_type")

    if not prompt or not asset_type:
        return jsonify({
            "error": "Bad Request",
            "message": "Missing required fields. Please provide 'prompt' and 'asset_type'."
        }), 400

    if asset_type not in ["background", "character"]:
        return jsonify({
            "error": "Bad Request",
            "message": "Invalid 'asset_type'. Must be 'background' or 'character'."
        }), 400

    try:
        filename = f"{asset_type}_{uuid.uuid4().hex}"
        image_url = generate_pixel_art(prompt, filename)
        return jsonify({"image_url": image_url}), 200
    except Exception as e:
        print(f"[Art Generation Error] {e}")
        return jsonify({
            "error": "Image Generation Failed",
            "message": str(e)
        }), 502

# Global variables for caching Parler-TTS model & synthesized WAV buffers
parler_model = None
parler_tokenizer = None
parler_desc_tokenizer = None
model_loading = False
_TTS_CACHE = {}
_TTS_GEN_LOCK = threading.Lock()

KING_GREETING_TEXT = "I am the King of Anger. What is bothering you?"
KING_GREETING_DESC = "A proud, arrogant, commanding Indian male king speaks loudly and imperiously with a deep resonant voice, sharp confident cadence, very clear audio, and zero background noise."

def _synthesize_parler_wav_bytes(text: str, description: str) -> bytes:
    cache_key = (text, description)
    if cache_key in _TTS_CACHE:
        return _TTS_CACHE[cache_key]

    import io
    import soundfile as sf

    with _TTS_GEN_LOCK:
        if cache_key in _TTS_CACHE:
            return _TTS_CACHE[cache_key]
        input_ids = parler_desc_tokenizer(description, return_tensors="pt").input_ids
        prompt_ids = parler_tokenizer(text, return_tensors="pt").input_ids
        device = next(parler_model.parameters()).device
        generation = parler_model.generate(
            input_ids=input_ids.to(device),
            prompt_input_ids=prompt_ids.to(device),
        )
        audio = generation.cpu().numpy().squeeze()
        wav_buffer = io.BytesIO()
        sf.write(wav_buffer, audio, parler_model.config.sampling_rate, format="WAV")
        wav_bytes = wav_buffer.getvalue()
        if len(_TTS_CACHE) >= 32:
            _TTS_CACHE.pop(next(iter(_TTS_CACHE)))
        _TTS_CACHE[cache_key] = wav_bytes
        return wav_bytes

def load_model_background():
    global parler_model, parler_tokenizer, parler_desc_tokenizer, model_loading
    if parler_model is not None or model_loading:
        return
    model_loading = True
    try:
        print("[TTS] Loading Parler-TTS model in background thread...")
        from parler_tts import ParlerTTSForConditionalGeneration
        from transformers import AutoTokenizer
        import torch
        
        model = ParlerTTSForConditionalGeneration.from_pretrained(
            "parler-tts/parler-tts-mini-v1"
        )
        device = "cuda" if torch.cuda.is_available() else "cpu"
        model = model.to(device)
        
        tokenizer = AutoTokenizer.from_pretrained("parler-tts/parler-tts-mini-v1")
        desc_tokenizer = AutoTokenizer.from_pretrained(model.config.text_encoder._name_or_path)
        
        parler_model = model
        parler_tokenizer = tokenizer
        parler_desc_tokenizer = desc_tokenizer
        print("[TTS] Parler-TTS model loaded successfully in background!")
        # Pre-warm the King of Anger greeting so throne approach plays instantaneously
        try:
            _synthesize_parler_wav_bytes(KING_GREETING_TEXT, KING_GREETING_DESC)
            print("[TTS] Pre-warmed arrogant King greeting in cache!")
        except Exception as warm_err:
            print(f"[TTS Warm Warning] {warm_err}")
    except Exception as e:
        print(f"[TTS Error] Failed to load Parler-TTS: {e}")
    finally:
        model_loading = False

# Proactively trigger background download
threading.Thread(target=load_model_background, daemon=True).start()

@reframe_game_bp.route("/speak", methods=["POST"])
def speak():
    """
    Generates speech using ParlerTTS and returns WAV audio.
    """
    global parler_model
    data = request.get_json() or {}
    text = data.get("text", "How can I help you today?")
    description = data.get("description", "Divya speaks in a warm, friendly Indian-accented English tone. The recording is of very high quality with no background noise.")
    
    if parler_model is None:
        threading.Thread(target=load_model_background, daemon=True).start()
        return jsonify({
            "error": "Model loading",
            "message": "Parler-TTS model is loading. Please use browser fallback in the meantime."
        }), 503

    try:
        import io
        wav_bytes = _synthesize_parler_wav_bytes(text, description)
        return send_file(io.BytesIO(wav_bytes), mimetype="audio/wav")
    except Exception as e:
        print(f"[TTS Error] Failed generating ParlerTTS speech: {e}")
        return jsonify({
            "error": "Failed to generate speech",
            "message": str(e)
        }), 500

@reframe_game_bp.route('/receptionist-respond', methods=['POST'])
def receptionist_respond():
    """
    POST /api/reframe-game/receptionist-respond
    Body: {"player_statement": str}
    """
    try:
        data = request.get_json() or {}
        player_statement = data.get("player_statement")
        if not player_statement:
            return jsonify({
                "error": "Bad Request",
                "message": "Missing required field 'player_statement'."
            }), 400

        response_text = generate_receptionist_response(player_statement)
        return jsonify({"response": response_text}), 200

    except Exception as e:
        print(f"[Receptionist Response Error] {e}")
        return jsonify({
            "error": "Internal Server Error",
            "message": "Mira is momentarily busy. Please try again."
        }), 502
