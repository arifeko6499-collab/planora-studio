# Deploy Planora Studio

Planora is one Node service: it serves the built frontend and the `/api/*`
access endpoints. Any host that runs Node 20+ works (Railway, Render,
Fly.io, a VPS, etc.). HTTPS is required for Google sign-in and Paddle.

## Steps

1. Set environment variables from `.env.example` (production values,
   demo mode **off**). Browser `VITE_*` values are baked in at build time.
2. Build and start:

   ```bash
   npm ci
   npm run build
   npm start        # listens on $PORT, default 3000
   ```

3. Point your domain at the service with HTTPS.
4. Register the domain in Google OAuth (authorized JavaScript origin) and
   Paddle checkout settings (approved domain).
5. Create the Paddle notification destination
   `https://YOUR-DOMAIN/api/paddle/webhook`.
6. Verify: `GET /api/health` shows Google and Paddle configured, demo off.
7. Sandbox purchase test, then switch Paddle to production values and rebuild.

## Data

Entitlements live in `PLANORA_DATA_DIR/store.json` (default `./data`).
Back this file up, or mount a persistent volume at that path. It contains
user IDs, emails, and entitlement status — no payment card data (Paddle
holds that).

## Notes

- Drafts/history are browser-local by design; there is no cloud sync.
- Custom background photo and white-label logo (both Studio only) exports are
  generated in the browser after the server confirms the tier via `/api/me`;
  standard exports are generated and gated on the server via `/api/export`.
