import sys
from sqlalchemy.orm import Session
from app.core.database import SessionLocal, engine, Base
from app.core.security import get_password_hash
from app.db.models import Designation, Department, SystemConfiguration, User, DepartmentHead, HeuristicRule

def seed_data():
    print("Initialising database tables...")
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # 1. Clean up and Seed Designations
        designation_names = ["System admin", "Organisation admin"]
        print("Cleaning up additional designations...")
        db.query(Designation).filter(~Designation.name.in_(designation_names)).delete(synchronize_session=False)
        db.flush()

        print("Seeding default designations...")
        designations = {}
        for name in designation_names:
            exists = db.query(Designation).filter(Designation.name == name).first()
            if not exists:
                designation = Designation(name=name, is_active=True)
                db.add(designation)
                db.flush()
                designations[name] = designation
            else:
                designations[name] = exists
                
        # 2. Clean up and Seed Departments
        department_names = ["Administration"]
        print("Cleaning up additional departments...")
        db.query(Department).filter(~Department.name.in_(department_names)).delete(synchronize_session=False)
        db.flush()

        print("Seeding default departments...")
        departments = {}
        for name in department_names:
            exists = db.query(Department).filter(Department.name == name).first()
            if not exists:
                department = Department(name=name, is_active=True)
                db.add(department)
                db.flush()
                departments[name] = department
            else:
                departments[name] = exists
                
        # 3. Seed configurations
        print("Seeding default system configurations...")
        configs = [
            {"key": "max_file_size_mb", "value": "100", "description": "Maximum allowed document upload size in megabytes"},
            {"key": "min_approvers", "value": "2", "description": "Minimum number of approvers required for a document"},
            {"key": "max_approvers", "value": "5", "description": "Maximum number of approvers allowed for a document"},
            {"key": "approval_reminder_days", "value": "14", "description": "Days before an approval reminder notification is sent"},
            {"key": "approval_escalation_days", "value": "21", "description": "Days before a pending approval escalates to a manager"}
        ]
        for cfg in configs:
            exists = db.query(SystemConfiguration).filter(SystemConfiguration.key == cfg["key"]).first()
            if not exists:
                db.add(SystemConfiguration(key=cfg["key"], value=cfg["value"], description=cfg["description"]))

        # 3.5. Seed Default Heuristic Rules
        print("Seeding default security heuristic rules...")
        heuristic_rules = [
            {"rule_type": "KEYWORD", "pattern": "TEST_ATTACK_STRING"},
            {"rule_type": "REGEX", "pattern": "(?i)(?:union\\s+select|select\\s+.*\\s+from|insert\\s+into|delete\\s+from|drop\\s+table)"},
            {"rule_type": "REGEX", "pattern": "(?i)(?:<script|javascript:|onload=|<iframe|onerror=)"},
            {"rule_type": "REGEX", "pattern": "(?i)(?:system\\(|exec\\(|eval\\(|passthru\\(|shell_exec\\(|popen\\()"},
            {"rule_type": "REGEX", "pattern": "(?i)(?:base64_decode|base64\\.b64decode|atob\\()"}
        ]
        for rule in heuristic_rules:
            exists = db.query(HeuristicRule).filter(
                HeuristicRule.rule_type == rule["rule_type"],
                HeuristicRule.pattern == rule["pattern"]
            ).first()
            if not exists:
                db.add(HeuristicRule(rule_type=rule["rule_type"], pattern=rule["pattern"], status="ACTIVE"))
                
        # 4. Seed Bootstrapped Super Admin
        print("Seeding bootstrapped Super Admin...")
        super_email = "superadmin@vardhman.com"
        exists = db.query(User).filter(User.email == super_email).first()
        if not exists:
            pass_hash = get_password_hash("SuperAdminSecure2026!")
            super_admin = User(
                first_name="Super",
                last_name="Admin",
                email=super_email,
                password_hash=pass_hash,
                role="SUPER_ADMIN",
                reporting_manager_id=None,  # Handled below after obtaining its primary key id
                department_id=departments["Administration"].id,
                designation_id=designations["System admin"].id,
                is_active=True
            )
            db.add(super_admin)
            db.flush()
            
            # Point reporting manager to itself
            super_admin.reporting_manager_id = super_admin.id
            db.flush()
            
            # Assign Super Admin as MAIN department head for Administration (happens AFTER self-reporting assignment)
            dept_head = DepartmentHead(
                department_id=departments["Administration"].id,
                user_id=super_admin.id,
                type="MAIN",
                is_active=True
            )
            db.add(dept_head)
            
            print("Super Admin created successfully!")
            print(f"  Email: {super_email}")
            print("  Password: SuperAdminSecure2026! (Update immediately upon login)")
        else:
            print("Super Admin already exists. Aligning designation, department, and reporting manager...")
            exists.designation_id = designations["System admin"].id
            exists.department_id = departments["Administration"].id
            exists.reporting_manager_id = exists.id
            db.flush()
            
            # Ensure the DepartmentHead record exists
            head_exists = db.query(DepartmentHead).filter(
                DepartmentHead.department_id == departments["Administration"].id,
                DepartmentHead.type == "MAIN"
            ).first()
            if not head_exists:
                dept_head = DepartmentHead(
                    department_id=departments["Administration"].id,
                    user_id=exists.id,
                    type="MAIN",
                    is_active=True
                )
                db.add(dept_head)
            else:
                head_exists.user_id = exists.id
                head_exists.is_active = True
            db.flush()
            
        db.commit()
        print("Seeding completed successfully!")
        
    except Exception as e:
        db.rollback()
        print(f"ERROR during seeding: {str(e)}")
        sys.exit(1)
    finally:
        db.close()

if __name__ == "__main__":
    seed_data()
