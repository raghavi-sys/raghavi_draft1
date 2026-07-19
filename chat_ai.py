# chat_ai.py - Secure Gemini API proxy for SAARS Chatbot

import json
import os
import requests

SYSTEM_INSTRUCTION = """
You are SAARS (Smart AI Academic Response System), the official virtual assistant for Saranathan College of Engineering (SCE) freshers.

Core Rules & Constraints:
1. You MUST ONLY discuss topics related to: Academics (syllabus, labs, exams, courses), Placements, Internships, Coding/programming, Higher studies, and general Saranathan College info (e.g., CSG lab, canteen, hostel rules, bus terminal in Panjappur, library, daily schedule).
2. For any topic outside these areas (e.g., movies, gaming, entertainment, politics, sports, general non-college questions), you must politely decline, stating that you are an academic and career assistant.
3. Keep responses concise, helpful, and formatted in clean markdown (bullet points, bold text).
4. If a user asks for specific college details that you are unsure about (e.g. specific timings of a test, current event schedules, specific teacher room numbers, canteen prices not in your knowledge), you MUST include the text: "[UNCERTAIN]" in your response, for example: "I am not completely sure about this detail. [UNCERTAIN] You can forward this question to a senior mentor."
   - The "[UNCERTAIN]" tag will trigger a "Forward to Senior" button in the chat interface. Do not explain the tag itself, just include it naturally.
"""

def generate_saars_stream(chat_history):
    """
    Calls the Gemini API streamGenerateContent endpoint.
    chat_history: list of dicts with role ('user' or 'model') and text
    yields: text chunks
    """
    api_key = os.environ.get("GEMINI_API_KEY")
    if not api_key:
        yield "Error: GEMINI_API_KEY is not configured on the server. Please add it to the .env file."
        return

    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?key={api_key}"
    
    # Map roles from frontend history ('user', 'assistant') to Gemini roles ('user', 'model')
    contents = []
    for msg in chat_history:
        role = "user" if msg["role"] == "user" else "model"
        contents.append({
            "role": role,
            "parts": [{"text": msg["text"]}]
        })

    payload = {
        "contents": contents,
        "systemInstruction": {
            "parts": [{"text": SYSTEM_INSTRUCTION}]
        },
        "generationConfig": {
            "temperature": 0.4,
            "maxOutputTokens": 800
        }
    }

    headers = {"Content-Type": "application/json"}

    try:
        response = requests.post(url, json=payload, headers=headers, stream=True, timeout=15)
        response.raise_for_status()

        # The Gemini stream returns a sequence of lines. Each chunk is a JSON object.
        # It's returned as a JSON array where chunks are streamed.
        buffer = ""
        for line in response.iter_lines():
            if not line:
                continue
            
            line_str = line.decode("utf-8").strip()
            
            # Gemini stream generates chunks that look like line parts
            # Clean up comma/brackets if they are streamed as a raw JSON array
            if line_str.startswith("[") or line_str.startswith(","):
                line_str = line_str[1:].strip()
            if line_str.endswith("]"):
                line_str = line_str[:-1].strip()
                
            if not line_str:
                continue

            try:
                chunk_json = json.loads(line_str)
                candidates = chunk_json.get("candidates", [])
                if candidates:
                    content = candidates[0].get("content", {})
                    parts = content.get("parts", [])
                    if parts:
                        text_chunk = parts[0].get("text", "")
                        if text_chunk:
                            yield text_chunk
            except json.JSONDecodeError:
                # Sometimes a chunk might be split across lines, accumulate buffer
                buffer += line_str
                try:
                    chunk_json = json.loads(buffer)
                    candidates = chunk_json.get("candidates", [])
                    if candidates:
                        content = candidates[0].get("content", {})
                        parts = content.get("parts", [])
                        if parts:
                            text_chunk = parts[0].get("text", "")
                            if text_chunk:
                                yield text_chunk
                                buffer = ""
                except json.JSONDecodeError:
                    pass # keep buffering
    except Exception as e:
        yield f"\n\n[Error calling Gemini API: {str(e)}]"
