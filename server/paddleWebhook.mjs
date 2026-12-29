import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Verify a Paddle Billing webhook signature.
 * Header: Paddle-Signature: ts=<unix seconds>;h1=<hex HMAC-SHA256>
 * Signed payload: `${ts}:${rawBody}` keyed with the notification
 * destination secret (pdl_ntfset_…), used as-is.
 */
export function verifyPaddleSignature(rawBody, signatureHeader, secret, toleranceSec = 300) {
  if (!secret || !signatureHeader || typeof rawBody !== 'string') return false;
  const parts = {};
  const signatures = [];
  for (const piece of String(signatureHeader).split(';')) {
    const idx = piece.indexOf('=');
    if (idx === -1) continue;
    const key = piece.slice(0, idx).trim();
    const value = piece.slice(idx + 1).trim();
    if (key === 'h1') signatures.push(value);
    else parts[key] = value;
  }
  const ts = parts.ts;
  if (!ts || !/^\d+$/.test(ts) || signatures.length === 0) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > toleranceSec) return false;

  const expected = Buffer.from(
    createHmac('sha256', secret).update(`${ts}:${rawBody}`).digest('hex')
  );
  return signatures.some((sig) => {
    const candidate = Buffer.from(sig);
    return candidate.length === expected.length && timingSafeEqual(candidate, expected);
  });
}

/**
 * Decide what a verified Paddle event means for Planora entitlements.
 * Returns { action: 'grant'|'revoke'|'ignore', activationId, transactionId }.
 */
export function entitlementActionForEvent(event, expectedPriceId) {
  const type = event?.event_type;
  const data = event?.data ?? {};

  if (type === 'transaction.completed') {
    const activationId = data.custom_data?.activation_id;
    if (!activationId || !/^[a-f0-9]{32}$/.test(activationId)) {
      return { action: 'ignore', reason: 'missing activation_id' };
    }
    if (expectedPriceId) {
      const priceIds = (data.items ?? []).map((item) => item?.price?.id).filter(Boolean);
      if (!priceIds.includes(expectedPriceId)) {
        return { action: 'ignore', reason: 'unexpected price id' };
      }
    }
    return { action: 'grant', activationId, transactionId: data.id ?? null };
  }

  if (
    type === 'adjustment.created' &&
    data.action === 'refund' &&
    (data.status === 'approved' || data.status === 'pending_approval')
  ) {
    return { action: 'revoke', transactionId: data.transaction_id ?? null };
  }

  return { action: 'ignore', reason: `unhandled event ${type ?? 'unknown'}` };
}
