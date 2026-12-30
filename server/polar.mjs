import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Polar checkout + webhook for Planora Studio.
 *
 * Polar is the primary merchant-of-record checkout: the server creates a
 * Checkout Session for the signed-in Google account (external_customer_id
 * = Supabase profile id, metadata carries the profile id), Polar hosts
 * payment, and the signed `order.paid` webhook grants the tier.
 * `order.refunded` (full refund) revokes it. Gumroad licence-key redeem
 * stays as the second route; Paddle stays wired but hidden.
 *
 * Official docs (checked 2026-12-30):
 * - Checkout Sessions: POST /v1/checkouts/ with `products`,
 *   `external_customer_id`, `customer_email`, `metadata` (copied to the
 *   order), `success_url`/`return_url`; redirect to the returned `url`.
 *   https://polar.sh/docs/features/checkout/session
 * - Webhook deliveries: headers webhook-id / webhook-timestamp /
 *   webhook-signature (`v1,<base64 HMAC-SHA256>` of
 *   `{webhook-id}.{webhook-timestamp}.{raw body}`); secrets generated on
 *   or after 8 Sep 2026 are Standard Webhooks (key = base64 after the
 *   `whsec_` prefix), older secrets use the UTF-8 bytes of the whole
 *   secret. Polar's SDKs try both keys; so does this verifier.
 *   https://polar.sh/docs/integrate/webhooks/delivery
 * - Events: order.paid fulfils one-time purchases; order.refunded fires
 *   for full or partial refunds.
 *   https://polar.sh/docs/integrate/webhooks/events
 *
 * Environment (server only; secrets never commit, never reach browser):
 *   POLAR_ACCESS_TOKEN      organization access token (checkouts:write)
 *   POLAR_WEBHOOK_SECRET    whsec_… endpoint signing secret
 *   POLAR_PRO_PRODUCT_ID    Polar product UUID for Pro $14.99 one-time
 *   POLAR_STUDIO_PRODUCT_ID Polar product UUID for Studio $29.99 one-time
 *   POLAR_ORGANIZATION_ID   optional guard: reject other orgs' events
 *   POLAR_API_BASE          default https://api.polar.sh (sandbox override)
 *   PLANORA_PUBLIC_URL      default https://planora-studio-blond.vercel.app
 */

export const POLAR_PRODUCTS = {
  pro: { tier: 'pro', productId: process.env.POLAR_PRO_PRODUCT_ID || '', priceUsd: 14.99 },
  studio: { tier: 'studio', productId: process.env.POLAR_STUDIO_PRODUCT_ID || '', priceUsd: 29.99 },
};

export const polarConfig = {
  accessToken: process.env.POLAR_ACCESS_TOKEN || '',
  webhookSecret: process.env.POLAR_WEBHOOK_SECRET || '',
  organizationId: process.env.POLAR_ORGANIZATION_ID || '',
  apiBase: (process.env.POLAR_API_BASE || 'https://api.polar.sh').replace(/\/$/, ''),
  publicUrl: (process.env.PLANORA_PUBLIC_URL || 'https://planora-studio-blond.vercel.app').replace(/\/$/, ''),
};

/** Checkout can be created only with token + both product IDs present. */
export function polarCheckoutConfigured(config = polarConfig, products = POLAR_PRODUCTS) {
  return Boolean(config.accessToken && products.pro.productId && products.studio.productId);
}

export function polarWebhookConfigured(config = polarConfig, products = POLAR_PRODUCTS) {
  return Boolean(config.webhookSecret && products.pro.productId && products.studio.productId);
}

/**
 * Verify a Polar webhook signature over the raw body.
 * headers: { id, timestamp, signature } (webhook-* header values).
 * Tries both documented key interpretations, constant-time compare,
 * 5-minute timestamp tolerance (Polar SDK behaviour).
 */
export function verifyPolarSignature(rawBody, headers, secret, toleranceSec = 300, nowSec = Date.now() / 1000) {
  if (!secret || typeof rawBody !== 'string') return false;
  const id = headers?.id;
  const timestamp = headers?.timestamp;
  const signature = headers?.signature;
  if (!id || !timestamp || !signature || !/^\d+$/.test(String(timestamp))) return false;
  if (Math.abs(nowSec - Number(timestamp)) > toleranceSec) return false;

  const signed = `${id}.${timestamp}.${rawBody}`;
  const keys = [Buffer.from(String(secret), 'utf8')]; // pre-Sep-2026 scheme
  if (String(secret).startsWith('whsec_')) {
    try {
      const decoded = Buffer.from(String(secret).slice('whsec_'.length), 'base64');
      if (decoded.length > 0) keys.push(decoded); // Standard Webhooks scheme
    } catch { /* keep UTF-8 candidate only */ }
  }
  const expected = keys.map((key) =>
    Buffer.from(createHmac('sha256', key).update(signed).digest('base64'))
  );
  // Header: space-separated `v1,<base64>` candidates.
  for (const candidate of String(signature).split(' ')) {
    const [version, value] = candidate.split(',');
    if (version !== 'v1' || !value) continue;
    const given = Buffer.from(value);
    if (expected.some((e) => e.length === given.length && timingSafeEqual(e, given))) {
      return true;
    }
  }
  return false;
}

