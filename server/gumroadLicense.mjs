import { createHash } from 'node:crypto';

/**
 * Gumroad licence-key access for Planora Studio.
 *
 * Buyers purchase on Gumroad (Pro $14.99 once / Studio Reseller $29.99
 * once), receive a licence key, sign in with Google, and redeem the key
 * here. The server verifies the key against Gumroad's official licence
 * API before any entitlement is granted. Products created after
 * 9 Jan 2023 must be verified with `product_id`, not the permalink.
 *
 * Paddle remains wired server-side (webhook) but is no longer the public
 * checkout; Gumroad is the public route while Polar is applied for.
 *
 * Product IDs are public identifiers (they appear in Gumroad's own
 * licence verification docs for each product), not secrets. They can be
 * overridden by env if the products are ever recreated.
 */

export const GUMROAD_PRODUCTS = {
  pro: {
    tier: 'pro',
    productId: process.env.GUMROAD_PRO_PRODUCT_ID || 'JPvmmzwy4NcIw7EpfybIvw==',
    permalink: 'planora-pro',
    url: 'https://arifeko.gumroad.com/l/planora-pro',
    priceUsd: 14.99,
  },
  studio: {
    tier: 'studio',
    productId: process.env.GUMROAD_STUDIO_PRODUCT_ID || 'B-4GwDKNqKYvbQ2blkCCig==',
    permalink: 'planora-studio-reseller',
    url: 'https://arifeko.gumroad.com/l/planora-studio-reseller',
    priceUsd: 29.99,
  },
};

export const GUMROAD_VERIFY_URL =
  process.env.GUMROAD_VERIFY_URL || 'https://api.gumroad.com/v2/licenses/verify';

/** Hash a licence key for storage/binding. Raw keys are never stored. */
export function licenseKeyHash(licenseKey) {
  return createHash('sha256').update(String(licenseKey).trim()).digest('hex');
}

/**
 * Decide what a Gumroad verify response means for a tier.
 * Gumroad returns success:true even for refunded purchases, so the
 * purchase flags decide, not `success` alone.
 * Returns { ok, reason, purchase } — reason is a stable machine code.
 */
export function evaluateGumroadVerification(data, expectedTier) {
  const product = GUMROAD_PRODUCTS[expectedTier];
  if (!product) return { ok: false, reason: 'unknown_tier', purchase: null };
  if (!data || data.success !== true || !data.purchase) {
    return { ok: false, reason: 'invalid_key', purchase: null };
  }
  const purchase = data.purchase;
  if (purchase.product_id && purchase.product_id !== product.productId) {
    return { ok: false, reason: 'wrong_product', purchase };
  }
  if (purchase.refunded === true) return { ok: false, reason: 'refunded', purchase };
  if (purchase.chargebacked === true) return { ok: false, reason: 'chargebacked', purchase };
  if (purchase.disputed === true && purchase.dispute_won !== true) {
    return { ok: false, reason: 'disputed', purchase };
  }
  return { ok: true, reason: 'ok', purchase };
}

/**
 * Verify one key against one tier's product via Gumroad's API.
 * increment_uses_count stays false: single-account binding is enforced by
 * Planora's own key-hash record, and re-checks (refund ping, idempotent
 * re-redeem) must not inflate Gumroad's use counter.
 */
export async function verifyGumroadLicense(licenseKey, tier, fetchImpl = fetch) {
  const product = GUMROAD_PRODUCTS[tier];
  if (!product) return { ok: false, reason: 'unknown_tier', purchase: null, tier };
  let response;
  try {
    response = await fetchImpl(GUMROAD_VERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        product_id: product.productId,
        license_key: String(licenseKey).trim(),
        increment_uses_count: 'false',
      }),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return { ok: false, reason: 'gumroad_unreachable', purchase: null, tier };
  }
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }
  if (!response.ok && data?.success !== false) {
    // Gumroad answers 404 with success:false for unknown keys; anything
    // else without a parseable verdict is treated as unreachable, never
    // as a grant.
    if (!data) return { ok: false, reason: 'gumroad_unreachable', purchase: null, tier };
  }
  return { ...evaluateGumroadVerification(data, tier), tier };
}

/**
 * Verify a key without knowing its tier: try the requested tier only when
 * one is given (a key for the other tier is then wrong_product/invalid),
 * otherwise auto-detect Pro then Studio. A key that verifies for a tier
 * but is refunded/chargebacked/disputed is reported as that reason, not
 * silently retried into a grant.
 */
export async function verifyGumroadLicenseAnyTier(licenseKey, requestedTier, fetchImpl = fetch) {
  if (requestedTier === 'pro' || requestedTier === 'studio') {
    return verifyGumroadLicense(licenseKey, requestedTier, fetchImpl);
  }
  const pro = await verifyGumroadLicense(licenseKey, 'pro', fetchImpl);
  if (pro.ok || ['refunded', 'chargebacked', 'disputed', 'gumroad_unreachable'].includes(pro.reason)) {
    return pro;
  }
  const studio = await verifyGumroadLicense(licenseKey, 'studio', fetchImpl);
  if (studio.ok || studio.reason !== 'invalid_key') return studio;
  return { ok: false, reason: 'invalid_key', purchase: null, tier: null };
}

/** External transaction id used in purchases/entitlements for a Gumroad sale. */
export function gumroadTransactionId(purchase) {
  const saleId = purchase?.sale_id || purchase?.id || null;
  return saleId ? `gumroad:${saleId}` : null;
}
