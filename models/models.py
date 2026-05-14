from datetime import datetime

from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import UniqueConstraint
from werkzeug.security import check_password_hash, generate_password_hash

db = SQLAlchemy()


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    phone = db.Column(db.String(32), unique=True, nullable=True, index=True)
    username = db.Column(db.String(80), unique=True, nullable=True, index=True)
    password_hash = db.Column(db.String(255), nullable=True)
    role = db.Column(db.String(32), nullable=False, default="customer")
    preferred_language = db.Column(db.String(16), nullable=False, default="en")
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return bool(self.password_hash and check_password_hash(self.password_hash, password))


class WebsiteConfig(db.Model):
    __tablename__ = "website_configs"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False, unique=True, index=True)
    url = db.Column(db.String(500), nullable=False)
    workflow_type = db.Column(db.String(64), nullable=False, default="single_input")
    required_fields = db.Column(db.JSON, nullable=False, default=list)
    xpath_config = db.Column(db.JSON, nullable=False, default=dict)
    captcha_enabled = db.Column(db.Boolean, nullable=False, default=True)
    result_selector = db.Column(db.String(500), nullable=True)
    active_status = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)


class AppSetting(db.Model):
    __tablename__ = "app_settings"

    key = db.Column(db.String(120), primary_key=True)
    value = db.Column(db.JSON, nullable=False)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)


class Application(db.Model):
    __tablename__ = "applications"
    __table_args__ = (
        UniqueConstraint("website_id", "application_number", name="uq_application_website_number"),
    )

    id = db.Column(db.Integer, primary_key=True)
    customer_name = db.Column(db.String(160), nullable=True)
    phone = db.Column(db.String(32), nullable=False, index=True)
    website_id = db.Column(db.Integer, db.ForeignKey("website_configs.id"), nullable=False, index=True)
    application_number = db.Column(db.String(80), nullable=False, index=True)
    dob = db.Column(db.String(32), nullable=True)
    status = db.Column(db.String(255), nullable=False, default="Pending")
    remarks = db.Column(db.Text, nullable=True)
    last_checked = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    website = db.relationship("WebsiteConfig", backref=db.backref("applications", lazy=True))


class WhatsAppMessage(db.Model):
    __tablename__ = "whatsapp_messages"

    id = db.Column(db.Integer, primary_key=True)
    phone = db.Column(db.String(32), nullable=False, index=True)
    message = db.Column(db.Text, nullable=False)
    direction = db.Column(db.String(16), nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)


class ConversationSession(db.Model):
    __tablename__ = "conversation_sessions"

    id = db.Column(db.Integer, primary_key=True)
    phone = db.Column(db.String(32), nullable=False, unique=True, index=True)
    state = db.Column(db.String(80), nullable=False, default="idle")
    data = db.Column(db.JSON, nullable=False, default=dict)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)


class AutomationQueue(db.Model):
    __tablename__ = "automation_queue"

    id = db.Column(db.Integer, primary_key=True)
    application_id = db.Column(db.Integer, db.ForeignKey("applications.id"), nullable=False, index=True)
    status = db.Column(db.String(32), nullable=False, default="pending", index=True)
    priority = db.Column(db.Integer, nullable=False, default=0)
    retry_count = db.Column(db.Integer, nullable=False, default=0)
    error_message = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    application = db.relationship("Application", backref=db.backref("queue_items", lazy=True))


class CaptchaQueue(db.Model):
    __tablename__ = "captcha_queue"

    id = db.Column(db.Integer, primary_key=True)
    automation_id = db.Column(db.Integer, db.ForeignKey("automation_queue.id"), nullable=True, index=True)
    website_id = db.Column(db.Integer, db.ForeignKey("website_configs.id"), nullable=False, index=True)
    screenshot_path = db.Column(db.String(500), nullable=False)
    solved_text = db.Column(db.String(120), nullable=True)
    status = db.Column(db.String(32), nullable=False, default="pending", index=True)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)


class AutomationLog(db.Model):
    __tablename__ = "automation_logs"

    id = db.Column(db.Integer, primary_key=True)
    application_id = db.Column(db.Integer, db.ForeignKey("applications.id"), nullable=True, index=True)
    action = db.Column(db.String(120), nullable=False)
    details = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(32), nullable=False, default="info", index=True)
    timestamp = db.Column(db.DateTime, nullable=False, default=datetime.utcnow, index=True)
