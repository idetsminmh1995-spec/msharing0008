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
const profile = `/tmp/chrome-music-lab-${process.pid}`;
const chrome = spawn(process.env.CHROMIUM_BIN ?? '/usr/bin/chromium', [
  '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
  '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=9227',
  `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
let stderr = '';
chrome.stderr.on('data', (chunk) => { stderr += chunk; });
try {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try { if ((await fetch('http://127.0.0.1:9227/json/version')).ok) break; } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const target = await (await fetch(`http://127.0.0.1:9227/json/new?http://127.0.0.1:${port}/music-lab/index.html`, { method: 'PUT' })).json();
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

  assert.match(await evaluate('document.title'), /Music Lab/);
  assert.equal(await evaluate('document.querySelectorAll("[data-instrument]").length'), 4);
  assert.equal(await evaluate('document.querySelector("[data-panel=\\"guitar\\"]").hidden'), true);

  await evaluate('document.querySelector("[data-instrument=\\"guitar\\"]").click()');
  assert.equal(await evaluate('document.querySelector("[data-panel=\\"guitar\\"]").hidden'), false);
  assert.equal(await evaluate('document.querySelectorAll("[data-guitar-strings] [data-string]").length'), 6);
  assert.equal(await evaluate('document.querySelectorAll("[data-guitar-chords] [data-chord]").length'), 10);
  assert.ok(await evaluate('document.querySelectorAll("[data-guitar-diagram] circle").length') >= 5);
  await evaluate('document.querySelector("[data-guitar-strings] [data-string=\\"6\\"]").click()');
  assert.match(await evaluate('document.querySelector("[data-tuner-status]").textContent'), /E2/);
  await evaluate('document.querySelector("[data-guitar-chords] [data-chord=\\"G\\"]").click()');
  assert.equal(await evaluate('document.querySelector("[data-guitar-chord-label]").textContent'), 'G');
  await evaluate('document.querySelector("[data-guitar-play]").click()');
  assert.match(await evaluate('document.querySelector("[data-guitar-status]").textContent'), /Playing G chord/);
  const guitarShot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  await writeFile('/tmp/music-lab-guitar.png', Buffer.from(guitarShot.result.data, 'base64'));

  await evaluate('document.querySelector("[data-panel=\\"guitar\\"] [data-back]").click()');
  await evaluate('document.querySelector("[data-instrument=\\"piano\\"]").click()');
  assert.equal(await evaluate('document.querySelector("[data-panel=\\"piano\\"]").hidden'), false);
  assert.equal(await evaluate('document.querySelectorAll("[data-piano-chords] [data-chord]").length'), 10);
  assert.equal(await evaluate('document.querySelectorAll("[data-piano-keyboard] .piano-key-white").length'), 15);
  assert.equal(await evaluate('document.querySelectorAll("[data-piano-keyboard] .piano-key-black").length'), 10);
  assert.equal(await evaluate('document.querySelectorAll("[data-piano-keyboard] .piano-key.is-active").length'), 3);
  await evaluate('document.querySelector("[data-piano-chords] [data-chord=\\"D\\"]").click()');
  assert.equal(await evaluate('document.querySelector("[data-piano-chord-label]").textContent'), 'D');
  assert.equal(await evaluate('document.querySelectorAll("[data-piano-keyboard] .piano-key.is-active").length'), 3);

  await evaluate('document.querySelector("[data-panel=\\"piano\\"] [data-back]").click()');
  await evaluate('document.querySelector("[data-instrument=\\"violin\\"]").click()');
  assert.equal(await evaluate('document.querySelectorAll("[data-violin-chords] [data-chord]").length'), 10);
  assert.equal(await evaluate('document.querySelectorAll("[data-violin-strings] [data-string]").length'), 4);
  await evaluate('document.querySelector("[data-violin-strings] [data-string=\\"4\\"]").click()');
  assert.match(await evaluate('document.querySelector("[data-violin-string-status]").textContent'), /G3/);

  await evaluate('document.querySelector("[data-panel=\\"violin\\"] [data-back]").click()');
  await evaluate('document.querySelector("[data-instrument=\\"metronome\\"]").click()');
  assert.equal(await evaluate('document.querySelector("[data-metronome-beats]").children.length'), 4);
  await evaluate('document.querySelector("[data-metronome-play]").click()');
  assert.equal(await evaluate('document.querySelector("[data-metronome-box]").dataset.metronomeState'), 'playing');
  await new Promise((resolve) => setTimeout(resolve, 750));
  assert.match(await evaluate('document.querySelector("[data-metronome-status]").textContent'), /Beat/);
  await evaluate('document.querySelector("[data-metronome-play]").click()');
  assert.equal(await evaluate('document.querySelector("[data-metronome-box]").dataset.metronomeState'), 'idle');

  if (pageErrors.length) throw new Error(`Page errors: ${pageErrors.join(' | ')}`);
  const screenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  await writeFile('/tmp/music-lab-page.png', Buffer.from(screenshot.result.data, 'base64'));
  console.log(JSON.stringify({
    instruments: 4,
    guitarStrings: 6,
    guitarChords: 10,
    pianoKeys: 25,
    violinStrings: 4,
    metronomeState: 'playing → idle',
    screenshot: '/tmp/music-lab-page.png',
  }, null, 2));
} finally {
  chrome.kill('SIGTERM');
  server.close();
  if (stderr && !/DevTools listening/.test(stderr)) console.error(stderr.slice(0, 500));
}
