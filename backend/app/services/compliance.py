import os
import json
import hashlib
import logging
from datetime import datetime
import threading

logger = logging.getLogger(__name__)
log_lock = threading.Lock()

def log_compliance_event(user_id: int, prompt: str, response: str):
    """
    Appends a hashed compliance audit record to data/logs/compliance.jsonl.
    Stores only user_id, timestamp, and SHA-256 hashes of input prompts and output responses.
    No plaintext contents are written to the JSONL log file.
    """
    try:
        log_dir = os.path.join("data", "logs")
        
        # Calculate SHA-256 hashes
        prompt_hash = hashlib.sha256(prompt.encode("utf-8")).hexdigest()
        response_hash = hashlib.sha256(response.encode("utf-8")).hexdigest()
        
        event = {
            "timestamp": datetime.utcnow().isoformat() + "Z",
            "user_id": user_id,
            "prompt_hash": prompt_hash,
            "response_hash": response_hash
        }
        
        # Write to JSONL file (thread-safe)
        with log_lock:
            os.makedirs(log_dir, exist_ok=True)
            log_file = os.path.join(log_dir, "compliance.jsonl")
            with open(log_file, "a", encoding="utf-8") as f:
                f.write(json.dumps(event) + "\n")
                
    except Exception as e:
        logger.error(f"ComplianceLogger: Failed to write hashed compliance audit log: {e}", exc_info=True)
