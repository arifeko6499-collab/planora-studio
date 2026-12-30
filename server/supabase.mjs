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

/** Highest active tier plus its source ('paddle'|'gumroad'|…) for a profile. */
export async function supabaseGetEntitlementInfo(profileId) {
  const rows = await rest(
    `entitlements?profile_id=eq.${profileId}&status=eq.active&select=tier,product,source`
  );
  let tier = 'free';
  let source = null;
  for (const row of rows ?? []) {
    const t = row.tier === 'studio' ? 'studio' : 'pro';
    if (TIER_RANK[t] > TIER_RANK[tier]) {
      tier = t;
      source = row.source ?? null;
    }
  }
  return { tier, source };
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

/**
 * Gumroad licence binding. The current schema has no dedicated Gumroad
 * columns (a migration adding them is in supabase/migrations, to run when
 * convenient), so binding uses existing columns:
 * - purchases.paddle_event_id (unique) = `gumroad-key:<sha256 of key>`
 *   — the unique constraint is what stops one key opening two accounts.
 * - purchases/entitlements.paddle_transaction_id = `gumroad:<sale_id>`
 * - source = 'gumroad'. Raw licence keys are never stored.
 */
export async function supabaseFindGumroadKeyBinding(keyHash) {
  const rows = await rest(
    `purchases?paddle_event_id=eq.${encodeURIComponent(`gumroad-key:${keyHash}`)}&select=profile_id,tier,status,paddle_transaction_id&limit=1`
  );
  return rows?.[0] ?? null;
}

export async function supabaseGrantFromGumroad({ profileId, keyHash, transactionId, amountUsd, tier, productId, buyerEmail }) {
  const product = tier === 'studio' ? 'planora-studio-reseller' : 'planora-studio-pro';
  // Insert (not upsert) the purchase: a unique-violation on the key hash
  // means another account bound this key first — caller re-checks owner.
  await rest('purchases', {
    method: 'POST',
    body: {
      profile_id: profileId,
      paddle_transaction_id: transactionId,
      paddle_event_id: `gumroad-key:${keyHash}`,
      amount_usd: amountUsd ?? null,
      status: 'completed',
      product,
      tier,
      paddle_price_id: productId ?? null,
      raw_event: {
        provider: 'gumroad',
        gumroad_license_key_hash: keyHash,
        gumroad_product_id: productId ?? null,
        buyer_email: buyerEmail ?? null,
      },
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
      source: 'gumroad',
      paddle_transaction_id: transactionId,
      granted_at: new Date().toISOString(),
      revoked_at: null,
    },
  });
}

/** Re-activate an entitlement for a key already bound to this profile. */
export async function supabaseReactivateGumroadEntitlement({ profileId, transactionId, tier }) {
  const product = tier === 'studio' ? 'planora-studio-reseller' : 'planora-studio-pro';
  await rest('entitlements?on_conflict=profile_id,product', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates',
    body: {
      profile_id: profileId,
      product,
      tier,
      status: 'active',
      source: 'gumroad',
      paddle_transaction_id: transactionId,
      granted_at: new Date().toISOString(),
      revoked_at: null,
    },
  });
}

export async function supabaseGetProfileByEmail(email) {
  if (!email) return null;
  const normalized = String(email).trim().toLowerCase();
  for (const candidate of [normalized, String(email).trim()]) {
    const rows = await rest(
      `profiles?email=eq.${encodeURIComponent(candidate)}&select=id,email,display_name,avatar_url,google_sub&limit=1`
    );
    if (rows?.[0]) return rows[0];
  }
  return null;
}

/**
 * Record a verified Polar order and grant entitlement.
 * Called only from the signature-verified Polar webhook handler.
 * Same existing-columns convention as Gumroad: transaction id
 * `polar:<order_id>`, event id `polar-event:<webhook-id>`,
 * source='polar'. Only minimal order facts are stored, never billing
 * address or payment details.
 */
export async function supabaseGrantFromPolar({ profileId, orderId, webhookId, amountUsd, tier, productId, buyerEmail, externalId }) {
  const product = tier === 'studio' ? 'planora-studio-reseller' : 'planora-studio-pro';
  const transactionId = `polar:${orderId}`;
  await rest('purchases?on_conflict=paddle_transaction_id', {
    method: 'POST',
    prefer: 'resolution=merge-duplicates',
    body: {
      profile_id: profileId,
      paddle_transaction_id: transactionId,
      paddle_event_id: webhookId ? `polar-event:${webhookId}` : null,
      amount_usd: amountUsd ?? null,
      status: 'completed',
      product,
      tier,
      paddle_price_id: productId ?? null,
      raw_event: {
        provider: 'polar',
        polar_order_id: orderId,
        polar_product_id: productId ?? null,
        buyer_email: buyerEmail ?? null,
        external_customer_id: externalId ?? null,
      },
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
      source: 'polar',
      paddle_transaction_id: transactionId,
      granted_at: new Date().toISOString(),
      revoked_at: null,
    },
  });
}

function sourceForTransactionId(transactionId) {
  if (String(transactionId).startsWith('polar:')) return 'polar';
  if (String(transactionId).startsWith('gumroad:')) return 'gumroad';
  return 'paddle';
}

export async function supabaseRevokeByTransaction(transactionId) {
  // Entitlements are one row per profile+product, so refunding the most
  // recent purchase must not remove access another completed purchase of
  // the same tier (e.g. Gumroad + Polar) still covers.
  const affected = await rest(
    `entitlements?paddle_transaction_id=eq.${encodeURIComponent(transactionId)}&select=profile_id,product,tier`
  );
  await rest(`purchases?paddle_transaction_id=eq.${encodeURIComponent(transactionId)}`, {
    method: 'PATCH',
    body: { status: 'refunded' },
  });
  for (const row of affected ?? []) {
    const others = await rest(
      `purchases?profile_id=eq.${row.profile_id}&product=eq.${encodeURIComponent(row.product)}` +
      `&status=eq.completed&paddle_transaction_id=neq.${encodeURIComponent(transactionId)}` +
      `&select=paddle_transaction_id,tier&order=created_at.desc&limit=1`
    );
    if (others?.[0]?.paddle_transaction_id) {
      await rest(
        `entitlements?profile_id=eq.${row.profile_id}&product=eq.${encodeURIComponent(row.product)}`,
        {
          method: 'PATCH',
          body: {
            status: 'active',
            source: sourceForTransactionId(others[0].paddle_transaction_id),
            paddle_transaction_id: others[0].paddle_transaction_id,
            revoked_at: null,
          },
        }
      );
    } else {
      await rest(
        `entitlements?profile_id=eq.${row.profile_id}&product=eq.${encodeURIComponent(row.product)}`,
        {
          method: 'PATCH',
          body: { status: 'revoked', revoked_at: new Date().toISOString() },
        }
      );
    }
  }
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
