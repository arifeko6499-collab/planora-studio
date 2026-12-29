# Database — Supabase (Postgres + Auth + RLS)

Customer data lives in Supabase Postgres:

| Table | Contents | Who writes |
| --- | --- | --- |
| `profiles` | Google account profile (email, name, avatar) | server (service role) on login |
| `entitlements` | Tier (`pro`/`studio`) access status per profile, one row per tier product | **only** the Paddle webhook via service role |
| `purchases` | Paddle transactions with tier + price ID + raw webhook event | **only** the Paddle webhook via service role |
| `planner_drafts` | Saved planner configurations | owner (RLS) or server |
| `webhook_events` | Processed Paddle event IDs (idempotency) | server only |

Schema and Row Level Security policies:
`supabase/migrations/20261229000000_planora_access.sql` (fresh installs,
includes tiers) and `20261229010000_planora_tiers.sql` (upgrade for
databases created before Studio Reseller; legacy Full rows become Pro).
`public.current_tier()` returns the signed-in user's highest active tier.

RLS rules in short:

- Signed-in users can read their own profile, entitlements, and purchases.
- Users can create/read/update/delete **only their own** planner drafts.
- There is **no client insert/update policy** on `entitlements` or
  `purchases`: a browser can never grant itself paid access. Only the
  signature-verified Paddle webhook, running on the server with the
  service-role key, writes entitlement.

## Setup (seller account required)

1. Create a Supabase project.
2. SQL editor (or `supabase db push`) → run the migration file above.
3. Authentication → enable **Google** provider (same Google OAuth client),
   and email if you want email sign-in later.
4. Project settings → API: copy the project URL, anon key, and
   service-role key into environment variables:

   ```bash
   SUPABASE_URL=                 # https://<project>.supabase.co
   SUPABASE_ANON_KEY=            # public, safe in browser
   SUPABASE_SERVICE_ROLE_KEY=    # SERVER ONLY — never expose to browser
   VITE_SUPABASE_URL=            # same URL for the browser build
   VITE_SUPABASE_ANON_KEY=       # same anon key for the browser build
   ```

5. Restart the server. `GET /api/health` should show
   `supabaseConfigured: true`. Google logins upsert `profiles`, Paddle
   webhooks write `purchases` + `entitlements`, and `/api/drafts` stores
   drafts in Postgres.

## Without Supabase (demo/local)

If the variables are empty, the server falls back to a local JSON store
(`PLANORA_DATA_DIR/store.json`) so demo mode still works end to end.
That fallback is for testing only — production should use Supabase so
entitlements and drafts survive redeploys and are backed up.
