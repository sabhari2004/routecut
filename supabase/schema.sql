-- RouteCut Supabase schema for saved reports and lead capture
create table if not exists public.reports (
  id text primary key,
  created_at timestamptz not null default now(),
  email text not null,
  company_name text not null default '',
  role text not null default '',
  monthly_spend_band text,
  intent text not null default 'share',
  workloads jsonb not null,
  result jsonb not null
);

alter table public.reports enable row level security;
