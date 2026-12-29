import { initializePaddle, type Paddle } from '@paddle/paddle-js';

/**
 * Paddle Billing checkout (Paddle.js v2).
 *
 * Configure through build-time environment variables — never hard-code keys:
 *   VITE_PADDLE_CLIENT_TOKEN   client-side token (test_… sandbox / live_… production)
 *   VITE_PADDLE_PRO_PRICE_ID   one-time Pro price $14.99 (pri_…)
 *   VITE_PADDLE_STUDIO_PRICE_ID one-time Studio Reseller price $29.99 (pri_…)
 *   VITE_PADDLE_PRICE_ID       legacy alias for the Pro price
 *   VITE_PADDLE_ENVIRONMENT    "sandbox" (default) or "production"
 *   VITE_PADDLE_DEMO           "true" enables a clearly-labelled local demo unlock
 *                              for testing before a Paddle account exists.
 *
 * The client-side token is safe to expose in the browser. The webhook secret
 * and API key must only ever live on the server (see server/index.mjs).
 */

const clientToken = (import.meta.env.VITE_PADDLE_CLIENT_TOKEN as string | undefined)?.trim();
const proPriceId =
  (import.meta.env.VITE_PADDLE_PRO_PRICE_ID as string | undefined)?.trim() ||
  (import.meta.env.VITE_PADDLE_PRICE_ID as string | undefined)?.trim();
const studioPriceId = (import.meta.env.VITE_PADDLE_STUDIO_PRICE_ID as string | undefined)?.trim();
const environment =
  (import.meta.env.VITE_PADDLE_ENVIRONMENT as string | undefined)?.trim() === 'production'
    ? 'production'
    : 'sandbox';

export type PaidTier = 'pro' | 'studio';

export const paddleConfig = {
  configured: Boolean(clientToken && (proPriceId || studioPriceId)),
  proConfigured: Boolean(clientToken && proPriceId),
  studioConfigured: Boolean(clientToken && studioPriceId),
  environment,
  demoMode: (import.meta.env.VITE_PADDLE_DEMO as string | undefined)?.trim() === 'true',
  priceIds: { pro: proPriceId ?? '', studio: studioPriceId ?? '' },
};

let paddlePromise: Promise<Paddle | undefined> | null = null;
let completedHandler: ((transactionId: string | null) => void) | null = null;

export function onCheckoutCompleted(handler: (transactionId: string | null) => void): void {
  completedHandler = handler;
}

async function getPaddle(): Promise<Paddle> {
  if (!paddleConfig.configured || !clientToken) {
    throw new Error('Paddle checkout is not configured yet.');
  }
  if (!paddlePromise) {
    paddlePromise = initializePaddle({
      environment,
      token: clientToken,
      eventCallback: (event) => {
        if (event.name === 'checkout.completed') {
          const data = event.data as { transaction_id?: string } | undefined;
          completedHandler?.(data?.transaction_id ?? null);
        }
      },
    });
  }
  const paddle = await paddlePromise;
  if (!paddle) throw new Error('Paddle.js failed to load.');
  return paddle;
}

export async function openPaddleCheckout(
  userId: string,
  email: string | undefined,
  tier: PaidTier
): Promise<void> {
  const priceId = paddleConfig.priceIds[tier];
  if (!priceId) throw new Error(`Paddle ${tier} price is not configured yet.`);
  const paddle = await getPaddle();
  paddle.Checkout.open({
    items: [{ priceId, quantity: 1 }],
    // The webhook grants the tier from the purchased price ID; customData
    // only binds the purchase to the signed-in account.
    customData: {
      user_id: userId,
      product: tier === 'studio' ? 'planora-studio-reseller' : 'planora-studio-pro',
      tier,
    },
    customer: email ? { email } : undefined,
    settings: {
      displayMode: 'overlay',
      theme: 'light',
      locale: 'en',
    },
  });
}
