// Gumroad redeem endpoint end to end against a local mock Gumroad API:
// sign-in required, invalid/refunded keys rejected, Pro grant, Studio
// upgrade, one key cannot open a second account, refund ping revokes.
import assert from 'node:assert';
import http from 'node:http';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHmac } from 'node:crypto';

process.env.PLANORA_DEMO = 'true';
process.env.PLANORA_DATA_DIR = mkdtempSync(path.join(tmpdir(), 'planora-gumroad-endpoint-'));
delete process.env.SUPABASE_URL;
delete process.env.SUPABASE_SERVICE_ROLE_KEY;
delete process.env.VERCEL;
delete process.env.VERCEL_ENV;

const PRO_ID = 'JPvmmzwy4NcIw7EpfybIvw==';
const STUDIO_ID = 'B-4GwDKNqKYvbQ2blkCCig==';
let proRefunded = false;
const mockGumroad = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => (raw += c));
  req.on('end', () => {
    const body = new URLSearchParams(raw);
    const key = body.get('license_key');
    const productId = body.get('product_id');
    const purchases = {
      'PRO-KEY': { product_id: PRO_ID, sale_id: 'sale-pro-1', email: 'buyer@example.com', price: 1499, refunded: proRefunded, chargebacked: false, disputed: false, dispute_won: false },
      'STUDIO-KEY': { product_id: STUDIO_ID, sale_id: 'sale-studio-1', email: 'buyer@example.com', price: 2999, refunded: false, chargebacked: false, disputed: false, dispute_won: false },
      'REFUNDED-KEY': { product_id: PRO_ID, sale_id: 'sale-refunded', email: 'buyer@example.com', price: 1499, refunded: true, chargebacked: false, disputed: false, dispute_won: false },
    };
    const found = purchases[key];
    res.setHeader('content-type', 'application/json');
    if (!found || found.product_id !== productId) {
      res.statusCode = 404;
      return res.end(JSON.stringify({ success: false, message: 'That license does not exist for the provided product.' }));
    }
    return res.end(JSON.stringify({ success: true, uses: 0, purchase: found }));
  });
});
await new Promise((r) => mockGumroad.listen(0, r));
process.env.GUMROAD_VERIFY_URL = `http://127.0.0.1:${mockGumroad.address().port}/v2/licenses/verify`;

const { default: handler } = await import('../api/index.mjs');
const srv = http.createServer(handler);
await new Promise((r) => srv.listen(0, r));
const base = `http://127.0.0.1:${srv.address().port}`;

function client() {
  let cookie = '';
  return async (method, p, body, form = false) => {
    const res = await fetch(base + p, {
      method,
      headers: {
        'content-type': form ? 'application/x-www-form-urlencoded' : 'application/json',
        ...(cookie ? { cookie } : {}),
      },
      body: body ? (form ? new URLSearchParams(body).toString() : JSON.stringify(body)) : undefined,
    });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return res;
  };
}

try {
  const anon = client();
  assert.equal((await anon('POST', '/api/gumroad/redeem', { licenseKey: 'PRO-KEY' })).status, 401, 'sign-in required');

  const buyer = client();
  await buyer('POST', '/api/auth/demo', {});
  let res = await buyer('POST', '/api/gumroad/redeem', { licenseKey: 'NOPE-KEY' });
  assert.equal(res.status, 400); assert.equal((await res.json()).reason, 'invalid_key');
  res = await buyer('POST', '/api/gumroad/redeem', { licenseKey: 'REFUNDED-KEY' });
  assert.equal(res.status, 400); assert.equal((await res.json()).reason, 'refunded');
  res = await buyer('POST', '/api/gumroad/redeem', { licenseKey: 'STUDIO-KEY', tier: 'pro' });
  assert.equal(res.status, 400, 'studio key redeemed as pro rejected');

  res = await buyer('POST', '/api/gumroad/redeem', { licenseKey: 'PRO-KEY' });
  assert.equal(res.status, 200);
  let data = await res.json();
  assert.equal(data.tier, 'pro'); assert.equal(data.user.tier, 'pro');
  assert.equal(data.user.entitlementSource, 'gumroad');

  // Idempotent for the same account.
  res = await buyer('POST', '/api/gumroad/redeem', { licenseKey: 'PRO-KEY' });
  assert.equal(res.status, 200, 'same account re-redeem ok');

  // One key, one account: a different signed-in account is refused.
  const payload = Buffer.from(JSON.stringify({ uid: 'google:other-user', email: 'other@example.com', exp: Date.now() + 3600_000 })).toString('base64url');
  const sig = createHmac('sha256', 'planora-demo-session-secret').update(payload).digest('base64url');
  const other = await fetch(base + '/api/gumroad/redeem', {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: `planora_session=${encodeURIComponent(`${payload}.${sig}`)}` },
    body: JSON.stringify({ licenseKey: 'PRO-KEY' }),
  });
  assert.equal(other.status, 409, 'key bound to first account');
  assert.equal((await other.json()).reason, 'already_redeemed');

  // Studio upgrade on the same account.
  res = await buyer('POST', '/api/gumroad/redeem', { licenseKey: 'STUDIO-KEY' });
  assert.equal(res.status, 200);
  data = await res.json();
  assert.equal(data.tier, 'studio'); assert.equal(data.user.tier, 'studio');

  // Refund ping for Pro revokes only Pro; Studio stays.
  proRefunded = true;
  res = await anon('POST', '/api/gumroad/ping', { license_key: 'PRO-KEY', refunded: 'true' }, true);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).revoked, 'refunded');
  const me = await (await buyer('GET', '/api/me')).json();
  assert.equal(me.user.tier, 'studio', 'studio survives pro refund');

  // Redeeming the now-refunded Pro key is rejected.
  res = await buyer('POST', '/api/gumroad/redeem', { licenseKey: 'PRO-KEY' });
  assert.equal(res.status, 400); assert.equal((await res.json()).reason, 'refunded');

  console.log('Gumroad redeem endpoint tests passed (mocked Gumroad API, local store).');
} finally {
  srv.close();
  mockGumroad.close();
}
