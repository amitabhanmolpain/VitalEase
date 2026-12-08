import os
import json
import uuid
from google import genai
from google.genai import types
from pydantic import BaseModel, Field
from dotenv import load_dotenv

load_dotenv()


class TaskItem(BaseModel):
    id: str = Field(description="Unique short string ID for the task.")
    text: str = Field(description="A short, warm, non-guilt actionable task doable in real life.")
    size: int = Field(description="The size/effort level of the task from 1 (tiny) to 3 (slightly more effort).")


class TaskListGeneration(BaseModel):
    tasks: list[TaskItem] = Field(description="A list of 3 to 4 tasks ordered from easiest/gentlest to slightly bigger.")
    acknowledgment: str = Field(description="One short warm sentence acknowledging the user's feelings and situation.")


CRISIS_KEYWORDS = [
    "suicide", "suicidal", "kill myself", "end my life",
    "self-harm", "self harm", "abuse", "abusing",
    "cut myself", "want to die"
]

CRISIS_MESSAGE = (
    "It sounds like you're carrying a lot of weight right now. Please know you're not alone, "
    "and real human support is available 24/7. You can call Tele-MANAS at 14416 (free & confidential in India), "
    "call or text 988 (US/Canada), or reach out to someone you trust right away. You deserve support."
)


def call_groq_api(prompt: str, json_schema: bool = True) -> str:
    groq_key = os.environ.get("GROQ_API_KEY")
    if not groq_key:
        raise ValueError("GROQ_API_KEY not configured in environment")

    import urllib.request
    url = "https://api.groq.com/openai/v1/chat/completions"

    payload = {
        "model": "openai/gpt-oss-20b",
        "messages": [
            {"role": "user", "content": prompt}
        ],
        "temperature": 0.72
    }
    if json_schema:
        payload["response_format"] = {"type": "json_object"}

    data = json.dumps(payload).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={
        "Authorization": f"Bearer {groq_key}",
        "Content-Type": "application/json",
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
    })

    with urllib.request.urlopen(req, timeout=15) as response:
        res_json = json.loads(response.read().decode("utf-8"))
        return res_json["choices"][0]["message"]["content"]


def _build_prompt(player_statement: str, previous_task_context: str = "", mood_history: list = None) -> str:
    context_lines = []
    if mood_history and len(mood_history) > 1:
        context_lines.append("Conversation Mood History (earliest to latest):")
        for idx, h in enumerate(mood_history[:-1]):
            context_lines.append(f' - Statement {idx + 1}: "{h}"')

    if previous_task_context:
        context_lines.append(f"Previous Task State: {previous_task_context}")

    context_str = ("\n" + "\n".join(context_lines)) if context_lines else ""

    return f"""You are a warm, gentle, and non-clinical companion for a mental wellness game called "The Growing Tree".
The user shared what is going on today: "{player_statement}"{context_str}

CRITICAL RULES FOR GENERATION:
1. RELEVANCE: Tailor every task directly to the user's situation and energy level.
2. PROGRESSIVE GENTLENESS: Order 4 realistic micro-tasks from ultra-gentle (size 1, doable in under 1 minute) to moderate (size 2) to one optional slightly bigger step (size 3). If the user sounds exhausted, grieving, or deeply overwhelmed, keep most tasks at size 1 or 2.
3. TONE: Simple, warm, concrete, and short. Never use clinical jargon, toxic positivity, or guilt.
4. ACKNOWLEDGMENT: Write one warm, grounded sentence acknowledging what they shared without claiming to cure anything.

Respond strictly in valid JSON matching this exact structure:
{{
  "acknowledgment": "One short, warm sentence acknowledging their feeling.",
  "tasks": [
    {{"id": "t1", "text": "Tiny grounding step doable right now", "size": 1}},
    {{"id": "t2", "text": "Small comforting real-world action", "size": 1}},
    {{"id": "t3", "text": "Gentle practical step matched to their situation", "size": 2}},
    {{"id": "t4", "text": "Slightly bigger steady step if energy allows", "size": 3}}
  ]
}}
"""


