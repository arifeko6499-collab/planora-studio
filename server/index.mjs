import express from 'express';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { OAuth2Client } from 'google-auth-library';
import { entitlementActionForEvent, tierForTransaction, verifyPaddleSignature } from './paddleWebhook.mjs';
import { exportGate, maxTier, normalizeTier, tierFromPurchases } from './tiers.mjs';
import {
  GUMROAD_PRODUCTS,
  gumroadTransactionId,
  licenseKeyHash,
  verifyGumroadLicense,
  verifyGumroadLicenseAnyTier,
} from './gumroadLicense.mjs';
import {
  POLAR_PRODUCTS,
  createPolarCheckout,
  entitlementActionForPolarEvent,
  polarCheckoutConfigured,
  polarConfig,
  polarTransactionId,
  polarWebhookConfigured,
  verifyPolarSignature,
} from './polar.mjs';
import {
  supabaseConfigured,
  supabaseDeleteDraft,
  supabaseGetProfileByGoogleSub,
  supabaseGetProfileById,
  supabaseFindGumroadKeyBinding,
  supabaseGetEntitlementInfo,
  supabaseGetTier,
  supabaseGrantFromGumroad,
  supabaseGetProfileByEmail,
  supabaseGrantFromPaddle,
  supabaseGrantFromPolar,
  supabaseReactivateGumroadEntitlement,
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
 * granted after verified payment: Polar checkout + signed webhook
 * (primary route), Gumroad licence key (second route), or the verified
 * Paddle webhook (kept wired, hidden from public UI).
 *
 * Environment (secrets server-side only, never commit real values):
 *   PORT, PLANORA_DATA_DIR
 *   GOOGLE_CLIENT_ID            OAuth web client ID for Google sign-in
 *   PLANORA_SESSION_SECRET      long random string signing session cookies
 *   PLANORA_DEMO=true           enables demo login + demo unlock (testing only)
 *   PADDLE_WEBHOOK_SECRET       pdl_ntfset_… notification destination secret
 *   PADDLE_PRO_PRICE_ID         pri_… Pro $14.99 one-time price
 *   PADDLE_STUDIO_PRICE_ID      pri_… Studio Reseller $29.99 one-time price
 *   PADDLE_PRICE_ID             legacy alias for the Pro price
 *   GUMROAD_PRO_PRODUCT_ID      optional override (public product ID)
 *   GUMROAD_STUDIO_PRODUCT_ID   optional override (public product ID)
 *   POLAR_ACCESS_TOKEN          organization token, checkouts:write (secret)
 *   POLAR_WEBHOOK_SECRET        whsec_… endpoint signing secret (secret)
 *   POLAR_PRO_PRODUCT_ID        Polar Pro $14.99 product UUID
 *   POLAR_STUDIO_PRODUCT_ID     Polar Studio $29.99 product UUID
 *   POLAR_ORGANIZATION_ID       optional webhook organization guard
 *   PLANORA_PUBLIC_URL          public origin for Polar success/return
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
const onVercel = process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
// On Vercel the filesystem is ephemeral/read-only: entitlement must live in
// Supabase. The local JSON store is a local/demo fallback only.
const supabaseRequired = onVercel;
const paddlePriceIds = {
  pro: process.env.PADDLE_PRO_PRICE_ID || process.env.PADDLE_PRICE_ID || '',
  studio: process.env.PADDLE_STUDIO_PRICE_ID || '',
};

if (!onVercel) {
  try { mkdirSync(dataDir, { recursive: true }); } catch { /* store writes will surface errors */ }
}

const emptyStore = () => ({ users: {}, activations: {}, processedEvents: [], gumroadKeys: {} });
let memoryStore = emptyStore();

function loadStore() {
  if (onVercel) return memoryStore;
  try {
    if (existsSync(storePath)) {
      const p = JSON.parse(readFileSync(storePath, 'utf8'));
      return {
        users: p.users ?? {},
        activations: p.activations ?? {},
        processedEvents: p.processedEvents ?? [],
        gumroadKeys: p.gumroadKeys ?? {},
      };
    }
  } catch (err) {
    console.error('Could not read store:', err.message);
  }
  return emptyStore();
}

function saveStore(store) {
  if (onVercel) { memoryStore = store; return; }
  const tmp = `${storePath}.tmp`;
  writeFileSync(tmp, JSON.stringify(store, null, 2));
  renameSync(tmp, storePath);
}

function signSession(user) {
  const data = typeof user === 'string' ? { uid: user } : {
    uid: user.id,
    email: user.email ?? null,
    name: user.name ?? null,
    picture: user.picture ?? null,
    profileId: user.supabaseProfileId ?? null,
  };
  const payload = Buffer.from(
    JSON.stringify({ ...data, exp: Date.now() + 30 * 24 * 3600 * 1000 })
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
    return data;
  } catch {
    return null;
  }
}

function setSessionCookie(res, user) {
  res.setHeader(
    'Set-Cookie',
    `planora_session=${encodeURIComponent(signSession(user))}; HttpOnly; Path=/; Max-Age=${30 * 24 * 3600}; SameSite=Lax${process.env.NODE_ENV === 'production' || onVercel ? '; Secure' : ''}`
  );
}

function sessionUid(req) {
  return readSession(req)?.uid ?? null;
}

/**
 * Resolve the signed-in user. Locally the JSON store is the source; on
 * Vercel identity comes from the signed session cookie and tier/profile
 * from Supabase, so cold starts lose nothing.
 */
async function resolveUser(req) {
  const session = readSession(req);
  if (!session) return null;
  const store = loadStore();
  const local = store.users[session.uid] ?? null;
  const user = {
    ...(local ?? {}),
    id: session.uid,
    email: local?.email ?? session.email ?? null,
    name: local?.name ?? session.name ?? session.email ?? null,
    picture: local?.picture ?? session.picture ?? null,
    supabaseProfileId: local?.supabaseProfileId ?? session.profileId ?? null,
    purchases: local?.purchases ?? [],
    tier: local ? userTier(local) : 'free',
    entitled: local ? userTier(local) !== 'free' : false,
    entitlementSource: local?.entitlementSource ?? null,
    drafts: local?.drafts ?? [],
  };
  if (supabaseConfigured && session.uid.startsWith('google:')) {
    try {
      let profile = user.supabaseProfileId
        ? await supabaseGetProfileById(user.supabaseProfileId)
        : null;
      if (!profile) profile = await supabaseGetProfileByGoogleSub(session.uid.slice(7));
      if (profile?.id) {
        user.supabaseProfileId = profile.id;
        user.email = user.email ?? profile.email;
        user.name = user.name ?? profile.display_name;
        user.picture = user.picture ?? profile.avatar_url ?? null;
        const remote = await supabaseGetEntitlementInfo(profile.id);
        user.tier = maxTier(user.tier, remote.tier);
        user.entitled = user.tier !== 'free';
        if (remote.tier !== 'free') user.entitlementSource = remote.source ?? user.entitlementSource;
      }
    } catch (err) {
      // Identity is already proven by the signed cookie; a Supabase outage
      // only means the remote tier/profile refresh is skipped this request.
      console.error('Supabase user resolve failed (continuing):', safeErrorSummary(err));
    }
  }
  return user;
}

function requireSupabaseOnVercel(res) {
  if (supabaseRequired && !supabaseConfigured) {
    res.status(503).json({
      error: 'Supabase is not configured on the server. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY; local file storage is not available on Vercel.',
    });
    return true;
  }
  return false;
}

function userTier(user) {
  if (!user) return 'free';
  const fromPurchases = tierFromPurchases(user.purchases);
  if (fromPurchases !== 'free') return fromPurchases;
  if (user.tier) return normalizeTier(user.tier);
  return user.entitled === true ? 'pro' : 'free'; // legacy boolean = Pro
}

function publicUser(user) {
  if (!user) return null;
  const tier = userTier(user);
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    picture: user.picture ?? null,
    tier,
    entitled: tier !== 'free',
    entitlementSource: user.entitlementSource ?? null,
  };
}

