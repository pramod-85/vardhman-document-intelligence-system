# Test Data Seeding Plan for VDIS

## Objective
Clear all existing data (except Super Admin bootstrap) and seed a complete test dataset with proper organizational hierarchy.

## Data Structure

### Step 1: Designations (5 records)
| ID | Name | Purpose |
|----|------|---------|
| 1 | System Admin | For system admins |
| 2 | Org Admin | For org admins |
| 3 | Department Head | For department heads |
| 4 | Team Lead | For team leads |
| 5 | Team Member | For team members |

### Step 2: Departments (5 records)
| ID | Name | Head User ID |
|----|------|--------------|
| 1 | Finance | 6 |
| 2 | HR | 13 |
| 3 | Operations | 20 |
| 4 | Engineering | 27 |
| 5 | Compliance | 34 |

### Step 3: Users (40 total)
**Admins (5 users):**
- ID 1: Super Admin (self-reporting)
- ID 2: System Admin 1 (reports to Super Admin)
- ID 3: System Admin 2 (reports to Super Admin)
- ID 4: Org Admin 1 (reports to Super Admin)
- ID 5: Org Admin 2 (reports to Super Admin)

**Department Heads (5 users):**
- ID 6–10: One per department, reporting to Super Admin, designated as "Department Head"

**Team Leads (10 users):**
- 2 per department, reporting to their dept head, designated as "Team Lead"

**Team Members (20 users):**
- 2 per team (2 teams per dept), reporting to their team lead, designated as "Team Member"

### Step 4: Department Heads (5 records)
Each department linked to one MAIN head:
- Finance → User 6
- HR → User 13
- Operations → User 20
- Engineering → User 27
- Compliance → User 34

### Step 5: Teams (10 records)
2 teams per department:
- Finance Team 1 & 2
- HR Team 1 & 2
- Operations Team 1 & 2
- Engineering Team 1 & 2
- Compliance Team 1 & 2

### Step 6: Team Leads (10 records)
Each team has one MAIN lead (team leads are users 7, 10, 14, 17, 21, 24, 28, 31, 35, 38)

### Step 7: Team Members (20 records)
Each team has 2 active members

### Step 8: System Configuration (5 records)
- max_file_size_mb: 100
- min_approvers: 2
- max_approvers: 5
- approval_reminder_days: 14
- approval_escalation_days: 21

## Implementation Steps

1. **Backup current database** ✓ (if exists)
2. **Clear all tables except Super Admin** (truncate with cascade)
3. **Load CSVs in order:**
   - vdis_designation.csv
   - vdis_department.csv
   - vdis_user.csv
   - vdis_department_head.csv
   - vdis_team.csv
   - vdis_team_lead.csv
   - vdis_team_member.csv
   - vdis_system_configuration.csv

4. **Verify referential integrity** (all FKs valid)
5. **Test data access** (login and check permissions)

## Expected Results

- **Total Users**: 40
- **Total Departments**: 5
- **Total Teams**: 10
- **Total Department Heads**: 5
- **Total Team Leads**: 10
- **Total Team Members**: 20

## Notes

- All passwords are demo hashes (format: `$2b$12$demo_hash_{id}`)
- All users are active (is_active = 1)
- Reporting hierarchy is properly structured:
  - Admins → Super Admin
  - Dept Heads → Super Admin
  - Team Leads → Dept Head
  - Members → Team Lead
- Each department has exactly one MAIN department head
- Each team has exactly one MAIN team lead