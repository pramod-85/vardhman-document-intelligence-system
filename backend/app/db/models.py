from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Text, UniqueConstraint, Index, text, func
from sqlalchemy.orm import relationship
from app.core.config import settings
from app.core.database import Base

class Department(Base):
    __raw_tablename__ = "department"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)

    # Relationships
    users = relationship("User", back_populates="department", foreign_keys="[User.department_id]")
    heads = relationship("DepartmentHead", back_populates="department")
    teams = relationship("Team", back_populates="department")

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}department_name", "name"),
    )


class Designation(Base):
    __raw_tablename__ = "designation"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)

    # Relationships
    users = relationship("User", back_populates="designation")

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}designation_name", "name"),
    )


class User(Base):
    __raw_tablename__ = "user"
    
    id = Column(Integer, primary_key=True, index=True)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    email = Column(String(254), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)
    role = Column(String(12), nullable=False)  # SUPER_ADMIN, SYSTEM_ADMIN, ORG_ADMIN, USER, AUDITOR
    reporting_manager_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}user.id"), nullable=True)
    department_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}department.id"), nullable=True)
    designation_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}designation.id"), nullable=True)
    is_active = Column(Boolean, nullable=False, default=True)

    # Relationships
    department = relationship("Department", back_populates="users", foreign_keys=[department_id])
    designation = relationship("Designation", back_populates="users")
    
    # Manager-subordinate self-referential relationship
    subordinates = relationship("User", back_populates="manager", remote_side=[id])
    manager = relationship("User", back_populates="subordinates", remote_side=[reporting_manager_id])
    chat_sessions = relationship("ChatSession", back_populates="user", cascade="all, delete-orphan")

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}user_email", "email"),
        Index(f"idx_{settings.database.db_table_prefix}user_reporting_manager", "reporting_manager_id"),
        Index(f"idx_{settings.database.db_table_prefix}user_department", "department_id"),
        Index(f"idx_{settings.database.db_table_prefix}user_designation", "designation_id"),
    )


class DepartmentHead(Base):
    __raw_tablename__ = "department_head"
    
    id = Column(Integer, primary_key=True, index=True)
    department_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}department.id"), nullable=False)
    user_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}user.id"), nullable=False)
    type = Column(String(20), nullable=False)  # MAIN, DEPUTY
    is_active = Column(Boolean, nullable=False, default=True)

    # Relationships
    department = relationship("Department", back_populates="heads")
    user = relationship("User")

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}department_head_user", "user_id"),
        Index(
            f"uq_{settings.database.db_table_prefix}department_head_main",
            "department_id",
            unique=True,
            postgresql_where=text("type = 'MAIN' AND is_active = true"),
            sqlite_where=text("type = 'MAIN' AND is_active = 1")
        ),
    )


class Team(Base):
    __raw_tablename__ = "team"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False)
    department_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}department.id"), nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)

    # Relationships
    department = relationship("Department", back_populates="teams")
    leads = relationship("TeamLead", back_populates="team")
    members = relationship("TeamMember", back_populates="team")

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}team_name", "name"),
        Index(f"idx_{settings.database.db_table_prefix}team_dept", "department_id"),
    )


class TeamLead(Base):
    __raw_tablename__ = "team_lead"
    
    id = Column(Integer, primary_key=True, index=True)
    team_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}team.id"), nullable=False)
    user_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}user.id"), nullable=False)
    type = Column(String(20), nullable=False)  # MAIN, DEPUTY
    is_active = Column(Boolean, nullable=False, default=True)

    # Relationships
    team = relationship("Team", back_populates="leads")
    user = relationship("User")

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}team_lead_user", "user_id"),
        Index(
            f"uq_{settings.database.db_table_prefix}team_lead_main",
            "team_id",
            unique=True,
            postgresql_where=text("type = 'MAIN' AND is_active = true"),
            sqlite_where=text("type = 'MAIN' AND is_active = 1")
        ),
    )


class TeamMember(Base):
    __raw_tablename__ = "team_member"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}user.id"), nullable=False)
    team_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}team.id"), nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)

    # Relationships
    team = relationship("Team", back_populates="members")
    user = relationship("User")

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}team_member_user_team", "user_id", "team_id"),
    )


class RevokedToken(Base):
    __raw_tablename__ = "revoked_token"
    
    id = Column(Integer, primary_key=True, index=True)
    jti = Column(String(255), nullable=False, unique=True, index=True)
    expires_at = Column(DateTime, nullable=False)

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}revoked_token_jti", "jti"),
        Index(f"idx_{settings.database.db_table_prefix}revoked_token_expiry", "expires_at"),
    )


class SystemConfiguration(Base):
    __raw_tablename__ = "system_configuration"
    
    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), nullable=False, unique=True, index=True)
    value = Column(String(255), nullable=False)
    description = Column(String(255), nullable=True)

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}system_configuration_key", "key"),
    )


class AuditLog(Base):
    __raw_tablename__ = "audit_log"
    
    id = Column(Integer, primary_key=True, index=True)
    table_name = Column(String(100), nullable=False)
    table_row_id = Column(Integer, nullable=False)
    action = Column(String(6), nullable=False)  # CREATE, UPDATE, DELETE
    date_time = Column(DateTime, nullable=False, default=func.now())
    user_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}user.id"), nullable=True)
    description = Column(Text, nullable=True)

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}audit_log_table", "table_name"),
        Index(f"idx_{settings.database.db_table_prefix}audit_log_user", "user_id"),
        Index(f"idx_{settings.database.db_table_prefix}audit_log_row", "table_name", "table_row_id"),
    )


