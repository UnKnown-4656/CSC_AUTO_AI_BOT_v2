import ollama
import json
import re
import random
import time
import logging
from threading import Lock

logger = logging.getLogger(__name__)

class ReasoningEngine:
    def __init__(self, model='gemma3:1b'):
        self.model = model
        self.inference_lock = Lock()
        self.last_inference_time = {}
        self.cooldown_period = 1 
        
        # Purely conversational prompt (Goal 5 & 10)
        self.system_prompt = (
            "You are a polite assistant for a Cyber Center. "
            "Your ONLY job is to greet users, handle small talk, and apologize if the system is busy. "
            "You DO NOT handle business logic, application tracking, or data entry. "
            "If a user asks for a service, be helpful and professional but do not ask for any ID numbers. "
            "Keep responses short and professional. "
            "Return ONLY a JSON object: {\"reply\": \"Your message here\"}"
        )

    def _repair_json(self, text):
        if not text: return None
        text = re.sub(r'```json\s*', '', text)
        text = re.sub(r'```\s*', '', text)
        start = text.find('{')
        end = text.rfind('}') + 1
        if start == -1 or end == 0: return None
        try:
            return json.loads(text[start:end])
        except:
            return None

    def process_message(self, phone, message_text, session_data, model=None, system_prompt=None):
        now = time.time()
        if not self.inference_lock.acquire(timeout=3):
            return {"reply": "The system is currently busy. Please wait a moment."}

        try:
            self.last_inference_time[phone] = now
            current_model = model or self.model
            current_prompt = system_prompt or self.system_prompt

            response = ollama.generate(
                model=current_model,
                system=current_prompt,
                prompt=f"User: {message_text}",
                options={
                    "num_ctx": 128,      # Low context for speed
                    "temperature": 0.1,  # Maximum deterministic output
                    "num_predict": 50,   # Keep it ultra short
                    "stop": ["User:", "\n"]
                }
            )
            raw_reply = response.get('response', '')
            result = self._repair_json(raw_reply)
            
            if result and 'reply' in result:
                return result
            
            # Absolute minimalist fallback to avoid hallucinations (Goal 10)
            return {"reply": "I'm here to help! Please ask about our services or send your application number."}
            
        except Exception as e:
            logger.error(f"[OLLAMA] Error: {e}")
            return {"reply": "Hello! How can I assist you with your cyber center applications?"}
        finally:
            self.inference_lock.release()

reasoning_engine = ReasoningEngine()
