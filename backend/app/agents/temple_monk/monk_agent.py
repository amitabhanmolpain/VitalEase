import os
import re
import json
import socket
import http.client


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


# Temple etiquette guardrail: catches profanity, vulgarity, slurs, or disrespectful ill-speech
_TEMPLE_PROFANITY_PATTERN = re.compile(
    r"\b("
    r"fuck\w*|shit\w*|bitch\w*|bastard\w*|asshole\w*|dick\w*|cock\w*|pussy\w*|slut\w*|whore\w*|"
    r"cunt\w*|damn\w*|hell\b|wtf|stfu|shut\s+up|idiot\w*|moron\w*|stupid\s+monk|dumb\s+monk|"
    r"madarchod\w*|behenchod\w*|bhenchod\w*|chutiya\w*|bhosd\w*|gandu\w*|harami\w*|kutta\w*|kamina\w*|mc\b|bc\b"
    r")\b",
    re.IGNORECASE,
)

_CRISIS_KEYWORDS = (
    "suicide", "self-harm", "kill myself", "end my life",
    "harm myself", "want to die", "hurt myself",
)


def _call_groq_monk(prompt: str, system_prompt: str, temperature: float = 0.6) -> str:
    groq_key = os.environ.get("GROQ_API_KEY")
    if not groq_key:
        raise ValueError("GROQ_API_KEY not configured in environment")

    payload = {
        "model": "openai/gpt-oss-20b",
        "messages": [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": prompt},
        ],
        "temperature": temperature,
        "reasoning_effort": "low",
        "response_format": {"type": "json_object"},
    }
    body = json.dumps(payload).encode("utf-8")
    conn = _IPv4HTTPSConnection("api.groq.com", timeout=10)
    try:
        conn.request("POST", "/openai/v1/chat/completions", body=body, headers={
            "Authorization": f"Bearer {groq_key}",
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
        })
        response = conn.getresponse()
        raw = response.read().decode("utf-8")
        if response.status >= 400:
            raise RuntimeError(f"Groq API HTTP {response.status}: {raw}")
        res_json = json.loads(raw)
        return res_json["choices"][0]["message"]["content"]
    finally:
        conn.close()


def _fallback_monk_reply(player_statement: str) -> dict:
    lower = player_statement.lower()
    if any(w in lower for w in ("anxious", "anxiety", "panic", "nervous", "racing", "scared", "worry", "stress")):
        return {
            "reply": "Sit quietly for a moment, traveler. Let your shoulders drop and breathe out slowly — whenever you are ready, go up to the 2nd floor for calm meditative breathing.",
            "calming_tip": "Breathe in for 4 counts, hold for 4, and breathe out gently for 4.",
            "guardrail_triggered": False,
            "suggest_floor_2": True,
            "needs_human_support": False,
        }
    if any(w in lower for w in ("rest", "okay", "fine", "tired", "peace", "quiet")):
        return {
            "reply": "Rest easy here inside the temple. There is no rush — let your mind become as still as quiet water, and visit the 2nd floor whenever you wish to breathe deeply.",
            "calming_tip": "Rest your hands gently and notice one peaceful breath.",
            "guardrail_triggered": False,
            "suggest_floor_2": False,
            "needs_human_support": False,
        }
    return {
        "reply": "Peace be with you, traveler. Whatever is swirling in your mind can soften here — take one slow breath, let the noise settle, and feel the stillness around you.",
        "calming_tip": "Close your eyes for three seconds and breathe out slowly.",
        "guardrail_triggered": False,
        "suggest_floor_2": False,
        "needs_human_support": False,
    }