/** Record a purchase and recompute tier; upgrading never downgrades. */
function grantUser(store, userId, source, transactionId, tier = 'pro') {
  const user = store.users[userId];
  if (!user) return false;
  user.purchases = user.purchases ?? [];
  const existing = transactionId
    ? user.purchases.find((x) => x.transactionId === transactionId)
    : null;
  if (existing) {
    existing.tier = maxTier(existing.tier, tier);
    existing.status = 'active';
  } else {
    user.purchases.push({
      transactionId: transactionId ?? null,
      tier: normalizeTier(tier),
      status: 'active',
      source,
      grantedAt: new Date().toISOString(),
    });
  }
  user.tier = tierFromPurchases(user.purchases);
  user.entitled = user.tier !== 'free';
  user.entitlementSource = source;
  user.transactionId = transactionId ?? user.transactionId ?? null;
  user.grantedAt = new Date().toISOString();
  return true;
}

/** Refund: revoke only that transaction's tier; other purchases stay. */
function revokeTransaction(store, transactionId) {
  for (const user of Object.values(store.users)) {
    let touched = false;
    for (const purchase of user.purchases ?? []) {
      if (purchase.transactionId === transactionId && purchase.status === 'active') {
        purchase.status = 'revoked';
        touched = true;
      }
    }
    if (user.transactionId === transactionId && !(user.purchases?.length)) {
      user.entitled = false;
      user.tier = 'free';
      touched = true;
    }
    if (touched && user.purchases?.length) {
      user.tier = tierFromPurchases(user.purchases);
      user.entitled = user.tier !== 'free';
    }
  }
  for (const record of Object.values(store.activations)) {
    if (record.transactionId === transactionId) {
      record.entitled = false;
      record.tier = 'free';
      record.status = 'revoked';
    }
  }
}

