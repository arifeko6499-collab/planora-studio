import { CustomBackgroundSettings } from '../types/planner';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp'];

export function validateImageFile(file: File): 'ok' | 'type' | 'size' {
  if (!ALLOWED_MIME.includes(file.type.toLowerCase())) {
    return 'type';
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'size';
  }
  return 'ok';
}

export function readImageFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read image file'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export function loadHtmlImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode image'));
    img.src = dataUrl;
  });
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function colorDistance(a: [number, number, number], b: [number, number, number]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

/**
 * Extracts 4-5 dominant, print-friendly accent colors from an uploaded image
 * using a hidden HTML5 <canvas>. No external API required.
 */
export async function extractDominantColors(dataUrl: string, maxColors = 5): Promise<string[]> {
  try {
    const img = await loadHtmlImage(dataUrl);
    const canvas = document.createElement('canvas');
    const size = 72;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return [];

    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    interface Bucket {
      r: number;
      g: number;
      b: number;
      count: number;
      sat: number;
    }

    const buckets = new Map<string, Bucket>();

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const a = data[i + 3];
      if (a < 180) continue;

      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const lum = (r + g + b) / 3;
      const sat = max === 0 ? 0 : (max - min) / max;

      // Skip near-pure white backgrounds so extracted colors stay legible on paper
      if (lum > 242 && sat < 0.12) continue;

      // Quantize RGB to step of 28 for clean dominant clustering
      const qr = Math.round(r / 28) * 28;
      const qg = Math.round(g / 28) * 28;
      const qb = Math.round(b / 28) * 28;
      const key = `${qr},${qg},${qb}`;

      const existing = buckets.get(key);
      if (existing) {
        existing.r += r;
        existing.g += g;
        existing.b += b;
        existing.count += 1;
        existing.sat = Math.max(existing.sat, sat);
      } else {
        buckets.set(key, { r, g, b, count: 1, sat });
      }
    }

    // Score clusters preferring frequency + subtle saturation boost
    const sorted = Array.from(buckets.values())
      .map((b) => ({
        rgb: [b.r / b.count, b.g / b.count, b.b / b.count] as [number, number, number],
        score: b.count * (1 + b.sat * 0.9),
      }))
      .sort((a, b) => b.score - a.score);

    const chosen: [number, number, number][] = [];
    for (const candidate of sorted) {
      if (chosen.every((c) => colorDistance(c, candidate.rgb) >= 42)) {
        chosen.push(candidate.rgb);
        if (chosen.length >= maxColors) break;
      }
    }

    // Fallback if image is mostly uniform
    if (chosen.length < Math.min(4, maxColors)) {
      for (const candidate of sorted) {
        if (chosen.every((c) => colorDistance(c, candidate.rgb) >= 20)) {
          chosen.push(candidate.rgb);
          if (chosen.length >= maxColors) break;
        }
      }
    }

    return chosen.map(([r, g, b]) => rgbToHex(r, g, b));
  } catch {
    return [];
  }
}

/**
 * Checks whether a hex color is suitable as dark text / accent on white paper,
 * darkening it slightly if it is too bright.
 */
export function ensureLegibleAccent(hex: string): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 91;
  const g = parseInt(clean.slice(2, 4), 16) || 95;
  const b = parseInt(clean.slice(4, 6), 16) || 239;
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  if (lum > 0.72) {
    return rgbToHex(r * 0.58, g * 0.58, b * 0.58);
  }
  return hex.toUpperCase();
}

/**
 * Renders the user's background photo onto an offscreen canvas with baked-in
 * fit mode (cover/contain/tile), blur, opacity, and light/dark overlay tint.
 * Guarantees pixel-identical results in both jsPDF and editable Word (.docx).
 */
