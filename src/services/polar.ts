import { PaidTier } from './gumroad';

/**
 * Polar is the primary checkout: the server creates a Checkout Session
 * bound to the signed-in Google account and returns Polar's hosted
 * checkout URL. Access activates automatically from Polar's signed
 * order.paid webhook — no licence key to paste. Gumroad remains the
 * second route (licence-key redeem on the pricing page).
 */
export class PolarCheckoutError extends Error {
  reason: string;
  constructor(message: string, reason: string) {
    super(message);
    this.reason = reason;
  }
}

export async function startPolarCheckout(tier: PaidTier): Promise<string> {
  const res = await fetch('/api/polar/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tier }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    url?: string;
    error?: string;
    reason?: string;
  };
  if (!res.ok || !data.url) {
    throw new PolarCheckoutError(
      data.error || `Polar checkout could not be started (${res.status})`,
      data.reason || 'polar_checkout_failed'
    );
  }
  return data.url;
}
