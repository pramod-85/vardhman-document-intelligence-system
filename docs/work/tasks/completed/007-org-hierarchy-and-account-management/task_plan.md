# Spec & Task Plan: Organizational Hierarchy and Account Management (Teams and Department Heads)

This document defines the technical specification (Phase 1) and the step-by-step task plan (Phase 2) for implementing Team Management and Department Heads Management.

---

## Part 1: Technical Specification (Define)

### Problem
The system currently lacks API routes and frontend interfaces for managing teams (creation, leads, members) and department heads. We need to implement these features for Org Admins while enforcing database constraints (such as having exactly one active MAIN head/lead per division) and logging audit trails.

### Affected Roles
- **Organisation Admin (`ORG_ADMIN`)**: Primary administrator who can create and manage teams, assign heads/leads, and manage team memberships.
- **Super Admin (`SUPER_ADMIN`)** & **System Admin (`SYSTEM_ADMIN`)**: View-only access to lists.

### Modules/Components Touched
- **Backend API**:
  - `backend/app/api/admin.py` (Schemas and endpoint routes)
- **Frontend React App**:
  - `frontend/src/components/Dashboard.tsx` (Sidebar menu, Teams consoles/forms, and Department Head assignment sections)

### Acceptance Criteria
1. **GIVEN** an Org Admin is logged in, **WHEN** they view a department's details, **THEN** they can list, add, and update its heads (MAIN or DEPUTY). The system must automatically deactivate any existing active `MAIN` head when a new one is set, and log the action to the audit trail.
2. **GIVEN** an Org Admin is logged in, **WHEN** they create a new team or update its name or status, **THEN** the system saves the records in `vdis_team` and writes audit logs.
3. **GIVEN** an Org Admin is logged in, **WHEN** they edit a team, **THEN** they can assign and update team leads (MAIN or DEPUTY). The system must automatically deactivate any existing active `MAIN` lead when a new one is set, and log the action to the audit trail.
4. **GIVEN** an Org Admin is logged in, **WHEN** they edit a team, **THEN** they can add or remove users to/from the team's active membership list.

### Security Considerations
- Require JWT access tokens for all endpoints.
- Restrict all mutate endpoints (POST/PUT/DELETE) to administrative users.

### Out of Scope
- CSV bulk user imports.
- Approval reassignments for deactivated users (postponed until the document approvals system is built in Step 3).

---

## Part 2: Task Plan (Plan)

### Task 1: Add Pydantic Schemas
Create Pydantic validation models in `backend/app/api/admin.py` for:
- `DepartmentHeadCreate`, `DepartmentHeadResponse`
- `TeamCreate`, `TeamUpdate`, `TeamResponse`
- `TeamLeadCreate`, `TeamLeadResponse`
- `TeamMemberCreate`, `TeamMemberResponse`
- **Verify**: Compile python code and verify no schema parsing errors on startup.

### Task 2: Implement Department Heads API Endpoints
Create routes in `backend/app/api/admin.py`:
- `GET /api/admin/departments/{dept_id}/heads`: List all heads for a department.
- `POST /api/admin/departments/{dept_id}/heads`: Assign/update a head. If `type == 'MAIN'` and `is_active == True`, first query and set any existing active `MAIN` head for that department to `is_active = False` in a single transaction. Write audit logs.
- **Verify**: Assign user A as MAIN head, then assign user B as MAIN head. Verify that user A is deactivated and user B becomes the active MAIN head.

### Task 3: Implement Teams CRUD API Endpoints
Create routes in `backend/app/api/admin.py`:
- `GET /api/admin/teams`: List all teams.
- `POST /api/admin/teams`: Create a team (name, department_id).
- `PUT /api/admin/teams/{id}`: Update a team (name, department_id, is_active). Write audit logs.
- **Verify**: Post a new team payload, verify it returns the team details, and check the database.

### Task 4: Implement Team Leads API Endpoints
Create routes in `backend/app/api/admin.py`:
- `GET /api/admin/teams/{team_id}/leads`: List leads for a team.
- `POST /api/admin/teams/{team_id}/leads`: Assign/update a lead. If `type == 'MAIN'` and `is_active == True`, first query and set any existing active `MAIN` lead for that team to `is_active = False` in a single transaction. Write audit logs.
- **Verify**: Assign user A as MAIN lead, then assign user B as MAIN lead. Verify that user A is deactivated and user B becomes the active MAIN lead.

### Task 5: Implement Team Members API Endpoints
Create routes in `backend/app/api/admin.py`:
- `GET /api/admin/teams/{team_id}/members`: List all active members of a team.
- `POST /api/admin/teams/{team_id}/members`: Add a user as a member to a team.
- `DELETE /api/admin/teams/{team_id}/members/{user_id}`: Remove (deactivate) a member from a team.
- **Verify**: Add a member, list members to confirm presence, delete the member, and verify they are removed.

### Task 6: Add Teams Navigation to Frontend
Update `Dashboard.tsx`:
- Add `'teams'` to allowed tabs for Super Admin, System Admin, and Org Admin.
- Add the **Teams** menu item to the sidebar navigation below **Designations**.
- **Verify**: Click **Teams** in sidebar and verify the URL updates to `/teams`.

### Task 7: Implement Department Heads UI in Edit Department Form
Update `Dashboard.tsx`:
- Add a management section in the "Edit Department" view.
- Allow Org Admins to see active heads and select users to assign as MAIN or DEPUTY heads.
- **Verify**: Assign a MAIN head in the UI and verify that the head shows up correctly.

### Task 8: Implement Teams Console Table Listing
Update `Dashboard.tsx`:
- Implement the teams list view with search inputs, sequential serial numbering, sorting, and pagination footer.
- **Verify**: Verify that the table renders pagination correctly.

### Task 9: Implement Team Add, Edit, and Membership forms
Update `Dashboard.tsx`:
- Implement creation forms and editing dialogs for Teams.
- Add options to assign leads and add/remove team members.
- **Verify**: Edit a team, assign a main lead, add members, and verify changes persist on list refresh.
