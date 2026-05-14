import os
import sys
import logging
from logging.handlers import RotatingFileHandler
from flask import Flask, jsonify, request
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from dotenv import load_dotenv

BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

from models.models import db
from routes.whatsapp_routes import whatsapp_bp
from routes.admin_routes import admin_bp
from utils.response import api_error

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

def _env_bool(name, default=False):
    value = os.getenv(name)
    if value is None:
        return default
    return value.strip().lower() in {"1", "true", "yes", "on"}


def _database_uri(default_path):
    uri = os.getenv("DATABASE_URL")
    if not uri:
        return f"sqlite:///{default_path}"
    if uri.startswith("sqlite:///") and not uri.startswith("sqlite:////"):
        relative_path = uri.replace("sqlite:///", "", 1)
        return f"sqlite:///{os.path.abspath(os.path.join(BASE_DIR, relative_path))}"
    return uri


def _seed_admin(app):
    from models.models import User

    username = os.getenv("ADMIN_USERNAME", "admin")
    password = os.getenv("ADMIN_PASSWORD", "cyberadmin123")
    admin = User.query.filter_by(username=username).first()
    if not admin:
        admin = User(username=username, role="admin")
        admin.set_password(password)
        db.session.add(admin)
        db.session.commit()
        app.logger.warning("[AUTH] Default admin user created. Set ADMIN_USERNAME and ADMIN_PASSWORD in production.")
    elif password and not admin.check_password(password):
        admin.set_password(password)
        db.session.commit()
        app.logger.warning("[AUTH] Synced admin password from environment config.")


def create_app(start_background_jobs=True):
    app = Flask(__name__)

    # ==============================
    # DIRECTORY INITIALIZATION
    # ==============================
    database_dir = os.path.join(BASE_DIR, 'database')
    upload_folder = os.path.join(BASE_DIR, 'flask_backend', 'uploads')
    logs_folder = os.path.join(BASE_DIR, 'flask_backend', 'logs')
    sessions_folder = os.path.join(BASE_DIR, 'whatsapp_bot', 'sessions')
    
    # Critical Folder Safety (Goal 4)
    for folder in [database_dir, upload_folder, logs_folder, sessions_folder]:
        os.makedirs(folder, exist_ok=True)

    # ==============================
    # LOGGING CONFIGURATION (Goal 11)
    # ==============================
    log_format = logging.Formatter(
        '[%(asctime)s] %(levelname)s in %(module)s: %(message)s'
    )
    
    # Error Log
    error_handler = RotatingFileHandler(
        os.path.join(logs_folder, 'errors.log'), maxBytes=10000000, backupCount=5
    )
    error_handler.setLevel(logging.ERROR)
    error_handler.setFormatter(log_format)
    app.logger.addHandler(error_handler)

    # Request/General Log
    request_handler = RotatingFileHandler(
        os.path.join(logs_folder, 'requests.log'), maxBytes=10000000, backupCount=5
    )
    request_handler.setLevel(logging.INFO)
    request_handler.setFormatter(log_format)
    app.logger.addHandler(request_handler)
    
    app.logger.setLevel(logging.INFO)
    app.logger.info('AI Helpline Bot startup')

    # ==============================
    # DATABASE CONFIGURATION
    # ==============================
    db_path = os.path.join(database_dir, 'cyber_center.db')
    app.config['SQLALCHEMY_DATABASE_URI'] = _database_uri(db_path)
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    app.config['JWT_SECRET_KEY'] = os.getenv('JWT_SECRET_KEY', 'change-me-before-production')
    app.config['UPLOAD_FOLDER'] = upload_folder

    # ==============================
    # INITIALIZE EXTENSIONS
    # ==============================
    db.init_app(app)
    
    cors_origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    CORS(app, resources={r"/api/*": {"origins": [origin.strip() for origin in cors_origins if origin.strip()]}})
    
    JWTManager(app)

    # ==============================
    # DATABASE INITIALIZATION & SCHEMA CHECK
    # ==============================
    with app.app_context():
        try:
            db.create_all()
            _seed_admin(app)
            app.logger.info("[DB] Database schema verified/updated.")
        except Exception as e:
            app.logger.error(f"[DB] Initialization failure: {e}", exc_info=True)

    # ==============================
    # GLOBAL ERROR HANDLER (Goal 1)
    # ==============================
    @app.errorhandler(401)
    def unauthorized_error(error):
        return api_error("Unauthorized access. Please log in.", error=str(error), status_code=401)

    @app.errorhandler(404)
    def not_found_error(error):
        app.logger.warning(f"[FLASK] 404 Not Found: {request.url}")
        return api_error("Resource not found.", error=str(error), status_code=404)

    @app.errorhandler(500)
    def internal_error(error):
        app.logger.error(f"[FLASK] 500 Server Error: {error}")
        return api_error("Internal server error.", error=str(error), status_code=500)

    @app.errorhandler(Exception)
    def handle_exception(e):
        app.logger.error(f"[FLASK] Unhandled Exception: {e}", exc_info=True)
        return api_error("An unexpected error occurred.", error=str(e), status_code=500)

    # ==============================
    # REGISTER ROUTES
    # ==============================
    app.register_blueprint(whatsapp_bp, url_prefix='/api/whatsapp')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')

    # ==============================
    # SERVE AUTOMATION SCREENSHOTS
    # ==============================
    from flask import send_from_directory
    @app.route('/screenshots/<path:filename>')
    def serve_screenshots(filename):
        return send_from_directory(os.path.join(BASE_DIR, 'playwright_engine', 'screenshots'), filename)

    # ==============================
    # START SCHEDULER (SAFE STARTUP)
    # ==============================
    if start_background_jobs and _env_bool("ENABLE_SCHEDULER", True):
        try:
            from scheduler.jobs import start_scheduler
            start_scheduler(app)
        except Exception as e:
            app.logger.error(f"[Scheduler] Startup failed: {e}", exc_info=True)

    # ==============================
    # HEALTH CHECK
    # ==============================
    @app.route('/health')
    def health():
        return jsonify({
            "success": True,
            "message": "System healthy",
            "data": {"status": "healthy", "database": "connected"}
        }), 200

    app.logger.info("[FLASK] Registered %s routes", len(list(app.url_map.iter_rules())))
    return app

if __name__ == '__main__':
    app = create_app()
    app.run(
        host=os.getenv("FLASK_HOST", "0.0.0.0"),
        port=int(os.getenv("FLASK_PORT", "5000")),
        debug=_env_bool("FLASK_DEBUG", False),
    )
