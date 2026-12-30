# Payments — Polar checkout (primary), Gumroad licence keys (second route)

Planora Studio sells **app access** worldwide in USD. The primary purchase
route is Polar (merchant of record, account approved 2026-12-30): buyers
sign in with Google, check out through a server-created Polar Checkout
Session bound to their account, and the signed `order.paid` webhook
activates their tier automatically. Gumroad licence-key redeem remains
available as the second route (below). Paddle rejected the seller
application on 2026-12-30 (final), so Paddle checkout is hidden from the
public UI; its webhook code remains wired server-side (sandbox).

## Polar setup (dashboard + Vercel env, secrets never in chat/repo)

1. Polar dashboard (organisation `arvi-studio`) → Catalog → Products:
   confirm **Planora Studio Pro $14.99 one-time** and **Planora Studio
   Reseller $29.99 one-time**; copy each product UUID.
2. Settings → Access Tokens: create an organization access token with
   `checkouts:write` scope.
3. Settings → Webhooks: create endpoint
   `https://planora-studio-blond.vercel.app/api/polar/webhook`, format
   raw, events `order.paid` + `order.refunded` (API version 2026-10);
   copy the `whsec_…` signing secret when shown (shown once).
4. In Vercel (project planora-studio, Production + Preview) set:
   `POLAR_ACCESS_TOKEN`, `POLAR_WEBHOOK_SECRET`, `POLAR_PRO_PRODUCT_ID`,
   `POLAR_STUDIO_PRODUCT_ID` (optionally `POLAR_ORGANIZATION_ID`).
   Redeploy, then check `GET /api/health` reports
   `polarCheckoutConfigured: true` and `polarWebhookConfigured: true`.
5. Verify without buying: sign in, click a buy button, confirm Polar
   checkout opens with the correct product/price and prefilled email;
   do not complete a real-money purchase for testing.

Until those env vars exist, buy buttons fall back to Gumroad checkout
with an explanatory message, so sales never hit a dead button.

## How Polar access works

1. Buyer signs in with Google, clicks Unlock Pro / Get Studio.
2. Server (`POST /api/polar/checkout`) creates a Checkout Session via
   `POST https://api.polar.sh/v1/checkouts/` with the tier's product,
   `external_customer_id` = Supabase profile id, prefilled email/name,
   metadata `planora_profile_id`/`planora_tier`, success URL
   `/pricing?polar=success&checkout_id={CHECKOUT_ID}`. The browser is
   redirected to Polar's hosted checkout; the access token never
   reaches the browser.
3. Polar posts `order.paid` to `/api/polar/webhook`. The server verifies
   the Standard Webhooks signature over the raw body (both documented
   key schemes), maps the purchased **product ID** to the tier (never
   metadata claims), resolves the profile from metadata/external id
   (email fallback for checkout-link purchases), and grants entitlement
   in Supabase (`source='polar'`, transaction `polar:<order_id>`).
   Unbound paid orders (no matching profile) grant nothing and are
   acked 202 for manual support binding. Persistence failures return
   503 so Polar retries; duplicate deliveries are idempotent.
4. Full `order.refunded` revokes only that order's tier (another
   completed purchase of the same tier, e.g. via Gumroad, keeps access
   active). Partial refunds keep access.
5. The success redirect is not proof of payment; the pricing page
   re-reads `/api/me` while the webhook lands.

## Gumroad products and prices (unchanged)

- **Pro $14.99 one-time** — https://arifeko.gumroad.com/l/planora-pro
  (product ID `JPvmmzwy4NcIw7EpfybIvw==`). Personal/creator use, all 12
  modules, no watermark, brand colours. No custom logo, no gallery
  background, no resale rights.
- **Studio Reseller $29.99 one-time** —
  https://arifeko.gumroad.com/l/planora-studio-reseller
  (product ID `B-4GwDKNqKYvbQ2blkCCig==`). Everything in Pro plus custom
  logo, gallery background, white-label cover/footer, commercial right
  to sell exported planners, priority 2027+ updates.
- No subscription for either tier. Buying Studio after Pro upgrades the
  account; refunding one tier never removes the other.

Product IDs are public identifiers, not secrets. They can be overridden
with `GUMROAD_PRO_PRODUCT_ID` / `GUMROAD_STUDIO_PRODUCT_ID` if the
products are ever recreated.

## How Gumroad access works

1. Buyer pays on Gumroad and receives a licence key (the Gumroad product
   must have licence-key generation enabled).
2. Buyer signs in with Google in Planora (server verifies the ID token).
3. Buyer pastes the key in the redeem box on `/pricing`.
4. Server verifies the key with Gumroad's official API
   (`POST https://api.gumroad.com/v2/licenses/verify`, `product_id` +
   `license_key`, `increment_uses_count=false`). Products created after
   9 Jan 2023 require `product_id`, not the permalink.
5. Rejected: unknown keys, keys for other products, and purchases that
   are refunded, chargebacked, or disputed (unless the dispute was won).
   Gumroad returns `success:true` even for refunded purchases, so the
   purchase flags decide.
6. On success the tier is granted in Supabase (`entitlements`,
   `source='gumroad'`). One key opens one Google account: only a SHA-256
   hash of the key is stored, bound to the first account that redeems it.
   Re-redeeming on the same account is idempotent.
7. Server-side export (`/api/export`) enforces the gate: free accounts
   get 3 modules with corner credit; Pro/Studio get all 12 with no
   watermark; custom logo, custom background photo and white-label
   handle require Studio Reseller.

## Gumroad refunds

- Redeeming a refunded/chargebacked/disputed key is rejected and revokes
  any access that key previously opened.
- Set the Gumroad Ping URL (Gumroad settings → Advanced → Ping) to
  `https://planora-studio-blond.vercel.app/api/gumroad/ping` so refund
  pings revoke access automatically. Pings are unauthenticated, so the
  server re-verifies the licence key with Gumroad's API before revoking
  anything; sale pings never grant access (granting needs the buyer to
  sign in and redeem, which binds the key to their account).
- Without the ping, a refund is picked up the next time the key is
  redeemed/re-checked. The raw key is never stored, so Planora cannot
  re-verify a key the buyer is not presenting.

## Database note

The current Supabase schema has no dedicated Gumroad columns, so binding
uses existing columns (`purchases.paddle_event_id` unique =
`gumroad-key:<sha256>`, transaction ids `gumroad:<sale_id>`,
`source='gumroad'`). Optional housekeeping migration
`supabase/migrations/20261230000000_planora_gumroad.sql` adds properly
named columns and backfills them; the app does not depend on it.

## Seller checklist before publishing the Gumroad products

1. Licence-key generation enabled on both products.
2. Product content/receipt tells buyers: open Planora, sign in with
   Google, redeem the licence key on the pricing page.
3. Ping URL set as above.
4. Publish both products, then one real test purchase + redeem + refund
   to verify grant and revoke end to end.

## Demo mode

`PLANORA_DEMO=true` + `VITE_PLANORA_DEMO=true` enables a clearly labelled
demo login and demo unlock for testing without any account. **Never enable
demo mode in production.**
