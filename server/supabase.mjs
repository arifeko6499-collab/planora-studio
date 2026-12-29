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
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    method,
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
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

export async function supabaseGetEntitlement(profileId) {
  const rows = await rest(
    `entitlements?profile_id=eq.${profileId}&product=eq.planora-studio-full&select=status`
  );
  return rows?.[0]?.status === 'active';
}

/**
 * Record a verified Paddle purchase and grant entitlement.
 * Called only from the signature-verified webhook handler.
 */
export async function supabaseGrantFromPaddle({ profileId, transactionId, eventId, amountUsd, rawEvent }) {
  await rest('purchases?on_conflict=paddle_transaction_id', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates',
    body: {
      profile_id: profileId,
      paddle_transaction_id: transactionId,
      paddle_event_id: eventId,
      amount_usd: amountUsd ?? null,
      status: 'completed',
      raw_event: rawEvent ?? null,
    },
  });
  await rest('entitlements?on_conflict=profile_id,product', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates',
    body: {
      profile_id: profileId,
      product: 'planora-studio-full',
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
