# Findings: 005-database-initialization-and-auth

## Findings
- **Bcrypt compatibility**: Passlib 1.7.4 depends on private internal properties of the `bcrypt` library (`__about__.__version__`) which are removed in bcrypt 4.0+. Resorting to direct invocation of `bcrypt.hashpw` and `bcrypt.checkpw` is more robust.
- **Alembic template**: The default script template for Alembic version files must use `${repr(down_revision)}` rather than `'${down_revision}'` to handle `None` values without generating invalid string `'None'` revisions.
