-- Planora tiers upgrade for databases created before Studio Reseller existed.
-- Adds tier columns; legacy 'planora-studio-full' rows become Pro.
-- RLS is unchanged: clients read only their own rows and can never insert or
-- update entitlements/purchases — only the Paddle webhook (service role)
-- grants or revokes a tier.

alter table public.entitlements
  add column if not exists tier text not null default 'pro';
alter table public.purchases
  add column if not exists tier text not null default 'pro',
  add column if not exists paddle_price_id text;

update public.entitlements
  set product = 'planora-studio-pro', tier = 'pro'
  where product = 'planora-studio-full';
update public.purchases
  set product = 'planora-studio-pro', tier = 'pro'
  where product = 'planora-studio-full';

alter table public.entitlements
  drop constraint if exists entitlements_tier_check,
  add constraint entitlements_tier_check check (tier in ('pro', 'studio')),
  drop constraint if exists entitlements_product_check,
  add constraint entitlements_product_check
    check (product in ('planora-studio-pro', 'planora-studio-reseller'));
alter table public.purchases
  drop constraint if exists purchases_tier_check,
  add constraint purchases_tier_check check (tier in ('pro', 'studio'));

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
