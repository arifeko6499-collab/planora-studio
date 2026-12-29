import assert from 'node:assert';
import { createHmac } from 'node:crypto';
import {
  entitlementActionForEvent,
  tierForPriceId,
  tierForTransaction,
  verifyPaddleSignature,
} from '../server/paddleWebhook.mjs';
import { exportGate, maxTier, tierFromPurchases } from '../server/tiers.mjs';

const secret = 'pdl_ntfset_test_secret_for_unit_tests_only';
const activationId = 'a'.repeat(32);
const priceIds = { pro: 'pri_test_pro', studio: 'pri_test_studio' };

function completedEvent({ priceId, userId = 'google:123', txn = 'txn_test_1' }) {
  return {
    event_id: `evt_${txn}`,
    event_type: 'transaction.completed',
    occurred_at: new Date().toISOString(),
    data: {
      id: txn,
      custom_data: { activation_id: activationId, user_id: userId },
      items: [{ price: { id: priceId }, quantity: 1 }],
    },
  };
}

const body = JSON.stringify(completedEvent({ priceId: 'pri_test_pro' }));
const ts = String(Math.floor(Date.now() / 1000));
const h1 = createHmac('sha256', secret).update(`${ts}:${body}`).digest('hex');

assert.equal(verifyPaddleSignature(body, `ts=${ts};h1=${h1}`, secret), true, 'valid signature');
assert.equal(
  verifyPaddleSignature(body, `ts=${ts};h1=${'0'.repeat(64)}`, secret),
  false,
  'bad signature rejected'
);
assert.equal(
  verifyPaddleSignature(body.replace('txn_test_1', 'txn_tampered'), `ts=${ts};h1=${h1}`, secret),
  false,
  'tampered body rejected'
);
const oldTs = String(Math.floor(Date.now() / 1000) - 3600);
const oldH1 = createHmac('sha256', secret).update(`${oldTs}:${body}`).digest('hex');
assert.equal(
  verifyPaddleSignature(body, `ts=${oldTs};h1=${oldH1}`, secret),
  false,
  'stale timestamp rejected'
);
assert.equal(verifyPaddleSignature(body, `ts=${ts};h1=${h1}`, ''), false, 'missing secret rejected');

// Tier mapping from price IDs (never from client claims)
assert.equal(tierForPriceId('pri_test_pro', priceIds), 'pro', 'pro price maps to pro');
assert.equal(tierForPriceId('pri_test_studio', priceIds), 'studio', 'studio price maps to studio');
assert.equal(tierForPriceId('pri_unknown', priceIds), null, 'unknown price maps to null');
assert.equal(tierForPriceId('pri_test_pro', 'pri_test_pro'), 'pro', 'legacy string price is pro');
assert.equal(
  tierForTransaction({ items: [{ price: { id: 'pri_test_pro' } }, { price: { id: 'pri_test_studio' } }] }, priceIds),
  'studio',
  'highest tier in transaction wins'
);

assert.deepEqual(entitlementActionForEvent(JSON.parse(body), priceIds), {
  action: 'grant',
  activationId,
  userId: 'google:123',
  transactionId: 'txn_test_1',
  tier: 'pro',
});
assert.equal(
  entitlementActionForEvent(completedEvent({ priceId: 'pri_test_studio', txn: 'txn_studio' }), priceIds).tier,
  'studio',
  'studio purchase grants studio'
);
assert.equal(
  entitlementActionForEvent(completedEvent({ priceId: 'pri_other' }), priceIds).action,
  'ignore',
  'unexpected price ignored'
);
assert.equal(
  entitlementActionForEvent(
    { event_type: 'adjustment.created', data: { action: 'refund', status: 'approved', transaction_id: 'txn_test_1' } },
    priceIds
  ).action,
  'revoke',
  'approved refund revokes'
);
assert.equal(
  entitlementActionForEvent({ event_type: 'transaction.created', data: {} }, priceIds).action,
  'ignore',
  'unhandled event ignored'
);

// Tier computation: upgrade and per-tier refund
assert.equal(maxTier('pro', 'studio'), 'studio', 'upgrade pro to studio');
assert.equal(maxTier('studio', 'pro'), 'studio', 'later pro purchase never downgrades studio');
assert.equal(
  tierFromPurchases([
    { tier: 'pro', status: 'active' },
    { tier: 'studio', status: 'revoked' },
  ]),
  'pro',
  'refunding studio keeps earlier pro'
);
assert.equal(
  tierFromPurchases([
    { tier: 'pro', status: 'revoked' },
    { tier: 'studio', status: 'active' },
  ]),
  'studio',
  'refunding pro keeps studio'
);
assert.equal(tierFromPurchases([]), 'free', 'no purchases is free');

// Export gate by tier
const FREE = ['daily', 'weekly', 'habit'];
const paidModule = { selectedModules: ['budget'] };
const logoConfig = { selectedModules: ['daily'], brandLogo: { dataUrl: 'data:image/png;base64,x', handleText: '@shop' } };
const bgConfig = { selectedModules: ['daily'], customBackground: { enabled: true } };
assert.equal(exportGate('free', paidModule, FREE).allowed, false, 'free blocked from paid modules');
assert.equal(exportGate('pro', paidModule, FREE).allowed, true, 'pro allowed paid modules');
assert.equal(exportGate('studio', paidModule, FREE).allowed, true, 'studio allowed paid modules');
assert.equal(exportGate('free', logoConfig, FREE).allowed, false, 'free blocked from white-label');
assert.equal(exportGate('pro', logoConfig, FREE).allowed, false, 'pro blocked from white-label');
assert.equal(exportGate('studio', logoConfig, FREE).allowed, true, 'studio allowed white-label');
assert.equal(exportGate('free', bgConfig, FREE).allowed, false, 'free blocked from custom background');
assert.equal(exportGate('pro', bgConfig, FREE).allowed, false, 'pro blocked from custom background');
assert.equal(exportGate('studio', bgConfig, FREE).allowed, true, 'studio allowed custom background');
assert.equal(exportGate('free', { selectedModules: ['daily'] }, FREE).allowed, true, 'free allowed free modules');

console.log('Paddle webhook + tier tests passed (29 assertions).');
