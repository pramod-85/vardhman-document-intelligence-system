from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from datetime import datetime
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_password_hash
from app.db.models import User, AuditLog, SystemConfiguration, Designation, Department, DepartmentHead, Team, TeamLead, TeamMember, HeuristicRule
from app.api.dependencies import get_current_super_admin, get_current_admin
from app.core.validation import validate_department_head_assignment, validate_team_lead_assignment

router = APIRouter(prefix="/api/admin", tags=["Administration"])

class HeuristicRuleResponse(BaseModel):
    id: int
    rule_type: str
    pattern: str
    status: str
    created_at: datetime

    class Config:
        from_attributes = True

class HeuristicRuleCreate(BaseModel):
    rule_type: str  # REGEX, KEYWORD, BASE64
    pattern: str

class HeuristicRuleUpdate(BaseModel):
    pattern: str | None = None
    status: str | None = None  # ACTIVE, PENDING_REVIEW

class ConfigurationResponse(BaseModel):
    key: str
    value: str
    description: str | None

    class Config:
        from_attributes = True

class ConfigurationUpdate(BaseModel):
    value: str

class AdminCreate(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    password: str
    role: str  # SYSTEM_ADMIN or ORG_ADMIN
    department_id: int | None = None
    designation_id: int | None = None
    reporting_manager_id: int | None = None

class AdminUpdate(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    role: str | None = None  # SYSTEM_ADMIN or ORG_ADMIN
    is_active: bool | None = None
    department_id: int | None = None
    designation_id: int | None = None
    reporting_manager_id: int | None = None
    password: str | None = None

class AdminResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str
    role: str
    is_active: bool
    reporting_manager_id: int | None = None
    department_id: int | None = None
    designation_id: int | None = None

    class Config:
        from_attributes = True


class DepartmentHeadCreate(BaseModel):
    user_id: int
    type: str  # MAIN, DEPUTY

class DepartmentHeadSwitch(BaseModel):
    user_id: int

class DepartmentHeadResponse(BaseModel):
    id: int
    department_id: int
    user_id: int
    type: str
    is_active: bool

    class Config:
        from_attributes = True

class TeamCreate(BaseModel):
    name: str
    department_id: int

class TeamUpdate(BaseModel):
    name: str | None = None
    department_id: int | None = None
    is_active: bool | None = None

class TeamResponse(BaseModel):
    id: int
    name: str
    department_id: int
    is_active: bool

    class Config:
        from_attributes = True

class TeamLeadCreate(BaseModel):
    user_id: int
    type: str  # MAIN, DEPUTY

class TeamLeadSwitch(BaseModel):
    user_id: int

class TeamLeadResponse(BaseModel):
    id: int
    team_id: int
    user_id: int
    type: str
    is_active: bool

    class Config:
        from_attributes = True

class TeamMemberCreate(BaseModel):
    user_id: int

class TeamMemberResponse(BaseModel):
    id: int
    team_id: int
    user_id: int
    is_active: bool

    class Config:
        from_attributes = True


@router.post("/create-admin", response_model=AdminResponse, status_code=status.HTTP_201_CREATED)
def create_admin(
    request: AdminCreate,
    db: Session = Depends(get_db),
    super_admin: User = Depends(get_current_super_admin)
):
    """Create a new System Admin or Org Admin account. Restricted to Super Admin."""
    if request.role not in ["SYSTEM_ADMIN", "ORG_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid role. Must be 'SYSTEM_ADMIN' or 'ORG_ADMIN'."
        )
        
    exists = db.query(User).filter(User.email == request.email).first()
    if exists:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists."
        )
        
    pass_hash = get_password_hash(request.password)
    new_admin = User(
        first_name=request.first_name,
        last_name=request.last_name,
        email=request.email,
        password_hash=pass_hash,
        role=request.role,
        reporting_manager_id=request.reporting_manager_id if request.reporting_manager_id is not None else super_admin.id,
        department_id=request.department_id,
        designation_id=request.designation_id,
        is_active=True
    )
    db.add(new_admin)
    db.flush()
    
    # Write audit trail event
    audit = AuditLog(
        table_name="user",
        table_row_id=new_admin.id,
        action="CREATE",
        user_id=super_admin.id,
        description=f"Created administrative account {request.email} with role {request.role}."
    )
    db.add(audit)
    db.commit()
    db.refresh(new_admin)
    
    return new_admin


@router.get("/admins", response_model=List[AdminResponse])
def list_admins(
    db: Session = Depends(get_db),
    super_admin: User = Depends(get_current_super_admin)
):
    """List all administrative accounts (SYSTEM_ADMIN and ORG_ADMIN). Restricted to Super Admin."""
    admins = db.query(User).filter(User.role.in_(["SYSTEM_ADMIN", "ORG_ADMIN"])).all()
    return admins


@router.put("/admins/{admin_id}", response_model=AdminResponse)
def update_admin(
    admin_id: int,
    request: AdminUpdate,
    db: Session = Depends(get_db),
    super_admin: User = Depends(get_current_super_admin)
):
    """Update details of an administrative account. Restricted to Super Admin."""
    admin = db.query(User).filter(User.id == admin_id).first()
    if not admin or admin.role not in ["SYSTEM_ADMIN", "ORG_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Administrative account not found."
        )
        
    if request.role:
        if request.role not in ["SYSTEM_ADMIN", "ORG_ADMIN"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid role. Must be 'SYSTEM_ADMIN' or 'ORG_ADMIN'."
            )
        admin.role = request.role
        
    if request.first_name:
        admin.first_name = request.first_name
    if request.last_name:
        admin.last_name = request.last_name
    if request.is_active is not None:
        admin.is_active = request.is_active
    if request.department_id is not None:
        admin.department_id = request.department_id
    if request.designation_id is not None:
        admin.designation_id = request.designation_id
    if request.reporting_manager_id is not None:
        if request.reporting_manager_id == admin_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="An administrator cannot be their own reporting manager."
            )
        admin.reporting_manager_id = request.reporting_manager_id
    if request.password:
        admin.password_hash = get_password_hash(request.password)
        
    # Write audit trail event
    audit = AuditLog(
        table_name="user",
        table_row_id=admin.id,
        action="UPDATE",
        user_id=super_admin.id,
        description=f"Updated details of admin account {admin.email}."
    )
    db.add(audit)
    db.commit()
    db.refresh(admin)
    
    return admin


