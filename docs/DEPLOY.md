# Deploy Planora Studio

## Vercel (production: planora-studio-blond.vercel.app)

The Vite frontend is served as static files from `dist/`; every `/api/*`
request runs the same Express app used locally (`server/index.mjs`) as a
serverless function via `api/index.mjs` (`vercel.json` rewrites
`/api/:path*` to it with the original path in `__planora_path`, which the
wrapper restores on `req.url`; plain Node functions do not support
Next-style `[...all]` catch-all filenames). `vercel.json` already sets the
build command, output directory, function duration, and SPA fallback
(non-`/api/` routes → `/index.html`). Entitlement, profiles, purchases, and
drafts live in **Supabase** — Vercel's filesystem is ephemeral, so without
Supabase the API deliberately returns `503` instead of using local files.
Demo mode is disabled on Vercel.

### 1. Connect the GitHub repo

In the existing Vercel project **planora-studio-blond**
(Settings → Git):

1. Connect Git repository `arifeko6499-collab/planora-studio`.
2. Set **Production Branch** to `siap-jual` (not `main`).
3. Framework preset: **Vite**. Build command: `npm run build`
   (runs `vite build` plus the server export bundle). Install command:
   `npm ci`. Output directory: `dist`. Node.js version: **26.x**
   (also pinned in `package.json` `engines`).
4. Root directory: repository root (leave `./`).

### 2. Environment variables

Set these in Vercel → Settings → Environment Variables for **Production**
(and Preview only with sandbox/test values). Names only below — never commit
real values. `VITE_*` values are baked in at build time, so redeploy after
changing them.

Browser (public, build-time):

```
VITE_GOOGLE_CLIENT_ID
VITE_PADDLE_CLIENT_TOKEN
VITE_PADDLE_PRO_PRICE_ID
VITE_PADDLE_STUDIO_PRICE_ID
VITE_PADDLE_ENVIRONMENT        sandbox | production
VITE_PLANORA_DEMO              false
VITE_SUPABASE_URL
VITE_SUPABASE_ANON_KEY
```

Server only (secret):

```
GOOGLE_CLIENT_ID               same OAuth web client ID as VITE_GOOGLE_CLIENT_ID
PLANORA_SESSION_SECRET         long random string
PLANORA_DEMO                   false
PADDLE_WEBHOOK_SECRET
PADDLE_PRO_PRICE_ID            pri_… Pro $14.99
PADDLE_STUDIO_PRICE_ID         pri_… Studio Reseller $29.99
SUPABASE_URL
SUPABASE_SERVICE_ROLE_KEY      server only, never expose to the browser
```

Optional/legacy: `VITE_PADDLE_PRICE_ID` and `PADDLE_PRICE_ID` are accepted
as aliases for the Pro price. `SUPABASE_ANON_KEY` is not used by the server.
Do **not** set `PORT` or `PLANORA_DATA_DIR` on Vercel.

### 3. Supabase

Create the project, run the migrations in `supabase/migrations/`, then set
`SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` (and the `VITE_` pair) above.
See `docs/DATABASE.md`.

### 4. Google OAuth

In Google Cloud Console → APIs & Services → Credentials → the OAuth web
client, add Authorized JavaScript origin:

```
https://planora-studio-blond.vercel.app
```

(No redirect URI is needed; sign-in uses Google Identity Services ID
tokens verified by `/api/auth/google`.)

### 5. Paddle

- Approved/checkout domain: `planora-studio-blond.vercel.app`
  (add the custom domain here too when one is attached).
- Notification destination (webhook) URL:

```
https://planora-studio-blond.vercel.app/api/paddle/webhook
```

  Subscribe to `transaction.completed` and refund/adjustment events; put
  the destination secret in `PADDLE_WEBHOOK_SECRET`. See `docs/PAYMENTS.md`.

### 6. Deploy and verify

1. Push to branch `siap-jual` (or Redeploy in Vercel) — production deploys
   from that branch.
2. `GET https://planora-studio-blond.vercel.app/api/health` must show
   `runtime: "vercel"`, `supabaseConfigured: true`,
   `googleConfigured: true`, `paddleWebhookConfigured: true`, both price
   flags true, and `demoMode: false`.
3. Sandbox purchase test end to end (Google login → Paddle checkout →
   tier opens via webhook → export), then switch Paddle values to
   production and redeploy.

## Local / other Node hosts

One Node service serves the built frontend and `/api/*`:

```bash
npm ci
npm run build
npm start        # listens on $PORT, default 3000
```

Locally, without Supabase, entitlement falls back to
`PLANORA_DATA_DIR/store.json` (default `./data`) — demo/local use only.
Back that file up or mount a persistent volume if you self-host.
HTTPS is required for Google sign-in and Paddle on any host.

## Notes

- Custom background photo and white-label logo (both Studio only) exports
  are generated in the browser after the server confirms the tier via
  `/api/me`; standard exports are generated and gated on the server via
  `/api/export` (pre-bundled in `server/exportBundle.mjs` by
  `scripts/build-server-export.mjs`, regenerated on every `npm run build`).
- Session cookies are signed and carry identity; tier is always re-read
  from Supabase on Vercel, so function cold starts lose nothing.
