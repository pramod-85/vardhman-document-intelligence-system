# Quick Login Guide for Testing

## How to Test Login

1. Open the VDIS application
2. Navigate to the login page
3. Use any credentials from `LOGIN_CREDENTIALS.csv`

## Sample Test Accounts

### Super Admin (Pre-existing)
- **Email:** superadmin@vardhman.com
- **Password:** (Set during initialization - you know this one)
- **Use case:** System administration, user management

### System Admins
| Email | Password | Use Case |
|-------|----------|----------|
| sysadmin1@vardhman.com | T507yHh@uL | System administration |
| sysadmin2@vardhman.com | yb3YMTvUu7 | System administration |

### Org Admins
| Email | Password | Use Case |
|-------|----------|----------|
| orgadmin1@vardhman.com | TokmwryMIq | Organization-wide administration |
| orgadmin2@vardhman.com | kFS$T7DkPk | Organization-wide administration |

### Department Heads (1 per department)
| Department | Email | Password |
|-----------|-------|----------|
| Finance | head.finance@vardhman.com | uxXtQNjqXz |
| HR | head.hr@vardhman.com | A6iBrBWM5P |
| Operations | head.operations@vardhman.com | UQeDDZ#@7s |
| Engineering | head.engineering@vardhman.com | 3TGCArHKkF |
| Compliance | head.compliance@vardhman.com | L0QcC5lN7J |

### Team Leads (Sample - 10 total)
| Team | Email | Password |
|------|-------|----------|
| Finance Team 1 | lead.finance.team1@vardhman.com | lYUNpqC2$S |
| Finance Team 2 | lead.finance.team2@vardhman.com | VklLun#EfV |
| HR Team 1 | lead.hr.team1@vardhman.com | j2wpJYP5w8 |
| HR Team 2 | lead.hr.team2@vardhman.com | 2aucgNas@k |

### Team Members (Sample - 20 total)
| Team | Email | Password |
|------|-------|----------|
| Finance Team 1, Member 1 | member.finance.team1.1@vardhman.com | 1@g5CrLQkZ |
| Finance Team 1, Member 2 | member.finance.team1.2@vardhman.com | M2DUJrUuA8 |
| HR Team 1, Member 1 | member.hr.team1.1@vardhman.com | xZnbOAvYOy |
| HR Team 1, Member 2 | member.hr.team1.2@vardhman.com | H9YMaMF3l0 |

## Full Credentials

For complete list of all 39 users with their passwords, see:
`docs/test_data/LOGIN_CREDENTIALS.csv`

## Testing Recommendations

1. **Test Admin Access**
   - Use sysadmin1@vardhman.com to verify system admin capabilities
   - Should have full access to user management, system settings

2. **Test Department Manager Access**
   - Use head.finance@vardhman.com to test department-level permissions
   - Should have access to department data but not other departments

3. **Test Team Lead Access**
   - Use lead.finance.team1@vardhman.com to test team-level permissions
   - Should see only team members' data

4. **Test Regular User Access**
   - Use member.finance.team1.1@vardhman.com to test basic user capabilities
   - Should have limited read-only access to own documents

## Database Location

Database file: `data/database/vdis.db`

If you need to reset the database:
1. Delete `data/database/vdis.db`
2. Run: `python seed_database.py`
3. This will regenerate new test data with new passwords

## Note on Passwords

- All passwords are randomly generated for each seeding
- Passwords are NOT stored in the database in plain text (only bcrypt hashes)
- This CSV file is for development/testing only
- In production, use proper password reset mechanisms