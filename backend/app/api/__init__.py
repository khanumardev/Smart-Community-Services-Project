from flask import Blueprint

auth_bp = Blueprint('auth', __name__)
complaints_bp = Blueprint('complaints', __name__)
admin_bp = Blueprint('admin', __name__)
dashboard_bp = Blueprint('dashboard', __name__)



from . import auth, complaints, admin, dashboard