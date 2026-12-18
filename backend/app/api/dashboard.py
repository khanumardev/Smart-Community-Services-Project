from flask import jsonify
from ..models import Complaint
from ..utils.helpers import admin_required
from . import dashboard_bp

@dashboard_bp.route('/recent', methods=['GET'])
def get_recent_complaints():
    
    complaints = Complaint.query.order_by(Complaint.created_at.desc()).limit(5).all()
    return jsonify({
        'recent_complaints': [{
            'id': c.complaint_id,
            'title': c.title,
            'location': c.location,
            'status': c.status,
            'user_name': c.user.full_name if c.user else None,
            'created_at': c.created_at.isoformat() if c.created_at else None
        } for c in complaints]
    }), 200

@dashboard_bp.route('/stats', methods=['GET'])
def get_public_stats():
   
    total = Complaint.query.count()
    resolved = Complaint.query.filter_by(status='Resolved').count()
    active_users = Complaint.query.distinct(Complaint.user_id).count()
    
    return jsonify({
        'total_reports': total,
        'resolved_reports': resolved,
        'active_citizens': active_users,
        'resolution_rate': round((resolved / total * 100) if total > 0 else 0, 1)
    }), 200