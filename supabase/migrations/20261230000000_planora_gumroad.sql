-- Planora Gumroad licence-key access.
-- The server already works on the existing schema (key hash binding in
-- purchases.paddle_event_id, `gumroad:<sale_id>` transaction ids,
-- source='gumroad'), so this migration is optional housekeeping: it adds
-- properly named Gumroad columns and backfills them from the binding
-- values above. Run it in the Supabase SQL editor when convenient; the
-- app does not depend on it.

alter table public.purchases
  add column if not exists gumroad_sale_id text,
  add column if not exists gumroad_product_id text,
  add column if not exists gumroad_license_key_hash text;
alter table public.entitlements
  add column if not exists gumroad_sale_id text;

update public.purchases
  set gumroad_license_key_hash = substring(paddle_event_id from 13),
      gumroad_sale_id = substring(paddle_transaction_id from 9),
      gumroad_product_id = paddle_price_id
  where paddle_event_id like 'gumroad-key:%'
    and paddle_transaction_id like 'gumroad:%';

update public.entitlements
  set gumroad_sale_id = substring(paddle_transaction_id from 9)
  where source = 'gumroad'
    and paddle_transaction_id like 'gumroad:%';

create unique index if not exists purchases_gumroad_license_key_hash_idx
  on public.purchases (gumroad_license_key_hash)
  where gumroad_license_key_hash is not null;
