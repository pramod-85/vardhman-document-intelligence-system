import os
import sys
import json
import shutil
from datetime import datetime

workspace = r"c:\Users\RENTKA\Desktop\Work\Study\Himshikher 2026 - IIT Mandi\Projects\2. Capstone project"
active_dir = os.path.join(workspace, "docs", "work", "tasks", "active")
completed_dir = os.path.join(workspace, "docs", "work", "tasks", "completed")
state_file = os.path.join(workspace, "docs", "work", "state", "active-tasks.json")

def load_state():
    if not os.path.exists(state_file):
        return {"tasks": []}
    with open(state_file, "r") as f:
        return json.load(f)

def save_state(state):
    with open(state_file, "w") as f:
        json.dump(state, f, indent=2)

def create_task(slug, title):
    state = load_state()
    
    # 1. Check for duplicates
    for task in state.get("tasks", []):
        if task["slug"] == slug:
            print(f"ERROR: Task '{slug}' already exists with status '{task['status']}'!")
            sys.exit(1)
            
    # 2. Add to active-tasks.json
    new_task = {
        "slug": slug,
        "path": f"docs/work/tasks/active/{slug}",
        "title": title,
        "status": "in_progress",
        "started": datetime.now().isoformat()
    }
    state["tasks"].append(new_task)
    save_state(state)
    
    # 3. Create active folder structure
    folder = os.path.join(active_dir, slug)
    os.makedirs(folder, exist_ok=True)
    
    # Initialize basic files
    for filename in ["chat-summary.md", "decisions.md", "findings.md", "mistakes.md", "progress.md", "state.md", "task_plan.md"]:
        with open(os.path.join(folder, filename), "w") as f:
            f.write(f"# {filename.replace('.md', '').capitalize()}: {title}\n")
            
    print(f"Task '{slug}' initialized successfully.")

def close_task(slug):
    state = load_state()
    found = False
    
    for task in state.get("tasks", []):
        if task["slug"] == slug:
            task["status"] = "completed"
            task["path"] = f"docs/work/tasks/completed/{slug}"
            found = True
            break
            
    if not found:
        print(f"ERROR: Task '{slug}' not found in active-tasks.json!")
        sys.exit(1)
        
    save_state(state)
    
    # Move directory on disk
    src = os.path.join(active_dir, slug)
    dst = os.path.join(completed_dir, slug)
    
    if os.path.exists(src):
        if os.path.exists(dst):
            print(f"WARNING: Destination {dst} already exists. Removing it first.")
            shutil.rmtree(dst)
        shutil.move(src, dst)
        print(f"Moved folder '{slug}' to completed.")
    else:
        print(f"WARNING: Folder '{slug}' not found in active directory.")
        
    print(f"Task '{slug}' closed successfully.")

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage:")
        print("  python task_helper.py create <slug> <title>")
        print("  python task_helper.py close <slug>")
        sys.exit(1)
        
    action = sys.argv[1]
    if action == "create":
        slug = sys.argv[2]
        title = " ".join(sys.argv[3:])
        create_task(slug, title)
    elif action == "close":
        slug = sys.argv[2]
        close_task(slug)
    else:
        print(f"Unknown action: {action}")
