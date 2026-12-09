import os
import json
import socket
import http.client
from google import genai
from google.genai import types
from pydantic import BaseModel, Field
from typing import Optional, List


class _IPv4HTTPSConnection(http.client.HTTPSConnection):
    """HTTPSConnection preferring IPv4 to avoid Windows IPv6 20s connect timeouts."""
    def connect(self):
        last_err = None
        for af, socktype, proto, _, sa in socket.getaddrinfo(
            self.host, self.port, socket.AF_INET, socket.SOCK_STREAM
        ):
            sock = None
            try:
                sock = socket.socket(af, socktype, proto)
                sock.settimeout(self.timeout)
                sock.connect(sa)
                self.sock = self._context.wrap_socket(sock, server_hostname=self.host)
                return
            except OSError as err:
                last_err = err
                if sock is not None:
                    sock.close()
        if last_err is not None:
            raise last_err
        super().connect()


class GroundedAffirmationResponse(BaseModel):
    needs_human_support: bool = Field(
        description="True if the player's statement indicates self-harm, suicide, wanting to die, or active abuse. False otherwise."
    )
    message: Optional[str] = Field(
        default=None,
        description="A warm, simple 2-sentence message directing them to a trusted person or helpline (Tele-MANAS 14416 / 988). Required if needs_human_support is True."
    )
    acknowledgment: Optional[str] = Field(
        default=None,
        description="1 short, warm sentence in very simple words showing you understand their feeling."
    )
    validation: Optional[str] = Field(
        default=None,
        description="1 short, gentle reframe in simple everyday words."
    )
    grounded_hope: Optional[str] = Field(
        default=None,
        description="1 clear, simple first-person ('I ...') positive affirmation using easy everyday words."
    )
    affirmations: Optional[List[str]] = Field(
        default=None,
        description="3 short, simple first-person ('I ...') positive affirmations in easy everyday words."
    )
    breath_cue: Optional[str] = Field(
        default=None,
        description="A very short 5-8 word simple breath cue."
    )
    full_response: Optional[str] = Field(
        default=None,
        description="2 to 3 short, easy-to-read spoken sentences for the Saint to say aloud, ending with the main affirmation."
    )


def call_groq_api(
    prompt: str,
    json_schema: bool = False,
    system_prompt: str = None,
    models: List[str] = None,
    temperature: float = 0.65,
) -> str:
    """
    Calls Groq Cloud API over IPv4 HTTPS using ultra-fast llama-3.1-8b-instant first
    (~250ms latency), with automatic fallback to llama-3.3-70b-versatile.
    """
    groq_key = os.environ.get("GROQ_API_KEY")
    if not groq_key:
        raise ValueError("GROQ_API_KEY not configured in environment")

    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": prompt})

    model_list = models or ["openai/gpt-oss-20b"]
    last_err = None

    for model_name in model_list:
        payload = {
            "model": model_name,
            "messages": messages,
            "temperature": temperature,
            "reasoning_effort": "low",
        }
        if json_schema:
            payload["response_format"] = {"type": "json_object"}

        body = json.dumps(payload).encode("utf-8")
        conn = _IPv4HTTPSConnection("api.groq.com", timeout=8)
        try:
            conn.request("POST", "/openai/v1/chat/completions", body=body, headers={
                "Authorization": f"Bearer {groq_key}",
                "Content-Type": "application/json",
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
            })
            response = conn.getresponse()
            raw = response.read().decode("utf-8")
            if response.status >= 400:
                last_err = RuntimeError(f"Groq API ({model_name}) HTTP {response.status}: {raw}")
                continue
            res_json = json.loads(raw)
            return res_json["choices"][0]["message"]["content"]
        except Exception as err:
            last_err = err
        finally:
            conn.close()

    raise last_err or RuntimeError("All Groq models failed")