/** Map a Polar product ID to a Planora tier, or null when unknown. */
export function tierForPolarProductId(productId, products = POLAR_PRODUCTS) {
  if (!productId) return null;
  if (products.studio.productId && productId === products.studio.productId) return 'studio';
  if (products.pro.productId && productId === products.pro.productId) return 'pro';
  return null;
}

/**
 * Decide what a verified Polar event means for entitlements.
 * Returns { action: 'grant'|'revoke'|'ignore', reason?, tier?,
 *           orderId, profileId, customerEmail, externalId, amountUsd }.
 * Tier comes from the purchased product ID, never from metadata claims.
 * Profile binding comes from metadata.planora_profile_id (set by our
 * server at checkout creation) or customer.external_id (same value);
 * customer email is a fallback for checkout-link purchases.
 * Partial refunds keep access; only a full refund revokes.
 */
export function entitlementActionForPolarEvent(event, products = POLAR_PRODUCTS) {
  const type = event?.type;
  const data = event?.data ?? {};
  const orderId = data.id ?? null;
  const base = {
    orderId,
    profileId: data.metadata?.planora_profile_id || data.customer?.external_id || null,
    externalId: data.customer?.external_id ?? null,
    customerEmail: data.customer?.email ?? null,
    amountUsd: typeof data.total_amount === 'number' ? data.total_amount / 100 : null,
    productId: data.product_id ?? null,
  };

  if (type === 'order.paid') {
    if (data.paid !== true && data.status !== 'paid') {
      return { action: 'ignore', reason: 'order not paid', ...base };
    }
    if (data.billing_reason && data.billing_reason !== 'purchase') {
      return { action: 'ignore', reason: `billing_reason ${data.billing_reason}`, ...base };
    }
    const tier = tierForPolarProductId(data.product_id, products);
    if (!tier) return { action: 'ignore', reason: 'unexpected product id', ...base };
    if (!orderId) return { action: 'ignore', reason: 'missing order id', ...base };
    return { action: 'grant', tier, ...base };
  }

  if (type === 'order.refunded') {
    if (!orderId) return { action: 'ignore', reason: 'missing order id', ...base };
    const total = typeof data.total_amount === 'number' ? data.total_amount : null;
    const refunded = typeof data.refunded_amount === 'number' ? data.refunded_amount : null;
    const fullyRefunded =
      data.status === 'refunded' ||
      (total !== null && refunded !== null && total > 0 && refunded >= total);
    if (!fullyRefunded) {
      return { action: 'ignore', reason: 'partial refund keeps access', ...base };
    }
    return { action: 'revoke', tier: tierForPolarProductId(data.product_id, products), ...base };
  }

  return { action: 'ignore', reason: `unhandled event ${type ?? 'unknown'}`, ...base };
}

/** External transaction id used in purchases/entitlements for a Polar order. */
export function polarTransactionId(orderId) {
  return orderId ? `polar:${orderId}` : null;
}

/**
 * Create a Polar Checkout Session for a signed-in buyer.
 * Throws an Error with `.status` on Polar/API failure; never includes the
 * access token in messages. Returns { url, checkoutId }.
 */
export async function createPolarCheckout(
  { tier, profileId, email, name },
  { config = polarConfig, products = POLAR_PRODUCTS, fetchImpl = fetch } = {}
) {
  const product = products[tier];
  if (!product?.productId || !config.accessToken) {
    const err = new Error('Polar checkout is not configured on the server.');
    err.code = 'polar_not_configured';
    throw err;
  }
  let response;
  try {
    response = await fetchImpl(`${config.apiBase}/v1/checkouts/`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        'Content-Type': 'application/json',
        'Polar-Version': '2026-10',
      },
      body: JSON.stringify({
        products: [product.productId],
        external_customer_id: profileId,
        ...(email ? { customer_email: email } : {}),
        ...(name ? { customer_name: name } : {}),
        metadata: {
          planora_profile_id: profileId,
          planora_tier: tier,
          source: 'planora-pricing',
        },
        success_url: `${config.publicUrl}/pricing?polar=success&checkout_id={CHECKOUT_ID}`,
        return_url: `${config.publicUrl}/pricing`,
      }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (cause) {
    const err = new Error('Polar could not be reached to start checkout.');
    err.code = 'polar_unreachable';
    err.cause = cause;
    throw err;
  }
  let data = null;
  try { data = await response.json(); } catch { data = null; }
  if (!response.ok || !data?.url) {
    const err = new Error(`Polar checkout creation failed (HTTP ${response.status}).`);
    err.code = 'polar_checkout_failed';
    err.status = response.status;
    throw err;
  }
  return { url: data.url, checkoutId: data.id ?? null };
}
