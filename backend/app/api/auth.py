from flask import request, jsonify
from flask_jwt_extended import create_access_token
from ..extensions import db
from ..models import User, Admin
from ..utils.helpers import citizen_required
from . import auth_bp

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'User already exists'}), 400
    
    user = User(
        full_name=data['full_name'],
        email=data['email'],
        phone=data.get('phone', '')
    )
    user.set_password(data['password'])
    
    db.session.add(user)
    db.session.commit()
    
    return jsonify({
        'message': 'User registered successfully',
        'user': user.to_dict()
    }), 201

@auth_bp.route('/citizen-login', methods=['POST'])
def citizen_login():
    data = request.get_json()
    user = User.query.filter_by(email=data['email']).first()
    
    if not user or not user.check_password(data['password']):
        return jsonify({'error': 'Invalid credentials'}), 401
    
    access_token = create_access_token(identity=str(user.id))
    
    return jsonify({
        'message': 'Login successful',
        'access_token': access_token,
        'user': user.to_dict()
    }), 200

@auth_bp.route('/admin-login', methods=['POST'])
def admin_login():
    data = request.get_json()
    admin = Admin.query.filter_by(email=data['email']).first()
    
    if not admin or not admin.check_password(data['password']):
        return jsonify({'error': 'Invalid admin credentials'}), 401
    
    access_token = create_access_token(identity=str(admin.id))
    
    return jsonify({
        'message': 'Admin login successful',
        'access_token': access_token,
        'admin': admin.to_dict()
    }), 200

@auth_bp.route('/me', methods=['GET'])
@citizen_required()
def get_current_user(user):
    return jsonify({'user': user.to_dict()}), 200