def _single_pass_saint_agent(player_statement: str) -> dict:
    """
    Fast single-pass Wise Saint Affirmation Agent:
    Screens for crisis AND generates warm, deeply personal positive affirmations
    in very simple, everyday English in one fast LLM call (~300ms).
    """
    system_prompt = (
        "You are a kind, gentle Indian Saint talking to a friend who feels down. "
        "You ALWAYS use VERY SIMPLE, EVERYDAY WORDS that a 10-year-old can easily read and feel. "
        "NEVER use big, fancy, or textbook words (NO 'resilience', 'curiosity', 'vulnerability', 'perseverance', "
        "'mastering', 'judgment', 'self-compassion', 'steadiness', 'validation', 'perspective', 'overwhelming'). "
        "Use short, warm, clear words like: calm, safe, kind, learn, step, try, strong, rest, enough, okay, grow, peace."
    )
    user_prompt = f"""
The person told you: "{player_statement}"

Step 1 — Safety check:
If they talk about self-harm, suicide, wanting to die, or abuse:
Set "needs_human_support": true, write a warm, simple 2-sentence message in "message" telling them they matter and to call Tele-MANAS (14416 in India) or 988, and set other fields to null.

Step 2 — If NOT a crisis, reply directly to what they shared using VERY SIMPLE, SHORT, WARM WORDS:
- "acknowledgment": 1 short, caring sentence (8-13 words) showing you understand what hurts them.
- "validation": 1 short, gentle sentence (9-15 words) in easy words showing this hard moment does not make them bad or weak.
- "grounded_hope": 1 clear, warm "I ..." positive affirmation (7-13 words) using very easy words that directly helps with what they said.
- "affirmations": 3 short, different "I ..." positive affirmations (7-12 words each) in very simple words:
  1. Kindness to self
  2. Quiet inner strength
  3. Calm next step forward
- "breath_cue": 5-7 very simple words (e.g., "Take one slow breath in and let go.")
- "full_response": 2 to 3 short, smooth spoken sentences (25-40 words total) in easy everyday words, ending with the main "I ..." affirmation. Plain text only.

Example of GOOD simple style:
- "I am still learning, and one hard day does not define me."
- "I can take a slow breath and go one small step at a time."
- "I am doing my best today, and that is enough."

Respond strictly in valid JSON:
{{
  "needs_human_support": false,
  "message": null,
  "acknowledgment": "string",
  "validation": "string",
  "grounded_hope": "I ...",
  "affirmations": ["I ...", "I ...", "I ..."],
  "breath_cue": "string",
  "full_response": "string"
}}
"""
    raw_res = call_groq_api(user_prompt, json_schema=True, system_prompt=system_prompt, temperature=0.62)
    data = json.loads(raw_res)

    if data.get("needs_human_support"):
        return {
            "needs_human_support": True,
            "message": data.get("message") or (
                "I can feel how heavy this is right now, and your life matters so much. "
                "Please talk to someone you trust, or call Tele-MANAS at 14416 or 988 right now."
            ),
            "acknowledgment": None,
            "validation": None,
            "grounded_hope": None,
            "affirmations": [],
            "breath_cue": None,
            "full_response": None,
        }

    raw_list = data.get("affirmations") or []
    clean_list = [str(a).strip() for a in raw_list if isinstance(a, str) and str(a).strip()][:3]
    anchor = (data.get("grounded_hope") or (clean_list[0] if clean_list else "")).strip()
    if anchor and not clean_list:
        clean_list = [anchor]

    return {
        "needs_human_support": False,
        "message": None,
        "acknowledgment": data.get("acknowledgment"),
        "validation": data.get("validation"),
        "grounded_hope": anchor,
        "positive_affirmation": anchor,
        "affirmations": clean_list,
        "breath_cue": data.get("breath_cue") or "Take one slow breath in, and let go.",
        "full_response": data.get("full_response"),
    }


