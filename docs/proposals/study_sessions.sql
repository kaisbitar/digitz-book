-- NOT APPLIED. WAITING FOR KAIS. A draft by an agent, not run on any database.
--
-- It is kept here and not in supabase/migrations on purpose: `supabase db push`
-- applies everything in that folder. Move it there only after the decision, as
-- supabase/migrations/<date>_study_sessions.sql, and try it on a test project.
--
-- One row per study session; only its owner can read or change it.

create table if not exists public.study_sessions (
    user_id uuid not null default auth.uid() references auth.users on delete cascade,
    id text not null check (char_length(id) <= 64),  -- made in the browser
    title text not null default '' check (char_length(title) <= 80),
    -- tabs, searches, opened verses, active times, conversation. No Quran text.
    data jsonb not null default '{}'::jsonb check (octet_length(data::text) <= 500000),
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    primary key (user_id, id)
);

create index if not exists study_sessions_recent
    on public.study_sessions (user_id, updated_at desc);

alter table public.study_sessions enable row level security;
revoke all on public.study_sessions from anon;

create policy "Readers see their own sessions"
    on public.study_sessions for select to authenticated
    using (auth.uid() = user_id);

create policy "Readers add their own sessions"
    on public.study_sessions for insert to authenticated
    with check (auth.uid() = user_id);

create policy "Readers change their own sessions"
    on public.study_sessions for update to authenticated
    using (auth.uid() = user_id)
    with check (auth.uid() = user_id);

create policy "Readers delete their own sessions"
    on public.study_sessions for delete to authenticated
    using (auth.uid() = user_id);