function safeErrorSummary(err) {
  const name = err?.name ? String(err.name).slice(0, 80) : 'Error';
  const message = err?.message ? String(err.message).slice(0, 300) : 'unknown error';
  // Never include the credential, request body, cookies, or account email.
  return `${name}: ${message}`;
}

async function verifyGoogleCredentialViaTokenInfo(credential) {
  const response = await fetch('https://oauth2.googleapis.com/tokeninfo', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ id_token: credential }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`Google tokeninfo rejected the credential (HTTP ${response.status})`);
  }
  const payload = await response.json();
  const nowSeconds = Math.floor(Date.now() / 1000);
  const expiresAt = Number(payload?.exp);
  const validIssuer =
    payload?.iss === 'accounts.google.com' ||
    payload?.iss === 'https://accounts.google.com';
  const emailVerified =
    payload?.email_verified === true || payload?.email_verified === 'true';
  if (
    payload?.aud !== googleClientId ||
    !validIssuer ||
    !Number.isFinite(expiresAt) ||
    expiresAt <= nowSeconds ||
    !payload?.sub ||
    !payload?.email ||
    !emailVerified
  ) {
    throw new Error('Google tokeninfo payload failed audience/issuer/expiry/email validation');
  }
  return payload;
}

async function verifyGoogleCredential(credential) {
  try {
    const client = new OAuth2Client(googleClientId);
    const ticket = await client.verifyIdToken({
      idToken: credential,
      audience: googleClientId,
    });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email) {
      throw new Error('Google ID token payload is missing subject or email');
    }
    return payload;
  } catch (primaryError) {
    console.error(
      'Google ID token verification failed; trying tokeninfo fallback:',
      safeErrorSummary(primaryError)
    );
    try {
      return await verifyGoogleCredentialViaTokenInfo(credential);
    } catch (fallbackError) {
      console.error(
        'Google tokeninfo fallback failed:',
        safeErrorSummary(fallbackError)
      );
      throw fallbackError;
    }
  }
}

const app = express();
app.disable('x-powered-by');

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    demoMode,
    googleConfigured: Boolean(googleClientId),
    paddleWebhookConfigured: Boolean(paddleSecret),
    paddleProPriceConfigured: Boolean(paddlePriceIds.pro),
    paddleStudioPriceConfigured: Boolean(paddlePriceIds.studio),
    supabaseConfigured,
    gumroadProConfigured: Boolean(GUMROAD_PRODUCTS.pro.productId),
    gumroadStudioConfigured: Boolean(GUMROAD_PRODUCTS.studio.productId),
    polarCheckoutConfigured: polarCheckoutConfigured(),
    polarWebhookConfigured: polarWebhookConfigured(),
    polarProProductConfigured: Boolean(POLAR_PRODUCTS.pro.productId),
    polarStudioProductConfigured: Boolean(POLAR_PRODUCTS.studio.productId),
    runtime: onVercel ? 'vercel' : 'local',
    supabaseRequired,
    demoMode: demoMode && !onVercel,
  });
});

app.get('/api/me', async (req, res) => {
  if (requireSupabaseOnVercel(res)) return;
  try {
    const user = await resolveUser(req);
    return res.json({ user: user ? publicUser(user) : null, demoMode: demoMode && !onVercel });
  } catch {
    return res.status(503).json({ error: 'Account storage is unavailable.' });
  }
});

app.post('/api/auth/google', express.json({ limit: '64kb' }), async (req, res) => {
  if (requireSupabaseOnVercel(res)) return;
  if (!googleClientId || !sessionSecret) {
    return res.status(503).json({ error: 'Google sign-in is not configured on the server.' });
  }
  const credential = req.body?.credential;
  if (!credential || typeof credential !== 'string') {
    return res.status(400).json({ error: 'Missing Google credential.' });
  }
  let payload;
  try {
    payload = await verifyGoogleCredential(credential);
  } catch {
    return res.status(401).json({ error: 'Google sign-in could not be verified.' });
  }
  try {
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
      tier: existing.tier ?? (existing.entitled === true ? 'pro' : 'free'),
      purchases: existing.purchases ?? [],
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
          const remote = await supabaseGetEntitlementInfo(profile.id);
          if (remote.tier !== 'free') {
            store.users[id].tier = maxTier(store.users[id].tier, remote.tier);
            store.users[id].entitled = true;
            store.users[id].entitlementSource = remote.source ?? store.users[id].entitlementSource;
          }
        }
      } catch (err) {
        // Token already verified: a Supabase sync outage must not lock the
        // user out. Sign in with the tier we already know (free unless a
        // prior purchase is in the store); entitlement still only ever
        // comes from the verified Paddle webhook, and /api/me re-reads the
        // remote tier once Supabase is back.
        console.error('Supabase profile sync failed (sign-in continues):', safeErrorSummary(err));
      }
    }
    saveStore(store);
    setSessionCookie(res, store.users[id]);
    return res.json({ user: publicUser(store.users[id]) });
  } catch (err) {
    console.error('Google sign-in account setup failed:', safeErrorSummary(err));
    return res.status(503).json({ error: 'Account storage is unavailable.' });
  }
});