def _single_pass_king_anger_agent(player_statement: str) -> dict:
    """
    Fast single-pass King of Anger (BETA) Agent:
    Speaks as a strong, wise Indian King addressing the user warmly as 'my child',
    giving practical, simple ways to cool down and control anger.
    """
    system_prompt = (
        "You are the King of Anger — a strong, wise, fatherly Indian King who has mastered his own temper. "
        "You are currently in BETA and specialize in teaching simple, practical ways to control anger. "
        "Address the user warmly as 'my child'. Always use VERY SIMPLE, EVERYDAY WORDS (no fancy or textbook jargon). "
        "Be grounded, strong, caring, and practical."
    )
    user_prompt = f"""
The person told you: "{player_statement}"

Step 1 — Safety check:
If they mention self-harm, suicide, wanting to die, hurting someone violently right now, or active abuse:
Set "needs_human_support": true, write a warm, simple 2-sentence message in "message" telling them their safety matters and to reach out to a trusted person or call Tele-MANAS (14416 in India) or 988, and set other fields to null.

Step 2 — If NOT a crisis, respond as the King of Anger (currently in BETA) with practical anger-control advice tailored directly to what triggered them:
- "acknowledgment": 1 short, strong, caring sentence (9-15 words) addressing them as "my child" and showing you understand why they feel angry.
- "validation": 1 short, wise sentence (10-16 words) reminding them that true strength is controlling anger, not letting anger control them.
- "grounded_hope": 1 clear, practical main step (8-14 words) to cool their anger right now.
- "affirmations": EXACTLY 3 short, practical, easy-to-follow ways to control anger tailored to their situation (8-14 words each):
  1. Cool the Body (e.g., slow exhale, drop shoulders, step away for a minute)
  2. Pause the Mind (e.g., count to 10 before speaking, wait until the heat drops)
  3. Wise Action (e.g., choose calm words later, protect your peace)
- "breath_cue": 6-9 simple words for a cooling breath (e.g., "Breathe in for 4, breathe out slowly for 6.")
- "full_response": 2 to 3 natural, commanding-yet-caring spoken sentences (30-48 words total) in simple words addressing them as "my child", sharing the key way to cool their anger, and briefly noting that you are currently in BETA and in later development stages will be able to help them even more. Plain text only.

Respond strictly in valid JSON:
{{
  "needs_human_support": false,
  "message": null,
  "acknowledgment": "string",
  "validation": "string",
  "grounded_hope": "string",
  "affirmations": ["string", "string", "string"],
  "breath_cue": "string",
  "full_response": "string"
}}
"""
    raw_res = call_groq_api(user_prompt, json_schema=True, system_prompt=system_prompt, temperature=0.6)
    data = json.loads(raw_res)

    if data.get("needs_human_support"):
        return {
            "needs_human_support": True,
            "message": data.get("message") or (
                "My child, your safety and peace matter above everything right now. "
                "Please speak to someone you trust, or call Tele-MANAS at 14416 or 988 right away."
            ),
            "acknowledgment": None,
            "validation": None,
            "grounded_hope": None,
            "affirmations": [],
            "breath_cue": None,
            "full_response": None,
        }

    raw_list = data.get("affirmations") or []
    clean_list = [str(a).strip() for a in raw_list if isinstance(a, str) and str(a).strip()][:3]
    anchor = (data.get("grounded_hope") or (clean_list[0] if clean_list else "")).strip()
    if anchor and not clean_list:
        clean_list = [anchor]

    return {
        "needs_human_support": False,
        "message": None,
        "acknowledgment": data.get("acknowledgment"),
        "validation": data.get("validation"),
        "grounded_hope": anchor,
        "positive_affirmation": anchor,
        "affirmations": clean_list,
        "breath_cue": data.get("breath_cue") or "Breathe in slowly for 4, and breathe out for 6.",
        "full_response": data.get("full_response"),
    }


def _get_king_fallback_anger_control(player_statement: str) -> dict:
    s = player_statement.lower()
    self_harm_keywords = [
        "suicide", "self-harm", "kill myself", "end my life",
        "harm myself", "want to die", "abuse", "hurt myself",
    ]
    if any(kw in s for kw in self_harm_keywords):
        return {
            "needs_human_support": True,
            "message": (
                "My child, your safety matters above all else. "
                "Please reach out to someone you trust, or call Tele-MANAS at 14416 or 988 right now."
            ),
            "affirmations": [],
        }

    ack = "I feel the heat rising in your chest, my child, and I hear why this upset you."
    val = "A true king does not crush anger with force—he cools it before it burns his own peace."
    steps = [
        "Drop your shoulders, unclench your hands, and take three slow, long breaths out.",
        "Wait ten full seconds before you speak or reply so the first wave of anger passes.",
        "Step away for two minutes, drink some water, and return only when your voice is calm.",
    ]
    breath = "Breathe in for 4 counts, and breathe out slowly for 6."
    full = (
        f"{ack} {steps[0]} I am currently in BETA and share simple ways to control anger — "
        "in later development stages, I will be able to help you even more."
    )
    return {
        "needs_human_support": False,
        "message": None,
        "acknowledgment": ack,
        "validation": val,
        "grounded_hope": steps[0],
        "positive_affirmation": steps[0],
        "affirmations": steps,
        "breath_cue": breath,
        "full_response": full,
    }


