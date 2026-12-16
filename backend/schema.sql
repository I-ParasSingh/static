create table if not exists public.registrations (
 id uuid primary key default gen_random_uuid(),
 name text not null, college text not null, email text not null,
 team text not null, cluster text not null, event text not null,
 created_at timestamptz not null default now(),
 admin_email_status text not null default 'pending',
 participant_email_status text not null default 'pending',
 unique(email, cluster, event)
);
alter table public.registrations enable row level security;
revoke all on public.registrations from anon, authenticated;
