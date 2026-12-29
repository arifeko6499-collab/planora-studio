import assert from 'node:assert';
import { createHmac } from 'node:crypto';
import { entitlementActionForEvent, verifyPaddleSignature } from '../server/paddleWebhook.mjs';

const secret = 'pdl_ntfset_test_secret_for_unit_tests_only';
const activationId = 'a'.repeat(32);
const body = JSON.stringify({
  event_id: 'evt_test_1',
  event_type: 'transaction.completed',
  occurred_at: new Date().toISOString(),
  data: {
    id: 'txn_test_1',
    custom_data: { activation_id: activationId, product: 'planora-studio-full' },
    items: [{ price: { id: 'pri_test_full' }, quantity: 1 }],
  },
});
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

const event = JSON.parse(body);
assert.deepEqual(entitlementActionForEvent(event, 'pri_test_full'), {
  action: 'grant',
  activationId,
  transactionId: 'txn_test_1',
});
assert.equal(
  entitlementActionForEvent(event, 'pri_other').action,
  'ignore',
  'unexpected price ignored'
);
assert.equal(
  entitlementActionForEvent(
    { event_type: 'adjustment.created', data: { action: 'refund', status: 'approved', transaction_id: 'txn_test_1' } },
    'pri_test_full'
  ).action,
  'revoke',
  'approved refund revokes'
);
assert.equal(
  entitlementActionForEvent({ event_type: 'transaction.created', data: {} }, '').action,
  'ignore',
  'unhandled event ignored'
);

console.log('Paddle webhook tests passed (8 assertions).');
