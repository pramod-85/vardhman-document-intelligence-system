# Task Plan: Database Initialization and Authentication

## Proposed Changes
1. Create core settings config parsing settings from `config.yaml`.
2. Initialise database engines, dynamic table prefix mapper `Base`, and SQLite session.
3. Define SQLAlchemy database models for all entities:
   - Department, Designation, User, DepartmentHead
   - Team, TeamLead, TeamMember
   - RevokedToken, SystemConfiguration, AuditLog, SystemNotification
4. Implement recursive hierarchy cycle checking and depth verification logic.
5. Create database seeding tool to populate defaults and the Super Admin.
6. Configure Alembic migrations.
7. Implement JWT auth router endpoints and validation dependencies.
