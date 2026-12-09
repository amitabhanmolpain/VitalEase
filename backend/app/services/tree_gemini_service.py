import json
import os

from app.reframe_game.gemini_client import call_groq_api


def generate_tree_task(mood_text: str, previous_difficulty: int, previous_status: str) -> dict:
    """
    Calls the Groq API (openai/gpt-oss-20b) to generate a single task suited to the user's current status and mood.
    """
    if not os.environ.get("GROQ_API_KEY"):
        return get_fallback_task(mood_text, previous_difficulty, previous_status)

    try:
        prompt = f"""
You are a gentle and supportive mental health companion for a game called "The Growing Tree".
The user has shared their current state / mood: "{mood_text}"

Previous task status context:
- Previous difficulty level: {previous_difficulty} (1=gentle, 2=moderate, 3=active)
- Previous task outcome: "{previous_status}"

Your goal:
Provide exactly ONE, single, realistic task in real life that matches how heavy or light today feels for them.
- If the user is expressing grief, severe depression, or heavy struggles, give a very gentle level 1 task (e.g. "Drink one glass of water", "Sit by a window for 2 minutes", "Stretch your arms").
- If the user is feeling normal, okay, or lighter, provide a level 2 or 3 task (e.g. "Text one friend", "Tidy one surface", "Go for a 5-minute walk").
- Adjust based on previous outcome: If they managed the previous task, you can nudge the level up slightly or keep it steady. If they struggled (skipped or couldn't do it), keep it gentle (level 1), with absolutely no guilt.

Respond strictly with valid JSON:
{{"task": "...", "difficulty": 1, "reasoning": "..."}}
"""
        raw = call_groq_api(prompt, json_schema=True)
        parsed = json.loads(raw)
        if not parsed.get("task"):
            return get_fallback_task(mood_text, previous_difficulty, previous_status)
        return {
            "task": str(parsed["task"]),
            "difficulty": int(parsed.get("difficulty", 1)),
            "reasoning": str(parsed.get("reasoning", "A gentle step tailored to how you feel today.")),
        }

    except Exception as e:
        print(f"[Groq Growing Tree Exception] Falling back to default generator. Error: {e}")
        return get_fallback_task(mood_text, previous_difficulty, previous_status)


def get_fallback_task(mood_text: str, previous_difficulty: int, previous_status: str) -> dict:
    """Generates a fallback task if the Groq API call fails."""
    mood_lower = mood_text.lower()
    if any(w in mood_lower for w in ["sad", "depressed", "grief", "die", "died", "heavy", "hurt", "cry", "off"]):
        return {
            "task": "Drink a glass of water and sit quietly for 2 minutes.",
            "difficulty": 1,
            "reasoning": "Fallback: Heavy days deserve the gentlest beginnings."
        }
    return {
        "task": "Take a deep breath and stretch your body for 1 minute.",
        "difficulty": 1,
        "reasoning": "Fallback: A simple stretch to bring presence to your day."
    }
