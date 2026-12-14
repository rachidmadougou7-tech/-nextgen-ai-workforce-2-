-- Central, privacy-scoped error telemetry for all NEXTGEN specialists.
create table if not exists public.agent_error_events (
  id uuid primary key default gen_random_uuid(),
  trace_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  project_id uuid null references public.projects(id) on delete set null,
  agent_id text not null,
  stage text not null,
  provider text null,
  error_code text not null,
  severity text not null default 'error' check (severity in ('info','warning','error','critical')),
  http_status integer null,
  retryable boolean not null default false,
  message text not null,
  created_at timestamptz not null default now()
);
create index if not exists agent_error_events_user_created_idx
  on public.agent_error_events(user_id, created_at desc);
create index if not exists agent_error_events_trace_idx
  on public.agent_error_events(trace_id);
alter table public.agent_error_events enable row level security;
revoke all on public.agent_error_events from anon, authenticated;
grant select, insert on public.agent_error_events to authenticated;
drop policy if exists "Users can read their own agent diagnostics" on public.agent_error_events;
drop policy if exists "Users can record their own agent diagnostics" on public.agent_error_events;
create policy "Users can read their own agent diagnostics"
  on public.agent_error_events for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can record their own agent diagnostics"
  on public.agent_error_events for insert to authenticated
  with check ((select auth.uid()) = user_id);
