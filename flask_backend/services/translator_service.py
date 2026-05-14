import logging
import re

from deep_translator import GoogleTranslator

logger = logging.getLogger(__name__)


class TranslatorService:
    def __init__(self):
        self.protected_patterns = [
            r"[A-Z]{5}[0-9]{4}[A-Z]{1}",
            r"\d{4}\s\d{4}\s\d{4}",
            r"\d{12}",
            r"[A-Z0-9]{10,24}",
            r"\d{2}/\d{2}/\d{4}",
            r"\d{2}-\d{2}-\d{4}",
            r"\d{10}",
            r"\+\d{12}",
        ]

    def contains_kannada(self, text):
        if not text:
            return False
        return bool(re.search(r"[\u0C80-\u0CFF]", text))

    def detect_language(self, text):
        return "kn" if self.contains_kannada(text) else "en"

    def _replace_protected(self, text):
        placeholders = {}
        processed_text = text

        for i, pattern in enumerate(self.protected_patterns):
            for match in re.findall(pattern, processed_text):
                placeholder = f"__PT_{i}_{len(placeholders)}__"
                placeholders[placeholder] = match
                processed_text = processed_text.replace(match, placeholder)

        return processed_text, placeholders

    def _restore_protected(self, text, placeholders):
        restored_text = text
        for placeholder, original in placeholders.items():
            restored_text = restored_text.replace(placeholder, original)
        return restored_text

    def translate_to_english(self, text):
        if not text or not text.strip():
            return text
        if not self.contains_kannada(text):
            return text

        try:
            clean_text, placeholders = self._replace_protected(text)
            translated = GoogleTranslator(source="auto", target="en").translate(clean_text)
            return self._restore_protected(translated, placeholders)
        except Exception as e:
            logger.warning("[TRANSLATOR] To-English failed: %s", e)
            return text

    def translate_from_english(self, text, target_language="kn"):
        if not text or not text.strip() or target_language == "en":
            return text

        try:
            clean_text, placeholders = self._replace_protected(text)
            translated = GoogleTranslator(source="en", target=target_language).translate(clean_text)
            return self._restore_protected(translated, placeholders)
        except Exception as e:
            logger.warning("[TRANSLATOR] From-English failed: %s", e)
            return text


translator_service = TranslatorService()