@router.get("/heuristics", response_model=List[HeuristicRuleResponse])
def get_heuristics(
    db: Session = Depends(get_db),
    super_admin: User = Depends(get_current_super_admin)
):
    """Retrieve all heuristic rules. Restricted to Super Admin."""
    return db.query(HeuristicRule).all()


@router.post("/heuristics", response_model=HeuristicRuleResponse)
def create_heuristic(
    request: HeuristicRuleCreate,
    db: Session = Depends(get_db),
    super_admin: User = Depends(get_current_super_admin)
):
    """Create a new heuristic rule. Restricted to Super Admin."""
    if request.rule_type not in ["REGEX", "KEYWORD", "BASE64"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid rule type. Must be REGEX, KEYWORD, or BASE64."
        )
        
    rule = HeuristicRule(
        rule_type=request.rule_type,
        pattern=request.pattern,
        status="ACTIVE"
    )
    db.add(rule)
    db.commit()
    db.refresh(rule)
    
    # Audit log
    audit = AuditLog(
        table_name="heuristic_rule",
        table_row_id=rule.id,
        action="CREATE",
        user_id=super_admin.id,
        description=f"Created heuristic rule ID {rule.id}."
    )
    db.add(audit)
    db.commit()
    
    return rule


@router.put("/heuristics/{rule_id}", response_model=HeuristicRuleResponse)
def update_heuristic(
    rule_id: int,
    request: HeuristicRuleUpdate,
    db: Session = Depends(get_db),
    super_admin: User = Depends(get_current_super_admin)
):
    """Update or review a heuristic rule. Restricted to Super Admin."""
    rule = db.query(HeuristicRule).filter(HeuristicRule.id == rule_id).first()
    if not rule:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Heuristic rule not found."
        )
        
    if request.pattern is not None:
        rule.pattern = request.pattern
    if request.status is not None:
        if request.status not in ["ACTIVE", "PENDING_REVIEW"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid status. Must be ACTIVE or PENDING_REVIEW."
            )
        rule.status = request.status
        
    db.commit()
    db.refresh(rule)
    
    # Audit log
    audit = AuditLog(
        table_name="heuristic_rule",
        table_row_id=rule.id,
        action="UPDATE",
        user_id=super_admin.id,
        description=f"Updated heuristic rule ID {rule.id}."
    )
    db.add(audit)
    db.commit()
    
    return rule


