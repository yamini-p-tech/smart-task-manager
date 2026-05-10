from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_login import LoginManager
from flask_socketio import SocketIO
from flask_bcrypt import Bcrypt
import os

db = SQLAlchemy()
login_manager = LoginManager()
socketio = SocketIO()
bcrypt = Bcrypt()


def create_app():
    app = Flask(__name__, template_folder="../templates", static_folder="../static")

    app.config["SECRET_KEY"] = os.environ.get("SECRET_KEY", "dev-secret-key-change-in-production")
    app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get(
        "DATABASE_URL",
        "postgresql://postgres:admin123@localhost:5432/smart_task_manager"
    )
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False

    db.init_app(app)
    bcrypt.init_app(app)
    login_manager.init_app(app)
    socketio.init_app(app, cors_allowed_origins="*")

    login_manager.login_view = "auth.login"
    login_manager.login_message_category = "info"

    from app.routes.auth import auth
    from app.routes.tasks import tasks
    from app.routes.analytics import analytics

    app.register_blueprint(auth, url_prefix="/auth")
    app.register_blueprint(tasks, url_prefix="/api/tasks")
    app.register_blueprint(analytics, url_prefix="/api/analytics")

    from app.routes.main import main
    app.register_blueprint(main)

    with app.app_context():
        db.create_all()

    return app