app.post('/api/auth/demo', express.json({ limit: '16kb' }), (req, res) => {
  if (!demoMode || onVercel) return res.status(403).json({ error: 'Demo mode is off.' });
  const store = loadStore();
  const id = 'demo:user';
  store.users[id] = {
    ...(store.users[id] ?? {}),
    id,
    email: 'demo@planora.local',
    name: 'Demo User',
    picture: null,
    entitled: store.users[id]?.entitled === true,
    tier: store.users[id]?.tier ?? (store.users[id]?.entitled === true ? 'pro' : 'free'),
    purchases: store.users[id]?.purchases ?? [],
    entitlementSource: store.users[id]?.entitlementSource ?? null,
  };
  saveStore(store);
  setSessionCookie(res, store.users[id]);
  return res.json({ user: publicUser(store.users[id]) });
});

app.post('/api/auth/logout', (_req, res) => {
  res.setHeader('Set-Cookie', 'planora_session=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax');
  res.json({ ok: true });
});

app.post('/api/demo/unlock', express.json({ limit: '16kb' }), (req, res) => {
  if (!demoMode || onVercel) return res.status(403).json({ error: 'Demo mode is off.' });
  const uid = sessionUid(req);
  if (!uid) return res.status(401).json({ error: 'Sign in first.' });
  const store = loadStore();
  const tier = req.body?.tier === 'studio' ? 'studio' : 'pro';
  grantUser(store, uid, 'demo', `demo-${tier}`, tier);
  saveStore(store);
  return res.json({ user: publicUser(store.users[uid]) });
});


// --- Gumroad licence-key redeem (public purchase route) ---
const GUMROAD_REJECT_MESSAGES = {
  invalid_key: 'That licence key was not recognised for Planora Studio Pro or Studio Reseller.',
  wrong_product: 'That licence key belongs to a different product.',
  refunded: 'That purchase was refunded, so its licence key no longer opens access.',
  chargebacked: 'That purchase was charged back, so its licence key no longer opens access.',
  disputed: 'That purchase is under dispute, so its licence key cannot open access right now.',
  already_redeemed: 'That licence key is already linked to another Planora account.',
  gumroad_unreachable: 'Gumroad could not be reached to verify the key. Try again in a moment.',
};

async function revokeGumroadPurchase(store, purchase) {
  const transactionId = gumroadTransactionId(purchase);
  if (!transactionId) return;
  revokeTransaction(store, transactionId);
  if (supabaseConfigured) {
    try {
      await supabaseRevokeByTransaction(transactionId);
    } catch (err) {
      console.error('Supabase Gumroad revoke failed:', safeErrorSummary(err));
    }
  }
}