@router.get("/configurations", response_model=List[ConfigurationResponse])
def get_configurations(
    db: Session = Depends(get_db),
    super_admin: User = Depends(get_current_super_admin)
):
    """Retrieve all dynamic system configuration parameters. Restricted to Super Admin."""
    return db.query(SystemConfiguration).all()


@router.put("/configurations/{key}", response_model=ConfigurationResponse)
def update_configuration(
    key: str,
    request: ConfigurationUpdate,
    db: Session = Depends(get_db),
    super_admin: User = Depends(get_current_super_admin)
):
    """Update a dynamic system configuration parameter. Restricted to Super Admin."""
    config = db.query(SystemConfiguration).filter(SystemConfiguration.key == key).first()
    if not config:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Configuration parameter '{key}' not found."
        )
        
    # Validation checks
    if key == "max_file_size_mb":
        try:
            val = float(request.value)
            if val <= 0.5:
                raise ValueError()
        except ValueError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Max Upload File Size must be greater than 0.5 MB."
            )
    elif key == "min_approvers":
        try:
            val = int(request.value)
            if val < 2 or val > 10:
                raise ValueError("Minimum Approvers Requirement must be between 2 and 10.")
            max_cfg = db.query(SystemConfiguration).filter(SystemConfiguration.key == "max_approvers").first()
            if max_cfg and val >= int(max_cfg.value):
                raise ValueError("Maximum Approvers Allowed must be greater than Minimum Approvers Requirement.")
        except ValueError as e:
            err_msg = str(e)
            if "invalid literal" in err_msg:
                err_msg = "Minimum Approvers Requirement must be between 2 and 10."
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=err_msg
            )
    elif key == "max_approvers":
        try:
            val = int(request.value)
            if val < 2 or val > 10:
                raise ValueError("Maximum Approvers Allowed must be between 2 and 10.")
            min_cfg = db.query(SystemConfiguration).filter(SystemConfiguration.key == "min_approvers").first()
            if min_cfg and val <= int(min_cfg.value):
                raise ValueError("Maximum Approvers Allowed must be greater than Minimum Approvers Requirement.")
        except ValueError as e:
            err_msg = str(e)
            if "invalid literal" in err_msg:
                err_msg = "Maximum Approvers Allowed must be between 2 and 10."
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=err_msg
            )
    elif key == "approval_reminder_days":
        try:
            val = int(request.value)
            if val < 1:
                raise ValueError("Escalation Reminders Threshold must be at least 1 day.")
            esc_cfg = db.query(SystemConfiguration).filter(SystemConfiguration.key == "approval_escalation_days").first()
            if esc_cfg and val >= int(esc_cfg.value):
                raise ValueError("Auto-Escalation Threshold must be greater than Escalation Reminders Threshold.")
        except ValueError as e:
            err_msg = str(e)
            if "invalid literal" in err_msg:
                err_msg = "Escalation Reminders Threshold must be at least 1 day."
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=err_msg
            )
    elif key == "approval_escalation_days":
        try:
            val = int(request.value)
            if val < 1:
                raise ValueError("Auto-Escalation Threshold must be at least 1 day.")
            rem_cfg = db.query(SystemConfiguration).filter(SystemConfiguration.key == "approval_reminder_days").first()
            if rem_cfg and val <= int(rem_cfg.value):
                raise ValueError("Auto-Escalation Threshold must be greater than Escalation Reminders Threshold.")
        except ValueError as e:
            err_msg = str(e)
            if "invalid literal" in err_msg:
                err_msg = "Auto-Escalation Threshold must be at least 1 day."
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=err_msg
            )

    config.value = request.value
    
    # Write audit trail event
    audit = AuditLog(
        table_name="system_configuration",
        table_row_id=config.id,
        action="UPDATE",
        user_id=super_admin.id,
        description=f"Updated system configuration '{key}' to '{request.value}'."
    )
    db.add(audit)
    db.commit()
    db.refresh(config)
    
    return config


