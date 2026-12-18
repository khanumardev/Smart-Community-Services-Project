from flask import request, jsonify
from ..extensions import db
from ..models import Complaint
from ..utils.helpers import citizen_required, validate_complaint_data
from . import complaints_bp
import os
import logging
import traceback
from werkzeug.utils import secure_filename
from datetime import datetime

logger = logging.getLogger(__name__)

UPLOAD_FOLDER = 'uploads'
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@complaints_bp.route('/', methods=['GET'])
@citizen_required()
def get_user_complaints(user):
    try:
        complaints = Complaint.query.filter_by(user_id=user.id).order_by(Complaint.created_at.desc()).all()
        return jsonify({
            'complaints': [c.to_dict() for c in complaints]
        }), 200
    except Exception as e:
        logger.error(f"Error fetching complaints: {str(e)}\n{traceback.format_exc()}")
        return jsonify({'error': f'Failed to fetch complaints: {str(e)}'}), 500

@complaints_bp.route('/', methods=['POST'])
@citizen_required()
def create_complaint(user):
    try:
        title = request.form.get('title')
        description = request.form.get('description')
        location = request.form.get('location')
        category = request.form.get('category')
        
        logger.info(f"Received complaint submission from user {user.id} ({user.email})")
        logger.info(f"Form data - title: '{title}', location: '{location}', category: '{category}'")
        
        if not all([title, description, location, category]):
            logger.warning("Missing required fields in complaint report submission")
            return jsonify({'error': 'All fields are required'}), 400
        
        image_path = None
        if 'image' in request.files:
            file = request.files['image']
            logger.info(f"Uploaded file name: '{file.filename}', content_type: '{file.content_type}'")
            if file and allowed_file(file.filename):
                filename = secure_filename(f"{datetime.now().strftime('%Y%m%d_%H%M%S')}_{file.filename}")
                base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
                upload_dir = os.path.join(base_dir, 'uploads')
                logger.info(f"Saving uploaded file to directory: {upload_dir}")
                os.makedirs(upload_dir, exist_ok=True)
                save_path = os.path.join(upload_dir, filename)
                file.save(save_path)
                logger.info(f"File successfully saved to: {save_path}")
                image_path = filename
            else:
                logger.warning(f"Invalid image format for file: '{file.filename}'")
                return jsonify({'error': 'Invalid image format. Please upload JPG, PNG or GIF'}), 400
        else:
            logger.warning("No image file attached in request files")
            return jsonify({'error': 'Image is required'}), 400
        
        complaint = Complaint(
            title=title,
            description=description,
            location=location,
            category=category,
            user_id=user.id,
            image_path=image_path
        )
        complaint.complaint_id = complaint.generate_complaint_id()
        
        db.session.add(complaint)
        db.session.commit()
        
        logger.info(f"Complaint successfully created with ID: {complaint.complaint_id}")
        
        return jsonify({
            'message': 'Complaint submitted successfully',
            'complaint': complaint.to_dict()
        }), 201
    except Exception as e:
        db.session.rollback()
        error_tb = traceback.format_exc()
        logger.error(f"Unhandled exception during complaint creation: {str(e)}\n{error_tb}")
        print(f"Exception creating complaint: {str(e)}\n{error_tb}")
        return jsonify({'error': f'Server error: {str(e)}'}), 500

@complaints_bp.route('/<complaint_id>', methods=['GET'])
@citizen_required()
def get_complaint(user, complaint_id):
    try:
        complaint = Complaint.query.filter_by(complaint_id=complaint_id, user_id=user.id).first()
        if not complaint:
            return jsonify({'error': 'Complaint not found'}), 404
        
        return jsonify({'complaint': complaint.to_dict()}), 200
    except Exception as e:
        logger.error(f"Error fetching complaint {complaint_id}: {str(e)}\n{traceback.format_exc()}")
        return jsonify({'error': f'Failed to fetch complaint: {str(e)}'}), 500

@complaints_bp.route('/track/<string:complaint_id>', methods=['GET'])
def track_complaint(complaint_id):
    try:
        logger.info(f"Tracking complaint ID: {complaint_id}")
        
        if not complaint_id:
            return jsonify({'error': 'Complaint ID is required'}), 400
        
        complaint = Complaint.query.filter_by(complaint_id=complaint_id).first()
        
        if not complaint:
            logger.warning(f"Complaint not found for tracking: {complaint_id}")
            return jsonify({'error': 'Complaint not found'}), 404
        
        return jsonify({
            'complaint': {
                'id': complaint.complaint_id,
                'title': complaint.title,
                'description': complaint.description,
                'location': complaint.location,
                'category': complaint.category,
                'status': complaint.status,
                'image_path': complaint.image_path,
                'created_at': complaint.created_at.isoformat() if complaint.created_at else None
            }
        }), 200
    except Exception as e:
        logger.error(f"Error tracking complaint {complaint_id}: {str(e)}\n{traceback.format_exc()}")
        return jsonify({'error': f'Failed to track complaint: {str(e)}'}), 500