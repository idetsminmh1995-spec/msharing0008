import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./Web/', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.otf': 'font/otf' };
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
const profile = `/tmp/chrome-device-audio-${process.pid}`;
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
  const target = await (await fetch(`http://127.0.0.1:9226/json/new?http://127.0.0.1:${port}/device-audio-check.html`, { method: 'PUT' })).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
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
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 3, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await new Promise((resolve) => setTimeout(resolve, 1200));
  assert.equal(await evaluate('window.devicePixelRatio'), 3);
  await evaluate('document.querySelector("[data-run]").click()');
  let text = '';
  for (let attempt = 0; attempt < 300; attempt += 1) {
    text = await evaluate('document.querySelector("[data-result]").textContent');
    if (text.trim().startsWith('{')) break;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  const result = JSON.parse(text);
  assert.equal(result.ok, true);
  assert.ok(result.loadMs > 0);
  assert.ok(result.firstSoundMs > 0);
  assert.ok(result.sustainedPeak > 0.005);
  assert.equal(result.audio.sampleRate > 0, true);
  assert.equal(result.lifecycle.pausedStatus, 'paused');
  assert.equal(result.lifecycle.frozen, true);
  assert.equal(result.lifecycle.seekPosition, 0.25);
  assert.equal(result.lifecycle.stoppedStatus, 'stopped');
  console.log(JSON.stringify({
    ok: result.ok,
    devicePixelRatio: result.devicePixelRatio,
    screen: result.screen,
    audio: result.audio,
    loadMs: result.loadMs,
    firstSoundMs: result.firstSoundMs,
    sustainedPeak: result.sustainedPeak,
    lifecycle: result.lifecycle,
  }, null, 2));
  socket.close();
} finally {
  chrome.kill('SIGKILL');
  server.close();
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
  if (stderr.includes('FATAL')) console.error(stderr);
}
