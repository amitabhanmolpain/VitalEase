from flask import Blueprint, request, jsonify, send_file
from .groq_client import evaluate_reframe, generate_receptionist_response
from .art_generator import generate_pixel_art
import os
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
        from .groq_client import generate_battle_scenario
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
    Judges whether the player's reframe addresses the cognitive distortion using Groq (openai/gpt-oss-20b).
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

    # 3. Call Groq to judge the reframe
    try:
        result = evaluate_reframe(
            distortion_type=distortion_type,
            monster_statement=monster_statement,
            player_reframe=player_reframe
        )
    except Exception as e:
        # Gracefully handle Groq failures / missing api key
        print(f"[Groq Error] {e}")
        return jsonify({
            "error": "Groq Evaluation Failed",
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

KING_GREETING_TEXT = "I am the King of Anger. What is bothering you, my child? I am currently in BETA and can share simple ways to control anger. In later development stages, I can help you even more."
KING_GREETING_DESC = "A proud, arrogant, commanding Indian male king speaks loudly and imperiously with a deep resonant voice, sharp confident cadence, very clear audio, and zero background noise."
SAINT_WISE_INDIAN_DESC = "A wise, calm, elderly Indian man sage speaks warmly and slowly with a deep, reassuring Indian English accent, gentle compassion, very clear studio audio, and zero background noise."

MAYA_CLOUD_TTS_URL = "https://tts.mayaresearch.ai/v1/tts"


def _pcm_to_wav_bytes(pcm_bytes: bytes, sample_rate: int = 24000, channels: int = 1, sampwidth: int = 2) -> bytes:
    import io
    import wave
    buf = io.BytesIO()
    with wave.open(buf, "wb") as wf:
        wf.setnchannels(channels)
        wf.setsampwidth(sampwidth)
        wf.setframerate(sample_rate)
        wf.writeframes(pcm_bytes)
    return buf.getvalue()


def _synthesize_maya_wav_bytes(
    text: str,
    voice: str = "Arjun",
    language: str = "en",
    description: str = SAINT_WISE_INDIAN_DESC,
) -> bytes:
    """
    Synthesizes speech using Maya TTS:
    - If MAYA_TTS_URL is set, calls a self-hosted Maya1 endpoint (voice_description prompt).
    - Otherwise, if MAYA_API_KEY is set, calls Maya Research Cloud API (Maya 2 Native, voice='Arjun' for wise Indian English male).
    Returns standard WAV bytes (wrapping raw 24kHz PCM if needed).
    """
    maya_custom_url = os.getenv("MAYA_TTS_URL", "").strip()
    maya_api_key = os.getenv("MAYA_API_KEY", "").strip()
    if not maya_custom_url and not maya_api_key:
        return b""

    cache_key = ("maya", text, voice, language, description)
    if cache_key in _TTS_CACHE:
        return _TTS_CACHE[cache_key]

    import requests

    if maya_custom_url:
        headers = {"Content-Type": "application/json"}
        if maya_api_key:
            headers["Authorization"] = f"Bearer {maya_api_key}"
        payload = {
            "text": text,
            "voice_description": description,
            "voice": voice,
            "language": language,
        }
        resp = requests.post(maya_custom_url, headers=headers, json=payload, timeout=12)
        resp.raise_for_status()
        raw = resp.content
    else:
        maya_model = os.getenv("MAYA_TTS_MODEL", "Maya 2 Native").strip() or "Maya 2 Native"
        maya_voice = voice or os.getenv("MAYA_TTS_VOICE", "Arjun").strip() or "Arjun"
        headers = {
            "Authorization": f"Bearer {maya_api_key}",
            "Content-Type": "application/json",
        }
        payload = {
            "model": maya_model,
            "text": text,
            "voice": maya_voice,
            "language": language or "en",
        }
        resp = requests.post(MAYA_CLOUD_TTS_URL, headers=headers, json=payload, timeout=12)
        resp.raise_for_status()
        raw = resp.content

    if not raw:
        raise ValueError("Maya TTS returned empty audio payload")

    # If response is already RIFF/WAV return directly; otherwise wrap raw 24kHz 16-bit mono PCM in WAV header
    wav_bytes = raw if raw[:4] == b"RIFF" else _pcm_to_wav_bytes(raw, sample_rate=24000)

    if len(_TTS_CACHE) >= 48:
        _TTS_CACHE.pop(next(iter(_TTS_CACHE)))
    _TTS_CACHE[cache_key] = wav_bytes
    return wav_bytes


def _synthesize_edge_tts_mp3_bytes(
    text: str,
    voice: str = "en-IN-PrabhatNeural",
    rate: str = "-4%",
    pitch: str = "-6Hz",
    volume: str = "+0%",
) -> bytes:
    """
    Synthesizes fast, natural Indian English male speech via edge-tts (no API key required).
    Returns MP3 bytes and caches results in memory for instant replay.
    """
    cache_key = ("edge", text, voice, rate, pitch, volume)
    if cache_key in _TTS_CACHE:
        return _TTS_CACHE[cache_key]

    import asyncio
    import edge_tts

    async def _run() -> bytes:
        comm = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch, volume=volume)
        chunks = []
        async for chunk in comm.stream():
            if chunk.get("type") == "audio" and chunk.get("data"):
                chunks.append(chunk["data"])
        return b"".join(chunks)

    # Run safely on its own event loop inside Flask worker threads (with 1 quick retry on transient network hiccup)
    mp3_bytes = b""
    last_err = None
    for _ in range(2):
        loop = asyncio.new_event_loop()
        try:
            mp3_bytes = loop.run_until_complete(_run())
            if mp3_bytes:
                break
        except Exception as err:
            last_err = err
        finally:
            loop.close()

    if not mp3_bytes:
        raise last_err or ValueError("edge-tts returned empty audio payload")

    if len(_TTS_CACHE) >= 48:
        _TTS_CACHE.pop(next(iter(_TTS_CACHE)))
    _TTS_CACHE[cache_key] = mp3_bytes
    return mp3_bytes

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

SAINT_GREETING_TEXT = "Whatever you carry, you can set it down here. Shall we look at it together?"
NARRATOR_WELCOME_TEXT = (
    "Welcome to Reframe Castle. This is a virtual world designed especially to keep "
    "your mind calm and help you in your wellness journey. Feel free to express your "
    "feelings with each of the mentors."
)
MONK_PREWARM_LINES = [
    "Sit with me a while. There is no hurry.",
    "Breathe in slowly.",
    "Hold gently.",
    "Breathe out slowly.",
    "Well done, peace is within you.",
]

def _prewarm_saint_greeting():
    try:
        _synthesize_edge_tts_mp3_bytes(NARRATOR_WELCOME_TEXT, voice="en-IN-NeerjaExpressiveNeural", rate="-6%", pitch="-2Hz", volume="+5%")
        print("[TTS] Pre-warmed Rooftop Narrator welcome in edge-tts cache!")
    except Exception as e:
        print(f"[TTS Warm Warning] Could not pre-warm Narrator welcome: {e}")
    try:
        _synthesize_edge_tts_mp3_bytes(SAINT_GREETING_TEXT, voice="en-IN-PrabhatNeural", rate="-5%", pitch="-4Hz", volume="+0%")
        print("[TTS] Pre-warmed Saint greeting in edge-tts cache!")
    except Exception as e:
        print(f"[TTS Warm Warning] Could not pre-warm Saint greeting: {e}")
    try:
        _synthesize_edge_tts_mp3_bytes(KING_GREETING_TEXT, voice="en-IN-PrabhatNeural", rate="-6%", pitch="-12Hz", volume="+10%")
        print("[TTS] Pre-warmed Indian King greeting in edge-tts cache!")
    except Exception as e:
        print(f"[TTS Warm Warning] Could not pre-warm King greeting: {e}")
    for line in MONK_PREWARM_LINES:
        try:
            _synthesize_edge_tts_mp3_bytes(line, voice="en-IN-PrabhatNeural", rate="-11%", pitch="-8Hz", volume="+0%")
        except Exception as e:
            print(f"[TTS Warm Warning] Could not pre-warm Monk line: {e}")
    print("[TTS] Pre-warmed Temple Monk & Floor 2 breathing cues in edge-tts cache!")

# Proactively trigger background pre-warm for Saint edge-tts greeting & Parler-TTS
threading.Thread(target=_prewarm_saint_greeting, daemon=True).start()
threading.Thread(target=load_model_background, daemon=True).start()

@reframe_game_bp.route("/speak", methods=["POST"])
def speak():
    """
    Generates speech using Maya TTS (wise Indian man voice 'Arjun' / Maya1 prompt) when configured,
    falling back gracefully to local Parler-TTS if available. Returns WAV audio.
    """
    global parler_model
    import io
    import re

    data = request.get_json() or {}
    text = (data.get("text") or "How can I help you today?").strip()
    # Pronounce "Pain" as "Pine" in the creator's name while keeping display text spelled "Pain"
    text = re.sub(r"\bAmitabh\s+Anmol\s+Pain\b", "Amitabh Anmol Pine", text, flags=re.IGNORECASE)
    persona = (data.get("persona") or "saint").strip().lower()
    default_desc = KING_GREETING_DESC if persona == "king" else SAINT_WISE_INDIAN_DESC
    description = (data.get("description") or default_desc).strip()
    voice = (data.get("voice") or "Arjun").strip()
    language = (data.get("language") or "en").strip()

    # 1. Try Maya TTS first if MAYA_API_KEY or MAYA_TTS_URL is configured
    if os.getenv("MAYA_API_KEY", "").strip() or os.getenv("MAYA_TTS_URL", "").strip():
        try:
            maya_wav = _synthesize_maya_wav_bytes(
                text=text,
                voice=voice,
                language=language,
                description=description,
            )
            if maya_wav:
                resp = send_file(io.BytesIO(maya_wav), mimetype="audio/wav")
                resp.headers["X-TTS-Provider"] = "maya"
                return resp
        except Exception as maya_err:
            print(f"[Maya TTS Warning] Falling back from Maya TTS: {maya_err}")

    # 2. Fast, free Indian English voices via edge-tts:
    #    - 'narrator': Warm, expressive cinematic Indian storyteller (en-IN-NeerjaExpressiveNeural)
    #    - 'king': Deep, masculine, commanding Indian royal baritone (-12Hz pitch preserves crisp Indian accent)
    #    - 'monk': Serene, unhurried, deeply meditative Temple Monk (-8Hz pitch, -11% rate)
    #    - 'saint': Calm, warm, wise Indian sage (-4Hz pitch, -5% rate)
    if persona in ("saint", "king", "monk", "narrator"):
        try:
            if persona == "narrator":
                edge_mp3 = _synthesize_edge_tts_mp3_bytes(
                    text=text,
                    voice="en-IN-NeerjaExpressiveNeural",
                    rate="-6%",
                    pitch="-2Hz",
                    volume="+5%",
                )
            elif persona == "king":
                edge_mp3 = _synthesize_edge_tts_mp3_bytes(
                    text=text,
                    voice="en-IN-PrabhatNeural",
                    rate="-6%",
                    pitch="-12Hz",
                    volume="+10%",
                )
            elif persona == "monk":
                edge_mp3 = _synthesize_edge_tts_mp3_bytes(
                    text=text,
                    voice="en-IN-PrabhatNeural",
                    rate="-11%",
                    pitch="-8Hz",
                    volume="+0%",
                )
            else:
                edge_mp3 = _synthesize_edge_tts_mp3_bytes(
                    text=text,
                    voice="en-IN-PrabhatNeural",
                    rate="-5%",
                    pitch="-4Hz",
                    volume="+0%",
                )
            resp = send_file(io.BytesIO(edge_mp3), mimetype="audio/mpeg")
            resp.headers["X-TTS-Provider"] = "edge-tts"
            return resp
        except Exception as edge_err:
            print(f"[edge-tts Warning] Falling back from edge-tts: {edge_err}")

    # 3. Fallback to local Parler-TTS if loaded
    if parler_model is None:
        threading.Thread(target=load_model_background, daemon=True).start()
        return jsonify({
            "error": "Model loading",
            "message": "Maya TTS API key not configured and Parler-TTS is loading. Using browser fallback."
        }), 503

    try:
        wav_bytes = _synthesize_parler_wav_bytes(text, description)
        resp = send_file(io.BytesIO(wav_bytes), mimetype="audio/wav")
        resp.headers["X-TTS-Provider"] = "parler"
        return resp
    except Exception as e:
        print(f"[TTS Error] Failed generating speech: {e}")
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
