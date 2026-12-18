from flask import Flask, send_from_directory
from flask_cors import CORS
from .extensions import db, bcrypt, jwt
from .config import Config
import os
import logging

logging.basicConfig(level=logging.INFO, format='%(asctime)s [%(levelname)s] %(name)s: %(message)s')

def create_app():
    app = Flask(__name__, static_folder='../../frontend', static_url_path='')
    app.config.from_object(Config)
    
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    upload_dir = os.path.join(base_dir, 'uploads')
    os.makedirs(upload_dir, exist_ok=True)
    
    db.init_app(app)
    bcrypt.init_app(app)
    jwt.init_app(app)
    CORS(app, origins=['http://localhost:5500', 'http://127.0.0.1:5500', 'http://localhost:5000', 'http://127.0.0.1:5000'])
    
    from .api.auth import auth_bp
    from .api.complaints import complaints_bp
    from .api.admin import admin_bp
    from .api.dashboard import dashboard_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(complaints_bp, url_prefix='/api/complaints')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(dashboard_bp, url_prefix='/api/dashboard')
    
    @app.route('/')
    def serve_index():
        return send_from_directory('../../frontend', 'index.html')
    
    @app.route('/api/uploads/<filename>')
    def serve_upload(filename):
        target_upload_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'uploads')
        return send_from_directory(target_upload_dir, filename)
    
    @app.route('/<path:path>')
    def serve_frontend(path):
        frontend_path = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../frontend'))
        if os.path.exists(os.path.join(frontend_path, path)):
            return send_from_directory(frontend_path, path)
        return send_from_directory(frontend_path, 'index.html')
    
    with app.app_context():
        db.create_all()
        from .models import Admin, User
        admin = Admin.query.filter_by(email='admin@smartcommunity.com').first()
        if not admin:
            admin = Admin(
                email='admin@smartcommunity.com',
                full_name='Super Administrator',
                role='super_admin'
            )
            admin.set_password('admin123')
            db.session.add(admin)
            db.session.commit()
            print("Default admin created: admin@smartcommunity.com / admin123")
    
    return app