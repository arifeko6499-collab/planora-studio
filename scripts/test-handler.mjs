// Handler test: local demo flow, and (PLANORA_TEST_VERCEL=1) Vercel mode
// without Supabase must fail clearly instead of using ephemeral files.
import assert from 'node:assert';
import http from 'node:http';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const vercelMode = process.env.PLANORA_TEST_VERCEL === '1';
if (vercelMode) {
  process.env.VERCEL = '1';
  process.env.VERCEL_ENV = 'production';
  delete process.env.SUPABASE_URL;
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
} else {
  process.env.PLANORA_DEMO = 'true';
  process.env.PLANORA_DATA_DIR = mkdtempSync(path.join(tmpdir(), 'planora-test-'));
}

const { default: handler } = await import('../api/index.mjs');
const { createDefaultConfig } = await import('../server/exportBundle.mjs');
const srv = http.createServer(handler);
await new Promise((r) => srv.listen(0, r));
const base = `http://127.0.0.1:${srv.address().port}`;
let cookie = '';
async function call(method, p, body) {
  const res = await fetch(base + p, {
    method,
    headers: { 'content-type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.get('set-cookie');
  if (setCookie) cookie = setCookie.split(';')[0];
  return res;
}

try {
  const health = await (await call('GET', '/api/health')).json();
  assert.equal(health.ok, true);
  // Vercel rewrite shape: /api/:path* -> /api/index?__planora_path=:path*
  // must restore the original nested path before Express routing.
  const rewrittenHealth = await (await call('GET', '/api/index?__planora_path=health')).json();
  assert.equal(rewrittenHealth.ok, true, 'rewritten /api/health reaches Express');
  assert.equal(
    (await call('POST', '/api/index?__planora_path=auth/logout', {})).status,
    200,
    'rewritten nested /api/auth/logout reaches Express'
  );
  const unknown = await call('POST', '/api/index?__planora_path=nope/deep', {});
  assert.equal(unknown.status, 404, 'unknown nested API route 404s in Express');
  assert.equal((await unknown.json()).error, 'API route not found.');
  if (vercelMode) {
    assert.equal(health.runtime, 'vercel');
    assert.equal(health.supabaseRequired, true);
    assert.equal((await call('GET', '/api/me')).status, 503, 'me without Supabase fails clearly');
    assert.equal((await call('POST', '/api/paddle/webhook', {})).status, 503, 'webhook without Supabase fails clearly');
    assert.equal((await call('POST', '/api/auth/demo', {})).status, 403, 'demo off on Vercel');
    console.log('Vercel handler tests passed.');
  } else {
    assert.equal(health.runtime, 'local');
    const login = await (await call('POST', '/api/auth/demo', {})).json();
    assert.equal(login.user.tier, 'free');
    const config = createDefaultConfig('en');
    config.selectedModules = ['budget'];
    assert.equal((await call('POST', '/api/export', { config, format: 'PDF' })).status, 403, 'free blocked from paid module');
    const unlock = await (await call('POST', '/api/demo/unlock', { tier: 'studio' })).json();
    assert.equal(unlock.user.tier, 'studio');
    const me = await (await call('GET', '/api/me')).json();
    assert.equal(me.user.tier, 'studio');
    const exp = await call('POST', '/api/export', { config, format: 'PDF' });
    assert.equal(exp.status, 200, 'studio export ok');
    const buf = Buffer.from(await exp.arrayBuffer());
    assert.equal(buf.subarray(0, 5).toString(), '%PDF-');
    console.log(`Local handler tests passed (export PDF ${buf.length} bytes).`);
  }
} finally {
  srv.close();
}
