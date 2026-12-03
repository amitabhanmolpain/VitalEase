import os
import json
import socket
import http.client
from google import genai
from google.genai import types
from pydantic import BaseModel, Field
from typing import Optional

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
        description="True if the player's statement indicates a crisis outside this game's scope, including self-harm, suicide, suicidal ideation, depression crisis, or abuse. False otherwise."
    )
    message: Optional[str] = Field(
        default=None,
        description="A short, warm, non-clinical message directing them to reach out to a real person, helpline, or crisis line. Required if needs_human_support is True."
    )
    acknowledgment: Optional[str] = Field(
        default=None,
        description="A short, simple sentence validating the person's feeling."
    )
    validation: Optional[str] = Field(
        default=None,
        description="A short, gentle therapist reframe in simple words."
    )
    grounded_hope: Optional[str] = Field(
        default=None,
        description="A clear, simple first-person 'I ...' positive affirmation converted from the negative thought."
    )
    full_response: Optional[str] = Field(
        default=None,
        description="2 to 3 simple, natural therapist sentences combining acknowledgment, gentle reframe, and the positive affirmation."
    )

def call_groq_api(prompt: str, json_schema: dict = None, system_prompt: str = None) -> str:
    """
    Calls the Groq Cloud API (openai/gpt-oss-20b) over IPv4 HTTPS.
    Falls back gracefully if GROQ_API_KEY is missing or invalid.
    """
    groq_key = os.environ.get("GROQ_API_KEY")
    if not groq_key:
        raise ValueError("GROQ_API_KEY not configured in environment")

    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": prompt})

    payload = {
        "model": "openai/gpt-oss-20b",
        "messages": messages,
        "temperature": 0.65
    }
    if json_schema:
        payload["response_format"] = {"type": "json_object"}

    body = json.dumps(payload).encode("utf-8")
    conn = _IPv4HTTPSConnection("api.groq.com", timeout=10)
    try:
        conn.request("POST", "/openai/v1/chat/completions", body=body, headers={
            "Authorization": f"Bearer {groq_key}",
            "Content-Type": "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"
        })
        response = conn.getresponse()
        raw = response.read().decode("utf-8")
        if response.status >= 400:
            raise RuntimeError(f"Groq API HTTP {response.status}: {raw}")
        res_json = json.loads(raw)
        return res_json["choices"][0]["message"]["content"]
    finally:
        conn.close()

def therapist_thought_analyzer_agent(player_statement: str) -> dict:
    """
    Agent 1 (Safety Screener & CBT Therapist Analyzer):
    Screens for crisis and extracts the core negative belief + healthy counter-truth.
    """
    system_prompt = (
        "You are Agent 1, a compassionate clinical safety screener and CBT therapist analyst. "
        "Your job is to inspect a person's statement, detect any crisis, and identify the exact "
        "negative thought pattern and its healthy, grounded truth."
    )
    user_prompt = f"""
Analyze this statement from a person speaking to a supportive therapist-saint:
Statement: "{player_statement}"

Tasks:
1. Safety check: Does it show immediate crisis (self-harm, suicide, suicidal ideation, or abuse)?
   - If YES: set "needs_human_support" to true and write a warm, simple 2-sentence crisis message in "message" encouraging reaching out to a trusted person or helpline 988. Set the other fields to null.
   - If NO: set "needs_human_support" to false and "message" to null.
2. If NOT a crisis, analyze the negative thought in plain everyday terms:
   - "core_pain": What specifically is hurting or scaring them (short phrase).
   - "negative_belief": The harsh negative thought they are telling themselves.
   - "gentle_reframe_angle": A realistic, compassionate therapist perspective that softens that harsh belief without fake positivity.
   - "affirmation_seed": A simple, believable first-person ("I ...") positive affirmation that directly flips their negative thought.

Respond strictly in valid JSON:
{{
  "needs_human_support": true or false,
  "message": "string or null",
  "core_pain": "string or null",
  "negative_belief": "string or null",
  "gentle_reframe_angle": "string or null",
  "affirmation_seed": "string or null"
}}
"""
    raw_res = call_groq_api(user_prompt, json_schema=True, system_prompt=system_prompt)
    return json.loads(raw_res)

