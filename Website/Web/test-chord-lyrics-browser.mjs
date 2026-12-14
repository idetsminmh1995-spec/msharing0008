import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./Web/', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css' };
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    const path = normalize(join(root, decodeURIComponent(url.pathname)));
    if (!path.startsWith(root)) { response.writeHead(403); response.end(); return; }
    const body = await readFile(path);
    response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream', 'access-control-allow-origin': '*' });
    response.end(body);
  } catch (error) {
    response.writeHead(404);
    response.end(String(error));
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const profile = `/tmp/chrome-chord-lyrics-${process.pid}`;
const chrome = spawn(process.env.CHROMIUM_BIN ?? '/usr/bin/chromium', [
  '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
  '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=9226',
  `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
let stderr = '';
chrome.stderr.on('data', (chunk) => { stderr += chunk; });
try {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try { if ((await fetch('http://127.0.0.1:9226/json/version')).ok) break; } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const target = await (await fetch(`http://127.0.0.1:9226/json/new?http://127.0.0.1:${port}/chord-lyrics/index.html`, { method: 'PUT' })).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  const pageErrors = [];
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.method === "Runtime.exceptionThrown") pageErrors.push(message.params.exceptionDetails?.exception?.description ?? message.params.exceptionDetails?.text);
    if (message.method === "Runtime.consoleAPICalled" && message.params.type === "error") pageErrors.push(message.params.args?.map((arg) => arg.value ?? arg.description).join(" "));
    if (message.id !== undefined && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); }
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const current = ++id;
    pending.set(current, resolve);
    socket.send(JSON.stringify({ id: current, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.result?.exceptionDetails) throw new Error(JSON.stringify(result.result.exceptionDetails));
    return result.result?.result?.value;
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await new Promise((resolve) => setTimeout(resolve, 800));

  assert.match(await evaluate('document.title'), /Chord & Lyrics/);
  assert.equal(await evaluate('document.querySelectorAll("[data-view=\\"home\\"] .chord-hub-card").length'), 2);
  assert.equal(await evaluate('document.querySelector("[data-view=\\"home\\"]").hidden'), false);
  assert.equal(await evaluate('document.querySelector("[data-view=\\"artists\\"]").hidden'), true);

  await evaluate('document.querySelector("[data-go=\\"artists\\"]").click()');
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal(await evaluate('document.querySelector("[data-view=\\"artists\\"]").hidden'), false);
  assert.equal(await evaluate('document.querySelectorAll("[data-artist]").length'), 3, 'the Artists page should show three circular artist boxes');
  const avatarRadius = await evaluate('getComputedStyle(document.querySelector("[data-artist] .artist-avatar")).borderRadius');
  assert.match(avatarRadius, /50%|9999|100%/, 'artist boxes must be circular');

  await evaluate('document.querySelector("[data-artist=\\"Hnin Wai\\"]").click()');
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal(await evaluate('document.querySelectorAll("[data-song]").length'), 1, 'an artist should filter the square song boxes');
  assert.equal(await evaluate('document.querySelector("[data-song]").getBoundingClientRect().width'), await evaluate('document.querySelector("[data-song]").getBoundingClientRect().height'), 'song boxes must be 1:1');
  assert.match(await evaluate('document.querySelector("[data-song]").textContent'), /လမ်းကြောင်း/);

  await evaluate('document.querySelector("[data-song]").click()');
  await new Promise((resolve) => setTimeout(resolve, 150));
  assert.equal(await evaluate('document.querySelector("[data-view=\\"song\\"]").hidden'), false);
  assert.match(await evaluate('document.querySelector("[data-song-title]").textContent'), /လမ်းကြောင်း/);
  assert.match(await evaluate('document.querySelector("[data-chord-lines]").textContent'), /G/);
  const barPlacement = await evaluate('(() => { const bar = document.querySelector("[data-bottom-bar]"); const rect = bar.getBoundingClientRect(); const footer = getComputedStyle(document.querySelector(".site-footer")); return { position: getComputedStyle(bar).position, width: Math.round(rect.width), height: Math.round(rect.height), gap: Math.round(innerHeight - rect.bottom), footer: footer.display, footerHeight: getComputedStyle(document.documentElement).getPropertyValue("--footer-height").trim() }; })()');
  assert.equal(barPlacement.position, 'fixed', 'the song bar must stay in the footer position');
  assert.ok(barPlacement.width >= (await evaluate('innerWidth')) - 2, `the song bar must use the full page width, got ${barPlacement.width}px`);
  assert.ok(barPlacement.gap >= 0 && barPlacement.gap <= 2, `the song bar must sit at the bottom edge, got ${barPlacement.gap}px`);
  assert.equal(barPlacement.footer, 'none', 'the old footer must be removed on the song page');
  assert.equal(barPlacement.height, Number.parseInt(barPlacement.footerHeight, 10), `the song bar must be the footer height, got ${barPlacement.height}px`);
  assert.equal(await evaluate('document.querySelectorAll("[data-chord-card]").length'), 4);
  assert.equal(await evaluate('document.querySelector("[data-rack-instrument]").textContent'), 'Guitar');
  assert.equal(await evaluate('document.querySelector("[data-bottom-bar]").textContent.trim()'), '', 'the bottom bar must show icons only');
  assert.equal(await evaluate('document.querySelector("[data-song-bpm]").tagName'), 'INPUT', 'BPM must be editable');
  assert.equal(await evaluate('document.querySelector("[data-key-select]").tagName'), 'SELECT', 'KEY must be editable');

  await evaluate('document.querySelector(\'[data-instrument="piano"]\').click()');
  assert.equal(await evaluate('document.querySelector(\'[data-instrument="piano"]\').getAttribute("aria-pressed")'), 'true');
  assert.equal(await evaluate('document.querySelector("[data-rack-instrument]").textContent'), 'Piano');
  assert.ok(await evaluate('document.querySelectorAll("[data-chord-card] svg rect").length') > 0, 'piano diagrams draw keys');

  await evaluate('document.querySelector(\'[data-instrument="ukulele"]\').click()');
  assert.equal(await evaluate('document.querySelector(\'[data-instrument="ukulele"]\').getAttribute("aria-pressed")'), 'true');
  assert.equal(await evaluate('document.querySelector("[data-rack-instrument]").textContent'), 'Ukulele');
  assert.ok(await evaluate('document.querySelectorAll("[data-chord-card] svg line").length') > 0, 'ukulele diagrams draw strings');

  await evaluate('document.querySelector("[data-chords-toggle]").click()');
  assert.equal(await evaluate('document.querySelector("[data-chord-rack]").hidden'), true);
  await evaluate('document.querySelector("[data-chords-toggle]").click()');
  assert.equal(await evaluate('document.querySelector("[data-chord-rack]").hidden'), false);

  await evaluate('(() => { const select = document.querySelector("[data-key-select]"); select.value = "A"; select.dispatchEvent(new Event("change", { bubbles: true })); })()');
  assert.equal(await evaluate('document.querySelector("[data-key-select]").value'), 'A');
  assert.match(await evaluate('document.querySelector("[data-chord-lines]").textContent'), /A/);

  await evaluate('(() => { const bpm = document.querySelector("[data-song-bpm]"); bpm.value = "120"; bpm.dispatchEvent(new Event("change", { bubbles: true })); })()');
  assert.equal(await evaluate('document.querySelector("[data-song-bpm]").value'), '120');

  await evaluate('document.querySelector("[data-play]").click()');
  assert.equal(await evaluate('document.querySelector("[data-view=\\"song\\"]").dataset.playState'), 'playing');
  await new Promise((resolve) => setTimeout(resolve, 900));
  assert.ok(await evaluate('document.querySelectorAll("[data-chord-token].is-current").length') > 0, 'the current chord must be highlighted while playing');
  assert.match(await evaluate('document.querySelector("[data-play-status]").getAttribute("aria-label")'), /Playing/);
  await evaluate('(() => { const volume = document.querySelector("[data-volume]"); volume.value = "35"; volume.dispatchEvent(new Event("input", { bubbles: true })); })()');
  assert.equal(await evaluate('document.querySelector("[data-volume]").value'), '35');
  await evaluate('document.querySelector("[data-play]").click()');
  assert.equal(await evaluate('document.querySelector("[data-view=\\"song\\"]").dataset.playState'), 'idle');
  assert.deepEqual(pageErrors, [], `the page must not log errors: ${pageErrors.join(' | ')}`);

  const screenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  await writeFile('/tmp/chord-lyrics-page.png', Buffer.from(screenshot.result.data, 'base64'));
  console.log(JSON.stringify({
    hubBoxes: 2,
    artists: 3,
    artistSongs: 1,
    songBoxes: 4,
    instrumentSwitch: 'guitar to piano to ukulele',
    chordHighlight: 'active',
    keyChange: 'G to A',
    volume: 35,
    screenshot: '/tmp/chord-lyrics-page.png',
  }, null, 2));
} finally {
  chrome.kill('SIGTERM');
  server.close();
  if (stderr && !/DevTools listening/.test(stderr)) console.error(stderr.slice(0, 500));
}
