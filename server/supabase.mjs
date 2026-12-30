/**
 * Supabase (Postgres) access from the server only, via PostgREST with the
 * service-role key. The service role bypasses RLS, so this module must never
 * run in the browser. When SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not
 * set, every function is a no-op and the local JSON store remains in charge
 * (demo mode).
 */

const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

export const supabaseConfigured = Boolean(supabaseUrl && serviceRoleKey);

async function rest(path, { method = 'GET', body, prefer } = {}) {
  if (!supabaseConfigured) return null;
  // New sb_secret_/sb_publishable_ keys are opaque, not JWTs: they travel on
  // the apikey header only. Sending one as Authorization: Bearer makes the
  // gateway reject it as an invalid JWT. Legacy service_role JWTs keep both.
  const isOpaqueKey = serviceRoleKey.startsWith('sb_');
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: serviceRoleKey,
      ...(isOpaqueKey ? {} : { Authorization: `Bearer ${serviceRoleKey}` }),
      'Content-Type': 'application/json',
      ...(prefer ? { Prefer: prefer } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Supabase ${method} ${path} failed (${res.status}): ${text.slice(0, 200)}`);
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

/** Upsert a profile from a verified Google login; returns the profile row. */
export async function supabaseUpsertProfile({ googleSub, email, name, picture }) {
  const rows = await rest('profiles?on_conflict=email', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates,return=representation',
    body: {
      google_sub: googleSub,
      email,
      display_name: name,
      avatar_url: picture,
      last_login_at: new Date().toISOString(),
    },
  });
  return rows?.[0] ?? null;
}

const TIER_RANK = { free: 0, pro: 1, studio: 2 };

/** Highest active tier ('free'|'pro'|'studio') for a profile. */
export async function supabaseGetTier(profileId) {
  const rows = await rest(
    `entitlements?profile_id=eq.${profileId}&status=eq.active&select=tier,product`
  );
  let tier = 'free';
  for (const row of rows ?? []) {
    // Legacy rows (product planora-studio-full, no tier) count as Pro.
    const t = row.tier === 'studio' ? 'studio' : 'pro';
    if (TIER_RANK[t] > TIER_RANK[tier]) tier = t;
  }
  return tier;
}

export async function supabaseGetProfileByGoogleSub(googleSub) {
  if (!googleSub) return null;
  const rows = await rest(
    `profiles?google_sub=eq.${encodeURIComponent(googleSub)}&select=id,email,display_name,avatar_url,google_sub&limit=1`
  );
  return rows?.[0] ?? null;
}

export async function supabaseGetProfileById(profileId) {
  if (!profileId) return null;
  const rows = await rest(
    `profiles?id=eq.${encodeURIComponent(profileId)}&select=id,email,display_name,avatar_url,google_sub&limit=1`
  );
  return rows?.[0] ?? null;
}

export async function supabaseGetEntitlement(profileId) {
  return (await supabaseGetTier(profileId)) !== 'free';
}

/**
 * Record a verified Paddle purchase and grant entitlement.
 * Called only from the signature-verified webhook handler.
 */
export async function supabaseGrantFromPaddle({ profileId, transactionId, eventId, amountUsd, rawEvent, tier = 'pro', priceId = null }) {
  const product = tier === 'studio' ? 'planora-studio-reseller' : 'planora-studio-pro';
  await rest('purchases?on_conflict=paddle_transaction_id', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates',
    body: {
      profile_id: profileId,
      paddle_transaction_id: transactionId,
      paddle_event_id: eventId,
      amount_usd: amountUsd ?? null,
      status: 'completed',
      product,
      tier,
      paddle_price_id: priceId,
      raw_event: rawEvent ?? null,
    },
  });
  await rest('entitlements?on_conflict=profile_id,product', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates',
    body: {
      profile_id: profileId,
      product,
      tier,
      status: 'active',
      source: 'paddle',
      paddle_transaction_id: transactionId,
      granted_at: new Date().toISOString(),
      revoked_at: null,
    },
  });
}

export async function supabaseRevokeByTransaction(transactionId) {
  await rest(`entitlements?paddle_transaction_id=eq.${encodeURIComponent(transactionId)}`, {
    method: 'PATCH',
    body: { status: 'revoked', revoked_at: new Date().toISOString() },
  });
  await rest(`purchases?paddle_transaction_id=eq.${encodeURIComponent(transactionId)}`, {
    method: 'PATCH',
    body: { status: 'refunded' },
  });
}

export async function supabaseListDrafts(profileId) {
  return (
    (await rest(
      `planner_drafts?profile_id=eq.${profileId}&select=id,name,config,page_count,updated_at&order=updated_at.desc&limit=12`
    )) ?? []
  );
}

export async function supabaseSaveDraft(profileId, { name, config, pageCount }) {
  const rows = await rest('planner_drafts', {
    method: 'POST',
    prefer: 'return=representation',
    body: { profile_id: profileId, name, config, page_count: pageCount },
  });
  return rows?.[0] ?? null;
}

export async function supabaseDeleteDraft(profileId, draftId) {
  await rest(`planner_drafts?id=eq.${encodeURIComponent(draftId)}&profile_id=eq.${profileId}`, {
    method: 'DELETE',
  });
}
