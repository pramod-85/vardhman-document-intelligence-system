# Arya — Project Customization Rules

These are workspace-specific rules and instructions for this project.

## Task System Rules on Windows

On this Windows environment, running Bash scripts (`.sh`) or executing terminal commands inside the Antigravity sandbox causes the following error:
`opening NUL for ACL write: Access is denied`

### Instructions
1. Use the Python task helper script `docs/work/task_helper.py` instead of running `task-close.sh` or `active-tasks.sh` directly.
2. If executing a command is blocked by sandbox permissions, run the task helper script directly in your system terminal outside the IDE:
   - **Create task**:
     ```powershell
     python docs/work/task_helper.py create <slug> <title>
     ```
   - **Close task**:
     ```powershell
     python docs/work/task_helper.py close <slug>
     ```
3. Never edit `docs/work/state/active-tasks.json` or task directory positions by hand unless correcting an out-of-sync state mismatch.
