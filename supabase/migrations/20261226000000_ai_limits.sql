-- Limits on live AI calls, held here so they work across server instances.
alter table public.sessions add column ai_calls integer not null default 0;

-- One counter per Manila day for the whole app. No session or patient data.
create table public.ai_usage (
  day date primary key,
  calls integer not null default 0
);

alter table public.ai_usage enable row level security;
revoke all on public.ai_usage from anon, authenticated;
grant select, insert, update, delete on public.ai_usage to service_role;

-- Counts one call against both limits, or neither. The row locks make simultaneous claims wait their turn.
create function public.claim_ai_call(p_patient_hash text, p_session_limit integer, p_day_limit integer)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform 1 from public.sessions
    where patient_hash = p_patient_hash and expires_at > now() and ai_calls < p_session_limit
    for update;
  if not found then
    return false;
  end if;

  insert into public.ai_usage as u (day, calls)
    values ((now() at time zone 'Asia/Manila')::date, 1)
    on conflict (day) do update set calls = u.calls + 1 where u.calls < p_day_limit;
  if not found then
    return false;
  end if;

  update public.sessions set ai_calls = ai_calls + 1 where patient_hash = p_patient_hash;
  return true;
end;
$$;

revoke all on function public.claim_ai_call(text, integer, integer) from public, anon, authenticated;
grant execute on function public.claim_ai_call(text, integer, integer) to service_role;
