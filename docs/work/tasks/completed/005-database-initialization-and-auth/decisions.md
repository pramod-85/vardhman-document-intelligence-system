# Decisions: 005-database-initialization-and-auth

## Decisions
1. **Password Hashing**: Shifted from `passlib[bcrypt]` to direct `bcrypt` calls to resolve AttributeError on newer Python versions (3.14).
2. **YAML Quote Strategy**: Use single quotes in `config.yaml` for string variables containing special characters like `$` to prevent parser scanner exceptions.
3. **Poetry Packaging Mode**: Disabled package packaging mode in `pyproject.toml` since the backend is a service, not a publishable library.
