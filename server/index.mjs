import express from 'express';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { OAuth2Client } from 'google-auth-library';
import { entitlementActionForEvent, verifyPaddleSignature } from './paddleWebhook.mjs';
import {
  supabaseConfigured,
  supabaseDeleteDraft,
  supabaseGetEntitlement,
  supabaseGrantFromPaddle,
  supabaseListDrafts,
  supabaseRevokeByTransaction,
  supabaseSaveDraft,
  supabaseUpsertProfile,
} from './supabase.mjs';

/**
 * Planora Studio access server.
 *
 * Buyers purchase ACCESS to the hosted app — no source code is delivered.
 * Accounts use Google sign-in; entitlement is stored server-side and only
 * granted by the verified Paddle webhook (global buyers, USD).
 *
 * Environment (secrets server-side only, never commit real values):
 *   PORT, PLANORA_DATA_DIR
 *   GOOGLE_CLIENT_ID            OAuth web client ID for Google sign-in
 *   PLANORA_SESSION_SECRET      long random string signing session cookies
 *   PLANORA_DEMO=true           enables demo login + demo unlock (testing only)
 *   PADDLE_WEBHOOK_SECRET       pdl_ntfset_… notification destination secret
 *   PADDLE_PRICE_ID             pri_… guard for Paddle grants
 */

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist');
const dataDir = process.env.PLANORA_DATA_DIR || path.join(rootDir, 'data');
const storePath = path.join(dataDir, 'store.json');
const port = Number(process.env.PORT || 3000);
const demoMode = process.env.PLANORA_DEMO === 'true';
const googleClientId = process.env.GOOGLE_CLIENT_ID || '';
const sessionSecret =
  process.env.PLANORA_SESSION_SECRET || (demoMode ? 'planora-demo-session-secret' : '');
const paddleSecret = process.env.PADDLE_WEBHOOK_SECRET || '';
const paddlePriceId = process.env.PADDLE_PRICE_ID || '';

mkdirSync(dataDir, { recursive: true });

function loadStore() {
  try {
    if (existsSync(storePath)) {
      const p = JSON.parse(readFileSync(storePath, 'utf8'));
      return {
        users: p.users ?? {},
        activations: p.activations ?? {},
        processedEvents: p.processedEvents ?? [],
      };
    }
  } catch (err) {
    console.error('Could not read store:', err.message);
  }
  return { users: {}, activations: {}, processedEvents: [] };
}

function saveStore(store) {
  const tmp = `${storePath}.tmp`;
  writeFileSync(tmp, JSON.stringify(store, null, 2));
  renameSync(tmp, storePath);
}

function signSession(userId) {
  const payload = Buffer.from(
    JSON.stringify({ uid: userId, exp: Date.now() + 30 * 24 * 3600 * 1000 })
  ).toString('base64url');
  const sig = createHmac('sha256', sessionSecret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function readSession(req) {
  if (!sessionSecret) return null;
  const cookie = req.get('cookie') || '';
  const match = cookie.match(/(?:^|;\s*)planora_session=([^;]+)/);
  if (!match) return null;
  const [payload, sig] = decodeURIComponent(match[1]).split('.');
  if (!payload || !sig) return null;
  const expected = createHmac('sha256', sessionSecret).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.uid || data.exp < Date.now()) return null;
    return data.uid;
  } catch {
    return null;
  }
}

function setSessionCookie(res, userId) {
  res.setHeader(
    'Set-Cookie',
    `planora_session=${encodeURIComponent(signSession(userId))}; HttpOnly; Path=/; Max-Age=${30 * 24 * 3600}; SameSite=Lax${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`
  );
}

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    picture: user.picture ?? null,
    entitled: user.entitled === true,
    entitlementSource: user.entitlementSource ?? null,
  };
}

function grantUser(store, userId, source, transactionId) {
  const user = store.users[userId];
  if (!user) return false;
  user.entitled = true;
  user.entitlementSource = source;
  user.transactionId = transactionId ?? user.transactionId ?? null;
  user.grantedAt = new Date().toISOString();
  return true;
}

const app = express();
app.disable('x-powered-by');

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    demoMode,
    googleConfigured: Boolean(googleClientId),
    paddleWebhookConfigured: Boolean(paddleSecret),
    supabaseConfigured,
  });
});

app.get('/api/me', (req, res) => {
  const uid = readSession(req);
  const store = loadStore();
  res.json({ user: uid ? publicUser(store.users[uid]) : null, demoMode });
});

