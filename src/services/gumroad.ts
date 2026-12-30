import { AccountUser } from './account';

/**
 * Gumroad is the second purchase route: buyers pay on Gumroad, receive a
 * licence key, sign in with Google here, and redeem the key to activate
 * their tier. Polar checkout (services/polar.ts) is primary. Paddle
 * checkout code remains in the repo but is hidden from the public UI.
 */
export type PaidTier = 'pro' | 'studio';

export const gumroadConfig = {
  urls: {
    pro: 'https://arifeko.gumroad.com/l/planora-pro',
    studio: 'https://arifeko.gumroad.com/l/planora-studio-reseller',
  } as Record<PaidTier, string>,
};

export class RedeemError extends Error {
  reason: string;
  constructor(message: string, reason: string) {
    super(message);
    this.reason = reason;
  }
}

export async function redeemGumroadLicenseKey(
  licenseKey: string
): Promise<{ user: AccountUser; tier: PaidTier }> {
  const res = await fetch('/api/gumroad/redeem', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ licenseKey: licenseKey.trim() }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    user?: AccountUser;
    tier?: PaidTier;
    error?: string;
    reason?: string;
  };
  if (!res.ok || !data.user || !data.tier) {
    throw new RedeemError(
      data.error || `Licence key could not be verified (${res.status})`,
      data.reason || 'invalid_key'
    );
  }
  return { user: data.user, tier: data.tier };
}
