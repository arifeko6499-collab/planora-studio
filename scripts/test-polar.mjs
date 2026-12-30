// Polar checkout + webhook end to end against a local mock Polar API:
// sign-in required, session creation bound to the account, signature
// verification (both documented key schemes), order.paid grant,
// duplicate delivery, wrong product ignored, partial refund keeps
// access, full refund revokes only that tier.
import assert from 'node:assert';
import http from 'node:http';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHmac, randomBytes } from 'node:crypto';

process.env.PLANORA_DEMO = 'true';
process.env.PLANORA_DATA_DIR = mkdtempSync(path.join(tmpdir(), 'planora-polar-'));
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.VERCEL;
delete process.env.VERCEL_ENV;

const PRO_PRODUCT = '11111111-1111-4111-8111-111111111111';
const STUDIO_PRODUCT = '22222222-2222-4222-8222-222222222222';
const WEBHOOK_SECRET = `whsec_${randomBytes(32).toString('base64')}`;
process.env.POLAR_ACCESS_TOKEN = 'polar_oat_test_token';
process.env.POLAR_WEBHOOK_SECRET = WEBHOOK_SECRET;
process.env.POLAR_PRO_PRODUCT_ID = PRO_PRODUCT;
process.env.POLAR_STUDIO_PRODUCT_ID = STUDIO_PRODUCT;

const checkoutRequests = [];
const mockPolar = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => (raw += c));
  req.on('end', () => {
    checkoutRequests.push({ url: req.url, auth: req.headers.authorization, body: JSON.parse(raw || '{}') });
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ id: 'chk_test_1', url: 'https://polar.sh/checkout/test-session' }));
  });
});
await new Promise((r) => mockPolar.listen(0, r));
process.env.POLAR_API_BASE = `http://127.0.0.1:${mockPolar.address().port}`;

const { verifyPolarSignature, entitlementActionForPolarEvent } = await import('../server/polar.mjs');

// --- unit: signature schemes ---
{
  const body = JSON.stringify({ type: 'order.paid', data: { id: 'ord_1' } });
  const ts = String(Math.floor(Date.now() / 1000));
  const sign = (key) => `v1,${createHmac('sha256', key).update(`msg_1.${ts}.${body}`).digest('base64')}`;
  const stdKey = Buffer.from(WEBHOOK_SECRET.slice(6), 'base64');
  assert.equal(verifyPolarSignature(body, { id: 'msg_1', timestamp: ts, signature: sign(stdKey) }, WEBHOOK_SECRET), true, 'standard-webhooks key');
  assert.equal(verifyPolarSignature(body, { id: 'msg_1', timestamp: ts, signature: sign(Buffer.from(WEBHOOK_SECRET, 'utf8')) }, WEBHOOK_SECRET), true, 'legacy utf8 key');
  assert.equal(verifyPolarSignature(body, { id: 'msg_1', timestamp: ts, signature: sign(stdKey) }, 'whsec_wrong'), false, 'wrong secret rejected');
  assert.equal(verifyPolarSignature(body + ' ', { id: 'msg_1', timestamp: ts, signature: sign(stdKey) }, WEBHOOK_SECRET), false, 'tampered body rejected');
  const oldTs = String(Math.floor(Date.now() / 1000) - 3600);
  const oldSig = `v1,${createHmac('sha256', stdKey).update(`msg_1.${oldTs}.${body}`).digest('base64')}`;
  assert.equal(verifyPolarSignature(body, { id: 'msg_1', timestamp: oldTs, signature: oldSig }, WEBHOOK_SECRET), false, 'stale timestamp rejected');
  assert.equal(verifyPolarSignature(body, {}, WEBHOOK_SECRET), false, 'missing headers rejected');
}

// --- unit: event mapping ---
{
  const products = { pro: { productId: PRO_PRODUCT }, studio: { productId: STUDIO_PRODUCT } };
  const paid = (over) => ({ type: 'order.paid', data: { id: 'ord_1', paid: true, status: 'paid', billing_reason: 'purchase', product_id: PRO_PRODUCT, total_amount: 1499, metadata: { planora_profile_id: 'prof-1' }, customer: { email: 'b@example.com', external_id: 'prof-1' }, ...over } });
  assert.equal(entitlementActionForPolarEvent(paid(), products).action, 'grant');
  assert.equal(entitlementActionForPolarEvent(paid(), products).tier, 'pro');
  assert.equal(entitlementActionForPolarEvent(paid({ product_id: STUDIO_PRODUCT }), products).tier, 'studio');
  assert.equal(entitlementActionForPolarEvent(paid({ product_id: 'unknown' }), products).action, 'ignore');
  assert.equal(entitlementActionForPolarEvent(paid({ paid: false, status: 'pending' }), products).action, 'ignore');
  const refund = (over) => ({ type: 'order.refunded', data: { id: 'ord_1', status: 'partially_refunded', total_amount: 1499, refunded_amount: 500, product_id: PRO_PRODUCT, ...over } });
  assert.equal(entitlementActionForPolarEvent(refund(), products).action, 'ignore', 'partial refund keeps access');
  assert.equal(entitlementActionForPolarEvent(refund({ status: 'refunded', refunded_amount: 1499 }), products).action, 'revoke', 'full refund revokes');
  assert.equal(entitlementActionForPolarEvent({ type: 'checkout.updated', data: {} }, products).action, 'ignore');
}

// --- endpoint flow ---
const { default: handler } = await import('../api/index.mjs');
const srv = http.createServer(handler);
await new Promise((r) => srv.listen(0, r));
const base = `http://127.0.0.1:${srv.address().port}`;

