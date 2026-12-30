# Planora Studio

Bilingual (English / Bahasa Indonesia) digital planner generator, sold as
**hosted app access** — buyers sign in with Google and unlock Pro ($14.99
once, personal/creator use) or Studio Reseller ($29.99 once, commercial
rights + white-label branding) through Polar checkout (Gumroad licence key
also available). No source code is delivered.

Design printable planners from 12 modules and 12 themes, preview every page,
and export print-ready PDF plus fully editable Microsoft Word (.docx) files.

## Features

- 12 modules: daily, weekly, monthly, habits, budget, meals, fitness, study,
  wedding, content, gratitude, to-dos
- 12 built-in cover themes, custom accent/brand colors (Pro/Studio); custom shop logo upload and gallery background photo are Studio only (Pro has neither)
- English and Indonesian planner content, switchable per planner
- A4, A5 and US Letter; portrait or landscape; Monday or Sunday week start
- PDF and native Word (.docx) export; Pro/Studio exports have no watermark
- Free builder (3 modules, corner credit), Pro and Studio Reseller one-time tiers
- Google sign-in; entitlement verified server-side from signed Polar
  webhooks (primary) or Gumroad licence-key redeem
- Drafts and download history stored locally in the browser
- Installable PWA, dark mode, mobile layout

## Run locally

```bash
npm install
npm run build
PLANORA_DEMO=true npm start   # demo login + demo unlock, no real payment
# open http://localhost:3000
```

For frontend development with hot reload: `npm run dev` (port 3000). The API
server (`npm start`) serves the built app plus `/api/*` endpoints.

## Configuration

Copy `.env.example` and fill in your own values. Never commit real secrets.

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_GOOGLE_CLIENT_ID` | browser build | Google sign-in button |
| `GOOGLE_CLIENT_ID` | server | verify Google ID tokens |
| `PLANORA_SESSION_SECRET` | server | sign session cookies |
| `VITE_PADDLE_CLIENT_TOKEN` | browser build | Paddle.js client token (`test_…`/`live_…`) |
| `VITE_PADDLE_PRO_PRICE_ID` | browser build | Pro $14.99 one-time price (`pri_…`) |
| `VITE_PADDLE_STUDIO_PRICE_ID` | browser build | Studio Reseller $29.99 one-time price (`pri_…`) |
| `VITE_PADDLE_ENVIRONMENT` | browser build | `sandbox` or `production` |
| `PADDLE_WEBHOOK_SECRET` | server | verify Paddle webhooks (`pdl_ntfset_…`) |
| `PADDLE_PRO_PRICE_ID` / `PADDLE_STUDIO_PRICE_ID` | server | guard: only these prices grant their tier (`PADDLE_PRICE_ID` = legacy Pro alias) |
| `POLAR_ACCESS_TOKEN` | server | Polar organization token (`checkouts:write`) |
| `POLAR_WEBHOOK_SECRET` | server | verify Polar webhooks (`whsec_…`) |
| `POLAR_PRO_PRODUCT_ID` / `POLAR_STUDIO_PRODUCT_ID` | server | Polar product UUIDs; only these grant their tier |
| `PLANORA_DEMO` / `VITE_PLANORA_DEMO` | both | demo mode for testing only |
| `PORT`, `PLANORA_DATA_DIR` | server | listen port, entitlement store |

See [docs/PAYMENTS.md](docs/PAYMENTS.md) for the Polar/Gumroad setup and
[docs/DEPLOY.md](docs/DEPLOY.md) for deployment.

## Tests

```bash
npm run lint         # TypeScript check
npm test             # Paddle webhook signature + entitlement logic
npm run test:polar   # Polar checkout + webhook (mocked Polar API)
npm run test:gumroad # Gumroad licence-key redeem (mocked Gumroad API)
npm run test:export  # real 15-page PDF/DOCX export, EN + ID, into examples/
```

## License for buyers

Studio Reseller buyers may sell planners they export; Pro is personal/
creator use without resale rights. Nobody may resell or share access to
Planora Studio itself. See the in-app legal page.
