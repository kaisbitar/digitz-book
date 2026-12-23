# Accounts, sessions and the assistant: where should they live?

Draft for Kais, 22 December 2026 (issues #61, #62, #63, #64). Written by an AI
agent from reading the code. Nothing was changed in the live Supabase project,
and login was not tried with a real account.

> **Update, 23 December 2026:** the Supabase address in our settings does not
> exist any more, so login and cloud notes had stopped working. Login now lives in
> our API (accounts made on the server, no sign-up), and notes and sessions are kept
> in the browser for each account. The problems 1 to 6 below are about the old
> Supabase login, which was removed. Syncing between devices is still open.

## What we have

- **API:** Express. It serves the Quran and dictionaries from files. No database,
  no login. It now also has the assistant route.
- **Accounts, notes, settings:** the browser talks to Supabase directly. Tables
  `user_notes` and `user_settings`, each with owner-only rules (row level
  security) in `supabase/migrations`.
- **Sessions (new):** saved in the reader's browser only. No account needed.

## What works, what does not (from the code)

The design is sound: a public key in the browser is normal for Supabase when row
level security is on. Whether the live project matches the migration files is
**not checked**. Problems found:

1. **Sign-out leaves data behind.** `authStore.clearBrowserData` calls
   `supabase.auth.clearSession()`, which does not exist in the installed library.
   The error is caught, so the rest is skipped and saved notes stay in the
   browser. A risk on shared computers. **Fix this first.**
2. Login is not reachable from the menu (the avatar button is commented out).
3. The app never calls `initializeAuth`, so it trusts the user saved in the
   browser without checking that the session is still valid.
4. There is no password reset, no data export and no account deletion. EU law
   (GDPR) gives readers the right to access and erase their data.
5. `loadUserSettings` asks for a column `user_id` that the table does not have
   (nothing calls it).
6. One note per reader and word (`unique(user_id, word)`), while the note screen
   is built to show a history.

## Options

| | A. Keep Supabase | B. Supabase for login, our API for data | C. Our own PostgreSQL and login |
| --- | --- | --- | --- |
| Work to sync sessions (my estimate) | 2 to 4 days | 1 to 2 weeks | 3 weeks or more |
| Monthly cost | €0 on Free, about $25 on Pro | the same, plus our server | server from about €5.49, plus backups from about €1.10 |
| Who runs database and backups | Supabase | Supabase | we do |
| Privacy | a US company processes the data, also if the region is in the EU | the same | full control, and full duty |
| Matches #62 (own database) | no | partly | yes |

Prices read on 22 December 2026 from [Supabase](https://supabase.com/pricing) and
[Hetzner](https://www.hetzner.com/cloud/regular-performance/) (smallest server,
1 GB, Helsinki, without VAT). On Supabase Free, a project is paused after a week
without activity, has 500 MB and **no automatic backups**.

## Recommendation: A now, decide on C later

Keep Supabase and add one table for sessions (draft: `study_sessions.sql`, not
applied). Fix the sign-out problem first, add password reset, export and account
deletion, and move to Pro before real readers depend on it (backups). The app
already saves sessions through one small file (`src/sessions/storage.js`), so
moving to our own database later means replacing that file and adding API
routes. Option B costs much of the work of C and keeps the dependency. Choose C
if "no US provider" is a firm aim of the project.

Reading and searching stay open without an account in every option.

## Privacy for readers in the EU, whatever we choose

- Notes, sessions and questions about the Quran can show a person's religious
  views: a special category under GDPR (Article 9). We need a privacy page,
  clear consent before anything is synced or sent to the AI, and data processing
  agreements with each provider.
- The assistant sends questions to Melious (Germany). Its documentation says
  requests stay in the EU, are not used for training and their content is not
  logged; providers may keep short operational logs. These are its claims.
- Our server does not log questions. It keeps a request count per address in
  memory only.
- The app loads a font from Google's servers. We should host it ourselves.

## What the AI costs

With the recommended model, one question costs very roughly €0.002 to €0.01,
plus €0.004 per web search. This assumes about 20,000 input and 1,000 output
tokens per model call and one to four calls per question. **Not measured.** The
server stops at 500 questions a day by default, so the worst day would be a few
euros. See `docs/MODEL-ADVICE.md` in the API repo.

## Questions for Kais

1. Do we keep Supabase (A), use it for login only (B), or leave it (C)?
2. Which region is the current Supabase project in, and who owns the account?
3. Do the live tables and rules match `supabase/migrations`?
4. Where are the app and API hosted, and is a proxy in front of the API?
5. Who pays for the AI, and what is the monthly budget?
6. Who holds the AI key, and who can change the server's `.env`?
7. Who writes and signs the privacy page and the provider agreements?
8. May readers use the assistant without an account?
