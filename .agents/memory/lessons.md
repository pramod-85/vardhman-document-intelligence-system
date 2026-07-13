# Lessons

- **2026-07-06**: JWT payload was missing the `"role"` claim, causing the frontend to default to `'USER'` role. → Always check that all attributes used by the client for routing and logic (such as user roles or permissions) are included in the generated JWT token payload. → The client cannot infer roles without explicit claims, and defaulting to a restricted role breaks authorization checks.
- **2026-07-06**: Configuration keys used in frontend (`max_upload_size`, `escalation_reminder_days`, etc.) did not match database seed keys (`max_file_size_mb`, `approval_reminder_days`, etc.) and had different units (bytes vs MB). → Always cross-reference frontend UI state keys and units with the exact database seed schemas. → Mismatched keys cause HTTP 404 errors, and unit mismatches break database validation.
- **2026-07-06**: URL mapping was previously managed via local state. Switching to direct paths `/configurations` required React Router parameters. → Use standard router params (`:tab`) with `useParams` and `useNavigate` to keep UI tabs in sync with browser URLs. → URL routing provides authorization-guard redirections and enables direct link bookmarking.
- **2026-07-06**: Refactoring a complex admin dashboard panel into dedicated sub-routes (/admin/list, /admin/add, /admin/edit) requires matching loader triggers. → Set state loaders (`fetchAdmins`) to run on both the list view and the sub-edit view to ensure reference entities are loaded before fields are populated.
- **2026-07-06**: Setting thresholds to invalid values (like 0) requires solid checks. → Always implement double-ended validation constraints (both on the React client side and Python FastAPI backend side) for critical database settings (like max file upload thresholds) to ensure consistent user feedback and API integrity.
- **2026-07-11**: Declared `teamObj` using the `teams` state list before the state list was initialized by `useState` in `Teams.tsx`. → Always define derived variables (such as searches or filters on state arrays) *after* the `useState` declarations of the referenced arrays. → Accessing state variables in the temporal dead zone before initialization throws a runtime ReferenceError and causes React components to render a blank/black page.