def get_fallback_tasks(player_statement: str) -> dict:
    """Contextual, situation-aware fallback tasks when external LLM APIs are unavailable."""
    lower = (player_statement or "").lower()

    if any(w in lower for w in ["work", "exam", "study", "course", "boss", "deadline", "project", "college", "school"]):
        return {
            "acknowledgment": "Heavy workloads and pressure can drain anyone—let's break today down into tiny, breathable pieces.",
            "tasks": [
                {"id": str(uuid.uuid4())[:8], "text": "Drop your shoulders, unclench your jaw, and take 3 slow breaths", "size": 1},
                {"id": str(uuid.uuid4())[:8], "text": "Drink a glass of cool water away from your screen", "size": 1},
                {"id": str(uuid.uuid4())[:8], "text": "Clear just one small corner of your desk or close unused tabs", "size": 2},
                {"id": str(uuid.uuid4())[:8], "text": "Pick the single smallest 5-minute piece of one task and ignore the rest for now", "size": 3},
            ]
        }

    if any(w in lower for w in ["anxious", "anxiety", "panic", "worry", "overthink", "restless", "nervous", "scared"]):
        return {
            "acknowledgment": "When your mind is racing, anchoring your body in small physical moments helps quiet the storm.",
            "tasks": [
                {"id": str(uuid.uuid4())[:8], "text": "Press your feet flat on the floor and name 3 things you can see right now", "size": 1},
                {"id": str(uuid.uuid4())[:8], "text": "Breathe in slowly for 4 counts and exhale gently for 6 counts, three times", "size": 1},
                {"id": str(uuid.uuid4())[:8], "text": "Splash cool water on your wrists or hold a warm mug in both hands", "size": 2},
                {"id": str(uuid.uuid4())[:8], "text": "Write down the loudest worry on paper so your head doesn't have to hold it alone", "size": 2},
            ]
        }

    if any(w in lower for w in ["sad", "grief", "died", "lost", "cry", "heartbroken", "hurt", "miss", "heavy", "depressed"]):
        return {
            "acknowledgment": "Heavy days ask a lot of you—today only needs softness, comfort, and zero pressure.",
            "tasks": [
                {"id": str(uuid.uuid4())[:8], "text": "Wrap up in something soft or sit somewhere comfortable for 1 minute", "size": 1},
                {"id": str(uuid.uuid4())[:8], "text": "Take three sips of water or something warm to drink", "size": 1},
                {"id": str(uuid.uuid4())[:8], "text": "Open a curtain or sit near natural light for 2 minutes", "size": 1},
                {"id": str(uuid.uuid4())[:8], "text": "Eat one simple, nourishing snack without rushing", "size": 2},
            ]
        }

    if any(w in lower for w in ["lonely", "alone", "isolated", "friend", "nobody", "left out"]):
        return {
            "acknowledgment": "Feeling disconnected is really tender—small moments of warmth with yourself still count.",
            "tasks": [
                {"id": str(uuid.uuid4())[:8], "text": "Place a hand over your chest and take 3 steady, kind breaths", "size": 1},
                {"id": str(uuid.uuid4())[:8], "text": "Put on one comforting song or ambient sound so the room feels warmer", "size": 1},
                {"id": str(uuid.uuid4())[:8], "text": "Step outside or look out a window to watch the world move for 2 minutes", "size": 2},
                {"id": str(uuid.uuid4())[:8], "text": "Send a low-pressure hello or meme to one person you trust", "size": 3},
            ]
        }

    return {
        "acknowledgment": "Thank you for sharing how today feels—let's take it one small, pressure-free step at a time.",
        "tasks": [
            {"id": str(uuid.uuid4())[:8], "text": "Pause for 30 seconds and take three slow, unhurried breaths", "size": 1},
            {"id": str(uuid.uuid4())[:8], "text": "Drink a glass of water and stretch your neck and shoulders", "size": 1},
            {"id": str(uuid.uuid4())[:8], "text": "Tidy one tiny spot near you or step toward fresh air for 2 minutes", "size": 2},
            {"id": str(uuid.uuid4())[:8], "text": "Write down one kind thing you can do for yourself before tonight", "size": 2},
        ]
    }


def _normalize_result(data: dict, player_statement: str) -> dict:
    if not isinstance(data, dict):
        return get_fallback_tasks(player_statement)
    if data.get("needs_human_support"):
        return {
            "needs_human_support": True,
            "message": data.get("message") or CRISIS_MESSAGE
        }
    raw_tasks = data.get("tasks") or []
    normalized_tasks = []
    for idx, task in enumerate(raw_tasks):
        if not isinstance(task, dict) or not str(task.get("text", "")).strip():
            continue
        raw_size = task.get("size", 1)
        try:
            size_val = max(1, min(3, int(raw_size)))
        except (TypeError, ValueError):
            size_val = 1
        normalized_tasks.append({
            "id": str(task.get("id") or f"t{idx + 1}_{uuid.uuid4().hex[:6]}"),
            "text": str(task.get("text")).strip(),
            "size": size_val
        })
    if not normalized_tasks:
        return get_fallback_tasks(player_statement)
    return {
        "acknowledgment": str(data.get("acknowledgment") or "Let's take today one small, steady step at a time.").strip(),
        "tasks": normalized_tasks[:5]
    }


def generate_task_list(player_statement: str, previous_task_context: str = "", mood_history: list = None) -> dict:
    player_statement_lower = (player_statement or "").lower()

    if any(kw in player_statement_lower for kw in CRISIS_KEYWORDS):
        return {
            "needs_human_support": True,
            "message": CRISIS_MESSAGE
        }

    prompt = _build_prompt(player_statement, previous_task_context, mood_history)

    groq_key = os.environ.get("GROQ_API_KEY")
    if groq_key:
        try:
            raw_res = call_groq_api(prompt, json_schema=True)
            return _normalize_result(json.loads(raw_res), player_statement)
        except Exception as groq_err:
            print(f"[Groq API Exception in Growing Tree] Error: {groq_err}")

    api_key = os.environ.get("GEMINI_API_KEY")
    if api_key:
        try:
            client = genai.Client(api_key=api_key)
            response = client.models.generate_content(
                model='gemini-2.0-flash',
                contents=prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=TaskListGeneration,
                    temperature=0.75,
                )
            )
            return _normalize_result(json.loads(response.text), player_statement)
        except Exception as e:
            print(f"[Gemini API Exception in Growing Tree] Error: {e}")

    return get_fallback_tasks(player_statement)


def generate_task_list_stream(player_statement: str, previous_task_context: str = "", mood_history: list = None):
    """
    Yields compact single-line JSON output so SSE framing is never broken by embedded newlines.
    """
    result = generate_task_list(player_statement, previous_task_context, mood_history)
    yield json.dumps(result, ensure_ascii=False)