app.post('/api/gumroad/redeem', express.json({ limit: '16kb' }), async (req, res) => {
  if (requireSupabaseOnVercel(res)) return;
  const user = await resolveUser(req).catch(() => null);
  if (!user) return res.status(401).json({ error: 'Sign in with Google first, then redeem your licence key.' });
  const licenseKey = typeof req.body?.licenseKey === 'string' ? req.body.licenseKey.trim() : '';
  if (!licenseKey || licenseKey.length > 200) {
    return res.status(400).json({ error: 'Paste the licence key from your Gumroad receipt.' });
  }
  const requestedTier = req.body?.tier === 'pro' || req.body?.tier === 'studio' ? req.body.tier : null;
  const verdict = await verifyGumroadLicenseAnyTier(licenseKey, requestedTier);
  const store = loadStore();
  if (!verdict.ok) {
    // A refunded/chargebacked/disputed key also revokes any access it
    // previously opened, so re-checking a dead key never leaves it live.
    if (['refunded', 'chargebacked', 'disputed'].includes(verdict.reason) && verdict.purchase) {
      await revokeGumroadPurchase(store, verdict.purchase);
      saveStore(store);
    }
    const status = verdict.reason === 'gumroad_unreachable' ? 503 : 400;
    return res.status(status).json({
      error: GUMROAD_REJECT_MESSAGES[verdict.reason] ?? GUMROAD_REJECT_MESSAGES.invalid_key,
      reason: verdict.reason,
    });
  }
  const tier = verdict.tier;
  const purchase = verdict.purchase;
  const transactionId = gumroadTransactionId(purchase);
  if (!transactionId) {
    return res.status(502).json({ error: GUMROAD_REJECT_MESSAGES.gumroad_unreachable, reason: 'gumroad_unreachable' });
  }
  const keyHash = licenseKeyHash(licenseKey);

  if (supabaseConfigured) {
    let profileId = user.supabaseProfileId;
    if (!profileId && user.id.startsWith('google:')) {
      try {
        profileId = (await supabaseGetProfileByGoogleSub(user.id.slice(7)))?.id ?? null;
      } catch (err) {
        console.error('Supabase profile lookup failed:', safeErrorSummary(err));
      }
    }
    if (!profileId) {
      return res.status(503).json({ error: 'Account storage is unavailable. Sign in again and retry.' });
    }
    try {
      const binding = await supabaseFindGumroadKeyBinding(keyHash);
      if (binding && binding.profile_id !== profileId) {
        return res.status(409).json({ error: GUMROAD_REJECT_MESSAGES.already_redeemed, reason: 'already_redeemed' });
      }
      if (binding) {
        await supabaseReactivateGumroadEntitlement({ profileId, transactionId, tier });
      } else {
        try {
          await supabaseGrantFromGumroad({
            profileId,
            keyHash,
            transactionId,
            amountUsd: typeof purchase.price === 'number' ? purchase.price / 100 : GUMROAD_PRODUCTS[tier].priceUsd,
            tier,
            productId: GUMROAD_PRODUCTS[tier].productId,
            buyerEmail: purchase.email ?? null,
          });
        } catch (err) {
          // Unique key-hash constraint: another account bound it first.
          const raced = await supabaseFindGumroadKeyBinding(keyHash).catch(() => null);
          if (raced && raced.profile_id !== profileId) {
            return res.status(409).json({ error: GUMROAD_REJECT_MESSAGES.already_redeemed, reason: 'already_redeemed' });
          }
          if (!raced) throw err;
          await supabaseReactivateGumroadEntitlement({ profileId, transactionId, tier });
        }
      }
    } catch (err) {
      console.error('Supabase Gumroad grant failed:', safeErrorSummary(err));
      return res.status(503).json({ error: 'Account storage is unavailable. Try again in a moment.' });
    }
    user.supabaseProfileId = profileId;
  } else {
    // Local/demo store: same one-key-one-account binding by key hash.
    const boundUid = store.gumroadKeys[keyHash];
    if (boundUid && boundUid !== user.id) {
      return res.status(409).json({ error: GUMROAD_REJECT_MESSAGES.already_redeemed, reason: 'already_redeemed' });
    }
    store.gumroadKeys[keyHash] = user.id;
  }

  if (store.users[user.id]) {
    grantUser(store, user.id, 'gumroad', transactionId, tier);
    saveStore(store);
  }
  const refreshed = await resolveUser(req).catch(() => null);
  const finalUser = refreshed ?? { ...user, tier: maxTier(user.tier, tier), entitlementSource: 'gumroad' };
  return res.json({ user: publicUser(finalUser), tier, source: 'gumroad' });
});

/**
 * Gumroad Ping (seller sets this URL in Gumroad settings). Pings are
 * unauthenticated form posts, so nothing is trusted from the body: the
 * licence key is re-verified with Gumroad's API and only a verified
 * refund/chargeback/dispute revokes access. Sale pings do not grant —
 * granting needs the buyer to sign in and redeem, which binds the key to
 * their Google account.
 */
app.post('/api/gumroad/ping', express.urlencoded({ extended: false, limit: '64kb' }), async (req, res) => {
  const licenseKey = typeof req.body?.license_key === 'string' ? req.body.license_key.trim() : '';
  if (!licenseKey) return res.json({ ok: true, ignored: 'no licence key in ping' });
  const verdict = await verifyGumroadLicenseAnyTier(licenseKey, null);
  if (!verdict.ok && ['refunded', 'chargebacked', 'disputed'].includes(verdict.reason) && verdict.purchase) {
    const store = loadStore();
    await revokeGumroadPurchase(store, verdict.purchase);
    saveStore(store);
    return res.json({ ok: true, revoked: verdict.reason });
  }
  return res.json({ ok: true, ignored: verdict.ok ? 'sale ping; redeem binds access' : verdict.reason });
});

