# Student Community, Doubt-Solving & Moderation Setup

## Why No Fake Forum Posts Exist on Static GitHub Pages
Job-Prep is currently deployed as a static GitHub Pages PWA with **no live multi-user database connected**. Rather than seeding fake posts, fake students, or fake accepted answers, the complete multi-user schema is prepared in [supabase/community_schema.sql](../supabase/community_schema.sql) for activation as soon as Supabase Auth is connected.

## Community Guidelines (Enforced Once Live)
1. Respect fellow aspirants — zero harassment, discrimination, or personal attacks.
2. Keep discussions strictly educational (SSC, Railway, Banking, UP Govt Exams).
3. Zero spam, promotional links, leaked exam papers, or pirated copyrighted books/PDFs.
4. Cite official sources (`ssc.gov.in`, `rbi.org.in`, `pib.gov.in`, `up.gov.in`) for factual exam claims.
5. Clearly label AI-drafted explanations (`is_ai_draft = true`) — never auto-publish AI drafts as verified human answers.
6. Community comments never automatically alter official PYQ answer keys; report discrepancies via `community_reports`.

## Reputation & Anti-Abuse Policy (Server-Authoritative)
- `helpful_answer` (+10), `accepted_answer` (+25), `useful_discussion` (+5), `verified_contribution` (+15).
- Enforced server-side via unique constraint `(user_id, event_type, source_ref)` so duplicate rewards cannot be farmed.
- Email addresses and account credentials are never stored on public discussion rows or exposed in contributor profiles.
