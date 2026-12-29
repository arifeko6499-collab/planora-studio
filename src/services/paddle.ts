import { initializePaddle, type Paddle } from '@paddle/paddle-js';

/**
 * Paddle Billing checkout (Paddle.js v2).
 *
 * Configure through build-time environment variables — never hard-code keys:
 *   VITE_PADDLE_CLIENT_TOKEN   client-side token (test_… sandbox / live_… production)
 *   VITE_PADDLE_PRICE_ID       one-time price ID for Planora Studio Full (pri_…)
 *   VITE_PADDLE_ENVIRONMENT    "sandbox" (default) or "production"
 *   VITE_PADDLE_DEMO           "true" enables a clearly-labelled local demo unlock
 *                              for testing before a Paddle account exists.
 *
 * The client-side token is safe to expose in the browser. The webhook secret
 * and API key must only ever live on the server (see server/index.mjs).
 */

const clientToken = (import.meta.env.VITE_PADDLE_CLIENT_TOKEN as string | undefined)?.trim();
const priceId = (import.meta.env.VITE_PADDLE_PRICE_ID as string | undefined)?.trim();
const environment =
  (import.meta.env.VITE_PADDLE_ENVIRONMENT as string | undefined)?.trim() === 'production'
    ? 'production'
    : 'sandbox';

export const paddleConfig = {
  configured: Boolean(clientToken && priceId),
  environment,
  demoMode: (import.meta.env.VITE_PADDLE_DEMO as string | undefined)?.trim() === 'true',
  priceId: priceId ?? '',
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

export async function openPaddleCheckout(userId: string, email?: string): Promise<void> {
  const paddle = await getPaddle();
  paddle.Checkout.open({
    items: [{ priceId: paddleConfig.priceId, quantity: 1 }],
    // The webhook uses this to grant access to the signed-in account.
    customData: { user_id: userId, product: 'planora-studio-full' },
    customer: email ? { email } : undefined,
    settings: {
      displayMode: 'overlay',
      theme: 'light',
      locale: 'en',
    },
  });
}