// --- Polar checkout (primary purchase route) ---
app.post('/api/polar/checkout', express.json({ limit: '16kb' }), async (req, res) => {
  if (requireSupabaseOnVercel(res)) return;
  const tier = req.body?.tier === 'pro' || req.body?.tier === 'studio' ? req.body.tier : null;
  if (!tier) return res.status(400).json({ error: 'Choose Pro or Studio Reseller.' });
  const user = await resolveUser(req).catch(() => null);
  if (!user) {
    return res.status(401).json({
      error: 'Sign in with Google first, then check out so Polar access lands on your account.',
      reason: 'sign_in_required',
    });
  }
  if (!polarCheckoutConfigured()) {
    return res.status(503).json({
      error: 'Polar checkout is not configured yet. Gumroad checkout is available below.',
      reason: 'polar_not_configured',
    });
  }
  let profileId = user.supabaseProfileId;
  if (supabaseConfigured && !profileId && user.id.startsWith('google:')) {
    try {
      profileId = (await supabaseGetProfileByGoogleSub(user.id.slice(7)))?.id ?? null;
    } catch (err) {
      console.error('Supabase profile lookup failed:', safeErrorSummary(err));
    }
  }
  if (onVercel && !profileId) {
    return res.status(503).json({ error: 'Account storage is unavailable. Sign in again and retry.' });
  }
  try {
    const { url, checkoutId } = await createPolarCheckout({
      tier,
      profileId: profileId ?? user.id,
      email: user.email,
      name: user.name,
    });
    return res.json({ url, checkoutId, tier, provider: 'polar' });
  } catch (err) {
    console.error('Polar checkout creation failed:', safeErrorSummary(err));
    const status = err.code === 'polar_not_configured' ? 503 : 502;
    return res.status(status).json({
      error: 'Polar checkout could not be started. Try again, or use Gumroad checkout below.',
      reason: err.code ?? 'polar_checkout_failed',
    });
  }
});

/**
 * Polar webhook. Signature-verified over the raw body before anything is
 * trusted. order.paid grants the tier from the purchased product ID to
 * the profile bound at checkout creation (metadata/external id, email
 * fallback for checkout-link purchases). Full order.refunded revokes
 * only that order's tier. Unknown/unhandled verified events are acked
 * 202 so Polar does not retry them; persistence failures return 503 so
 * Polar retries instead of the grant being lost.
 */
app.post('/api/polar/webhook', express.raw({ type: 'application/json', limit: '1mb' }), async (req, res) => {
  if (requireSupabaseOnVercel(res)) return;
  if (!polarConfig.webhookSecret) {
    return res.status(503).json({ error: 'Polar webhook is not configured.' });
  }
  const rawBody = req.body.toString('utf8');
  const webhookId = req.get('webhook-id');
  const verified = verifyPolarSignature(
    rawBody,
    { id: webhookId, timestamp: req.get('webhook-timestamp'), signature: req.get('webhook-signature') },
    polarConfig.webhookSecret
  );
  if (!verified) return res.status(403).json({ error: 'Invalid signature.' });
  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return res.status(400).json({ error: 'Invalid JSON.' });
  }
  if (
    polarConfig.organizationId &&
    event.organization_id &&
    event.organization_id !== polarConfig.organizationId
  ) {
    return res.status(202).json({ ok: true, ignored: 'other organization' });
  }
  const store = loadStore();
  const dedupeId = webhookId ? `polar:${webhookId}` : null;
  if (dedupeId && store.processedEvents.includes(dedupeId)) {
    return res.json({ ok: true, duplicate: true });
  }
  const result = entitlementActionForPolarEvent(event);
  try {
    if (result.action === 'grant') {
      const transactionId = polarTransactionId(result.orderId);
      let profile = null;
      if (supabaseConfigured) {
        if (result.profileId) profile = await supabaseGetProfileById(result.profileId).catch(() => null);
        if (!profile && result.customerEmail) {
          profile = await supabaseGetProfileByEmail(result.customerEmail).catch(() => null);
        }
        if (!profile) {
          // Paid but unbound (buyer has not signed in with that email
          // yet): ack so Polar stops retrying, grant nothing. Support
          // can bind manually; checkout from Planora always binds.
          console.error('Polar order.paid without matching profile; no grant.');
          return res.status(202).json({ ok: true, ignored: 'no matching Planora profile' });
        }
        await supabaseGrantFromPolar({
          profileId: profile.id,
          orderId: result.orderId,
          webhookId,
          amountUsd: result.amountUsd,
          tier: result.tier,
          productId: result.productId,
          buyerEmail: result.customerEmail,
          externalId: result.externalId,
        });
      }
      // Local/demo store mirror (profile id doubles as the local user id
      // only when it matches; Supabase is authoritative on Vercel).
      for (const localUser of Object.values(store.users)) {
        if (
          localUser.supabaseProfileId === profile?.id ||
          localUser.id === result.profileId ||
          (result.customerEmail && localUser.email === result.customerEmail)
        ) {
          grantUser(store, localUser.id, 'polar', transactionId, result.tier);
        }
      }
    } else if (result.action === 'revoke') {
      const transactionId = polarTransactionId(result.orderId);
      revokeTransaction(store, transactionId);
      if (supabaseConfigured) await supabaseRevokeByTransaction(transactionId);
    }
  } catch (err) {
    console.error('Polar webhook handling failed:', safeErrorSummary(err));
    if (onVercel) return res.status(503).json({ error: 'Account storage is unavailable.' });
  }
  if (dedupeId) store.processedEvents = [...store.processedEvents.slice(-999), dedupeId];
  saveStore(store);
  return res.status(result.action === 'ignore' ? 202 : 200).json({
    ok: true,
    ...(result.action === 'ignore' ? { ignored: result.reason } : { action: result.action }),
  });
});

