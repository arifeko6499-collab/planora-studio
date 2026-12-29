// Vercel serverless entry: every /api/* request runs the same Express app
// used locally (server/index.mjs). bodyParser must stay off so Express sees
// the raw body — the Paddle webhook signature is verified over raw bytes.
import { app } from '../server/index.mjs';

export const config = {
  api: { bodyParser: false },
};

export default app;