function client() {
  let cookie = '';
  return async (method, p, body, headers = {}) => {
    const res = await fetch(base + p, {
      method,
      headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}), ...headers },
      body: body !== undefined ? (typeof body === 'string' ? body : JSON.stringify(body)) : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return res;
  };
}

function signedWebhook(event, msgId) {
  const body = JSON.stringify(event);
  const ts = String(Math.floor(Date.now() / 1000));
  const key = Buffer.from(WEBHOOK_SECRET.slice(6), 'base64');
  const sig = createHmac('sha256', key).update(`${msgId}.${ts}.${body}`).digest('base64');
  return { body, headers: { 'webhook-id': msgId, 'webhook-timestamp': ts, 'webhook-signature': `v1,${sig}` } };
}
const orderEvent = (type, over = {}) => ({
  type,
  timestamp: new Date().toISOString(),
  data: {
    id: 'ord_pro_1', paid: true, status: 'paid', billing_reason: 'purchase',
    product_id: PRO_PRODUCT, total_amount: 1499, refunded_amount: 0, currency: 'usd',
    metadata: { planora_profile_id: 'demo:user', planora_tier: 'pro' },
    customer: { id: 'cus_1', email: 'demo@planora.local', external_id: 'demo:user' },
    ...over,
  },
});

try {
  const health = await (await fetch(base + '/api/health')).json();
  assert.equal(health.polarCheckoutConfigured, true);
  assert.equal(health.polarWebhookConfigured, true);

  const anon = client();
  let res = await anon('POST', '/api/polar/checkout', { tier: 'pro' });
  assert.equal(res.status, 401, 'checkout requires sign-in');

  const buyer = client();
  await buyer('POST', '/api/auth/demo', {});
  res = await buyer('POST', '/api/polar/checkout', { tier: 'pro' });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).url, 'https://polar.sh/checkout/test-session');
  assert.equal(checkoutRequests.length, 1);
  assert.equal(checkoutRequests[0].url, '/v1/checkouts/');
  assert.equal(checkoutRequests[0].auth, 'Bearer polar_oat_test_token');
  assert.deepEqual(checkoutRequests[0].body.products, [PRO_PRODUCT]);
  assert.equal(checkoutRequests[0].body.external_customer_id, 'demo:user');
  assert.equal(checkoutRequests[0].body.metadata.planora_profile_id, 'demo:user');
  assert.match(checkoutRequests[0].body.success_url, /\/pricing\?polar=success&checkout_id=\{CHECKOUT_ID\}$/);

  // Bad signature: rejected, no grant.
  const bad = signedWebhook(orderEvent('order.paid'), 'msg_bad');
  res = await anon('POST', '/api/polar/webhook', bad.body, { ...bad.headers, 'webhook-signature': 'v1,AAAA' });
  assert.equal(res.status, 403, 'invalid signature rejected');
  assert.equal((await (await buyer('GET', '/api/me')).json()).user.tier, 'free');

  // Valid order.paid grants Pro.
  const paid = signedWebhook(orderEvent('order.paid'), 'msg_paid_1');
  res = await anon('POST', '/api/polar/webhook', paid.body, paid.headers);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).action, 'grant');
  let me = await (await buyer('GET', '/api/me')).json();
  assert.equal(me.user.tier, 'pro');
  assert.equal(me.user.entitlementSource, 'polar');

  // Duplicate delivery acked without double-processing.
  res = await anon('POST', '/api/polar/webhook', paid.body, paid.headers);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).duplicate, true);

  // Studio order upgrades.
  const studio = signedWebhook(orderEvent('order.paid', {
    id: 'ord_studio_1', product_id: STUDIO_PRODUCT, total_amount: 2999,
    metadata: { planora_profile_id: 'demo:user', planora_tier: 'studio' },
  }), 'msg_paid_2');
  res = await anon('POST', '/api/polar/webhook', studio.body, studio.headers);
  assert.equal(res.status, 200);
  me = await (await buyer('GET', '/api/me')).json();
  assert.equal(me.user.tier, 'studio');

  // Partial refund of Studio keeps access; full refund drops to Pro.
  const partial = signedWebhook(orderEvent('order.refunded', {
    id: 'ord_studio_1', product_id: STUDIO_PRODUCT, status: 'partially_refunded',
    total_amount: 2999, refunded_amount: 1000,
  }), 'msg_refund_partial');
  res = await anon('POST', '/api/polar/webhook', partial.body, partial.headers);
  assert.equal(res.status, 202);
  me = await (await buyer('GET', '/api/me')).json();
  assert.equal(me.user.tier, 'studio', 'partial refund keeps studio');

  const full = signedWebhook(orderEvent('order.refunded', {
    id: 'ord_studio_1', product_id: STUDIO_PRODUCT, status: 'refunded',
    total_amount: 2999, refunded_amount: 2999,
  }), 'msg_refund_full');
  res = await anon('POST', '/api/polar/webhook', full.body, full.headers);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).action, 'revoke');
  me = await (await buyer('GET', '/api/me')).json();
  assert.equal(me.user.tier, 'pro', 'studio refund falls back to pro');

  // Unknown verified event acked 202.
  const unknown = signedWebhook({ type: 'checkout.updated', data: { id: 'chk_1' } }, 'msg_unknown');
  res = await anon('POST', '/api/polar/webhook', unknown.body, unknown.headers);
  assert.equal(res.status, 202);

  console.log('Polar checkout + webhook tests passed (mocked Polar API, local store).');
} finally {
  srv.close();
  mockPolar.close();
}