class DepartmentResponse(BaseModel):
    id: int
    name: str
    is_active: bool

    class Config:
        from_attributes = True


class DesignationResponse(BaseModel):
    id: int
    name: str
    is_active: bool

    class Config:
        from_attributes = True


@router.get("/departments", response_model=List[DepartmentResponse])
def get_departments(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Retrieve all departments. Accessible by administrative accounts."""
    return db.query(Department).all()


@router.get("/designations", response_model=List[DesignationResponse])
def get_designations(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Retrieve all designations. Accessible by administrative accounts."""
    return db.query(Designation).all()


@router.get("/managers", response_model=List[AdminResponse])
def get_managers(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Retrieve all potential reporting managers (administrators and employees). Accessible by administrative accounts."""
    return db.query(User).filter(
        User.is_active == True
    ).all()


# --- Employee Management Schemas ---

class EmployeeCreate(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    password: str
    department_id: int | None = None
    designation_id: int | None = None
    reporting_manager_id: int | None = None

class EmployeeUpdate(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    department_id: int | None = None
    designation_id: int | None = None
    reporting_manager_id: int | None = None
    is_active: bool | None = None
    password: str | None = None

class EmployeeResponse(BaseModel):
    id: int
    first_name: str
    last_name: str
    email: str
    role: str
    is_active: bool
    reporting_manager_id: int | None = None
    department_id: int | None = None
    designation_id: int | None = None

    class Config:
        from_attributes = True


# --- Employee Management Endpoints ---

@router.get("/employees", response_model=List[EmployeeResponse])
def list_employees(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Retrieve all corporate employees (users with role 'USER')."""
    return db.query(User).filter(User.role == "USER").all()


@router.post("/employees", response_model=EmployeeResponse, status_code=status.HTTP_201_CREATED)
def create_employee(
    request: EmployeeCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Create a new corporate employee. Restricted to administrative accounts."""
    exists = db.query(User).filter(User.email == request.email).first()
    if exists:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="An account with this email already exists."
        )

    pass_hash = get_password_hash(request.password)
    new_employee = User(
        first_name=request.first_name,
        last_name=request.last_name,
        email=request.email,
        password_hash=pass_hash,
        role="USER",
        reporting_manager_id=request.reporting_manager_id if request.reporting_manager_id is not None else current_admin.id,
        department_id=request.department_id,
        designation_id=request.designation_id,
        is_active=True
    )
    db.add(new_employee)
    db.flush()

    # Write audit log trail
    audit = AuditLog(
        table_name="user",
        table_row_id=new_employee.id,
        action="CREATE",
        user_id=current_admin.id,
        description=f"Created employee account {request.email}."
    )
    db.add(audit)
    db.commit()
    db.refresh(new_employee)

    return new_employee


@router.put("/employees/{employee_id}", response_model=EmployeeResponse)
def update_employee(
    employee_id: int,
    request: EmployeeUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Update details of a corporate employee. Restricted to administrative accounts."""
    employee = db.query(User).filter(User.id == employee_id, User.role == "USER").first()
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee account not found."
        )

    if request.first_name:
        employee.first_name = request.first_name
    if request.last_name:
        employee.last_name = request.last_name
    if request.is_active is not None:
        employee.is_active = request.is_active
    if request.department_id is not None:
        employee.department_id = request.department_id
    if request.designation_id is not None:
        employee.designation_id = request.designation_id
    if request.reporting_manager_id is not None:
        employee.reporting_manager_id = request.reporting_manager_id
    if request.password:
        employee.password_hash = get_password_hash(request.password)

    # Write audit log trail
    audit = AuditLog(
        table_name="user",
        table_row_id=employee.id,
        action="UPDATE",
        user_id=current_admin.id,
        description=f"Updated details of employee account {employee.email}."
    )
    db.add(audit)
    db.commit()
    db.refresh(employee)

    return employee


# --- Department and Designation Creation Schemas ---

class DepartmentCreate(BaseModel):
    name: str

class DepartmentUpdate(BaseModel):
    name: str | None = None
    is_active: bool | None = None

class DesignationCreate(BaseModel):
    name: str

class DesignationUpdate(BaseModel):
    name: str | None = None
    is_active: bool | None = None


# --- Department and Designation Endpoints ---

@router.post("/departments", response_model=DepartmentResponse, status_code=status.HTTP_201_CREATED)
def create_department(
    request: DepartmentCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Create a new corporate department. Accessible by administrative accounts."""
    exists = db.query(Department).filter(Department.name == request.name).first()
    if exists:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A department with this name already exists."
        )
    
    new_dept = Department(name=request.name, is_active=True)
    db.add(new_dept)
    db.flush()

    audit = AuditLog(
        table_name="department",
        table_row_id=new_dept.id,
        action="CREATE",
        user_id=current_admin.id,
        description=f"Created department '{request.name}'."
    )
    db.add(audit)
    db.commit()
    db.refresh(new_dept)

    return new_dept


@router.put("/departments/{id}", response_model=DepartmentResponse)
def update_department(
    id: int,
    request: DepartmentUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Update details of a corporate department. Accessible by administrative accounts."""
    dept = db.query(Department).filter(Department.id == id).first()
    if not dept:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found."
        )

    if request.name:
        dept.name = request.name
    if request.is_active is not None:
        dept.is_active = request.is_active

    audit = AuditLog(
        table_name="department",
        table_row_id=dept.id,
        action="UPDATE",
        user_id=current_admin.id,
        description=f"Updated department '{dept.name}' details."
    )
    db.add(audit)
    db.commit()
    db.refresh(dept)

    return dept


@router.post("/designations", response_model=DesignationResponse, status_code=status.HTTP_201_CREATED)
def create_designation(
    request: DesignationCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Create a new corporate designation. Accessible by administrative accounts."""
    exists = db.query(Designation).filter(Designation.name == request.name).first()
    if exists:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A designation with this name already exists."
        )
    
    new_desig = Designation(name=request.name, is_active=True)
    db.add(new_desig)
    db.flush()

    audit = AuditLog(
        table_name="designation",
        table_row_id=new_desig.id,
        action="CREATE",
        user_id=current_admin.id,
        description=f"Created designation '{request.name}'."
    )
    db.add(audit)
    db.commit()
    db.refresh(new_desig)

    return new_desig


@router.put("/designations/{id}", response_model=DesignationResponse)
def update_designation(
    id: int,
    request: DesignationUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Update details of a corporate designation. Accessible by administrative accounts."""
    desig = db.query(Designation).filter(Designation.id == id).first()
    if not desig:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Designation not found."
        )

    if request.name:
        desig.name = request.name
    if request.is_active is not None:
        desig.is_active = request.is_active

    audit = AuditLog(
        table_name="designation",
        table_row_id=desig.id,
        action="UPDATE",
        user_id=current_admin.id,
        description=f"Updated designation '{desig.name}' details."
    )
    db.add(audit)
    db.commit()
    db.refresh(desig)

    return desig


@router.get("/departments/{dept_id}/heads", response_model=List[DepartmentHeadResponse])
def list_department_heads(
    dept_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """List all heads (MAIN and DEPUTY) for a department."""
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found."
        )
    heads = db.query(DepartmentHead).filter(DepartmentHead.department_id == dept_id).all()
    return heads


@router.get("/departments/{dept_id}/members", response_model=List[EmployeeResponse])
def list_department_members(
    dept_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Retrieve all members of a department, including standard users, administrators, and super administrators."""
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found."
        )
    members = db.query(User).filter(User.department_id == dept_id).all()
    return members


@router.post("/departments/{dept_id}/heads", response_model=DepartmentHeadResponse, status_code=status.HTTP_201_CREATED)
def assign_department_head(
    dept_id: int,
    request: DepartmentHeadCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Assign a head (MAIN or DEPUTY) to a department. Enforces single active MAIN head constraint."""
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found."
        )
        
    target_user = db.query(User).filter(User.id == request.user_id).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found."
        )
        
    if request.type not in ["MAIN", "DEPUTY"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid type. Must be 'MAIN' or 'DEPUTY'."
        )
        
    has_active_main = db.query(DepartmentHead).filter(
        DepartmentHead.department_id == dept_id,
        DepartmentHead.type == "MAIN",
        DepartmentHead.is_active == True
    ).first() is not None

    error_msg = validate_department_head_assignment(
        user_dept_id=target_user.department_id,
        target_dept_id=dept_id,
        has_active_main=has_active_main,
        role_type=request.type
    )
    if error_msg:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=error_msg
        )
            
    new_head = DepartmentHead(
        department_id=dept_id,
        user_id=request.user_id,
        type=request.type,
        is_active=True
    )
    db.add(new_head)
    db.flush()
    
    # Write audit event
    audit = AuditLog(
        table_name="department_head",
        table_row_id=new_head.id,
        action="CREATE",
        user_id=current_admin.id,
        description=f"Assigned user {target_user.email} as {request.type} head for department '{dept.name}'."
    )
    db.add(audit)
    db.commit()
    db.refresh(new_head)
    
    return new_head


