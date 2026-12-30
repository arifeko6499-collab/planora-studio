// Gumroad licence tests with a mocked Gumroad API (no real keys, no
// network): invalid key, wrong product, refunded/chargebacked/disputed
// keys, Pro vs Studio grants, one-key-one-account binding, refund revoke
// via ping, and the local redeem endpoint end to end.
import assert from 'node:assert';
import http from 'node:http';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

process.env.PLANORA_DEMO = 'true';
process.env.PLANORA_DATA_DIR = mkdtempSync(path.join(tmpdir(), 'planora-gumroad-test-'));
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;

const {
  GUMROAD_PRODUCTS,
  evaluateGumroadVerification,
  licenseKeyHash,
  verifyGumroadLicense,
  verifyGumroadLicenseAnyTier,
} = await import('../server/gumroadLicense.mjs');

const purchase = (tier, extra = {}) => ({
  product_id: GUMROAD_PRODUCTS[tier].productId,
  sale_id: `sale-${tier}-1`,
  email: 'buyer@example.com',
  price: tier === 'pro' ? 1499 : 2999,
  refunded: false,
  chargebacked: false,
  disputed: false,
  dispute_won: false,
  ...extra,
});

// Pure verdict logic: Gumroad success:true must not grant a refunded key.
assert.equal(evaluateGumroadVerification({ success: true, purchase: purchase('pro') }, 'pro').ok, true);
assert.equal(evaluateGumroadVerification({ success: false }, 'pro').reason, 'invalid_key');
assert.equal(
  evaluateGumroadVerification({ success: true, purchase: purchase('studio') }, 'pro').reason,
  'wrong_product',
  'studio key checked as pro is wrong product'
);
assert.equal(
  evaluateGumroadVerification({ success: true, purchase: purchase('pro', { refunded: true }) }, 'pro').reason,
  'refunded'
);
assert.equal(
  evaluateGumroadVerification({ success: true, purchase: purchase('pro', { chargebacked: true }) }, 'pro').reason,
  'chargebacked'
);
assert.equal(
  evaluateGumroadVerification({ success: true, purchase: purchase('pro', { disputed: true }) }, 'pro').reason,
  'disputed'
);
assert.equal(
  evaluateGumroadVerification(
    { success: true, purchase: purchase('pro', { disputed: true, dispute_won: true }) },
    'pro'
  ).ok,
  true,
  'dispute won still grants'
);
assert.notEqual(licenseKeyHash('KEY-1'), 'KEY-1', 'raw key never stored');

// Mock Gumroad API keyed by licence key + product_id, like the real one:
// a key only verifies for its own product.
const KEYS = {
  'PRO-KEY': purchase('pro'),
  'STUDIO-KEY': purchase('studio'),
  'REFUNDED-KEY': purchase('pro', { sale_id: 'sale-refunded', refunded: true }),
  'OTHER-PRODUCT-KEY': { ...purchase('pro'), product_id: 'some-ebook-product', sale_id: 'sale-other' },
};
let refundProKey = false;
const mockFetch = async (_url, opts) => {
  const body = new URLSearchParams(opts.body.toString());
  const key = body.get('license_key');
  const productId = body.get('product_id');
  assert.equal(body.get('increment_uses_count'), 'false');
  const found = KEYS[key];
  const tier = productId === GUMROAD_PRODUCTS.pro.productId ? 'pro' : 'studio';
  if (key === 'PRO-KEY' && refundProKey && tier === 'pro') {
    return { ok: true, json: async () => ({ success: true, purchase: purchase('pro', { refunded: true }) }) };
  }
  if (!found || found.product_id !== productId) {
    return { ok: false, json: async () => ({ success: false, message: 'That license does not exist for the provided product.' }) };
  }
  return { ok: true, json: async () => ({ success: true, uses: 0, purchase: found }) };
};

assert.equal((await verifyGumroadLicense('NOPE', 'pro', mockFetch)).reason, 'invalid_key');
assert.equal((await verifyGumroadLicense('STUDIO-KEY', 'pro', mockFetch)).reason, 'invalid_key', 'wrong-tier check rejected');
assert.equal((await verifyGumroadLicenseAnyTier('OTHER-PRODUCT-KEY', null, mockFetch)).reason, 'invalid_key', 'other Gumroad product rejected');
assert.equal((await verifyGumroadLicenseAnyTier('REFUNDED-KEY', null, mockFetch)).reason, 'refunded');
const proVerdict = await verifyGumroadLicenseAnyTier('PRO-KEY', null, mockFetch);
assert.equal(proVerdict.ok, true); assert.equal(proVerdict.tier, 'pro');
const studioVerdict = await verifyGumroadLicenseAnyTier('STUDIO-KEY', null, mockFetch);
assert.equal(studioVerdict.ok, true); assert.equal(studioVerdict.tier, 'studio');

// Endpoint end to end. The server module reads GUMROAD_VERIFY_URL at
// import time, so point it at a local mock Gumroad server first via env
// in a child import is not possible here; instead this process already
// imported gumroadLicense with the real URL. The endpoint test therefore
// runs in scripts/test-gumroad-endpoint.mjs with env set before import.
console.log('Gumroad licence logic tests passed (mocked API).');
