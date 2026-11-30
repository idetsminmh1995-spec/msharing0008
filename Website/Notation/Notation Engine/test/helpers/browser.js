/**
 * A real browser, for the tests that need one.
 *
 * Extracted from `test/visual/browser.test.js` when Part W added a second
 * question to ask a browser: does this SVG draw *without the music font at
 * all*? The PNG decoder, the screenshot driver and the ink measure are the
 * same in both cases, and a second copy is how two visual tests drift into
 * disagreeing about what "ink" means.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.join(__dirname, '..', '..');
export const FIXTURES_DIR = path.join(ROOT, 'test', 'fixtures', 'musicxml');
export const FONT = path.join(ROOT, 'dist', 'fonts', 'Bravura.woff2');

export function findChromium() {
  const candidates = [
    process.env.CHROMIUM_PATH,
    process.env.PLAYWRIGHT_BROWSERS_PATH
      ? path.join(process.env.PLAYWRIGHT_BROWSERS_PATH, 'chromium-1194', 'chrome-linux', 'chrome')
      : undefined,
    '/opt/pw-browsers/chromium-1194/chrome-linux/chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
  ].filter((p) => p !== undefined);
  return candidates.find((p) => {
    try {
      return fs.statSync(p).isFile();
    } catch {
      return false;
    }
  });
}

export const chromium = findChromium();
export const hasFont = fs.existsSync(FONT);

/** A PNG's raw pixels, decoded with nothing but zlib. */
export function decodePng(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const idat = [];
  let width = 0;
  let height = 0;
  let channels = 4;
  let offset = 8;
  while (offset < bytes.length) {
    const length = view.getUint32(offset);
    const type = String.fromCharCode(...bytes.slice(offset + 4, offset + 8));
    const data = bytes.slice(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      const h = new DataView(data.buffer, data.byteOffset, data.byteLength);
      width = h.getUint32(0);
      height = h.getUint32(4);
      // Chromium screenshots an opaque page, so it writes colour type 2
      // (RGB, 3 bytes per pixel) rather than the RGBA this engine's own
      // encoder emits. Getting this wrong reads every third byte as the
      // next pixel's red and reports a page that is 99% black.
      channels = data[9] === 6 ? 4 : 3;
    } else if (type === 'IDAT') idat.push(Buffer.from(data));
    offset += 12 + length;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const out = new Uint8Array(stride * height);
  // Chromium writes a real adaptive-filtered PNG, so all five filter
  // types have to be handled -- unlike this engine's own encoder, which
  // only ever emits Sub.
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let i = 0; i < stride; i++) {
      const value = raw[y * (stride + 1) + 1 + i];
      const a = i >= channels ? out[y * stride + i - channels] : 0;
      const b = y > 0 ? out[(y - 1) * stride + i] : 0;
      const c = i >= channels && y > 0 ? out[(y - 1) * stride + i - channels] : 0;
      let recon;
      switch (filter) {
        case 0:
          recon = value;
          break;
        case 1:
          recon = value + a;
          break;
        case 2:
          recon = value + b;
          break;
        case 3:
          recon = value + ((a + b) >> 1);
          break;
        default: {
          const p = a + b - c;
          const pa = Math.abs(p - a);
          const pb = Math.abs(p - b);
          const pc = Math.abs(p - c);
          recon = value + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
        }
      }
      out[y * stride + i] = recon & 0xff;
    }
  }
  return { width, height, channels, data: out };
}

/**
 * Renders `svg` in headless Chromium and returns the screenshot's pixels.
 *
 * `font` defaults to the bundled Bravura. Pass `null` to load no font at
 * all -- which is the only way to prove a render does not depend on one.
 */
export function screenshot(svg, { width, height, font = FONT }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'notation-browser-'));
  try {
    const fontFace =
      font === null || !fs.existsSync(font)
        ? ''
        : `@font-face{font-family:'Bravura';src:url(data:font/woff2;base64,${fs
            .readFileSync(font)
            .toString('base64')}) format('woff2');}`;
    const html =
      '<!doctype html><html><head><meta charset=utf-8><style>' +
      fontFace +
      'html,body{margin:0;padding:0;background:#fff;}svg{display:block;}' +
      '</style></head><body>' +
      svg +
      '</body></html>';
    const page = path.join(dir, 'page.html');
    const shot = path.join(dir, 'shot.png');
    fs.writeFileSync(page, html);
    execFileSync(
      chromium,
      [
        '--headless',
        '--no-sandbox',
        '--disable-gpu',
        '--hide-scrollbars',
        '--virtual-time-budget=10000',
        `--screenshot=${shot}`,
        `--window-size=${width},${height}`,
        `file://${page}`,
      ],
      { stdio: 'ignore', timeout: 120000 },
    );
    return decodePng(new Uint8Array(fs.readFileSync(shot)));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

/** Fraction of pixels darker than mid-grey, within a region given in 0..1 fractions of the image. */
export function inkFraction(
  { width, height, channels, data },
  region = { x0: 0, y0: 0, x1: 1, y1: 1 },
) {
  const x0 = Math.floor(region.x0 * width);
  const x1 = Math.ceil(region.x1 * width);
  const y0 = Math.floor(region.y0 * height);
  const y1 = Math.ceil(region.y1 * height);
  let dark = 0;
  let total = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const p = (y * width + x) * channels;
      if (data[p] < 128 && data[p + 1] < 128 && data[p + 2] < 128) dark++;
      total++;
    }
  }
  return total === 0 ? 0 : dark / total;
}