@router.post("/departments/{dept_id}/heads/switch", response_model=DepartmentHeadResponse, status_code=status.HTTP_201_CREATED)
def switch_department_head(
    dept_id: int,
    request: DepartmentHeadSwitch,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Switch the MAIN department head by deactivating the current active MAIN head and activating the new one."""
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found."
        )
        
    target_user = db.query(User).filter(User.id == request.user_id).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found."
        )
        
    error_msg = validate_department_head_assignment(
        user_dept_id=target_user.department_id,
        target_dept_id=dept_id,
        has_active_main=False,
        role_type="MAIN"
    )
    if error_msg:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=error_msg
        )
        
    # Deactivate current active MAIN head
    existing_main = db.query(DepartmentHead).filter(
        DepartmentHead.department_id == dept_id,
        DepartmentHead.type == "MAIN",
        DepartmentHead.is_active == True
    ).all()
    for head in existing_main:
        head.is_active = False
        
    new_head = DepartmentHead(
        department_id=dept_id,
        user_id=request.user_id,
        type="MAIN",
        is_active=True
    )
    db.add(new_head)
    db.flush()
    
    # Write audit event
    audit = AuditLog(
        table_name="department_head",
        table_row_id=new_head.id,
        action="UPDATE",
        user_id=current_admin.id,
        description=f"Switched MAIN department head of '{dept.name}' to user {target_user.email}."
    )
    db.add(audit)
    db.commit()
    db.refresh(new_head)
    
    return new_head


@router.get("/teams", response_model=List[TeamResponse])
def list_teams(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """List all teams in the system."""
    teams = db.query(Team).all()
    return teams


@router.post("/teams", response_model=TeamResponse, status_code=status.HTTP_201_CREATED)
def create_team(
    request: TeamCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Create a new corporate team. Enforces department existence and active status."""
    dept = db.query(Department).filter(Department.id == request.department_id).first()
    if not dept:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found."
        )
    if not dept.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot create a team in an inactive department."
        )
        
    new_team = Team(
        name=request.name,
        department_id=request.department_id,
        is_active=True
    )
    db.add(new_team)
    db.flush()
    
    # Write audit event
    audit = AuditLog(
        table_name="team",
        table_row_id=new_team.id,
        action="CREATE",
        user_id=current_admin.id,
        description=f"Created team '{request.name}' in department '{dept.name}'."
    )
    db.add(audit)
    db.commit()
    db.refresh(new_team)
    
    return new_team


