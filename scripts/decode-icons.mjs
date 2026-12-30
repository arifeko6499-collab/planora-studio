// PWA icons are stored as base64 text in assets/icons/*.png.b64 so they can
// travel through text-only tooling; decode them into public/ before build.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(root, 'assets', 'icons');
const targetDir = path.join(root, 'public');
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

fs.mkdirSync(targetDir, { recursive: true });

const entries = fs.readdirSync(sourceDir).filter((name) => name.endsWith('.png.b64'));
if (entries.length === 0) {
  throw new Error(`No icon sources found in ${sourceDir}`);
}

for (const entry of entries) {
  const encoded = fs.readFileSync(path.join(sourceDir, entry), 'utf8').replace(/\s+/g, '');
  const decoded = Buffer.from(encoded, 'base64');
  if (!decoded.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    throw new Error(`${entry} did not decode to a PNG`);
  }
  const target = path.join(targetDir, entry.slice(0, -'.b64'.length));
  fs.writeFileSync(target, decoded);
  console.log(`decoded ${entry} -> public/${path.basename(target)} (${decoded.length} bytes)`);
}
