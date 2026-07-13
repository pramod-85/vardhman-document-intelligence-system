export const ValidationMessages = {
  DEPT_HEAD_MISMATCH: "User must belong to this department first.",
  DEPT_HEAD_MAIN_EXISTS: "An active MAIN department head already exists. Use the Switch Head action to change it.",
  TEAM_LEAD_MISMATCH: "User must be an active member of this team first.",
  TEAM_LEAD_MAIN_EXISTS: "An active MAIN team lead already exists. Use the Switch Lead action to change it.",
};

export function validateDepartmentHeadAssignment(
  userDeptId: number | null | undefined,
  targetDeptId: number,
  hasActiveMain: boolean,
  roleType: string
): string | null {
  if (userDeptId !== targetDeptId) {
    return ValidationMessages.DEPT_HEAD_MISMATCH;
  }
  if (roleType === "MAIN" && hasActiveMain) {
    return ValidationMessages.DEPT_HEAD_MAIN_EXISTS;
  }
  return null;
}

export function validateTeamLeadAssignment(
  isActiveMember: boolean,
  hasActiveMain: boolean,
  roleType: string
): string | null {
  if (!isActiveMember) {
    return ValidationMessages.TEAM_LEAD_MISMATCH;
  }
  if (roleType === "MAIN" && hasActiveMain) {
    return ValidationMessages.TEAM_LEAD_MAIN_EXISTS;
  }
  return null;
}
