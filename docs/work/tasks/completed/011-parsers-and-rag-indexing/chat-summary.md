# Chat Summary: Document Access Control & RAG Indexing

## Conversations
- **2026-07-12**: Discussed dynamic document access control logic. Structured the 4-step allowed ID resolution database architecture. Setup implementation plan and task documentation for RAG indexing.
- **2026-07-13**: Discussed decoupled background cron tasks (polling APPROVED and RETIRED files every 5 minutes) rather than executing inline indexing during review submission. Added the separate `DocumentAccessScope` table to enable dynamic, multi-scope access identifiers (self, team, department, organisation, special) for clean RAG queries. Checked off client-side file format validation.
- **2026-07-13**: Discussed and implemented reusable list helper functions for frontend and backend pagination/sorting (ID descending and Sr. No. display). Fixed ISO datetime strings naive parsing in JS by adding UTC Z indicator. Built in-app user notifications page with popup details and read controls, linking it to the user initials dropdown menu. Added backend notification triggers for review request receipt and ingestion failures.
