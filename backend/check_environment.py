import sys
import os

def run_environment_checks():
    print("=" * 60)
    print(" SMART COMMUNITY SERVICE - ENVIRONMENT DIAGNOSTIC CHECK")
    print("=" * 60)
    
    passed_checks = 0
    failed_checks = 0

    print("\n[1] Python Version Check")
    py_ver = sys.version_info
    print(f"    Current Python version: {py_ver.major}.{py_ver.minor}.{py_ver.micro}")
    if py_ver.major >= 3 and py_ver.minor >= 8:
        print("    [PASS] Python version is compatible (>= 3.8)")
        passed_checks += 1
    else:
        print("    [FAIL] Python version should be 3.8 or higher")
        failed_checks += 1

    print("\n[2] Required Python Packages Check")
    required_packages = [
        ("Flask", "flask"),
        ("Flask-SQLAlchemy", "flask_sqlalchemy"),
        ("Flask-CORS", "flask_cors"),
        ("Flask-Bcrypt", "flask_bcrypt"),
        ("Flask-JWT-Extended", "flask_jwt_extended"),
        ("Pillow (Image handling)", "PIL"),
        ("python-dotenv", "dotenv"),
        ("PyJWT", "jwt")
    ]
    
    for name, module in required_packages:
        try:
            __import__(module)
            print(f"    [PASS] {name} is installed")
            passed_checks += 1
        except ImportError:
            print(f"    [FAIL] {name} is MISSING! Install with: pip install {name}")
            failed_checks += 1

    print("\n[3] Environment Variables & .env Check")
    base_dir = os.path.dirname(os.path.abspath(__file__))
    env_path = os.path.join(base_dir, '.env')
    
    if os.path.exists(env_path):
        print(f"    [PASS] .env file found at: {env_path}")
        passed_checks += 1
    else:
        print(f"    [FAIL] .env file missing at: {env_path}")
        failed_checks += 1

    try:
        from dotenv import load_dotenv
        load_dotenv(env_path)
    except Exception as e:
        print(f"    [FAIL] Could not load dotenv: {str(e)}")
        failed_checks += 1

    secret_key = os.environ.get('SECRET_KEY')
    jwt_secret = os.environ.get('JWT_SECRET_KEY')
    
    if secret_key:
        print("    [PASS] SECRET_KEY is set")
        passed_checks += 1
    else:
        print("    [WARN] SECRET_KEY is using default fallback")
        
    if jwt_secret:
        print("    [PASS] JWT_SECRET_KEY is set")
        passed_checks += 1
    else:
        print("    [WARN] JWT_SECRET_KEY is using default fallback")

    print("\n[4] Uploads Folder & Permissions Check")
    uploads_dir = os.path.join(base_dir, 'uploads')
    print(f"    Target uploads path: {uploads_dir}")
    
    try:
        os.makedirs(uploads_dir, exist_ok=True)
        print("    [PASS] Uploads folder exists or was successfully created")
        passed_checks += 1
    except Exception as e:
        print(f"    [FAIL] Failed to create uploads folder: {str(e)}")
        failed_checks += 1

    test_file = os.path.join(uploads_dir, '.write_test')
    try:
        with open(test_file, 'w') as f:
            f.write('write test')
        os.remove(test_file)
        print("    [PASS] Uploads folder has write permissions")
        passed_checks += 1
    except Exception as e:
        print(f"    [FAIL] Uploads folder is NOT writable: {str(e)}")
        failed_checks += 1

    print("\n[5] Database & Tables Check")
    try:
        sys.path.insert(0, base_dir)
        from app import create_app
        from app.extensions import db
        from sqlalchemy import inspect
        
        app = create_app()
        with app.app_context():
            inspector = inspect(db.engine)
            tables = inspector.get_table_names()
            print(f"    Found database tables: {', '.join(tables) if tables else 'None'}")
            
            required_tables = ['users', 'admins', 'staff', 'complaints']
            for tbl in required_tables:
                if tbl in tables:
                    print(f"    [PASS] Table '{tbl}' exists")
                    passed_checks += 1
                else:
                    print(f"    [FAIL] Table '{tbl}' is MISSING!")
                    failed_checks += 1

            if 'complaints' in tables:
                columns = [c['name'] for c in inspector.get_columns('complaints')]
                if 'image_path' in columns:
                    print("    [PASS] 'complaints' table has 'image_path' column")
                    passed_checks += 1
                else:
                    print("    [FAIL] 'complaints' table is missing 'image_path' column!")
                    failed_checks += 1
    except Exception as e:
        print(f"    [FAIL] Database connection or context check failed: {str(e)}")
        failed_checks += 1

    print("\n" + "=" * 60)
    print(f" DIAGNOSTIC SUMMARY: {passed_checks} PASSED | {failed_checks} FAILED")
    print("=" * 60)
    
    if failed_checks == 0:
        print("\nSUCCESS: Your environment is fully configured and ready!")
    else:
        print(f"\nWARNING: Found {failed_checks} issues that may cause errors during runtime.")

if __name__ == '__main__':
    run_environment_checks()
