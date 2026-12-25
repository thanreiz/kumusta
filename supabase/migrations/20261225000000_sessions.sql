-- One row per demo connection between a doctor and a patient. Synthetic data only.
-- Reached only by the app server with the secret key: no public policies on purpose.
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  doctor_hash text not null unique,
  invite_hash text unique,
  patient_hash text unique,
  rev integer not null default 0,
  approval jsonb,
  alerts jsonb not null default '[]'::jsonb,
  requests jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index sessions_expires_at on public.sessions (expires_at);

alter table public.sessions enable row level security;
revoke all on public.sessions from anon, authenticated;
grant select, insert, update, delete on public.sessions to service_role;