// --- Paddle webhook (kept wired; hidden from public UI) ---
app.post('/api/paddle/webhook', express.raw({ type: 'application/json', limit: '1mb' }), async (req, res) => {
  if (requireSupabaseOnVercel(res)) return;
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
  const result = entitlementActionForEvent(event, paddlePriceIds);
  if (event.event_type === 'transaction.completed' && result.action === 'grant') {
    const tier = result.tier;
    const priceId =
      (event.data.items ?? []).map((i) => i?.price?.id).find((id) => id === paddlePriceIds[tier]) ?? null;
    if (userId) {
      grantUser(store, userId, 'paddle', event.data.id ?? null, tier);
      let profileId = store.users[userId]?.supabaseProfileId;
      if (supabaseConfigured && !profileId && userId.startsWith('google:')) {
        try {
          profileId = (await supabaseGetProfileByGoogleSub(userId.slice(7)))?.id ?? null;
        } catch (err) {
          console.error('Supabase profile lookup failed:', err.message);
          if (onVercel) return res.status(503).json({ error: 'Account storage is unavailable.' });
        }
      }
      if (onVercel && !profileId) {
        // Never ack a grant we cannot persist; Paddle will retry.
        return res.status(503).json({ error: 'Buyer profile not found in Supabase.' });
      }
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
            tier,
            priceId,
          });
        } catch (err) {
          console.error('Supabase grant failed:', err.message);
          if (onVercel) return res.status(503).json({ error: 'Account storage is unavailable.' });
        }
      }
    } else if (result.activationId) {
      const prev = store.activations[result.activationId];
      store.activations[result.activationId] = {
        entitled: true,
        tier: maxTier(prev?.status === 'active' ? prev.tier : 'free', tier),
        status: 'active',
        transactionId: result.transactionId,
        grantedAt: new Date().toISOString(),
      };
    }
  } else if (result.action === 'revoke' && result.transactionId) {
    revokeTransaction(store, result.transactionId);
    if (supabaseConfigured) {
      try {
        await supabaseRevokeByTransaction(result.transactionId);
      } catch (err) {
        console.error('Supabase revoke failed:', err.message);
        if (onVercel) return res.status(503).json({ error: 'Account storage is unavailable.' });
      }
    }
  }
  if (event.event_id) store.processedEvents = [...store.processedEvents.slice(-999), event.event_id];
  saveStore(store);
  return res.json({ ok: true });
});

app.get('/api/entitlement/:activationId', (req, res) => {
  if (onVercel) return res.status(503).json({ entitled: false, error: 'Activation records require Supabase account entitlement on Vercel.' });
  const { activationId } = req.params;
  if (!/^[a-f0-9]{32}$/.test(activationId)) {
    return res.status(400).json({ entitled: false });
  }
  const store = loadStore();
  const record = store.activations[activationId];
  const tier = record?.status === 'active' || record?.entitled === true
    ? normalizeTier(record.tier ?? 'pro')
    : 'free';
  return res.json({ entitled: tier !== 'free', tier });
});


// Planner drafts: Supabase when configured, otherwise local store per user.
app.get('/api/drafts', async (req, res) => {
  if (requireSupabaseOnVercel(res)) return;
  const user = await resolveUser(req).catch(() => null);
  if (!user) return res.status(401).json({ error: 'Sign in first.' });
  const uid = user.id;
  const store = loadStore();
  const profileId = user.supabaseProfileId;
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
  if (onVercel) return res.status(503).json({ error: 'Draft storage is unavailable.' });
  return res.json({ drafts: store.users[uid]?.drafts ?? [], storage: 'local' });
});

