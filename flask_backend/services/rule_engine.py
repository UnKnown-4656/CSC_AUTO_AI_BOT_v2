import logging
import re

logger = logging.getLogger(__name__)


class RuleEngine:
    def __init__(self):
        self.rules = {
            "services": {
                "keywords": [
                    "services", "what services", "what do you do", "help", "available services",
                    "cyber services", "list", "options", "what can you do", "service", "provide",
                    "information", "details", "seve", "sevegalu", "sahaya", "help madi",
                ],
                "response": (
                    "We provide these services:\n\n"
                    "- Income & Caste Certificates\n"
                    "- PAN Card (New/Correction)\n"
                    "- Aadhaar Update & E-KYC\n"
                    "- Ration Card Services\n"
                    "- Job & Scholarship Applications\n"
                    "- Exam Forms & Hall Tickets\n"
                    "- Application Status Tracking\n\n"
                    "Send your application or acknowledgement number to check status."
                ),
            },
            "status_check": {
                "keywords": [
                    "status", "acknowledgement", "application status", "check status", "track",
                    "my application", "result", "status nodi", "parishilisi",
                ],
                "response": "Please send your acknowledgement or application number to check the status.",
            },
            "greeting": {
                "keywords": [
                    "hi", "hello", "hey", "namaskara", "namaste", "good morning",
                    "good evening", "namaskar", "hlo",
                ],
                "response": "Hello! Welcome to our Cyber Center. How can I help you today? Type 'services' to see what we do.",
            },
            "thanks": {
                "keywords": ["thanks", "thank you", "ok thanks", "thx", "tq", "dhanyavada", "dhanyavadagalu"],
                "response": "You're welcome. Let me know if you need anything else.",
            },
            "goodbye": {
                "keywords": ["bye", "goodbye", "see you", "tata", "tc", "matte sigona"],
                "response": "Thank you for contacting our Cyber Center. Have a great day!",
            },
        }

    def detect_intent(self, text):
        if not text:
            return None

        text_lower = text.lower().strip()
        if "application status" in text_lower or "check status" in text_lower:
            return "status_check"

        for intent in ["services", "status_check", "thanks", "goodbye", "greeting"]:
            for keyword in self.rules[intent]["keywords"]:
                if re.search(rf"\b{re.escape(keyword)}\b", text_lower):
                    logger.info("[RuleEngine] Match: %s (%s)", intent, keyword)
                    return intent

        return None

    def get_rule_response(self, intent):
        return self.rules.get(intent, {}).get("response")


rule_engine = RuleEngine()