@router.put("/teams/{id}", response_model=TeamResponse)
def update_team(
    id: int,
    request: TeamUpdate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Update details of a corporate team."""
    team = db.query(Team).filter(Team.id == id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found."
        )
        
    if request.name:
        team.name = request.name
        
    if request.department_id is not None:
        dept = db.query(Department).filter(Department.id == request.department_id).first()
        if not dept:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Department not found."
            )
        if not dept.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot reassign team to an inactive department."
            )
        team.department_id = request.department_id
        
    if request.is_active is not None:
        team.is_active = request.is_active
        
    audit = AuditLog(
        table_name="team",
        table_row_id=team.id,
        action="UPDATE",
        user_id=current_admin.id,
        description=f"Updated team '{team.name}' details."
    )
    db.add(audit)
    db.commit()
    db.refresh(team)
    
    return team


@router.get("/teams/{team_id}/leads", response_model=List[TeamLeadResponse])
def list_team_leads(
    team_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """List all leads (MAIN and DEPUTY) for a team."""
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found."
        )
    leads = db.query(TeamLead).filter(TeamLead.team_id == team_id).all()
    return leads


@router.post("/teams/{team_id}/leads", response_model=TeamLeadResponse, status_code=status.HTTP_201_CREATED)
def assign_team_lead(
    team_id: int,
    request: TeamLeadCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Assign a lead (MAIN or DEPUTY) to a team. Enforces single active MAIN lead constraint."""
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found."
        )
        
    target_user = db.query(User).filter(User.id == request.user_id).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found."
        )
        
    is_member = db.query(TeamMember).filter(
        TeamMember.team_id == team_id,
        TeamMember.user_id == request.user_id,
        TeamMember.is_active == True
    ).first()
        
    if request.type not in ["MAIN", "DEPUTY"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid type. Must be 'MAIN' or 'DEPUTY'."
        )
        
    has_active_main = db.query(TeamLead).filter(
        TeamLead.team_id == team_id,
        TeamLead.type == "MAIN",
        TeamLead.is_active == True
    ).first() is not None

    error_msg = validate_team_lead_assignment(
        is_active_member=(is_member is not None),
        has_active_main=has_active_main,
        role_type=request.type
    )
    if error_msg:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=error_msg
        )
            
    new_lead = TeamLead(
        team_id=team_id,
        user_id=request.user_id,
        type=request.type,
        is_active=True
    )
    db.add(new_lead)
    db.flush()
    
    # Write audit event
    audit = AuditLog(
        table_name="team_lead",
        table_row_id=new_lead.id,
        action="CREATE",
        user_id=current_admin.id,
        description=f"Assigned user {target_user.email} as {request.type} lead for team '{team.name}'."
    )
    db.add(audit)
    db.commit()
    db.refresh(new_lead)
    
    return new_lead


