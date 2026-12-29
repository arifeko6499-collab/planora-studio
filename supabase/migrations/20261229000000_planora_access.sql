-- Planora Studio access schema (Supabase Postgres)
-- Buyers purchase app access in tiers: Pro ($14.99 once, personal/creator
-- use) and Studio Reseller ($29.99 once, commercial + white-label rights).
-- Entitlement is written ONLY by the server
-- (service role) from verified Paddle webhooks. Clients can read their own
-- profile/entitlement/drafts and manage their own drafts — never grant access.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users (id) on delete cascade,
  google_sub text unique,
  email text not null unique,
  display_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);

create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  product text not null default 'planora-studio-pro'
    check (product in ('planora-studio-pro', 'planora-studio-reseller')),
  tier text not null default 'pro' check (tier in ('pro', 'studio')),
  status text not null default 'active' check (status in ('active', 'revoked')),
  source text not null default 'paddle',
  paddle_transaction_id text,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (profile_id, product)
);

create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles (id) on delete set null,
  paddle_transaction_id text unique,
  paddle_event_id text unique,
  product text not null default 'planora-studio-pro',
  tier text not null default 'pro' check (tier in ('pro', 'studio')),
  paddle_price_id text,
  amount_usd numeric(10, 2),
  currency text default 'USD',
  status text not null default 'completed',
  raw_event jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.planner_drafts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  config jsonb not null,
  page_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.webhook_events (
  event_id text primary key,
  event_type text not null,
  processed_at timestamptz not null default now()
);

create index if not exists entitlements_profile_idx on public.entitlements (profile_id);
create index if not exists purchases_profile_idx on public.purchases (profile_id);
create index if not exists planner_drafts_profile_idx on public.planner_drafts (profile_id, updated_at desc);

alter table public.profiles enable row level security;
alter table public.entitlements enable row level security;
alter table public.purchases enable row level security;
alter table public.planner_drafts enable row level security;
alter table public.webhook_events enable row level security;

-- Helper: profile id for the signed-in Supabase Auth user.
create or replace function public.current_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.profiles where auth_user_id = auth.uid()
$$;

-- Profiles: read/update own row only. Inserts happen server-side (service role).
drop policy if exists "profiles read own" on public.profiles;
create policy "profiles read own" on public.profiles
  for select using (auth_user_id = auth.uid());
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles
  for update using (auth_user_id = auth.uid()) with check (auth_user_id = auth.uid());

-- Entitlements: read own only. No client insert/update/delete — the Paddle
-- webhook (service role, bypasses RLS) is the only writer.
drop policy if exists "entitlements read own" on public.entitlements;
create policy "entitlements read own" on public.entitlements
  for select using (profile_id = public.current_profile_id());

-- Purchases: read own only.
drop policy if exists "purchases read own" on public.purchases;
create policy "purchases read own" on public.purchases
  for select using (profile_id = public.current_profile_id());

-- Drafts: full CRUD on own rows.
drop policy if exists "drafts read own" on public.planner_drafts;
create policy "drafts read own" on public.planner_drafts
  for select using (profile_id = public.current_profile_id());
drop policy if exists "drafts insert own" on public.planner_drafts;
create policy "drafts insert own" on public.planner_drafts
  for insert with check (profile_id = public.current_profile_id());
drop policy if exists "drafts update own" on public.planner_drafts;
create policy "drafts update own" on public.planner_drafts
  for update using (profile_id = public.current_profile_id())
  with check (profile_id = public.current_profile_id());
drop policy if exists "drafts delete own" on public.planner_drafts;
create policy "drafts delete own" on public.planner_drafts
  for delete using (profile_id = public.current_profile_id());

-- webhook_events: no client policies at all (service role only).

-- Highest active tier for the signed-in user ('free' when none).
create or replace function public.current_tier()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select case
    when bool_or(tier = 'studio') then 'studio'
    when bool_or(tier = 'pro') then 'pro'
    else 'free'
  end
  from public.entitlements
  where profile_id = public.current_profile_id() and status = 'active'
$$;
