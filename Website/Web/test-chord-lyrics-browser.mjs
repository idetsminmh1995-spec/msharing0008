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
  const singers = await evaluate('document.querySelectorAll("[data-singer]").length');
  if (singers === 0) console.error("PAGE ERRORS", pageErrors, await evaluate('JSON.stringify({ready:document.readyState, scripts:[...document.scripts].map(s=>s.src), resources:performance.getEntriesByType("resource").map(e=>[e.name,e.responseStatus])})'));
  assert.equal(singers, 4, `the singer box should show All plus three singers, got ${singers}`);
  assert.equal(await evaluate('document.querySelectorAll("[data-song]").length'), 4);
  assert.equal(await evaluate('document.querySelector("[data-song-view]").hidden'), true);

  await evaluate('document.querySelector("[data-singer=\\"Hnin Wai\\"]").click()');
  assert.equal(await evaluate('document.querySelectorAll("[data-song]").length'), 1, 'selecting a singer should filter the song box');
  await evaluate('document.querySelector("[data-song]").click()');
  assert.equal(await evaluate('document.querySelector("[data-song-view]").hidden'), false);
  assert.match(await evaluate('document.querySelector("[data-song-title]").textContent'), /လမ်းကြောင်း/);
  assert.match(await evaluate('document.querySelector("[data-chord-lines]").textContent'), /G/);

  await evaluate('(() => { const select = document.querySelector("[data-key-select]"); select.value = "A"; select.dispatchEvent(new Event("change", { bubbles: true })); })()');
  const transposed = await evaluate('document.querySelector("[data-chord-lines]").textContent');
  assert.match(transposed, /A/);
  assert.doesNotMatch(transposed, /^G/);
  assert.equal(await evaluate('document.querySelector("[data-song-key]").textContent'), 'A');

  await evaluate('document.querySelector("[data-play]").click()');
  assert.equal(await evaluate('document.querySelector("[data-song-view]").dataset.playState'), 'count-in');
  await new Promise((resolve) => setTimeout(resolve, 2900));
  assert.equal(await evaluate('document.querySelector("[data-song-view]").dataset.playState'), 'playing');
  await evaluate('document.querySelector("[data-play]").click()');
  assert.equal(await evaluate('document.querySelector("[data-song-view]").dataset.playState'), 'idle');

  await evaluate('document.querySelector("[data-admin-toggle]").click()');
  assert.equal(await evaluate('document.querySelector("[data-admin-panel]").hidden'), false);
  await evaluate(`(() => {
    const form = document.querySelector('[data-song-form]');
    form.elements.title.value = 'စမ်းသပ်သီချင်း';
    form.elements.singer.value = 'Test Singer';
    form.elements.composer.value = 'Test Composer';
    form.elements.key.value = 'C';
    form.elements.bpm.value = '120';
    form.elements.meter.value = '4/4';
    form.elements.body.value = '[C]ပထမလိုင်း [G]ဒုတိယ';
    form.requestSubmit();
  })()`);
  await new Promise((resolve) => setTimeout(resolve, 250));
  assert.equal(await evaluate('document.querySelectorAll("[data-song]").length'), 5, 'saving an admin song should add a card');
  assert.match(await evaluate('document.querySelector("[data-admin-status]").textContent'), /Saved/);
  assert.match(await evaluate('localStorage.getItem("msharing.chordLyrics.songs.v1")'), /စမ်းသပ်သီချင်း/);
  assert.match(await evaluate('document.querySelector("[data-chord-lines]").textContent'), /ပထမလိုင်း/);

  const screenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  await writeFile('/tmp/chord-lyrics-page.png', Buffer.from(screenshot.result.data, 'base64'));
  console.log(JSON.stringify({
    singers,
    songs: 4,
    keyChange: 'G to A',
    countInState: 'count-in',
    playingState: 'playing',
    adminSaved: true,
    screenshot: '/tmp/chord-lyrics-page.png',
  }, null, 2));
} finally {
  chrome.kill('SIGTERM');
  server.close();
  if (stderr && !/DevTools listening/.test(stderr)) console.error(stderr.slice(0, 500));
}
