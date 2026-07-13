# Database Seeding Complete ✓

**Date:** 2026-07-11  
**Status:** Successfully seeded with test data

## Summary

The VDIS database has been populated with comprehensive test data for development and testing purposes:

### Data Structure
- **Total Users:** 40 (1 Super Admin + 39 new users)
- **Designations:** 5 (System Admin, Org Admin, Department Head, Team Lead, Team Member)
- **Departments:** 5 (Finance, HR, Operations, Engineering, Compliance)
- **Teams:** 10 (2 per department)
- **Department Heads:** 5 (1 per department)
- **Team Leads:** 10 (1 per team)
- **Team Members:** 20 (2 per team)
- **System Configurations:** 5 (for document approval workflows)

### Organizational Hierarchy

```
Super Admin (ID 1)
├── System Admin 1 (ID 2)
├── System Admin 2 (ID 3)
├── Org Admin 1 (ID 4)
├── Org Admin 2 (ID 5)
├── Finance Department Head (ID 6)
│   ├── Finance Team 1 Lead (ID 7)
│   │   ├── Team Member (ID 8)
│   │   └── Team Member (ID 9)
│   └── Finance Team 2 Lead (ID 10)
│       ├── Team Member (ID 11)
│       └── Team Member (ID 12)
├── HR Department Head (ID 13)
│   ├── HR Team 1 Lead (ID 14)
│   │   ├── Team Member (ID 15)
│   │   └── Team Member (ID 16)
│   └── HR Team 2 Lead (ID 17)
│       ├── Team Member (ID 18)
│       └── Team Member (ID 19)
├── Operations Department Head (ID 20)
├── Engineering Department Head (ID 27)
└── Compliance Department Head (ID 34)
```

### Password Management

Two types of password files have been created:

1. **Database Storage**
   - All 40 users have bcrypt-hashed passwords stored in `vdis_user.password_hash`
   - Hashes use bcrypt's $2b$ format with 12-round cost factor
   - Super Admin password: (pre-initialized)

2. **Test Login Credentials**
   - File: `docs/test_data/LOGIN_CREDENTIALS.csv`
   - Contains: user_id, email, first_name, last_name, plain_password, role
   - Used for: Manual login testing during development

### Files Generated

| File | Records | Purpose |
|------|---------|---------|
| vdis_designation.csv | 5 | Job designations/titles |
| vdis_department.csv | 5 | Organizational departments |
| vdis_user.csv | 40 | User accounts (includes Super Admin) |
| vdis_department_head.csv | 5 | Department head assignments |
| vdis_team.csv | 10 | Team definitions |
| vdis_team_lead.csv | 10 | Team lead assignments |
| vdis_team_member.csv | 20 | Team member assignments |
| vdis_system_configuration.csv | 5 | System settings (approval workflows) |
| LOGIN_CREDENTIALS.csv | 39 | Plain-text passwords for testing |

### Verification

All referential integrity checks passed:
- ✓ All users have valid reporting managers
- ✓ All department heads reference valid users
- ✓ All team leads reference valid users
- ✓ All team members reference valid users
- ✓ Super Admin (ID 1) preserved as expected
- ✓ All IDs properly sequenced

### System Configuration Settings

| Setting | Value | Purpose |
|---------|-------|---------|
| max_file_size_mb | 100 | Maximum document upload size |
| min_approvers | 2 | Minimum number of document approvers required |
| max_approvers | 5 | Maximum number of document approvers allowed |
| approval_reminder_days | 14 | Days before reminder notification sent |
| approval_escalation_days | 21 | Days before pending approval escalates |

### How to Use This Data

#### For Testing with Web UI
1. Open the application in browser
2. Use credentials from `docs/test_data/LOGIN_CREDENTIALS.csv`
3. Example login:
   - Email: `sysadmin1@vardhman.com`
   - Password: (see LOGIN_CREDENTIALS.csv for that user)

#### For Integration Tests
1. Data is already in SQLite database at `data/database/vdis.db`
2. Run your test suite
3. Tests can create, read, update, delete records within this structure

#### For Database Administration
1. Query users by role:
   ```sql
   SELECT id, first_name, last_name, email, role FROM vdis_user ORDER BY id;
   ```

2. View organizational hierarchy:
   ```sql
   SELECT u.id, u.first_name, u.last_name, u.role, d.name as department
   FROM vdis_user u
   LEFT JOIN vdis_department d ON u.department_id = d.id
   ORDER BY u.id;
   ```

3. View team structure:
   ```sql
   SELECT t.name, u.first_name, u.last_name, 'Lead' as role
   FROM vdis_team t
   JOIN vdis_team_lead tl ON t.id = tl.team_id
   JOIN vdis_user u ON tl.user_id = u.id
   WHERE tl.type = 'MAIN';
   ```

### Notes

- All users are in active state (is_active = 1)
- Email addresses follow the pattern: `{role}.{department}.{team}.{member}@vardhman.com`
- Super Admin (ID 1) will not be recreated on subsequent seeds
- To reset the database: delete `data/database/vdis.db` and run `python seed_database.py` again
- All passwords are randomly generated for security and will be different on each run

### Implementation Scripts

- `generate_test_data.py` - Generates CSV files with test data
- `seed_database.py` - Seeds the database from CSV files
- Both scripts are idempotent and can be re-run safely