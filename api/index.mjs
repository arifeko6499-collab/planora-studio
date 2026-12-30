// Vercel serverless entry: every /api/* request runs the same Express app
// used locally (server/index.mjs). bodyParser must stay off so Express sees
// the raw body — the Paddle webhook signature is verified over raw bytes.
//
// Routing: plain Vercel Node functions do NOT support Next-style catch-all
// filenames (`api/[...all].mjs` only matched a single segment, so nested
// paths like /api/auth/google 404'd at the platform). Instead vercel.json
// rewrites /api/:path* to /api/index?__planora_path=:path* and this wrapper
// restores the original /api/... path on req.url before Express routes it.
import { app } from '../server/index.mjs';

export const config = {
  api: { bodyParser: false },
};

export default function handler(req, res) {
  const url = new URL(req.url || '/', 'http://planora.local');
  const rewrittenPath = url.searchParams.get('__planora_path');
  if (rewrittenPath !== null) {
    url.searchParams.delete('__planora_path');
    const clean = rewrittenPath.replace(/^\/+/, '');
    const query = url.searchParams.toString();
    req.url = `/api/${clean}${query ? `?${query}` : ''}`;
  }
  return app(req, res);
}