@router.post("/teams/{team_id}/leads/switch", response_model=TeamLeadResponse, status_code=status.HTTP_201_CREATED)
def switch_team_lead(
    team_id: int,
    request: TeamLeadSwitch,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Switch the MAIN team lead by deactivating the current active MAIN lead and activating the new one."""
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found."
        )
        
    target_user = db.query(User).filter(User.id == request.user_id).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found."
        )
        
    is_member = db.query(TeamMember).filter(
        TeamMember.team_id == team_id,
        TeamMember.user_id == request.user_id,
        TeamMember.is_active == True
    ).first()
        
    error_msg = validate_team_lead_assignment(
        is_active_member=(is_member is not None),
        has_active_main=False,
        role_type="MAIN"
    )
    if error_msg:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=error_msg
        )
        
    # Deactivate current active MAIN lead
    existing_main = db.query(TeamLead).filter(
        TeamLead.team_id == team_id,
        TeamLead.type == "MAIN",
        TeamLead.is_active == True
    ).all()
    for lead in existing_main:
        lead.is_active = False
        
    new_lead = TeamLead(
        team_id=team_id,
        user_id=request.user_id,
        type="MAIN",
        is_active=True
    )
    db.add(new_lead)
    db.flush()
    
    # Write audit event
    audit = AuditLog(
        table_name="team_lead",
        table_row_id=new_lead.id,
        action="UPDATE",
        user_id=current_admin.id,
        description=f"Switched MAIN team lead of '{team.name}' to user {target_user.email}."
    )
    db.add(audit)
    db.commit()
    db.refresh(new_lead)
    
    return new_lead


@router.get("/teams/{team_id}/members", response_model=List[TeamMemberResponse])
def list_team_members(
    team_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """List all active members of a team."""
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found."
        )
    members = db.query(TeamMember).filter(
        TeamMember.team_id == team_id,
        TeamMember.is_active == True
    ).all()
    return members


@router.post("/teams/{team_id}/members", response_model=TeamMemberResponse, status_code=status.HTTP_201_CREATED)
def add_team_member(
    team_id: int,
    request: TeamMemberCreate,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Add a user as a member to a team. If the user is already a deactivated member, reactivate them."""
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found."
        )
        
    target_user = db.query(User).filter(User.id == request.user_id).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found."
        )
        
    # Check if already a member (active or inactive)
    member = db.query(TeamMember).filter(
        TeamMember.team_id == team_id,
        TeamMember.user_id == request.user_id
    ).first()
    
    if member:
        if member.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="User is already an active member of this team."
            )
        else:
            member.is_active = True
            db.flush()
    else:
        member = TeamMember(
            team_id=team_id,
            user_id=request.user_id,
            is_active=True
        )
        db.add(member)
        db.flush()
        
    # Write audit event
    audit = AuditLog(
        table_name="team_member",
        table_row_id=member.id,
        action="CREATE",
        user_id=current_admin.id,
        description=f"Added user {target_user.email} as a member of team '{team.name}'."
    )
    db.add(audit)
    db.commit()
    db.refresh(member)
    
    return member