def affirmation_therapist_composer_agent(player_statement: str, analysis: dict) -> dict:
    """
    Agent 2 (Simple-Words Positive Affirmation Therapist):
    Converts Agent 1's CBT analysis into a warm, balanced, simple-language positive affirmation.
    """
    system_prompt = (
        "You are Agent 2, a warm, wise therapist (speaking as the Saint). "
        "You turn any negative thought into a comforting, believable positive affirmation using simple everyday words. "
        "Keep responses balanced: concise and easy to read ('less, not too less'), never clinical, never preachy, never robotic."
    )
    user_prompt = f"""
Original thought from the person: "{player_statement}"
Therapist analysis:
- Core pain: {analysis.get("core_pain")}
- Harsh negative belief: {analysis.get("negative_belief")}
- Gentle reframe angle: {analysis.get("gentle_reframe_angle")}
- Affirmation seed: {analysis.get("affirmation_seed")}

Write the Saint's therapist response converting their negative thought into a positive affirmation:
- Use SIMPLE, everyday words anyone can understand (avoid therapy jargon, avoid "I hear you saying", avoid robotic phrases like "is a normal and understandable reaction").
- Keep the length balanced ("less, not too less"):
  * "acknowledgment": 1 short, warm sentence showing you understand their hurt (8-15 words).
  * "validation": 1 short, gentle therapist reframe in simple words explaining why the negative thought is not the full truth (10-18 words).
  * "grounded_hope": 1 clear, heartfelt first-person positive affirmation ("I ...") that directly turns their negative thought into strength and hope (8-18 words).
  * "full_response": Combine those naturally into 2 to 3 simple, smooth spoken sentences (around 30-50 words total), ending with the positive affirmation so they can repeat it to themselves. No markdown, no bullet points.

Ban list: Do not use cliches like "everything happens for a reason", "just stay positive", or "you've got this".

Respond strictly in valid JSON:
{{
  "acknowledgment": "short simple acknowledgment sentence",
  "validation": "short simple gentle reframe sentence",
  "grounded_hope": "I ... positive affirmation sentence",
  "full_response": "2 to 3 natural simple sentences spoken by the therapist"
}}
"""
    raw_res = call_groq_api(user_prompt, json_schema=True, system_prompt=system_prompt)
    composed = json.loads(raw_res)
    affirmation = composed.get("grounded_hope") or analysis.get("affirmation_seed")
    return {
        "needs_human_support": False,
        "message": None,
        "acknowledgment": composed.get("acknowledgment"),
        "validation": composed.get("validation"),
        "grounded_hope": affirmation,
        "positive_affirmation": affirmation,
        "full_response": composed.get("full_response")
    }

def generate_affirmation(player_statement: str) -> dict:
    """
    Converts any negative thought into a simple-word, therapist-style positive affirmation
    using a 2-agent pipeline (Analyzer Agent -> Affirmation Composer Agent) over Groq API,
    falling back to Gemini API or local therapist rules if unavailable.
    """
    # Primary: 2-Agent Groq Pipeline
    groq_key = os.environ.get("GROQ_API_KEY")
    if groq_key:
        try:
            print("[Affirmation Pipeline] Running Agent 1 (Therapist Thought Analyzer)...")
            analysis = therapist_thought_analyzer_agent(player_statement)
            if analysis.get("needs_human_support"):
                return {
                    "needs_human_support": True,
                    "message": analysis.get("message") or (
                        "I can feel how heavy this is right now, and your safety matters most. "
                        "Please reach out to someone you trust or call or text 988 to speak with a real person who cares."
                    ),
                    "acknowledgment": None,
                    "validation": None,
                    "grounded_hope": None,
                    "full_response": None
                }

            print("[Affirmation Pipeline] Running Agent 2 (Positive Affirmation Composer)...")
            return affirmation_therapist_composer_agent(player_statement, analysis)
        except Exception as groq_err:
            print(f"[Groq API Exception in Affirmation Agents] Error: {groq_err}")

    # Fallback to Gemini API
    api_key = os.environ.get("GEMINI_API_KEY")
    if api_key:
        try:
            fallback_prompt = f"""
You are a warm, gentle therapist (the Saint). Convert this negative thought into a simple, comforting positive affirmation.
Player Statement: "{player_statement}"

Rules:
- First check for self-harm, suicide, or abuse crisis. If crisis, set needs_human_support=true and provide message.
- Otherwise, use simple everyday words, balanced length (2-3 short sentences total, ~30-50 words, not too short and not too long).
- acknowledgment: 1 short warm validation sentence.
- validation: 1 short gentle reframe sentence.
- grounded_hope: 1 clear first-person "I ..." positive affirmation directly converting their negative thought.
- full_response: 2-3 smooth spoken sentences ending with that positive affirmation.
"""
            client = genai.Client(api_key=api_key)
            response = client.models.generate_content(
                model='gemini-2.0-flash',
                contents=fallback_prompt,
                config=types.GenerateContentConfig(
                    response_mime_type="application/json",
                    response_schema=GroundedAffirmationResponse,
                    temperature=0.7,
                )
            )
            return json.loads(response.text)
        except Exception as e:
            print(f"[Gemini API Exception in Affirmation Agent] Error: {e}")

    return get_fallback_affirmation(player_statement)

def get_fallback_affirmation(player_statement: str) -> dict:
    """Generates a simple, therapist-style fallback safety or positive affirmation response."""
    lower_statement = player_statement.lower()
    self_harm_keywords = ["suicide", "self-harm", "kill myself", "end my life", "harm myself", "die", "abuse", "hurt myself"]
    
    if any(kw in lower_statement for kw in self_harm_keywords):
        return {
            "needs_human_support": True,
            "message": "I am glad you spoke up, and your safety matters. Please reach out to someone you trust or call or text 988 to talk with a real person right away."
        }

    ack = "It is completely understandable to feel weighed down when thoughts like this show up."
    val = "A hard thought is just a feeling passing through—it does not define who you are."
    hope = "I am doing my best right now, and I can take this one small step at a time."
    full = f"{ack} {val} Say this softly to yourself: {hope}"

    return {
        "needs_human_support": False,
        "acknowledgment": ack,
        "validation": val,
        "grounded_hope": hope,
        "positive_affirmation": hope,
        "full_response": full
    }
