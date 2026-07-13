# Decisions: Admin API and Frontend Dashboard Shell

## 2026-07-11: Include Administrators in Department Members List

### Context
Initially, the frontend only retrieved users with the `USER` role via the `/api/admin/employees` endpoint when displaying department members. Consequently, when administrative accounts (with roles `SYSTEM_ADMIN` or `ORG_ADMIN`) were added to a department, the department's active members list remained empty.

### Decision
1. **Dedicated Endpoint:** Added a new backend route `GET /api/admin/departments/{dept_id}/members` that retrieves all users belonging to the department, regardless of their role.
2. **Unified Member List:** Changed the frontend to load and display all users returned by this new endpoint.
3. **Role Fallbacks:** Configured designation rendering to fall back to the account's role (e.g. "System Admin", "Org Admin") when no corporate designation is set.
4. **Dropdown Filtering:** Updated the main head assignment and switch forms to filter eligible heads from this list instead of the global `allUsers` list.

## 2026-07-11: Support Administrators and Super Admins in Team Members & Team Leads Lists

### Context
In the manage team view, only standard employees (role `USER`) fetched from `/api/admin/employees` could be resolved, added as team members, or assigned as team leads. If a team belonged to a department with administrators or super administrators, these administrative users could not be added as team members or designated as team leads. Furthermore, their names/emails failed to resolve, and the frontend validation for team lead assignment had invalid parameter passing.

### Decision
1. **Directory Loading:** Loaded `/api/admin/managers` endpoint in `Teams.tsx` to get `allUsers` (including admins and super admins).
2. **Member Resolvers:** Changed `resolveUserName`, `resolveUserEmail`, and `resolveUserDeptName` to search `allUsers` first to ensure administrative accounts are correctly resolved in the UI.
3. **Department Filtering for Team Members:** Restructured the "Select Member" candidate list to show only active users in `allUsers` who belong to the same department as the team and are not already in the team.
4. **Lead Selection Syncing:** Updated the team lead assignment dropdowns to map and filter from the resolved active team members.
5. **Frontend Validation Fix:** Corrected parameters passed to `validateTeamLeadAssignment` to properly check if the target user is an active member of the team.
6. **Hoisting Fix:** Moved the derived `teamObj` declaration below the `useState` list initialisations in `Teams.tsx` to resolve a Temporal Dead Zone `ReferenceError` that caused the page to load blank.


