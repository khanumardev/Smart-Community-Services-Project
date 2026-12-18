from functools import wraps
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from flask import jsonify
from ..models import User, Admin

def citizen_required():
    def wrapper(fn):
        @wraps(fn)
        def decorator(*args, **kwargs):
            verify_jwt_in_request()
            user_id = get_jwt_identity()
            user = User.query.get(int(user_id))
            if not user:
                return jsonify({'error': 'User not found'}), 404
            return fn(user, *args, **kwargs)
        return decorator
    return wrapper

def admin_required():
    def wrapper(fn):
        @wraps(fn)
        def decorator(*args, **kwargs):
            verify_jwt_in_request()
            admin_id = get_jwt_identity()
            admin = Admin.query.get(int(admin_id))
            if not admin:
                return jsonify({'error': 'Admin not found'}), 404
            return fn(admin, *args, **kwargs)
        return decorator
    return wrapper

def validate_complaint_data(data):
    required_fields = ['title', 'description', 'location', 'category']
    for field in required_fields:
        if not data.get(field):
            return False, f"{field} is required"
    return True, None