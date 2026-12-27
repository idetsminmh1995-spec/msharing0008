import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

// Bottom Bar contract — Editor-only controls must not require shared workspace changes.
const root = fileURLToPath(new URL('./Web/', import.meta.url));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.otf': 'font/otf', '.css': 'text/css' };
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    const path = normalize(join(root, decodeURIComponent(url.pathname)));
    if (!path.startsWith(root)) { response.writeHead(403); response.end(); return; }
    const body = await readFile(path);
    response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
    response.end(body);
  } catch (error) { if (!response.headersSent) response.writeHead(404); response.end(String(error)); }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const debugPort = 9238;
const chrome = spawn(process.env.CHROMIUM_BIN ?? '/usr/bin/chromium', ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu', `--remote-debugging-port=${debugPort}`, `--user-data-dir=/tmp/chrome-notation-bottom-${process.pid}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
try {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try { if ((await fetch(`http://127.0.0.1:${debugPort}/json/version`)).ok) break; } catch {}
    await sleep(100);
  }
  const target = await (await fetch(`http://127.0.0.1:${debugPort}/json/new?about:blank`, { method: 'PUT' })).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
  let id = 0;
  const pending = new Map();
  const consoleErrors = [];
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id !== undefined && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); }
    if (message.method === 'Runtime.exceptionThrown') consoleErrors.push(message.params.exceptionDetails.exception?.description ?? message.params.exceptionDetails.text);
  };
  const send = (method, params = {}) => new Promise((resolve) => { const current = ++id; pending.set(current, resolve); socket.send(JSON.stringify({ id: current, method, params })); });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.result?.exceptionDetails) throw new Error(JSON.stringify(result.result.exceptionDetails));
    return result.result?.result?.value;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.navigate', { url: `http://127.0.0.1:${port}/notation-editor.html` });
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (await evaluate('Boolean(document.querySelector("[data-editor-bottom-bar] [data-editor-save]") && document.querySelector(".writer-editor-score-page svg"))')) break;
    await sleep(100);
  }
  const controls = await evaluate(`(() => {
    const bar = document.querySelector('[data-editor-bottom-bar]');
    return {
      select: Boolean(bar?.querySelector('[data-editor-select-mode]')),
      previous: Boolean(bar?.querySelector('[data-editor-selection="previous"]')),
      next: Boolean(bar?.querySelector('[data-editor-selection="next"]')),
      save: Boolean(bar?.querySelector('[data-editor-save]')),
      export: Boolean(bar?.querySelector('[data-editor-export-open]')),
      mixer: Boolean(bar?.querySelector('[data-editor-mixer-open]')),
      time: bar?.querySelector('[data-editor-play-time]')?.textContent ?? null,
      play: Boolean(bar?.querySelector('[data-editor-transport="play"]')),
      stop: Boolean(bar?.querySelector('[data-editor-transport="stop"]')),
    };
  })()`);
  assert.deepEqual(controls, { select: true, previous: true, next: true, save: true, export: true, mixer: true, time: '0:00 / 0:00', play: true, stop: true });
  await evaluate('document.querySelector("[data-editor-save]").click()');
  assert.ok(await evaluate('Boolean(JSON.parse(localStorage.getItem("msharing.notationEditor.localDraft.v1") || "null")?.updatedAt)'), 'Save must persist the current draft');
  await evaluate('document.querySelector("[data-editor-mixer-open]").click()');
  assert.equal(await evaluate('document.querySelector("[data-editor-mixer]")?.open'), true, 'Mixer must open as an Editor-only dialog');
  await evaluate('document.querySelector("[data-editor-mixer] form")?.requestSubmit()');
  assert.deepEqual(consoleErrors, [], `no page exceptions expected, got ${JSON.stringify(consoleErrors)}`);
  socket.close();
  console.log(JSON.stringify({ controls, saved: true, mixer: true }, null, 2));
} finally {
  chrome.kill('SIGTERM');
  server.close();
}
