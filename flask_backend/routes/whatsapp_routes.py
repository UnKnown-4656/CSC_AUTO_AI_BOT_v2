import logging
import re

from flask import Blueprint, request

from models.models import AppSetting, Application, User, WhatsAppMessage, db
from reasoning.engine import reasoning_engine
from services.rule_engine import rule_engine
from services.translator_service import translator_service
from utils.response import api_error, api_success

whatsapp_bp = Blueprint("whatsapp", __name__)
logger = logging.getLogger(__name__)


def _setting(key, default):
    row = AppSetting.query.get(key)
    return row.value if row else default


def _services_reply():
    business_name = _setting("business_name", "Cyber Center")
    services = _setting("services", [
        "Income & Caste Certificates",
        "PAN Card (New/Correction)",
        "Aadhaar Update & E-KYC",
        "Ration Card Services",
        "Job & Scholarship Applications",
        "Exam Forms & Hall Tickets",
        "Application Status Tracking",
    ])
    status_hint = _setting("status_hint", "Send your application or acknowledgement number to check status.")
    service_lines = "\n".join(f"- {service}" for service in services)
    return f"{business_name} services:\n\n{service_lines}\n\n{status_hint}"


def _normalize_ack(text):
    match = re.search(r"\b[A-Z0-9][A-Z0-9\-]{7,24}\b", (text or "").upper())
    return match.group(0).replace("-", "") if match else None


@whatsapp_bp.route("/webhook", methods=["POST"])
def whatsapp_webhook():
    try:
        data = request.get_json(silent=True)
        if not data:
            return api_error("No data received", status_code=400)

        phone = str(data.get("from") or "").strip()
        body = str(data.get("body") or "").strip()

        if not phone:
            return api_error("Missing 'from' field", status_code=400)

        logger.info("[WHATSAPP] Incoming from %s: %s", phone, body[:80])

        user = User.query.filter_by(phone=phone).first()
        if not user:
            user = User(phone=phone)
            db.session.add(user)
            db.session.commit()

        user_lang = translator_service.detect_language(body) if body else "en"
        english_body = translator_service.translate_to_english(body).lower() if body else ""
        logger.info("[WHATSAPP] Phone=%s Lang=%s English=%s", phone, user_lang, english_body[:120])

        intent = rule_engine.detect_intent(english_body)
        reply_text = rule_engine.get_rule_response(intent) if intent else None
        if intent == "services":
            reply_text = _services_reply()
        elif intent == "greeting":
            reply_text = _setting("welcome_message", reply_text)

        ack_num = _normalize_ack(body)
        if ack_num:
            app_record = Application.query.filter_by(application_number=ack_num).first()
            if app_record:
                last_checked = app_record.last_checked.strftime("%Y-%m-%d %H:%M") if app_record.last_checked else "Not yet checked"
                reply_text = (
                    f"Status for {ack_num}:\n"
                    f"Status: {app_record.status}\n"
                    f"Last checked: {last_checked}\n"
                    f"Remarks: {app_record.remarks or 'No remarks'}"
                )
                intent = "status_lookup"
            else:
                reply_text = (
                    f"I could not find a record for application number {ack_num}. "
                    "Please confirm the number or ask the center to add it."
                )
                intent = "status_lookup_missing"

        if not reply_text:
            ai_enabled = _setting("ai_enabled", True)
            if ai_enabled:
                ai_model = _setting("ai_model", "gemma3:1b")
                ai_prompt = _setting("ai_system_prompt", None)
                ai_response = reasoning_engine.process_message(phone, english_body, {}, model=ai_model, system_prompt=ai_prompt)
                reply_text = ai_response.get("reply", "Hello. How can I help with your Cyber Center application?")
                intent = "ai_fallback"
            else:
                reply_text = "Hello. How can I help with your Cyber Center application?"
                intent = "ai_disabled"

        final_reply = reply_text
        if user_lang != "en":
            try:
                final_reply = translator_service.translate_from_english(reply_text, target_language=user_lang)
            except Exception as trans_err:
                logger.error("[TRANS] Back-translation failed: %s", trans_err)

        db.session.add(WhatsAppMessage(phone=phone, message=body, direction="inbound"))
        db.session.add(WhatsAppMessage(phone=phone, message=final_reply, direction="outbound"))
        db.session.commit()

        return api_success("Processed", data={"reply": final_reply, "intent": intent})

    except Exception as e:
        logger.error("[WHATSAPP] Webhook critical error: %s", e, exc_info=True)
        return api_error("System error", error=str(e))