app.post('/api/drafts', express.json({ limit: '2mb' }), async (req, res) => {
  if (requireSupabaseOnVercel(res)) return;
  const user = await resolveUser(req).catch(() => null);
  if (!user) return res.status(401).json({ error: 'Sign in first.' });
  const uid = user.id;
  const { name, config, pageCount } = req.body ?? {};
  if (!name || !config) return res.status(400).json({ error: 'Invalid draft.' });
  const store = loadStore();
  const profileId = user.supabaseProfileId;
  if (supabaseConfigured && profileId) {
    try {
      const row = await supabaseSaveDraft(profileId, { name, config, pageCount: pageCount ?? 0 });
      return res.json({ draft: row, storage: 'supabase' });
    } catch (err) {
      console.error('Supabase draft save failed:', err.message);
    }
  }
  if (onVercel) return res.status(503).json({ error: 'Draft storage is unavailable.' });
  const draft = { id: `draft_${Date.now()}`, name, config, pageCount: pageCount ?? 0, updatedAt: new Date().toISOString() };
  store.users[uid].drafts = [draft, ...(store.users[uid].drafts ?? [])].slice(0, 12);
  saveStore(store);
  return res.json({ draft, storage: 'local' });
});

app.delete('/api/drafts/:id', async (req, res) => {
  if (requireSupabaseOnVercel(res)) return;
  const user = await resolveUser(req).catch(() => null);
  if (!user) return res.status(401).json({ error: 'Sign in first.' });
  const uid = user.id;
  const store = loadStore();
  const profileId = user.supabaseProfileId;
  if (supabaseConfigured && profileId) {
    try {
      await supabaseDeleteDraft(profileId, req.params.id);
      return res.json({ ok: true, storage: 'supabase' });
    } catch (err) {
      console.error('Supabase draft delete failed:', err.message);
    }
  }
  if (onVercel) return res.status(503).json({ error: 'Draft storage is unavailable.' });
  store.users[uid].drafts = (store.users[uid].drafts ?? []).filter((d) => d.id !== req.params.id);
  saveStore(store);
  return res.json({ ok: true, storage: 'local' });
});

/**
 * Server-side export gate by tier. Free: 3 modules + corner credit.
 * Pro: all modules, no watermark, built-in themes/brand colors, personal
 * use (no custom logo, no custom background photo).
 * Studio Reseller: Pro plus custom logo/background photo, white-label
 * logo/handle and commercial rights.
 * Custom photo/logo processing happens in the browser, so configs using
 * them return 422 after the tier gate passes and the client generates
 * locally with the tier confirmed via /api/me.
 */
app.post('/api/export', express.json({ limit: '2mb' }), async (req, res) => {
  if (requireSupabaseOnVercel(res)) return;
  const user = await resolveUser(req).catch(() => null);
  const tier = user ? userTier(user) : 'free';
  const entitled = tier !== 'free';
  const { config, format } = req.body ?? {};
  if (!config || !['PDF', 'DOCX'].includes(format)) {
    return res.status(400).json({ error: 'Invalid export request.' });
  }
  const FREE_MODULES = ['daily', 'weekly', 'habit'];
  const gate = exportGate(tier, config, FREE_MODULES);
  if (!gate.allowed) {
    return res.status(gate.status).json({ error: gate.error, tier });
  }
  if (config.customBackground?.enabled || config.brandLogo?.dataUrl) {
    return res.status(422).json({ error: 'Custom media export runs in the browser.' });
  }
  try {
    // Pre-bundled from src/utils by scripts/build-server-export.mjs so the
    // same code runs under plain Node locally and in Vercel functions.
    const { buildPreviewPages, exportPlannerToPdf, exportPlannerToDocx } =
      await import('./exportBundle.mjs');
    const pages = buildPreviewPages(config);
    const blob = format === 'PDF'
      ? await exportPlannerToPdf(config, pages, !entitled, undefined, tier === 'studio')
      : await exportPlannerToDocx(config, pages, !entitled, undefined, tier === 'studio');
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

// Unknown API routes answer JSON, never the SPA or an HTML error page.
app.use('/api', (_req, res) => {
  return res.status(404).json({ error: 'API route not found.' });
});

// Locally Express also serves the built frontend. On Vercel the static
// build is served by the platform and only /api/* reaches this app.
if (!onVercel && existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    return res.sendFile(path.join(distDir, 'index.html'));
  });
}

const runDirectly =
  process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (runDirectly) {
  app.listen(port, () => {
    console.log(`Planora Studio access server on http://localhost:${port}`);
    console.log(
      `Google: ${googleClientId ? 'configured' : 'NOT configured'} · Paddle webhook: ${paddleSecret ? 'configured' : 'NOT configured'} · Demo: ${demoMode ? 'ON' : 'off'}`
    );
  });
}

export { app };
