# Graph Report - .  (2026-07-13)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 84 nodes · 136 edges · 14 communities (12 shown, 2 thin omitted)
- Extraction: 71% EXTRACTED · 29% INFERRED · 0% AMBIGUOUS · INFERRED: 39 edges (avg confidence: 0.71)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_User|User]]
- [[_COMMUNITY_models.py|models.py]]
- [[_COMMUNITY_security.py|security.py]]
- [[_COMMUNITY_BaseModel|BaseModel]]
- [[_COMMUNITY_env.py|env.py]]
- [[_COMMUNITY_get_current_user|get_current_user]]
- [[_COMMUNITY_check_hierarchy_cycle|check_hierarchy_cycle]]
- [[_COMMUNITY_database.py|database.py]]
- [[_COMMUNITY_health_check|health_check]]
- [[_COMMUNITY_backend|backend]]

## God Nodes (most connected - your core abstractions)
1. `User` - 13 edges
2. `login()` - 10 edges
3. `refresh()` - 10 edges
4. `RevokedToken` - 9 edges
5. `AuditLog` - 9 edges
6. `password_update()` - 8 edges
7. `TokenResponse` - 7 edges
8. `seed_data()` - 7 edges
9. `LoginRequest` - 6 edges
10. `TokenRefreshRequest` - 6 edges

## Surprising Connections (you probably didn't know these)
- `login()` --calls--> `create_access_token()`  [INFERRED]
  backend/app/api/auth.py → backend/app/core/security.py
- `login()` --calls--> `create_refresh_token()`  [INFERRED]
  backend/app/api/auth.py → backend/app/core/security.py
- `login()` --calls--> `verify_password()`  [INFERRED]
  backend/app/api/auth.py → backend/app/core/security.py
- `refresh()` --calls--> `create_access_token()`  [INFERRED]
  backend/app/api/auth.py → backend/app/core/security.py
- `refresh()` --calls--> `create_refresh_token()`  [INFERRED]
  backend/app/api/auth.py → backend/app/core/security.py

## Import Cycles
- None detected.

## Communities (14 total, 2 thin omitted)

### Community 0 - "User"
Cohesion: 0.30
Nodes (16): login(), LoginRequest, logout(), password_update(), PasswordUpdateRequest, Session, Log out the current user, blacklisting the active access token immediately., Change the password for the currently logged-in user. (+8 more)

### Community 1 - "models.py"
Cohesion: 0.32
Nodes (10): seed_data(), Department, DepartmentHead, Designation, SystemConfiguration, SystemNotification, Team, TeamLead (+2 more)

### Community 2 - "security.py"
Cohesion: 0.22
Nodes (9): create_access_token(), create_refresh_token(), get_password_hash(), Generate bcrypt hash for a plain text password., Generate a short-lived JWT access token., Generate a long-lived JWT refresh token., Verify a plain password matches the stored bcrypt hash., verify_password() (+1 more)

### Community 3 - "BaseModel"
Cohesion: 0.32
Nodes (6): DatabaseSettings, JWTSettings, RecoverySettings, Settings, BaseModel, BaseSettings

### Community 4 - "env.py"
Cohesion: 0.47
Nodes (5): get_url(), Run migrations in 'offline' mode.      This configures the context with just a U, Run migrations in 'online' mode.      In this scenario we need to create an Engi, run_migrations_offline(), run_migrations_online()

### Community 5 - "get_current_user"
Cohesion: 0.33
Nodes (5): get_current_user(), Session, Dependency to retrieve and validate the current authenticated user., decode_token(), Decode a JWT token and verify its signature.

### Community 6 - "check_hierarchy_cycle"
Cohesion: 0.33
Nodes (4): check_hierarchy_cycle(), Session, Check if assigning proposed_manager_id as the manager of user_id creates a circu, test_cycle_detection()

### Community 8 - "health_check"
Cohesion: 0.40
Nodes (3): health_check(), Session, Health check endpoint to inspect database connection and disk space availability

## Knowledge Gaps
- **1 isolated node(s):** `backend`
  These have ≤1 connection - possible missing edges or undocumented components.
- **2 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `User` connect `User` to `models.py`, `get_current_user`, `check_hierarchy_cycle`?**
  _High betweenness centrality (0.182) - this node is a cross-community bridge._
- **Why does `refresh()` connect `User` to `security.py`, `get_current_user`?**
  _High betweenness centrality (0.070) - this node is a cross-community bridge._
- **Why does `login()` connect `User` to `security.py`?**
  _High betweenness centrality (0.068) - this node is a cross-community bridge._
- **Are the 9 inferred relationships involving `User` (e.g. with `login()` and `LoginRequest`) actually correct?**
  _`User` has 9 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `login()` (e.g. with `create_access_token()` and `create_refresh_token()`) actually correct?**
  _`login()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Are the 5 inferred relationships involving `refresh()` (e.g. with `create_access_token()` and `create_refresh_token()`) actually correct?**
  _`refresh()` has 5 INFERRED edges - model-reasoned connections that need verification._
- **Are the 7 inferred relationships involving `RevokedToken` (e.g. with `LoginRequest` and `logout()`) actually correct?**
  _`RevokedToken` has 7 INFERRED edges - model-reasoned connections that need verification._