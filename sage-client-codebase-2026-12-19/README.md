# Sage Client — Blog Optimizer

Public blog optimizer by Four Winds Marketing. Authors paste a post they wrote (English or Spanish); Sage Client optimizes it for SEO/AEO/GEO while preserving the author's voice and reading level. Draft only, never auto-publishes.

Separate from Sage Content Generator (Rachel/A-1): separate repo, Vercel project, Supabase project, and Gemini API key.

## Setup (in order)
1. Upload these files to the GitHub repo `sage-client` (keep folder structure: `api/`, `public/`, `package.json`).
2. Vercel: Add New → Project → Import `sage-client` → Framework Preset: Other → Deploy.
3. Supabase: create a NEW project (not the Sage one). Run this in SQL Editor:

```sql
create table usage_log (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  email text,
  created_at timestamptz default now()
);
alter table usage_log enable row level security;
```

4. Supabase → Authentication → Providers → Email: for invite-only beta, turn OFF "Allow new users to sign up" and invite users manually from Authentication → Users → Invite.
5. Gemini: create a separate API key for Sage Client with its own billing cap.
6. Vercel → Project → Settings → Environment Variables, add:
   - `GEMINI_API_KEY` (Sage Client key)
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only; enables the usage cap/log)
   - `FREE_LIMIT` (optional, default 5)
   Then redeploy (Deployments → ⋯ → Redeploy).
7. Domain: Vercel → Settings → Domains → add `client.fourwindsmarketing.us`; add the DNS record Vercel shows in Cloudflare.
8. Supabase → Authentication → URL Configuration: set Site URL to the live domain.

## Notes
- Free limit counts rows in `usage_log` per user; raise a user's limit by deleting rows or raising FREE_LIMIT.
- Without `SUPABASE_SERVICE_ROLE_KEY`, the cap/log is skipped (testing only — do not open to the public without it).
- Prompt lives in `api/generate.js`.
