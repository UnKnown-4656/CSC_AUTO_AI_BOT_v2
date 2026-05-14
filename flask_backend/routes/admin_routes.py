import re
import requests
from flask import Blueprint, request, current_app
from models.models import db, WebsiteConfig, Application, User, CaptchaQueue, AutomationQueue, AutomationLog, AppSetting
from flask_jwt_extended import create_access_token, jwt_required
from utils.response import api_success, api_error

admin_bp = Blueprint('admin', __name__)

DEFAULT_SETTINGS = {
    "business_name": "Cyber Center",
    "brand_short": "CYBEROPS",
    "welcome_message": "Hello! Welcome to our Cyber Center. How can I help you today?",
    "status_hint": "Send your application or acknowledgement number to check status.",
    "services": [
        "Income & Caste Certificates",
        "PAN Card (New/Correction)",
        "Aadhaar Update & E-KYC",
        "Ration Card Services",
        "Job & Scholarship Applications",
        "Exam Forms & Hall Tickets",
        "Application Status Tracking",
    ],
    "support_phone": "",
    "primary_color": "#2563eb",
    "ai_enabled": True,
    "ai_model": "gemma3:1b",
    "ai_system_prompt": (
        "You are a polite assistant for a Cyber Center. "
        "Your ONLY job is to greet users, handle small talk, and apologize if the system is busy. "
        "You DO NOT handle business logic, application tracking, or data entry. "
        "Keep responses short and professional. "
        "Return ONLY a JSON object: {\"reply\": \"Your message here\"}"
    ),
}


def _body():
    return request.get_json(silent=True) or {}


def _clean_string(value, max_length=None):
    cleaned = str(value or "").strip()
    if max_length:
        cleaned = cleaned[:max_length]
    return cleaned


def _valid_url(value):
    return bool(re.match(r"^https?://", value or "", re.IGNORECASE))


def _settings_payload():
    settings = dict(DEFAULT_SETTINGS)
    for row in AppSetting.query.all():
        settings[row.key] = row.value
    return settings

@admin_bp.route('/login', methods=['POST'])
def login():
    try:
        data = _body()
        if not data:
            return api_error("Missing request body", status_code=400)
            
        username = _clean_string(data.get('username'), 80)
        password = str(data.get('password') or "")
        
        user = User.query.filter_by(username=username, role="admin").first()
        if user and user.check_password(password):
            access_token = create_access_token(identity=str(user.id), additional_claims={"role": user.role})
            return api_success("Login successful", data={"access_token": access_token, "username": user.username})
        
        return api_error("Invalid credentials", status_code=401)
    except Exception as e:
        return api_error("Login failed", error=str(e))

# --- WEBSITE MANAGEMENT ---

@admin_bp.route('/websites', methods=['GET', 'POST'])
@jwt_required()
def manage_websites():
    if request.method == 'POST':
        try:
            data = _body()
            required_fields = ['name', 'url', 'xpath_config']
            for field in required_fields:
                if field not in data or not data[field]:
                    return api_error(f"Missing required field: {field}", status_code=400)
            if not _valid_url(data.get("url")):
                return api_error("Website URL must start with http:// or https://", status_code=400)

            name = _clean_string(data['name'], 120)
            existing = WebsiteConfig.query.filter_by(name=name).first()
            if existing:
                return api_error("Website with this name already exists", status_code=400)

            new_site = WebsiteConfig(
                name=name,
                url=_clean_string(data['url'], 500),
                workflow_type=data.get('workflow_type', 'single_input'),
                required_fields=data.get('required_fields', []),
                xpath_config=data.get('xpath_config', {}),
                captcha_enabled=data.get('captcha_enabled', True),
                result_selector=data.get('result_selector'),
                active_status=data.get('active_status', True)
            )
            db.session.add(new_site)
            db.session.commit()
            return api_success("Website added successfully", status_code=201)
        except Exception as e:
            db.session.rollback()
            return api_error("Failed to add website", error=str(e))
    
    try:
        websites = WebsiteConfig.query.all()
        return api_success("Websites retrieved", data=[{
            "id": w.id, 
            "name": w.name, 
            "url": w.url,
            "workflow_type": w.workflow_type,
            "required_fields": w.required_fields,
            "xpath_config": w.xpath_config,
            "captcha_enabled": w.captcha_enabled,
            "result_selector": w.result_selector,
            "active_status": w.active_status
        } for w in websites])
    except Exception as e:
        return api_error("Failed to retrieve websites", error=str(e))

