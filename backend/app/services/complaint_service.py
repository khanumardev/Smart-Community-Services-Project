from ..models import Complaint
from ..extensions import db

class ComplaintService:
    @staticmethod
    def create_complaint(user_id, title, description, location, category):
        complaint = Complaint(
            title=title,
            description=description,
            location=location,
            category=category,
            user_id=user_id
        )
        complaint.complaint_id = complaint.generate_complaint_id()
        db.session.add(complaint)
        db.session.commit()
        return complaint
    
    @staticmethod
    def get_user_complaints(user_id):
        return Complaint.query.filter_by(user_id=user_id).order_by(Complaint.created_at.desc()).all()
    
    @staticmethod
    def get_complaint_by_id(complaint_id):
        return Complaint.query.filter_by(complaint_id=complaint_id).first()
    
    @staticmethod
    def update_status(complaint_id, status):
        complaint = Complaint.query.filter_by(complaint_id=complaint_id).first()
        if complaint:
            complaint.status = status
            db.session.commit()
            return complaint
        return None
    
    @staticmethod
    def assign_staff(complaint_id, staff_data):
        complaint = Complaint.query.filter_by(complaint_id=complaint_id).first()
        if complaint:
            complaint.assigned_department = staff_data.get('department')
            complaint.assigned_staff_name = staff_data.get('staff_name')
            complaint.assigned_staff_position = staff_data.get('staff_position')
            complaint.assigned_staff_phone = staff_data.get('staff_phone')
            complaint.status = 'In-Progress'
            db.session.commit()
            return complaint
        return None