app.post('/api/auth/google', express.json({ limit: '64kb' }), async (req, res) => {
  if (!googleClientId || !sessionSecret) {
    return res.status(503).json({ error: 'Google sign-in is not configured on the server.' });
  }
  const credential = req.body?.credential;
  if (!credential) return res.status(400).json({ error: 'Missing Google credential.' });
  try {
    const client = new OAuth2Client(googleClientId);
    const ticket = await client.verifyIdToken({ idToken: credential, audience: googleClientId });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email) {
      return res.status(401).json({ error: 'Invalid Google account.' });
    }
    const store = loadStore();
    const id = `google:${payload.sub}`;
    const existing = store.users[id] ?? {};
    store.users[id] = {
      ...existing,
      id,
      email: payload.email,
      name: payload.name || payload.email,
      picture: payload.picture ?? null,
      entitled: existing.entitled === true,
      entitlementSource: existing.entitlementSource ?? null,
      lastLoginAt: new Date().toISOString(),
    };
    if (supabaseConfigured) {
      try {
        const profile = await supabaseUpsertProfile({
          googleSub: payload.sub,
          email: payload.email,
          name: payload.name || payload.email,
          picture: payload.picture ?? null,
        });
        if (profile?.id) {
          store.users[id].supabaseProfileId = profile.id;
          if (await supabaseGetEntitlement(profile.id)) {
            store.users[id].entitled = true;
            store.users[id].entitlementSource = 'paddle';
          }
        }
      } catch (err) {
        console.error('Supabase profile sync failed:', err.message);
      }
    }
    saveStore(store);
    setSessionCookie(res, id);
    return res.json({ user: publicUser(store.users[id]) });
  } catch {
    return res.status(401).json({ error: 'Google sign-in could not be verified.' });
  }
});

app.post('/api/auth/demo', express.json({ limit: '16kb' }), (req, res) => {
  if (!demoMode) return res.status(403).json({ error: 'Demo mode is off.' });
  const store = loadStore();
  const id = 'demo:user';
  store.users[id] = {
    ...(store.users[id] ?? {}),
    id,
    email: 'demo@planora.local',
    name: 'Demo User',
    picture: null,
    entitled: store.users[id]?.entitled === true,
    entitlementSource: store.users[id]?.entitlementSource ?? null,
  };
  saveStore(store);
  setSessionCookie(res, id);
  return res.json({ user: publicUser(store.users[id]) });
});

app.post('/api/auth/logout', (_req, res) => {
  res.setHeader('Set-Cookie', 'planora_session=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax');
  res.json({ ok: true });
});

app.post('/api/demo/unlock', (req, res) => {
  if (!demoMode) return res.status(403).json({ error: 'Demo mode is off.' });
  const uid = readSession(req);
  if (!uid) return res.status(401).json({ error: 'Sign in first.' });
  const store = loadStore();
  grantUser(store, uid, 'demo', null);
  saveStore(store);
  return res.json({ user: publicUser(store.users[uid]) });
});


// --- Paddle webhook (global buyers) ---
app.post('/api/paddle/webhook', express.raw({ type: 'application/json', limit: '1mb' }), async (req, res) => {
  if (!paddleSecret) return res.status(503).json({ error: 'Paddle webhook is not configured.' });
  const rawBody = req.body.toString('utf8');
  if (!verifyPaddleSignature(rawBody, req.get('Paddle-Signature'), paddleSecret)) {
    return res.status(400).json({ error: 'Invalid signature.' });
  }
  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return res.status(400).json({ error: 'Invalid JSON.' });
  }
  const store = loadStore();
  if (event.event_id && store.processedEvents.includes(event.event_id)) {
    return res.json({ ok: true, duplicate: true });
  }
  const userId = event.data?.custom_data?.user_id;
  const result = entitlementActionForEvent(event, paddlePriceId);
  if (event.event_type === 'transaction.completed' && userId) {
    const priceIds = (event.data.items ?? []).map((i) => i?.price?.id).filter(Boolean);
    if (!paddlePriceId || priceIds.includes(paddlePriceId)) {
      grantUser(store, userId, 'paddle', event.data.id ?? null);
      const profileId = store.users[userId]?.supabaseProfileId;
      if (supabaseConfigured && profileId) {
        try {
          await supabaseGrantFromPaddle({
            profileId,
            transactionId: event.data.id ?? null,
            eventId: event.event_id ?? null,
            amountUsd: event.data.details?.totals?.total
              ? Number(event.data.details.totals.total) / 100
              : null,
            rawEvent: event,
          });
        } catch (err) {
          console.error('Supabase grant failed:', err.message);
        }
      }
    }
  } else if (result.action === 'grant') {
    store.activations[result.activationId] = {
      entitled: true,
      transactionId: result.transactionId,
      grantedAt: new Date().toISOString(),
    };
  } else if (result.action === 'revoke' && result.transactionId) {
    for (const user of Object.values(store.users)) {
      if (user.transactionId === result.transactionId) user.entitled = false;
    }
    for (const record of Object.values(store.activations)) {
      if (record.transactionId === result.transactionId) record.entitled = false;
    }
    if (supabaseConfigured) {
      try {
        await supabaseRevokeByTransaction(result.transactionId);
      } catch (err) {
        console.error('Supabase revoke failed:', err.message);
      }
    }
  }
  if (event.event_id) store.processedEvents = [...store.processedEvents.slice(-999), event.event_id];
  saveStore(store);
  return res.json({ ok: true });
});

app.get('/api/entitlement/:activationId', (req, res) => {
  const { activationId } = req.params;
  if (!/^[a-f0-9]{32}$/.test(activationId)) {
    return res.status(400).json({ entitled: false });
  }
  const store = loadStore();
  return res.json({ entitled: store.activations[activationId]?.entitled === true });
});