@router.delete("/teams/{team_id}/members/{user_id}", response_model=TeamMemberResponse)
def remove_team_member(
    team_id: int,
    user_id: int,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """Remove a user from a team's active membership list."""
    team = db.query(Team).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Team not found."
        )
        
    target_user = db.query(User).filter(User.id == user_id).first()
    if not target_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found."
        )
        
    member = db.query(TeamMember).filter(
        TeamMember.team_id == team_id,
        TeamMember.user_id == user_id,
        TeamMember.is_active == True
    ).first()
    
    if not member:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Active membership for this user in this team not found."
        )
        
    member.is_active = False
    
    audit = AuditLog(
        table_name="team_member",
        table_row_id=member.id,
        action="UPDATE",
        user_id=current_admin.id,
        description=f"Removed user {target_user.email} from membership of team '{team.name}'."
    )
    db.add(audit)
    db.commit()
    db.refresh(member)
    
    return member


@router.get("/cron/status")
def get_cron_status(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """
    Get the status and last run timestamp for ingestion and retirement crons.
    """
    from app.services.cron import ensure_cron_configs
    ensure_cron_configs(db)
    
    ingest_status = db.query(SystemConfiguration).filter(SystemConfiguration.key == "ingestion_cron_status").first()
    ingest_last_run = db.query(SystemConfiguration).filter(SystemConfiguration.key == "ingestion_cron_last_run").first()
    retire_status = db.query(SystemConfiguration).filter(SystemConfiguration.key == "retirement_cron_status").first()
    retire_last_run = db.query(SystemConfiguration).filter(SystemConfiguration.key == "retirement_cron_last_run").first()
    refinement_cfg = db.query(SystemConfiguration).filter(SystemConfiguration.key == "enable_llm_chunk_refinement").first()
    
    return {
        "ingestion": {
            "status": ingest_status.value if ingest_status else "IDLE",
            "last_run": ingest_last_run.value if ingest_last_run else "Never"
        },
        "retirement": {
            "status": retire_status.value if retire_status else "IDLE",
            "last_run": retire_last_run.value if retire_last_run else "Never"
        },
        "enable_llm_chunk_refinement": refinement_cfg.value.lower() == "true" if refinement_cfg else False
    }


@router.post("/cron/ingest")
async def trigger_ingestion_cron(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """
    Manually trigger the ingestion cron process.
    """
    from app.services.cron import run_ingestion_cron
    res = await run_ingestion_cron(db)
    return res


@router.post("/cron/retire")
async def trigger_retirement_cron(
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """
    Manually trigger the retirement cron process.
    """
    from app.services.cron import run_retirement_cron
    res = await run_retirement_cron(db)
    return res


@router.put("/cron/refinement")
def update_refinement_setting(
    payload: dict,
    db: Session = Depends(get_db),
    current_admin: User = Depends(get_current_admin)
):
    """
    Enable or disable the optional LLM chunk boundary refinement pass.
    """
    enabled = payload.get("enabled", False)
    refinement_cfg = db.query(SystemConfiguration).filter(SystemConfiguration.key == "enable_llm_chunk_refinement").first()
    if not refinement_cfg:
        refinement_cfg = SystemConfiguration(
            key="enable_llm_chunk_refinement", 
            value=str(enabled).lower(), 
            description="If true, runs an LLM pass to adjust chunk boundaries for semantic completeness"
        )
        db.add(refinement_cfg)
    else:
        refinement_cfg.value = str(enabled).lower()
    db.commit()
    return {"success": True, "enable_llm_chunk_refinement": enabled}

