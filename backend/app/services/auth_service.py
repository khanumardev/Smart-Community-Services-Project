from ..models import User, Admin
from ..extensions import db

class AuthService:
    @staticmethod
    def register_user(full_name, email, phone, password):
        if User.query.filter_by(email=email).first():
            return None, "User already exists"
        
        user = User(full_name=full_name, email=email, phone=phone)
        user.set_password(password)
        db.session.add(user)
        db.session.commit()
        return user, None
    
    @staticmethod
    def authenticate_citizen(email, password):
        user = User.query.filter_by(email=email).first()
        if user and user.check_password(password):
            return user
        return None
    
    @staticmethod
    def authenticate_admin(email, password):
        admin = Admin.query.filter_by(email=email).first()
        if admin and admin.check_password(password):
            return admin
        return None