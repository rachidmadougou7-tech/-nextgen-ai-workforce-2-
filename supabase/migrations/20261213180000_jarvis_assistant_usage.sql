-- JARVIS assistant: per-user daily request budget.
create table if not exists public.jarvis_daily_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default (now() at time zone 'utc')::date,
  request_count integer not null default 0 check (request_count >= 0),
  primary key (user_id, usage_date)
);
alter table public.jarvis_daily_usage enable row level security;
drop policy if exists "Users can read their own JARVIS usage" on public.jarvis_daily_usage;
create policy "Users can read their own JARVIS usage"
  on public.jarvis_daily_usage for select to authenticated
  using (auth.uid() = user_id);

create or replace function public.consume_jarvis_request(max_daily integer default 20)
returns table(allowed boolean, remaining integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  used integer;
  today_utc date := (now() at time zone 'utc')::date;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  insert into public.jarvis_daily_usage(user_id, usage_date, request_count)
  values (auth.uid(), today_utc, 0)
  on conflict (user_id, usage_date) do nothing;

  select request_count into used
  from public.jarvis_daily_usage
  where user_id = auth.uid() and usage_date = today_utc
  for update;

  if used >= max_daily then
    return query select false, 0;
    return;
  end if;

  update public.jarvis_daily_usage
  set request_count = request_count + 1
  where user_id = auth.uid() and usage_date = today_utc;

  return query select true, greatest(0, max_daily - used - 1);
end;
$$;
revoke all on function public.consume_jarvis_request(integer) from public;
grant execute on function public.consume_jarvis_request(integer) to authenticated;
