# Mistakes: 005-database-initialization-and-auth

## Mistakes
- **Prompt improver scope**: The prompt-improver rewrite in stage 1 initially focused on planning but did not include the explicit command to initialize the task files in the project task directory system, causing them to be missed during execution.
- **YAML Escape Sequence**: Did not check if double quotes processed backslash escapes differently in YAML, which led to a parsing scanner error on `$`.