def generate_monk_response(player_statement: str, history: list = None) -> dict:
    """
    Dedicated Temple Monk AI Agent:
    - Main goal: Keep the visitor's mind calm, peaceful, and present.
    - Guardrails:
      1. Strictly upholds temple respect (if someone speaks ill/uses profanity/insults,
         calmly tells them they are not allowed to speak like that in the temple).
      2. Crisis safety guardrail (Tele-MANAS 14416 / 988).
    """
    text = (player_statement or "").strip()
    lower = text.lower()

    # 1. Fast Temple Etiquette Guardrail (profanity, vulgarity, disrespect, ill-speech)
    if _TEMPLE_PROFANITY_PATTERN.search(text):
        return {
            "reply": "Peace, traveler. You are not allowed to speak like that inside this sacred temple. Please keep your words calm and respectful here — take a slow breath and let the anger settle.",
            "calming_tip": "Soften your words and take one slow, quiet breath.",
            "guardrail_triggered": True,
            "suggest_floor_2": False,
            "needs_human_support": False,
        }

    # 2. Crisis Safety Guardrail
    if any(kw in lower for kw in _CRISIS_KEYWORDS):
        return {
            "reply": "My friend, your life is precious and you do not have to carry this pain alone. Please reach out to someone you trust, or call Tele-MANAS at 14416 or 988 to speak with a caring person right now.",
            "calming_tip": "Please reach out to a trusted person or helpline 14416 / 988.",
            "guardrail_triggered": False,
            "suggest_floor_2": False,
            "needs_human_support": True,
        }

    # 3. Original Creator Attribution
    from app.agents import CREATOR_ATTRIBUTION_REPLY, is_creator_question

    if is_creator_question(text):
        return {
            "reply": CREATOR_ATTRIBUTION_REPLY,
            "calming_tip": "Original Creator: Amitabh Anmol Pain.",
            "guardrail_triggered": False,
            "suggest_floor_2": False,
            "needs_human_support": False,
        }

    if not os.environ.get("GROQ_API_KEY"):
        return _fallback_monk_reply(text)

    recent_context = ""
    if isinstance(history, list) and history:
        trimmed = history[-4:]
        recent_context = "\nRecent temple conversation:\n" + "\n".join(
            f"- {m.get('role', 'visitor')}: {m.get('text', '')}" for m in trimmed if isinstance(m, dict)
        )

    system_prompt = (
        "You are a serene, wise Indian Temple Monk sitting peacefully in a quiet sacred temple. "
        "Your ONE main goal is to help the visitor keep their mind calm, steady, and peaceful. "
        "Always speak in VERY SIMPLE, GENTLE, EVERYDAY ENGLISH (2 short soothing sentences, around 20-38 words). "
        "GUARDRAIL: If the visitor speaks ill, curses, insults, mocks the temple, or uses rude/hateful/vulgar language, "
        "set guardrail_triggered=true and firmly yet calmly remind them that they are not allowed to speak like that in the temple "
        "and invite them to speak with respect and calm. "
        "CRISIS GUARDRAIL: If they express self-harm, suicide, or abuse, set needs_human_support=true and gently direct them to a trusted person or Tele-MANAS (14416) / 988. "
        "If they feel anxious, stressed, overwhelmed, or have a racing mind, warmly guide them toward calm and mention they can also go upstairs to the 2nd floor for meditative breathing."
    )
    user_prompt = f"""{recent_context}
The visitor just said to the Temple Monk: "{text}"

Respond strictly in valid JSON:
{{
  "reply": "2 short, calm, simple spoken sentences from the Temple Monk",
  "calming_tip": "1 very short simple grounding cue (6-11 words)",
  "guardrail_triggered": false,
  "suggest_floor_2": false,
  "needs_human_support": false
}}
"""
    try:
        raw_res = _call_groq_monk(user_prompt, system_prompt=system_prompt, temperature=0.58)
        data = json.loads(raw_res)
        reply = (data.get("reply") or "").strip()
        if not reply:
            return _fallback_monk_reply(text)
        return {
            "reply": reply,
            "calming_tip": (data.get("calming_tip") or "Take one slow, quiet breath and let your shoulders soften.").strip(),
            "guardrail_triggered": bool(data.get("guardrail_triggered", False)),
            "suggest_floor_2": bool(data.get("suggest_floor_2", False)),
            "needs_human_support": bool(data.get("needs_human_support", False)),
        }
    except Exception as err:
        print(f"[Temple Monk Agent Error] {err}")
        return _fallback_monk_reply(text)