@admin_bp.route('/websites/<int:site_id>', methods=['DELETE', 'PUT'])
@jwt_required()
def update_website(site_id):
    site = WebsiteConfig.query.get_or_404(site_id)
    if request.method == 'DELETE':
        db.session.delete(site)
        db.session.commit()
        return api_success("Website deleted")
    
    data = _body()
    if "url" in data and not _valid_url(data.get("url")):
        return api_error("Website URL must start with http:// or https://", status_code=400)
    for key, value in data.items():
        if hasattr(site, key):
            setattr(site, key, value)
    db.session.commit()
    return api_success("Website updated")

# --- APPLICATION MANAGEMENT ---

@admin_bp.route('/applications', methods=['GET', 'POST'])
@jwt_required()
def manage_applications():
    if request.method == 'POST':
        try:
            data = _body()
            required = ['phone', 'website_id', 'application_number']
            for f in required:
                if f not in data or not data[f]:
                    return api_error(f"Missing field: {f}", status_code=400)
            website = WebsiteConfig.query.get(data["website_id"])
            if not website:
                return api_error("Selected website/service does not exist", status_code=400)

            new_app = Application(
                customer_name=_clean_string(data.get('customer_name'), 160),
                phone=_clean_string(data['phone'], 32),
                website_id=data['website_id'],
                application_number=_clean_string(data['application_number'], 80).upper(),
                dob=_clean_string(data.get('dob'), 32),
                remarks=data.get('remarks')
            )
            db.session.add(new_app)
            db.session.commit()
            
            # Auto-queue for first check
            queue_item = AutomationQueue(application_id=new_app.id)
            db.session.add(queue_item)
            db.session.commit()
            
            return api_success("Application added and queued", status_code=201)
        except Exception as e:
            db.session.rollback()
            return api_error("Failed to add application", error=str(e))

    try:
        apps = Application.query.all()
        return api_success("Applications retrieved", data=[{
            "id": a.id,
            "customer_name": a.customer_name,
            "phone": a.phone,
            "website_id": a.website_id,
            "application_number": a.application_number,
            "dob": a.dob,
            "status": a.status,
            "last_checked": a.last_checked.isoformat() if a.last_checked else None,
            "remarks": a.remarks
        } for a in apps])
    except Exception as e:
        return api_error("Failed to retrieve applications", error=str(e))

@admin_bp.route('/applications/bulk', methods=['POST'])
@jwt_required()
def bulk_import_applications():
    try:
        data = request.get_json(silent=True)
        if not isinstance(data, list):
            return api_error("Data must be a list of applications", status_code=400)
            
        count = 0
        for item in data:
            if 'phone' in item and 'application_number' in item and 'website_id' in item:
                new_app = Application(
                    customer_name=item.get('customer_name'),
                    phone=item['phone'],
                    website_id=item['website_id'],
                    application_number=item['application_number'],
                    dob=item.get('dob')
                )
                db.session.add(new_app)
                count += 1
        
        db.session.commit()
        return api_success(f"Successfully imported {count} applications")
    except Exception as e:
        db.session.rollback()
        return api_error("Bulk import failed", error=str(e))

@admin_bp.route('/applications/<int:app_id>', methods=['DELETE', 'PATCH'])
@jwt_required()
def update_application(app_id):
    app = Application.query.get_or_404(app_id)
    if request.method == 'DELETE':
        db.session.delete(app)
        db.session.commit()
        return api_success("Application deleted")
    
    data = _body()
    for key, value in data.items():
        if hasattr(app, key):
            setattr(app, key, value)
    db.session.commit()
    return api_success("Application updated")

# --- QUEUE & LOGS ---

@admin_bp.route('/automation/queue', methods=['GET', 'DELETE'])
@jwt_required()
def manage_automation_queue():
    if request.method == 'DELETE':
        try:
            # Clear all failed tasks
            AutomationQueue.query.filter_by(status='failed').delete()
            db.session.commit()
            return api_success("Failed tasks cleared")
        except Exception as e:
            db.session.rollback()
            return api_error("Failed to clear queue", error=str(e))
            
    try:
        queue = AutomationQueue.query.all()
        return api_success("Queue retrieved", data=[{
            "id": q.id,
            "application_id": q.application_id,
            "status": q.status,
            "retry_count": q.retry_count,
            "error": q.error_message,
            "created_at": q.created_at.isoformat()
        } for q in queue])
    except Exception as e:
        return api_error("Failed to retrieve queue", error=str(e))

