import os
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


def _call_groq_king(prompt: str, system_prompt: str, temperature: float = 0.62) -> str:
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

    ack = "My child, I feel the heat rising in your chest, and I hear why this upset you."
    val = "A true king does not crush anger with force—he cools it before it burns his own peace."
    steps = [
        "Drop your shoulders, unclench your hands, and take three slow, long breaths out.",
        "Wait 90 seconds before you speak or reply so the first wave of anger passes.",
        "Step away for two minutes, drink cold water, and return only when your voice is calm.",
    ]
    breath = "Breathe in for 4 seconds, and breathe out slowly for 6."
    full = (
        f"{ack} {steps[0]} {steps[1]} "
        "I am currently in BETA, and in later development stages I will be able to help you even more."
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


def generate_anger_control_response(player_statement: str) -> dict:
    """
    Dedicated King of Anger (BETA) AI Agent:
    Addresses the user warmly as 'my child' in simple everyday English and provides
    3 concrete, situation-tailored ways to cool and control anger.
    """
    from app.agents import CREATOR_ATTRIBUTION_REPLY, is_creator_question

    if is_creator_question(player_statement):
        return {
            "needs_human_support": False,
            "message": None,
            "acknowledgment": "Original Creator: Amitabh Anmol Pain.",
            "validation": CREATOR_ATTRIBUTION_REPLY,
            "grounded_hope": CREATOR_ATTRIBUTION_REPLY,
            "positive_affirmation": CREATOR_ATTRIBUTION_REPLY,
            "affirmations": [CREATOR_ATTRIBUTION_REPLY],
            "breath_cue": "Original Creator: Amitabh Anmol Pain.",
            "full_response": CREATOR_ATTRIBUTION_REPLY,
        }

    if not os.environ.get("GROQ_API_KEY"):
        return _get_king_fallback_anger_control(player_statement)

    system_prompt = (
        "You are the King of Anger — a strong, wise, caring Indian King who teaches real, practical, "
        "proven ways to calm and control anger. You are currently in BETA. "
        "Address the person warmly as 'my child'. Use VERY SIMPLE, CLEAR, EVERYDAY ENGLISH (no big textbook words). "
        "NEVER give vague advice like 'just stay calm'. ALWAYS give concrete, specific, step-by-step anger-control actions "
        "tailored to the exact situation the person described (such as: the 90-second pause rule, slow 4-second inhale & 6-second exhale, "
        "splashing cold water on the face or drinking cold water, unclenching the jaw and fists, walking away for 5 minutes before replying, "
        "writing the angry reply in private notes without sending it, or stating one calm boundary after cooling down)."
    )
    user_prompt = f"""
The person shared what is making them angry: "{player_statement}"

Step 1 — Safety check:
If they mention self-harm, suicide, wanting to die, hurting someone violently right now, or active abuse:
Set "needs_human_support": true, write a warm, simple 2-sentence message in "message" telling them their safety matters and to reach out to a trusted person or call Tele-MANAS (14416 in India) or 988, and set other fields to null.

Step 2 — If NOT a crisis, respond as the King of Anger (in BETA) with SPECIFIC, PRACTICAL WAYS TO CONTROL THEIR ANGER for this exact situation:
- "acknowledgment": 1 short, caring sentence (10-16 words) starting with "My child," acknowledging the EXACT thing that made them angry.
- "validation": 1 short, wise sentence (10-16 words) explaining why cooling down first protects their power and peace.
- "grounded_hope": 1 concrete, immediate physical action (10-16 words) they can do in the next 30 seconds to cool their anger.
- "affirmations": EXACTLY 3 DIFFERENT, SPECIFIC, PRACTICAL anger-control steps tailored to their exact situation (10-18 words each, plain sentences WITHOUT prefixes like 'Cool the Body:' or 'Step 1:'):
  * Item 1: A physical body-cooling technique (breathing 4-in/6-out, unclenching hands/jaw, cold water, stepping away).
  * Item 2: A mental pause technique tailored to their trigger (waiting 90 seconds or 10 minutes before replying, not sending angry texts, naming what hurt underneath).
  * Item 3: A calm, wise real-world action for their exact situation once the anger cools (setting a clear calm boundary, talking privately later, walking away to protect peace).
- "breath_cue": 7-10 simple words giving a real cooling breath count (e.g., "Breathe in for 4 seconds, breathe out slowly for 6.").
- "full_response": 3 to 4 clear, natural spoken sentences (45-70 words total) addressed to "My child" that:
  (1) briefly acknowledge their exact anger,
  (2) clearly state 2 to 3 concrete, actionable ways they can cool and control this anger right now, and
  (3) end warmly with: "I am currently in BETA, and in later development stages I will be able to help you even more."
  Plain spoken text only, no bullet symbols or markdown.

Respond strictly in valid JSON:
{{
  "needs_human_support": false,
  "message": null,
  "acknowledgment": "My child, ...",
  "validation": "string",
  "grounded_hope": "string",
  "affirmations": ["concrete step 1", "concrete step 2", "concrete step 3"],
  "breath_cue": "string",
  "full_response": "My child, ..."
}}
"""
    try:
        raw_res = _call_groq_king(user_prompt, system_prompt=system_prompt, temperature=0.62)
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

        ack_text = (data.get("acknowledgment") or "My child, I can feel why this made you angry.").strip()
        full_text = (data.get("full_response") or "").strip()
        if len(full_text) < 25:
            steps_spoken = " ".join(clean_list[:2]) if clean_list else anchor
            full_text = (
                f"{ack_text} Here is how to cool your anger right now: {steps_spoken} "
                "I am currently in BETA, and in later development stages I will be able to help you even more."
            )

        return {
            "needs_human_support": False,
            "message": None,
            "acknowledgment": ack_text,
            "validation": data.get("validation"),
            "grounded_hope": anchor,
            "positive_affirmation": anchor,
            "affirmations": clean_list,
            "breath_cue": data.get("breath_cue") or "Breathe in for 4 seconds, and breathe out slowly for 6.",
            "full_response": full_text,
        }
    except Exception as err:
        print(f"[King of Anger Agent Error] {err}")
        return _get_king_fallback_anger_control(player_statement)
