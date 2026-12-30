-- Planora Polar checkout (primary route).
-- The server already works on the existing schema (`polar:<order_id>`
-- transaction ids, `polar-event:<webhook-id>` event ids, source='polar'),
-- so this migration is optional housekeeping: properly named Polar
-- columns, backfilled from the binding values above. Run it in the
-- Supabase SQL editor when convenient; the app does not depend on it.

alter table public.purchases
  add column if not exists polar_order_id text,
  add column if not exists polar_product_id text;
alter table public.entitlements
  add column if not exists polar_order_id text;

update public.purchases
  set polar_order_id = substring(paddle_transaction_id from 7),
      polar_product_id = paddle_price_id
  where paddle_transaction_id like 'polar:%';

update public.entitlements
  set polar_order_id = substring(paddle_transaction_id from 7)
  where source = 'polar'
    and paddle_transaction_id like 'polar:%';

create unique index if not exists purchases_polar_order_id_idx
  on public.purchases (polar_order_id)
  where polar_order_id is not null;