// Planner drafts: Supabase when configured, otherwise local store per user.
app.get('/api/drafts', async (req, res) => {
  const uid = readSession(req);
  if (!uid) return res.status(401).json({ error: 'Sign in first.' });
  const store = loadStore();
  const profileId = store.users[uid]?.supabaseProfileId;
  if (supabaseConfigured && profileId) {
    try {
      const rows = await supabaseListDrafts(profileId);
      return res.json({
        drafts: rows.map((r) => ({
          id: r.id, name: r.name, config: r.config, pageCount: r.page_count, updatedAt: r.updated_at,
        })),
        storage: 'supabase',
      });
    } catch (err) {
      console.error('Supabase drafts failed:', err.message);
    }
  }
  return res.json({ drafts: store.users[uid]?.drafts ?? [], storage: 'local' });
});

app.post('/api/drafts', express.json({ limit: '2mb' }), async (req, res) => {
  const uid = readSession(req);
  if (!uid) return res.status(401).json({ error: 'Sign in first.' });
  const { name, config, pageCount } = req.body ?? {};
  if (!name || !config) return res.status(400).json({ error: 'Invalid draft.' });
  const store = loadStore();
  const profileId = store.users[uid]?.supabaseProfileId;
  if (supabaseConfigured && profileId) {
    try {
      const row = await supabaseSaveDraft(profileId, { name, config, pageCount: pageCount ?? 0 });
      return res.json({ draft: row, storage: 'supabase' });
    } catch (err) {
      console.error('Supabase draft save failed:', err.message);
    }
  }
  const draft = { id: `draft_${Date.now()}`, name, config, pageCount: pageCount ?? 0, updatedAt: new Date().toISOString() };
  store.users[uid].drafts = [draft, ...(store.users[uid].drafts ?? [])].slice(0, 12);
  saveStore(store);
  return res.json({ draft, storage: 'local' });
});

app.delete('/api/drafts/:id', async (req, res) => {
  const uid = readSession(req);
  if (!uid) return res.status(401).json({ error: 'Sign in first.' });
  const store = loadStore();
  const profileId = store.users[uid]?.supabaseProfileId;
  if (supabaseConfigured && profileId) {
    try {
      await supabaseDeleteDraft(profileId, req.params.id);
      return res.json({ ok: true, storage: 'supabase' });
    } catch (err) {
      console.error('Supabase draft delete failed:', err.message);
    }
  }
  store.users[uid].drafts = (store.users[uid].drafts ?? []).filter((d) => d.id !== req.params.id);
  saveStore(store);
  return res.json({ ok: true, storage: 'local' });
});

/**
 * Server-side export gate. Full (all modules, no watermark, branding) is
 * only generated for entitled accounts. Free exports are limited to the
 * 3 free modules with the corner credit. Custom photo/logo processing
 * happens in the browser, so configs using them return 422 and the client
 * falls back to local generation after checking /api/me.
 */
app.post('/api/export', express.json({ limit: '2mb' }), async (req, res) => {
  const uid = readSession(req);
  const store = loadStore();
  const user = uid ? store.users[uid] : null;
  const entitled = user?.entitled === true;
  const { config, format } = req.body ?? {};
  if (!config || !['PDF', 'DOCX'].includes(format)) {
    return res.status(400).json({ error: 'Invalid export request.' });
  }
  const FREE_MODULES = ['daily', 'weekly', 'habit'];
  const modules = Array.isArray(config.selectedModules) ? config.selectedModules : [];
  if (!entitled && modules.some((m) => !FREE_MODULES.includes(m))) {
    return res.status(403).json({ error: 'Full access is required for these modules.' });
  }
  if (config.customBackground?.enabled || config.brandLogo?.dataUrl) {
    if (!entitled) return res.status(403).json({ error: 'Full access is required for custom media.' });
    return res.status(422).json({ error: 'Custom media export runs in the browser.' });
  }
  try {
    const { buildPreviewPages } = await import('../src/utils/plannerBuilder.ts');
    const pages = buildPreviewPages(config);
    let blob;
    if (format === 'PDF') {
      const { exportPlannerToPdf } = await import('../src/utils/exportPdf.ts');
      blob = await exportPlannerToPdf(config, pages, !entitled, undefined, entitled);
    } else {
      const { exportPlannerToDocx } = await import('../src/utils/exportDocx.ts');
      blob = await exportPlannerToDocx(config, pages, !entitled, undefined, entitled);
    }
    const buffer = Buffer.from(await blob.arrayBuffer());
    res.setHeader(
      'Content-Type',
      format === 'PDF'
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    return res.send(buffer);
  } catch (err) {
    console.error('Export failed:', err.message);
    return res.status(500).json({ error: 'Export failed on the server.' });
  }
});

if (existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    return res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(port, () => {
  console.log(`Planora Studio access server on http://localhost:${port}`);
  console.log(
    `Google: ${googleClientId ? 'configured' : 'NOT configured'} · Paddle webhook: ${paddleSecret ? 'configured' : 'NOT configured'} · Demo: ${demoMode ? 'ON' : 'off'}`
  );
});

export { app };
