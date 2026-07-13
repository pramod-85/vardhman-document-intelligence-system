import os
import yaml
from pydantic import BaseModel
from pydantic_settings import BaseSettings

class DatabaseSettings(BaseModel):
    db_user: str = "dev_db_user"
    db_pass: str = "dev_db_password"
    db_url: str = "sqlite:///./data/database/vdis.db"
    db_table_prefix: str = "vdis_"

class JWTSettings(BaseModel):
    access_token_expire_minutes: int = 15
    refresh_token_expire_days: int = 7
    secret_key: str = "development_only_secret_key_change_in_production"

class RecoverySettings(BaseModel):
    rescue_password_hash: str = ""

class CodebaseSettings(BaseModel):
    environment: str = "development"

class DocStorageSettings(BaseModel):
    base_url: str = "./data/documents"

class LLMSettings(BaseModel):
    base_url: str = "http://localhost:11434"
    username: str = ""
    password: str = ""
    general_model: str = "qwen3:7b"
    embedding_model: str = "nomic-embed-text"

class Settings(BaseSettings):
    database: DatabaseSettings = DatabaseSettings()
    jwt: JWTSettings = JWTSettings()
    recovery: RecoverySettings = RecoverySettings()
    llm: LLMSettings = LLMSettings()
    doc_storage: DocStorageSettings = DocStorageSettings()
    codebase: CodebaseSettings = CodebaseSettings()

    @classmethod
    def load_from_yaml(cls) -> "Settings":
        # Search for config.yaml in typical locations relative to CWD and execution folder
        paths = [
            "config.yaml",
            "../config.yaml",
            "../../config.yaml",
            os.path.join(os.path.dirname(__file__), "../../../config.yaml"),
            os.path.join(os.path.dirname(__file__), "../../config.yaml")
        ]
        config_data = {}
        found = False
        for p in paths:
            if os.path.exists(p):
                with open(p, "r", encoding="utf-8") as f:
                    config_data = yaml.safe_load(f) or {}
                    found = True
                    break
        
        # If config.yaml is required but missing/invalid, raise error on startup
        if not found:
            raise FileNotFoundError("Configuration file 'config.yaml' not found in workspace roots.")
            
        return cls(**config_data)

settings = Settings.load_from_yaml()
