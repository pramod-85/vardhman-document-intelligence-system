class ValidationMessages:
    DEPT_HEAD_MISMATCH = "User must belong to this department first."
    DEPT_HEAD_MAIN_EXISTS = "An active MAIN department head already exists. Use the Switch Head action to change it."
    TEAM_LEAD_MISMATCH = "User must be an active member of this team first."
    TEAM_LEAD_MAIN_EXISTS = "An active MAIN team lead already exists. Use the Switch Lead action to change it."

def validate_department_head_assignment(user_dept_id: int | None, target_dept_id: int, has_active_main: bool, role_type: str) -> str | None:
    """Validate department head assignment rules."""
    if user_dept_id != target_dept_id:
        return ValidationMessages.DEPT_HEAD_MISMATCH
    if role_type == "MAIN" and has_active_main:
        return ValidationMessages.DEPT_HEAD_MAIN_EXISTS
    return None

def validate_team_lead_assignment(is_active_member: bool, has_active_main: bool, role_type: str) -> str | None:
    """Validate team lead assignment rules."""
    if not is_active_member:
        return ValidationMessages.TEAM_LEAD_MISMATCH
    if role_type == "MAIN" and has_active_main:
        return ValidationMessages.TEAM_LEAD_MAIN_EXISTS
    return None
