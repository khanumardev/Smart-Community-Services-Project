from flask import request, jsonify
from ..extensions import db
from ..models import Complaint, User, Staff
from ..utils.helpers import admin_required
from . import admin_bp
from datetime import datetime
from sqlalchemy import func

@admin_bp.route('/complaints', methods=['GET'])
@admin_required()
def get_all_complaints(admin):
    category = request.args.get('category', 'all')
    status = request.args.get('status', 'all')
    search = request.args.get('search', '')
    
    query = Complaint.query
    
    if category != 'all':
        query = query.filter_by(category=category)
    if status != 'all':
        query = query.filter_by(status=status)
    if search:
        query = query.filter(Complaint.location.contains(search))
    
    complaints = query.order_by(Complaint.created_at.desc()).all()
    
    return jsonify({
        'complaints': [c.to_dict() for c in complaints]
    }), 200

@admin_bp.route('/complaints/<string:complaint_id>/status', methods=['PUT'])
@admin_required()
def update_complaint_status(admin, complaint_id):
    data = request.get_json()
    complaint = Complaint.query.filter_by(complaint_id=complaint_id).first()
    
    if not complaint:
        return jsonify({'error': 'Complaint not found'}), 404
    
    complaint.status = data.get('status', complaint.status)
    complaint.updated_at = datetime.utcnow()
    
    db.session.commit()
    
    return jsonify({
        'message': 'Status updated successfully',
        'complaint': complaint.to_dict()
    }), 200

@admin_bp.route('/complaints/<string:complaint_id>/assign', methods=['POST'])
@admin_required()
def assign_staff(admin, complaint_id):
    data = request.get_json()
    complaint = Complaint.query.filter_by(complaint_id=complaint_id).first()
    
    if not complaint:
        return jsonify({'error': 'Complaint not found'}), 404
    
    complaint.assigned_department = data.get('department')
    complaint.assigned_staff_name = data.get('staff_name')
    complaint.assigned_staff_position = data.get('staff_position')
    complaint.assigned_staff_phone = data.get('staff_phone')
    complaint.assigned_date = datetime.utcnow()
    
    if data.get('completion_date'):
        try:
            complaint.expected_completion = datetime.strptime(data['completion_date'], '%Y-%m-%d').date()
        except:
            pass
    
    complaint.assignment_notes = data.get('notes', '')
    
    if complaint.status == 'Pending':
        complaint.status = 'In-Progress'
    
    complaint.updated_at = datetime.utcnow()
    
    db.session.commit()
    
    return jsonify({
        'message': 'Staff assigned successfully',
        'complaint': complaint.to_dict()
    }), 200

@admin_bp.route('/staff', methods=['GET'])
@admin_required()
def get_all_staff(admin):
    department = request.args.get('department', None)
    query = Staff.query.filter_by(is_active=True)
    
    if department:
        query = query.filter_by(department=department)
    
    staff_list = query.order_by(Staff.department, Staff.name).all()
    
    return jsonify({
        'staff': [s.to_dict() for s in staff_list]
    }), 200

@admin_bp.route('/staff', methods=['POST'])
@admin_required()
def create_staff(admin):
    data = request.get_json()
    
    if not data.get('name') or not data.get('department') or not data.get('position'):
        return jsonify({'error': 'Name, department and position are required'}), 400
    
    staff = Staff(
        name=data['name'],
        department=data['department'],
        position=data['position'],
        phone=data.get('phone', ''),
        email=data.get('email', '')
    )
    
    db.session.add(staff)
    db.session.commit()
    
    return jsonify({
        'message': 'Staff created successfully',
        'staff': staff.to_dict()
    }), 201

@admin_bp.route('/staff/<int:staff_id>', methods=['PUT'])
@admin_required()
def update_staff(admin, staff_id):
    data = request.get_json()
    staff = Staff.query.get(staff_id)
    
    if not staff:
        return jsonify({'error': 'Staff not found'}), 404
    
    if 'name' in data:
        staff.name = data['name']
    if 'department' in data:
        staff.department = data['department']
    if 'position' in data:
        staff.position = data['position']
    if 'phone' in data:
        staff.phone = data['phone']
    if 'email' in data:
        staff.email = data['email']
    
    staff.updated_at = datetime.utcnow()
    db.session.commit()
    
    return jsonify({
        'message': 'Staff updated successfully',
        'staff': staff.to_dict()
    }), 200

@admin_bp.route('/staff/<int:staff_id>', methods=['DELETE'])
@admin_required()
def delete_staff(admin, staff_id):
    staff = Staff.query.get(staff_id)
    
    if not staff:
        return jsonify({'error': 'Staff not found'}), 404
    
    staff.is_active = False
    db.session.commit()
    
    return jsonify({'message': 'Staff deleted successfully'}), 200

@admin_bp.route('/stats', methods=['GET'])
@admin_required()
def get_admin_stats(admin):
    total = Complaint.query.count()
    pending = Complaint.query.filter_by(status='Pending').count()
    in_progress = Complaint.query.filter_by(status='In-Progress').count()
    resolved = Complaint.query.filter_by(status='Resolved').count()
    
    active_citizens = db.session.query(Complaint.user_id).distinct().count()
    
    categories = ['Garbage', 'Streetlight', 'Water Leakage', 'Road Damage', 'Other']
    category_stats = {}
    for cat in categories:
        category_stats[cat] = Complaint.query.filter_by(category=cat).count()
    
    monthly_trends = db.session.query(
        func.strftime('%Y-%m', Complaint.created_at).label('month'),
        func.count(Complaint.id).label('count')
    ).group_by('month').order_by('month').limit(6).all()
    
    return jsonify({
        'total': total,
        'pending': pending,
        'in_progress': in_progress,
        'resolved': resolved,
        'active_citizens': active_citizens,
        'category_distribution': category_stats,
        'monthly_trends': [{'month': m[0], 'count': m[1]} for m in monthly_trends]
    }), 200