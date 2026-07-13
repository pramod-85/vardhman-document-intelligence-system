# Spec & Task Plan: Admin API and Frontend Dashboard Shell

This document defines the technical specification (Phase 1) and the step-by-step task plan (Phase 2) for the Admin account management APIs and the React dashboard user interface.

---

## Part 1: Technical Specification (Define)

### Problem
Implement Admin Creation and Management API routes (restricted to Super Admin) and build the React Login Panel and role-based Dashboard Shells.

### Affected Roles
- **Super Admin**: View configurations, create/edit System Admin and Org Admin accounts.
- **System Admin**: Technical dashboards (health checks, manual backup actions).
- **Org Admin**: Manage organizational assets (designations, users, departments, teams, memberships).
- **User**: Standard employees (redirected to the chat feed).

### Modules/Components Touched
- **Backend API**:
  - `backend/app/api/admin.py` (New: Admin account endpoints)
  - `backend/app/main.py` (Register router)
- **Frontend React app**:
  - `frontend/src/components/Login.tsx` (New: Login interface)
  - `frontend/src/components/Dashboard.tsx` (New: Dashboard shell layout)
  - `frontend/src/App.tsx` (Route definitions and Session context)

### Acceptance Criteria
1. **GIVEN** a guest user, **WHEN** visiting the root path, **THEN** redirect to the Login screen.
2. **GIVEN** valid credentials, **WHEN** submitting the Login form, **THEN** store the access token in React state and redirect to the dashboard layout.
3. **GIVEN** an authenticated Super Admin, **WHEN** calling `POST /api/admin/create-admin`, **THEN** create a new `SYSTEM_ADMIN` or `ORG_ADMIN` account, log the audit event, and return the details.
4. **GIVEN** an authenticated Super Admin, **WHEN** calling `GET/PUT /api/admin/admins`, **THEN** return or update the list of administrators.
5. **GIVEN** any other user role, **WHEN** accessing `/api/admin` routes, **THEN** return HTTP 403 Forbidden.

### Security Considerations
- Require JWT access tokens for all admin routes.
- Validate that the authenticated user holds the `SUPER_ADMIN` role before allowing admin management.

---

## Part 2: Task Plan (Plan)

### Task 1: Create Admin Router and Endpoints
Create `backend/app/api/admin.py` containing endpoints:
- `POST /api/admin/create-admin`: Creates Admin accounts.
- `GET /api/admin/admins`: Lists Admins.
- `PUT /api/admin/admins/{id}`: Modifies Admin details (names, role, active status).
- **Verify**: Inspect endpoints schema in Swagger UI at `/docs`.

### Task 2: Implement Super Admin Route Guard
Create a role validation dependency in `backend/app/api/dependencies.py` (e.g. `get_current_super_admin`):
- Checks that the active user role is exactly `SUPER_ADMIN`.
- Raises HTTP 403 Forbidden if not.
- Apply this guard to all routes in `backend/app/api/admin.py`.
- **Verify**: Call admin endpoints with a standard `USER` token and confirm HTTP 403 is returned.

### Task 3: Include Admin Router in FastAPI App
Register the admin router in `backend/app/main.py`.
- **Verify**: Restart the server and verify `/api/admin` paths reload.

### Task 4: Add Frontend Router Dependency
Install React Router inside the `frontend` workspace to manage page transitions:
- Run: `npm install react-router-dom` in the `frontend` folder.
- **Verify**: Package installation completes.

### Task 5: Build React Login View
Create `frontend/src/components/Login.tsx`:
- Standard input fields (email, password), submission button.
- Clean, premium Tailwind styling with simple error handling.
- **Verify**: Access `/login` in browser and check form inputs.

### Task 6: Build React Dashboard Shell
Create `frontend/src/components/Dashboard.tsx`:
- Flexible sidebar navigation layout using Lucide-React icons.
- Displays different tabs depending on user role:
  - **Super Admin**: Table list of administrators, button to add new admins.
  - **System Admin**: Displays simple system health reports (calls `/health`).
  - **Org Admin**: Placeholders for user management tabs.
  - **User**: Placeholder for the chat assistant.
- **Verify**: Log in with different user roles and verify sidebar contents change dynamically.

### Task 7: Integrate Routing and Session Management in App.tsx
Configure routes and automatic token refreshes in `frontend/src/App.tsx`:
- Add router routes for `/login` and `/dashboard`.
- Configure a simple context to store session tokens.
- Add fetch interceptors to handle automatic background token refresh before access tokens expire.
- **Verify**: End-to-end login flow completes and redirects to correct layouts.

### Task 8: Support Administrators in Department Members List
- Add backend endpoint `GET /api/admin/departments/{dept_id}/members` to return all users associated with a department regardless of their role.
- Update frontend `Departments.tsx` to call this new endpoint, storing members in a dedicated `deptMembers` state array.
- **Verify**: Assign admins and users to a department, open the department management console, and confirm all members render properly with correct role indicators.

### Task 9: Support Administrators in Team Members & Team Leads Lists
- Update frontend `Teams.tsx` to fetch the `/managers` endpoint to retrieve all active users across all roles (admins, super admins, and employees) into an `allUsers` state array.
- Update name, email, and department resolvers in `Teams.tsx` to search `allUsers` to ensure correct rendering of administrators.
- Update "Select Member" dropdown to list active users belonging to the team's department who are not already team members.
- Update "Select Lead" and "Switch MAIN Team Lead" dropdowns to load from the resolved active team members.
- Fix frontend team lead assignment validation parameters bug in `Teams.tsx`.
- **Verify**: Assign administrators and employees to a department, create a team under that department, add administrators/employees to the team, assign/switch team leads, and verify successful membership resolution and assignment.


