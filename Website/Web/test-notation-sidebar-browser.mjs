import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

// Notation Editor Side Bar shell — Editor-only, overlay, must not change the score surface.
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
  } catch (error) {
    response.writeHead(404);
    response.end(String(error));
  }
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const debugPort = 9237;
const profile = `/tmp/chrome-notation-sidebar-${process.pid}`;
const chrome = spawn(process.env.CHROMIUM_BIN ?? '/usr/bin/chromium', [
  '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
  `--remote-debugging-port=${debugPort}`, `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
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
  const viewport = async (width, height, mobile) => {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
    await sleep(250);
  };
  const key = async (type, code, keyName, vk) => send('Input.dispatchKeyEvent', { type, code, key: keyName, windowsVirtualKeyCode: vk });
  await send('Page.enable');
  await send('Runtime.enable');

  // Open the Editor through the real Notation Lab Create flow so the page is in its normal state.
  const openEditor = async () => {
    await send('Page.navigate', { url: `http://127.0.0.1:${port}/notation-lab.html` });
    await sleep(1200);
    assert.equal(await evaluate('document.querySelector("[data-notation-sidebar]") !== null'), false, 'the Side Bar must not exist on Notation Lab');
    await evaluate('document.querySelector("[data-create-score]").click()');
    await sleep(300);
    await evaluate(`(() => {
      const form = document.querySelector('[data-create-form]');
      form.elements.instrument.value = 'piano';
      form.elements.instrument.dispatchEvent(new Event('change', { bubbles: true }));
      form.elements.sheet.value = 'single-staff';
      form.querySelector('[data-create-next]').click();
      form.elements.title.value = 'Side bar score';
      form.requestSubmit();
    })()`);
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const ready = await evaluate(`(() => location.pathname.endsWith('notation-editor.html')
        && document.querySelector('.writer-editor-score-page svg') !== null
        && (document.querySelector('[data-notation-sidebar]') !== null))()`);
      if (ready) break;
      await sleep(200);
    }
    await sleep(500);
  };
  const state = () => evaluate(`(() => {
    const q = (selector) => document.querySelector(selector);
    const rect = (element) => element ? (({ x, y, width, height }) => ({ x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) }))(element.getBoundingClientRect()) : null;
    const aside = q('[data-notation-sidebar]');
    const toggle = q('[data-sidebar-toggle]');
    const title = q('#notation-sidebar-title');
    const openButton = q('[data-sidebar-open]');
    return {
      aside: rect(aside),
      asideId: aside?.id ?? null,
      viewportWidth: document.documentElement.clientWidth,
      backdrop: rect(q('[data-sidebar-backdrop]')),
      page: rect(q('.writer-editor-score-page')),
      header: rect(q('.writer-editor-header')),
      bottomBar: rect(q('.writer-editor-bottom-bar')),
      state: aside?.dataset.state ?? null,
      expanded: toggle?.getAttribute('aria-expanded') ?? null,
      controls: toggle?.getAttribute('aria-controls') ?? null,
      labelledBy: aside?.getAttribute('aria-labelledby') ?? null,
      titleId: title?.id ?? null,
      label: aside?.getAttribute('aria-label') ?? null,
      toggleLabel: toggle?.getAttribute('aria-label') ?? null,
      focus: document.activeElement?.dataset ? (document.activeElement.dataset.sidebarToggle !== undefined ? 'toggle' : document.activeElement.dataset.sidebarOpen !== undefined ? 'open' : document.activeElement.tagName) : document.activeElement?.tagName,
      openVisible: openButton ? getComputedStyle(openButton).display !== 'none' && openButton.getClientRects().length > 0 : false,
      stored: localStorage.getItem('msharing.notationEditor.sidebar.v1'),
      workspaceControls: document.querySelectorAll('.writer-editor-header__control').length,
    };
  })()`);

  await viewport(1440, 900, false);
  await evaluate('localStorage.clear()').catch(() => {});
  await openEditor();
  await evaluate('localStorage.removeItem("msharing.notationEditor.sidebar.v1")');
  await send('Page.reload');
  await sleep(2500);

  const desktop = await state();
  assert.notEqual(desktop.aside, null, 'the Editor must render an Editor-only side bar');
  assert.equal(desktop.state, 'expanded', 'the side bar must start expanded on desktop');
  assert.equal(desktop.expanded, 'true', 'the toggle must report aria-expanded="true" while open');
  assert.ok(desktop.controls && desktop.controls === desktop.asideId, 'aria-controls must reference the side bar panel id');
  assert.ok(desktop.titleId && desktop.labelledBy === desktop.titleId, 'the side bar landmark must be labelled by its title');
  assert.ok(desktop.header && desktop.aside.y >= desktop.header.y + desktop.header.height, `the side bar must start below the workspace header (${JSON.stringify({ aside: desktop.aside, header: desktop.header })})`);
  assert.ok(desktop.bottomBar && desktop.aside.y + desktop.aside.height <= desktop.bottomBar.y, 'the side bar must stop above the bottom bar');
  assert.equal(desktop.page.width, 880, 'the side bar must not resize the A4 score page');
  assert.equal(desktop.page.x, 273, 'the desktop score page must keep its baseline position');
  assert.equal(desktop.workspaceControls, 36, 'the shared workspace must keep its 36 Header controls');
  assert.equal(desktop.openVisible, false, 'the phone open button must be hidden on desktop while expanded');

  await evaluate('document.querySelector("[data-sidebar-toggle]").click()');
  await sleep(200);
  const collapsed = await state();
  assert.equal(collapsed.state, 'collapsed', 'clicking the toggle must collapse the side bar');
  assert.equal(collapsed.expanded, 'false', 'a collapsed side bar must report aria-expanded="false"');
  assert.ok(collapsed.aside.width <= 48, `a collapsed side bar must shrink to a rail, got ${collapsed.aside.width}`);
  assert.equal(collapsed.stored, 'collapsed', 'the collapsed state must persist in localStorage');
  assert.equal(collapsed.page.x, desktop.page.x, 'collapsing must not move the score page');
  assert.equal(collapsed.openVisible, false, 'the phone open button must stay hidden on desktop while collapsed (rail toggle is visible)');

  await send('Page.reload');
  await sleep(2500);
  const restored = await state();
  assert.equal(restored.state, 'collapsed', 'the collapsed state must be restored after reload');
  await evaluate('document.querySelector("[data-sidebar-toggle]").focus(); document.querySelector("[data-sidebar-toggle]").click()');
  await sleep(200);
  await evaluate('document.querySelector("[data-sidebar-toggle]").focus()');
  await key('keyDown', 'Escape', 'Escape', 27);
  await key('keyUp', 'Escape', 'Escape', 27);
  await sleep(200);
  const escaped = await state();
  assert.equal(escaped.state, 'collapsed', 'Escape inside the side bar must close it');
  assert.equal(escaped.focus, 'toggle', 'focus must stay on the toggle after Escape');

  // RTL: the side bar must sit on the inline-start (right) edge.
  await evaluate('document.documentElement.dir = "rtl"; document.querySelector("[data-sidebar-toggle]").click()');
  await sleep(300);
  const rtl = await state();
  assert.ok(rtl.aside.x + rtl.aside.width >= rtl.viewportWidth - 1, `in RTL the side bar must align to the right edge, got ${JSON.stringify(rtl)}`);
  assert.equal(rtl.page.x, desktop.page.x, 'RTL must not move the score page');
  await evaluate('document.documentElement.dir = "ltr"');

  // Phone: closed by default, opened as a drawer with backdrop, Escape closes and returns focus.
  await viewport(390, 844, true);
  await evaluate('localStorage.removeItem("msharing.notationEditor.sidebar.v1")');
  await send('Page.reload');
  await sleep(2500);
  const phoneClosed = await state();
  assert.equal(phoneClosed.state, 'collapsed', 'the side bar must start closed on phone');
  assert.equal(phoneClosed.openVisible, true, 'phone must show the side bar open button while closed');
  assert.equal(phoneClosed.page.width, 370, 'the closed phone side bar must not resize the score page');
  await evaluate('document.querySelector("[data-sidebar-open]").click()');
  await sleep(300);
  const phoneOpen = await state();
  assert.equal(phoneOpen.state, 'expanded', 'the phone open button must open the side bar');
  assert.equal(phoneOpen.focus, 'toggle', 'opening the phone side bar must move focus into it');
  assert.equal(phoneOpen.openVisible, false, 'the phone open button must hide while the drawer is open');
  assert.ok(phoneOpen.backdrop && phoneOpen.backdrop.width > 0 && phoneOpen.backdrop.height > 0, 'the open phone side bar must show a backdrop');
  await key('keyDown', 'Escape', 'Escape', 27);
  await key('keyUp', 'Escape', 'Escape', 27);
  await sleep(300);
  const phoneEscaped = await state();
  assert.equal(phoneEscaped.state, 'collapsed', 'Escape must close the phone side bar');
  assert.equal(phoneEscaped.focus, 'open', 'closing the phone side bar must return focus to its open button');
  await evaluate('document.querySelector("[data-sidebar-open]").click()');
  await sleep(300);
  await evaluate('document.querySelector("[data-sidebar-backdrop]").click()');
  await sleep(300);
  const phoneBackdrop = await state();
  assert.equal(phoneBackdrop.state, 'collapsed', 'tapping the backdrop must close the phone side bar');
  assert.equal(phoneClosed.page.x, phoneOpen.page.x, 'opening the phone drawer must not move the score page');

  assert.deepEqual(consoleErrors, [], `no page exceptions expected, got ${JSON.stringify(consoleErrors)}`);
  socket.close();
  console.log(JSON.stringify({ desktop, collapsed, restored, escaped, rtl, phoneClosed, phoneOpen, phoneEscaped, phoneBackdrop }, null, 2));
} finally {
  chrome.kill('SIGTERM');
  server.close();
}