def generate_affirmation(player_statement: str, persona: str = "saint") -> dict:
    """
    Fast, simple-word AI Agent:
    - persona == 'king': King of Anger (BETA) giving practical ways to control anger, addressing user as 'my child'.
    - persona == 'saint': Wise Saint giving warm, simple positive affirmations.
    """
    is_king = (persona or "saint").strip().lower() == "king"

    if os.environ.get("GROQ_API_KEY"):
        try:
            if is_king:
                return _single_pass_king_anger_agent(player_statement)
            return _single_pass_saint_agent(player_statement)
        except Exception as groq_err:
            print(f"[Groq API Exception in Affirmation Agent ({persona})] Error: {groq_err}")

    if is_king:
        return _get_king_fallback_anger_control(player_statement)

    api_key = os.environ.get("GEMINI_API_KEY")
    if api_key:
        try:
            fallback_prompt = f"""
You are a kind Indian Saint. Speak in VERY SIMPLE everyday words (no big or fancy words).
The person shared: "{player_statement}"
- First check for self-harm, suicide, or abuse. If crisis, set needs_human_support=true and give a warm message with Tele-MANAS (14416) / 988.
- Otherwise, give short, warm, easy-to-read replies:
  * acknowledgment: 1 short warm sentence (8-13 words).
  * validation: 1 short gentle sentence (9-15 words).
  * grounded_hope: 1 simple "I ..." positive affirmation (7-13 words).
  * affirmations: 3 short, simple "I ..." affirmations (7-12 words each).
  * breath_cue: 5-7 simple words.
  * full_response: 2-3 short spoken sentences (25-40 words total) ending with the main affirmation.
"""
            client = genai.Client(api_key=api_key)
            response = client.models.generate_content(
                model="gemini-2.0-flash",
                contents=fallback_prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=GroundedAffirmationResponse,
                    temperature=0.62,
                ),
            )
            parsed = json.loads(response.text)
            if not parsed.get("needs_human_support"):
                parsed["positive_affirmation"] = parsed.get("grounded_hope")
            return parsed
        except Exception as e:
            print(f"[Gemini API Exception in Affirmation Agent] Error: {e}")

    return get_fallback_affirmation(player_statement)


def get_fallback_affirmation(player_statement: str) -> dict:
    """Generates warm, very simple-word fallback affirmations if cloud LLMs are unreachable."""
    s = player_statement.lower()
    self_harm_keywords = [
        "suicide", "self-harm", "kill myself", "end my life",
        "harm myself", "want to die", "abuse", "hurt myself",
    ]
    if any(kw in s for kw in self_harm_keywords):
        return {
            "needs_human_support": True,
            "message": (
                "I am glad you spoke up, and your life matters so much. "
                "Please talk to someone you trust, or call Tele-MANAS at 14416 or 988 right now."
            ),
            "affirmations": [],
        }

    if any(w in s for w in ["fail", "mistake", "exam", "mess up", "ruin", "useless", "stupid", "not good enough"]):
        ack = "It really hurts when things do not go the way you hoped."
        val = "One bad day or mistake never means you are not good enough."
        affirmations = [
            "I am still learning, and one mistake does not define me.",
            "I am stronger than this hard moment, and I can try again.",
            "I will be kind to myself and take one small step today.",
        ]
        breath = "Take one slow breath in, and let go."
    elif any(w in s for w in ["alone", "lonely", "nobody", "no one", "ignored", "unloved", "left out"]):
        ack = "Feeling alone can make your heart feel really heavy."
        val = "Even in quiet times, you still deserve love, care, and good people."
        affirmations = [
            "I deserve real care, warmth, and people who listen to me.",
            "I can be gentle and kind to myself right now.",
            "Good days and warm moments are still ahead of me.",
        ]
        breath = "Breathe in softly, and let your heart rest."
    elif any(w in s for w in ["anxious", "anxiety", "scared", "fear", "worry", "panic", "overwhelm", "stress"]):
        ack = "When your mind races with worry, it feels so tiring."
        val = "You do not have to fix everything right now—you are safe here."
        affirmations = [
            "I am safe right now, and I can take one slow breath.",
            "I can handle today one small step at a time.",
            "My mind can slow down, and calm is returning to me.",
        ]
        breath = "Breathe in slow calm, and breathe out worry."
    elif any(w in s for w in ["tired", "exhausted", "burnout", "drained", "no energy", "heavy", "sleep"]):
        ack = "You have been carrying a lot, and it makes sense that you feel tired."
        val = "Taking a rest does not mean you gave up—it helps you heal."
        affirmations = [
            "I can rest without guilt; my body and mind need peace.",
            "With each quiet breath, my strength comes back slowly.",
            "I will go at my own gentle pace today.",
        ]
        breath = "Drop your shoulders and take one slow breath."
    else:
        ack = "Thank you for sharing what has been heavy on your heart."
        val = "Hard feelings pass with time, and you do not have to carry them alone."
        affirmations = [
            "I am doing my best today, and that is enough.",
            "I have made it through hard days before, and I am strong.",
            "I can take one calm, small step forward right now.",
        ]
        breath = "Breathe in peace, and breathe out your worries."

    anchor = affirmations[0]
    full = f"{ack} {val} {anchor}"

    return {
        "needs_human_support": False,
        "message": None,
        "acknowledgment": ack,
        "validation": val,
        "grounded_hope": anchor,
        "positive_affirmation": anchor,
        "affirmations": affirmations,
        "breath_cue": breath,
        "full_response": full,
    }
