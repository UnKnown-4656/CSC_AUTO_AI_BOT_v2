import logging
import re

logger = logging.getLogger(__name__)


class OCRService:
    def __init__(self):
        self._ocr = None

    def _get_ocr(self):
        if self._ocr is not None:
            return self._ocr
        try:
            from paddleocr import PaddleOCR

            self._ocr = PaddleOCR(use_angle_cls=True, lang="en", show_log=False)
            return self._ocr
        except Exception as e:
            logger.error("[OCR] PaddleOCR is unavailable: %s", e)
            return None

    def extract_text_from_image(self, image_path):
        """Extract text from an image. Returns an empty string if OCR dependencies are unavailable."""
        try:
            from PIL import Image

            ocr = self._get_ocr()
            if not ocr:
                return ""

            img = Image.open(image_path)
            if img.width > 2000 or img.height > 2000:
                img.thumbnail((1500, 1500))
                img.save(image_path)

            result = ocr.ocr(image_path, cls=True)
            text_lines = []
            for line in result:
                for word_info in line:
                    text_lines.append(word_info[1][0])

            return " ".join(text_lines)
        except Exception as e:
            logger.error("[OCR] Image extraction failed: %s", e)
            return ""

    @staticmethod
    def extract_text_from_pdf(pdf_path):
        try:
            import pdfplumber

            text = ""
            with pdfplumber.open(pdf_path) as pdf:
                for page in pdf.pages:
                    text += page.extract_text() or ""
            return text
        except Exception as e:
            logger.error("[OCR] PDF extraction failed: %s", e)
            return ""

    @staticmethod
    def find_acknowledgement_number(text):
        patterns = [
            r"[Gg][Ss][Cc]\d{10,15}",
            r"[Aa][Cc][Kk]\d{10,15}",
            r"\d{12,18}",
        ]

        for pattern in patterns:
            match = re.search(pattern, text or "")
            if match:
                return match.group(0)
        return None


ocr_service = OCRService()