export async function renderProcessedBackgroundDataUrl(
  bg: CustomBackgroundSettings,
  basePaperHex: string,
  widthPx: number,
  heightPx: number,
  isCover: boolean,
  format: 'image/jpeg' | 'image/png' = 'image/jpeg'
): Promise<string | null> {
  if (!bg.enabled || !bg.dataUrl) return null;
  try {
    const img = await loadHtmlImage(bg.dataUrl);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(widthPx);
    canvas.height = Math.round(heightPx);
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    // Fill paper background color first so opacity blends faithfully
    ctx.fillStyle = basePaperHex || '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const opacity = (isCover ? bg.coverOpacity : bg.innerOpacity) / 100;
    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, opacity));

    if (bg.blur > 0 && 'filter' in ctx) {
      ctx.filter = `blur(${bg.blur * 1.4}px)`;
    }

    const pad = bg.blur > 0 ? bg.blur * 3 : 0;

    if (bg.fit === 'tile') {
      const tileScale = Math.min(1, 240 / Math.max(img.naturalWidth || 240, img.naturalHeight || 240));
      const tw = Math.max(48, Math.round(img.naturalWidth * tileScale));
      const th = Math.max(48, Math.round(img.naturalHeight * tileScale));
      const tileCanvas = document.createElement('canvas');
      tileCanvas.width = tw;
      tileCanvas.height = th;
      const tCtx = tileCanvas.getContext('2d');
      if (tCtx) {
        tCtx.drawImage(img, 0, 0, tw, th);
        const pattern = ctx.createPattern(tileCanvas, 'repeat');
        if (pattern) {
          ctx.fillStyle = pattern;
          ctx.fillRect(-pad, -pad, canvas.width + pad * 2, canvas.height + pad * 2);
        }
      }
    } else {
      const iw = img.naturalWidth || 1;
      const ih = img.naturalHeight || 1;
      const targetW = canvas.width + pad * 2;
      const targetH = canvas.height + pad * 2;
      const scale =
        bg.fit === 'contain'
          ? Math.min(canvas.width / iw, canvas.height / ih)
          : Math.max(targetW / iw, targetH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (canvas.width - dw) / 2;
      const dy = (canvas.height - dh) / 2;
      ctx.drawImage(img, dx, dy, dw, dh);
    }
    ctx.restore();

    // Overlay tint for guaranteed print/text readability
    if (bg.overlayTint === 'light') {
      ctx.fillStyle = isCover ? 'rgba(255, 255, 255, 0.34)' : 'rgba(255, 255, 255, 0.42)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (bg.overlayTint === 'dark') {
      ctx.fillStyle = isCover ? 'rgba(18, 18, 17, 0.42)' : 'rgba(18, 18, 17, 0.24)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    return format === 'image/png' ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.86);
  } catch {
    return null;
  }
}

/**
 * Renders brand logo onto an offscreen canvas with exact opacity baked in
 * so PDF and Word exports match the live preview faithfully.
 */
export async function renderLogoWithOpacity(
  dataUrl: string,
  opacityPct: number
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  try {
    const img = await loadHtmlImage(dataUrl);
    const maxDim = 420;
    const iw = img.naturalWidth || 100;
    const ih = img.naturalHeight || 100;
    const ratio = Math.min(1, maxDim / Math.max(iw, ih));
    const w = Math.max(1, Math.round(iw * ratio));
    const h = Math.max(1, Math.round(ih * ratio));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.globalAlpha = Math.max(0.15, Math.min(1, opacityPct / 100));
    ctx.drawImage(img, 0, 0, w, h);
    return { dataUrl: canvas.toDataURL('image/png'), width: w, height: h };
  } catch {
    return null;
  }
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function shouldShowBgOnPage(bg: CustomBackgroundSettings, isCover: boolean): boolean {
  if (!bg.enabled || !bg.dataUrl) return false;
  if (bg.placement === 'cover') return isCover;
  if (bg.placement === 'inner') return !isCover;
  if (bg.placement === 'both') return true;
  if (bg.placement === 'header') return true;
  return false;
}