@admin_bp.route('/captcha-queue', methods=['GET'])
@jwt_required()
def get_captcha_queue():
    try:
        queue = CaptchaQueue.query.filter_by(status='pending').all()
        return api_success("Captcha queue retrieved", data=[{
            "id": q.id,
            "website_id": q.website_id,
            "screenshot": q.screenshot_path,
            "created_at": q.created_at.isoformat()
        } for q in queue])
    except Exception as e:
        return api_error("Failed to retrieve captcha queue", error=str(e))

@admin_bp.route('/solve-captcha', methods=['POST'])
@jwt_required()
def solve_captcha():
    try:
        data = _body()
        captcha_id = data.get('id')
        solution = data.get('solution')
        if not captcha_id or not solution:
            return api_error("Captcha id and solution are required", status_code=400)
        
        captcha = CaptchaQueue.query.get(captcha_id)
        if captcha:
            captcha.solved_text = solution
            captcha.status = 'solved'
            db.session.commit()
            return api_success("Captcha solved")
        
        return api_error("Captcha not found", status_code=404)
    except Exception as e:
        db.session.rollback()
        return api_error("Failed to solve captcha", error=str(e))

@admin_bp.route('/logs/automation', methods=['GET'])
@jwt_required()
def get_automation_logs():
    try:
        logs = AutomationLog.query.order_by(AutomationLog.timestamp.desc()).limit(100).all()
        return api_success("Logs retrieved", data=[{
            "id": l.id,
            "application_id": l.application_id,
            "action": l.action,
            "details": l.details,
            "status": l.status,
            "timestamp": l.timestamp.isoformat()
        } for l in logs])
    except Exception as e:
        return api_error("Failed to retrieve logs", error=str(e))

@admin_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_stats():
    try:
        return api_success("Stats retrieved", data={
            "users": User.query.count(),
            "applications": Application.query.count(),
            "pending_captcha": CaptchaQueue.query.filter_by(status='pending').count(),
            "queued_tasks": AutomationQueue.query.filter_by(status='pending').count()
        })
    except Exception as e:
        return api_error("Failed to retrieve stats", error=str(e))


@admin_bp.route('/whatsapp/status', methods=['GET'])
@jwt_required()
def get_whatsapp_status():
    try:
        bot_url = "http://127.0.0.1:3001" 
        resp = requests.get(f"{bot_url}/status", timeout=5)
        return api_success("WhatsApp status retrieved", data=resp.json())
    except Exception as e:
        return api_error("WhatsApp bot unreachable", error=str(e))

@admin_bp.route('/whatsapp/qr', methods=['GET'])
@jwt_required()
def get_whatsapp_qr():
    try:
        bot_url = "http://127.0.0.1:3001"
        resp = requests.get(f"{bot_url}/qr", timeout=5)
        return api_success("QR retrieved", data=resp.json())
    except Exception as e:
        return api_error("Failed to get QR from bot", error=str(e))

@admin_bp.route('/whatsapp/reinit', methods=['POST'])
@jwt_required()
def whatsapp_reinit():
    try:
        bot_url = "http://127.0.0.1:3001"
        resp = requests.post(f"{bot_url}/reinitialize", timeout=10)
        return api_success("Re-init triggered", data=resp.json())
    except Exception as e:
        return api_error("Failed to trigger re-init", error=str(e))

@admin_bp.route('/settings', methods=['GET', 'PUT'])
@jwt_required()
def manage_settings():
    if request.method == 'GET':
        return api_success("Settings retrieved", data=_settings_payload())

    try:
        data = _body()
        allowed = set(DEFAULT_SETTINGS.keys())
        for key, value in data.items():
            if key not in allowed:
                continue

            if key == "services":
                if not isinstance(value, list):
                    return api_error("Services must be a list", status_code=400)
                value = [_clean_string(item, 120) for item in value if _clean_string(item, 120)]
            elif key == "primary_color":
                value = _clean_string(value, 16)
                if not re.match(r"^#[0-9a-fA-F]{6}$", value):
                    return api_error("Primary color must be a hex color like #2563eb", status_code=400)
            else:
                value = _clean_string(value, 500)

            setting = AppSetting.query.get(key)
            if not setting:
                setting = AppSetting(key=key, value=value)
                db.session.add(setting)
            else:
                setting.value = value

        db.session.commit()
        return api_success("Settings saved", data=_settings_payload())
    except Exception as e:
        db.session.rollback()
        return api_error("Failed to save settings", error=str(e))