class SystemNotification(Base):
    __raw_tablename__ = "system_notification"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}user.id"), nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=func.now())

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}system_notification_user", "user_id"),
    )


class HeuristicRule(Base):
    __raw_tablename__ = "heuristic_rule"

    id = Column(Integer, primary_key=True, index=True)
    rule_type = Column(String(7), nullable=False)  # REGEX, KEYWORD, BASE64
    pattern = Column(Text, nullable=False)
    status = Column(String(14), nullable=False, default="ACTIVE")  # ACTIVE, PENDING_REVIEW
    created_at = Column(DateTime, nullable=False, default=func.now())

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}heuristic_rule_type", "rule_type"),
    )


class Document(Base):
    __raw_tablename__ = "document"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    file_path = Column(String(510), nullable=False)
    file_hash = Column(String(64), nullable=False)
    owner_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}user.id"), nullable=False)
    status = Column(String(10), nullable=False, default="PENDING")  # PENDING, APPROVED, REJECTED, ARCHIVED, INGESTED, RETIRED, REMOVED
    version = Column(Integer, nullable=False, default=1)
    parent_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}document.id"), nullable=True)
    summary = Column(Text, nullable=True)
    expiry_date = Column(DateTime, nullable=True)
    created_at = Column(DateTime, nullable=False, default=func.now())

    # Relationships
    owner = relationship("User")
    approvals = relationship("DocumentApproval", back_populates="document", cascade="all, delete-orphan")
    parent = relationship("Document", remote_side=[id], backref="versions")
    access_scopes = relationship("DocumentAccessScope", back_populates="document", cascade="all, delete-orphan")

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}document_hash", "file_hash"),
        Index(f"idx_{settings.database.db_table_prefix}document_owner", "owner_id"),
        Index(f"idx_{settings.database.db_table_prefix}document_parent", "parent_id"),
        Index(f"idx_{settings.database.db_table_prefix}document_status", "status"),
    )


class DocumentApproval(Base):
    __raw_tablename__ = "document_approval"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}document.id"), nullable=False)
    approver_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}user.id"), nullable=False)
    status = Column(String(8), nullable=False, default="PENDING")  # PENDING, APPROVED, REJECTED
    rejection_reason = Column(String(100), nullable=True)
    rejection_text = Column(Text, nullable=True)

    # Relationships
    document = relationship("Document", back_populates="approvals")
    approver = relationship("User")

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}document_approval_doc", "document_id"),
        Index(f"idx_{settings.database.db_table_prefix}document_approval_appr", "approver_id"),
    )


class DocumentAccessScope(Base):
    """
    Each row grants RAG access to a specific scope for a document.
    access_type: self | team | department | organisation | special
    access_identifier:
      - self       → owner's user_id
      - team       → team_id
      - department → department_id
      - organisation → NULL (visible to all)
      - special    → user_id of the person granted access
    """
    __raw_tablename__ = "document_access_scope"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}document.id"), nullable=False)
    access_type = Column(String(12), nullable=False)  # self, team, department, organisation, special
    access_identifier = Column(Integer, nullable=True)  # NULL for organisation
    status = Column(String(8), nullable=False, default="ACTIVE")  # ACTIVE, INACTIVE
    created_at = Column(DateTime, nullable=False, default=func.now())

    # Relationships
    document = relationship("Document", back_populates="access_scopes")

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}doc_access_scope_doc", "document_id"),
        Index(f"idx_{settings.database.db_table_prefix}doc_access_scope_type", "access_type"),
        Index(f"idx_{settings.database.db_table_prefix}doc_access_scope_ident", "access_identifier"),
    )


class DocumentAccessHistory(Base):
    __raw_tablename__ = "document_access_history"

    id = Column(Integer, primary_key=True, index=True)
    document_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}document.id"), nullable=False)
    changed_by_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}user.id"), nullable=False)
    old_access_type = Column(String(12), nullable=True)
    new_access_type = Column(String(12), nullable=False)
    old_owner_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}user.id"), nullable=True)
    new_owner_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}user.id"), nullable=True)
    timestamp = Column(DateTime, nullable=False, default=func.now())

    # Relationships
    document = relationship("Document")
    changed_by = relationship("User", foreign_keys=[changed_by_id])
    old_owner = relationship("User", foreign_keys=[old_owner_id])
    new_owner = relationship("User", foreign_keys=[new_owner_id])

    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}doc_access_hist_doc", "document_id"),
    )


class ChatSession(Base):
    __raw_tablename__ = "chat_session"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}user.id"), nullable=False)
    title = Column(String(255), nullable=True)
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, nullable=False, default=func.now())
    
    # Relationships
    user = relationship("User", back_populates="chat_sessions")
    messages = relationship("ChatMessage", back_populates="session", cascade="all, delete-orphan")
    
    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}chat_session_user", "user_id"),
    )


class ChatMessage(Base):
    __raw_tablename__ = "chat_message"
    
    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey(f"{settings.database.db_table_prefix}chat_session.id"), nullable=False)
    role = Column(String(20), nullable=False)  # user, assistant
    content = Column(Text, nullable=False)
    created_at = Column(DateTime, nullable=False, default=func.now())
    
    # Relationships
    session = relationship("ChatSession", back_populates="messages")
    
    __table_args__ = (
        Index(f"idx_{settings.database.db_table_prefix}chat_message_session", "session_id"),
    )

