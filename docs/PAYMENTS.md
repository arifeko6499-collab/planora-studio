# Payments — Paddle (global, seller based in Kuwait)

Planora Studio sells **app access** worldwide in USD through Paddle, the
merchant of record. Paddle handles checkout, applicable sales tax/VAT,
invoices, and fraud screening. There is no local-gateway path: one global
Paddle checkout inside the app.

## Economics

- Prices: **Pro $14.99 one-time** (personal/creator use) and
  **Studio Reseller $29.99 one-time** (commercial rights + white-label),
  no subscription for either. Buying Studio after Pro upgrades the account.
- Paddle fee: **5% + $0.50 per transaction** → about **$1.25** on Pro
  (leaving roughly **$13.74**) and about **$2.00** on Studio Reseller
  (leaving roughly **$27.99**), before any tax Paddle must remit from the
  price. Decide in Paddle whether prices are tax-inclusive or exclusive.
- Payouts: monthly, **minimum $100**, by wire transfer or Payoneer.
  Kuwait is a supported seller country; complete Paddle's identity and
  payout verification with your Kuwait details.

## Setup checklist (seller account required)

1. Create a Paddle Billing account (sandbox first: sandbox-vendors.paddle.com).
2. Catalog → create product "Planora Studio Pro" with a **one-time price
   $14.99 USD** and product "Planora Studio Reseller" with a **one-time
   price $29.99 USD**. Copy both price IDs (`pri_…`).
3. Developer tools → Authentication → create a **client-side token**
   (`test_…` sandbox, `live_…` production).
4. Checkout settings → add your app domain as an approved domain.
5. Developer tools → Notifications → add destination
   `https://YOUR-DOMAIN/api/paddle/webhook`, subscribe to
   `transaction.completed` and `adjustment.created`, copy the destination
   secret (`pdl_ntfset_…`).
6. Google Cloud Console → create an OAuth **web** client ID with your domain
   as an authorized JavaScript origin.
7. Set environment variables (see `.env.example`):
   - Browser build: `VITE_GOOGLE_CLIENT_ID`, `VITE_PADDLE_CLIENT_TOKEN`,
     `VITE_PADDLE_PRO_PRICE_ID`, `VITE_PADDLE_STUDIO_PRICE_ID`,
     `VITE_PADDLE_ENVIRONMENT=sandbox`
   - Server: `GOOGLE_CLIENT_ID`, `PLANORA_SESSION_SECRET` (long random),
     `PADDLE_WEBHOOK_SECRET`, `PADDLE_PRO_PRICE_ID`, `PADDLE_STUDIO_PRICE_ID`
     (`PADDLE_PRICE_ID` still works as the legacy Pro alias)
8. Test in sandbox: sign in with Google → Unlock Pro → pay with a Paddle
   test card → Pro activates automatically; then buy Studio Reseller on the
   same account → tier upgrades to Studio (webhook → server entitlement).
9. Go live: swap to live token/prices/secret, `VITE_PADDLE_ENVIRONMENT=production`,
   rebuild, and make one real test purchase per tier, then refund one to
   verify the refund path deactivates only that tier.

## How access works

1. Buyer signs in with Google (server verifies the ID token).
2. Paddle.js overlay checkout opens with `customData.user_id` = account ID.
3. Paddle sends `transaction.completed` to `/api/paddle/webhook`; the server
   verifies the `Paddle-Signature` HMAC and grants the tier that matches the
   purchased price ID (Pro or Studio) to that user. Tier never comes from
   client claims.
4. The app polls `/api/me` until the purchased tier is active. Refunds
   (`adjustment.created`) revoke only that transaction's tier — refunding
   Studio keeps an earlier Pro purchase, and vice versa.
5. Server-side export (`/api/export`) enforces the gate: free accounts get
   3 modules with corner credit; Pro/Studio get all 12 with no watermark;
   custom logo upload, custom background photo and white-label handle exports require Studio Reseller; Pro has neither custom logo nor background photo.

## Demo mode

`PLANORA_DEMO=true` + `VITE_PLANORA_DEMO=true` enables a clearly labelled
demo login and demo unlock for testing without any account. **Never enable
demo mode in production.**
