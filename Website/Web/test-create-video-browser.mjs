import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(new URL('../Notation/Notation Engine/package.json', import.meta.url));
const { strToU8, zipSync } = require('fflate');

const root = fileURLToPath(new URL('./Web/', import.meta.url));
const fixture = fileURLToPath(new URL('../Notation/Notation Engine/test/fixtures/drum-44-30.musicxml', import.meta.url));
const midiFixture = fileURLToPath(new URL('../Notation/Notation Engine/test/fixtures/simple.mid', import.meta.url));
const abcFixture = fileURLToPath(new URL('../Notation/Notation Engine/test/fixtures/simple.abc', import.meta.url));
const meiFixture = fileURLToPath(new URL('../Notation/Notation Engine/test/fixtures/simple.mei', import.meta.url));
const mscxFixture = fileURLToPath(new URL('../Notation/Notation Engine/test/fixtures/simple.mscx', import.meta.url));
const xmlFixture = fileURLToPath(new URL('../Notation/Notation Engine/test/fixtures/simple.musicxml', import.meta.url));
const mxlFixture = `/tmp/video-fixture-${process.pid}.mxl`;
const msczFixture = `/tmp/video-fixture-${process.pid}.mscz`;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.otf': 'font/otf', '.xml': 'application/xml', '.musicxml': 'application/xml', '.css': 'text/css' };
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    const path = normalize(join(root, decodeURIComponent(url.pathname)));
    if (!path.startsWith(root)) { response.writeHead(403); response.end(); return; }
    const body = url.pathname === '/fixture.musicxml'
      ? await readFile(fixture)
      : url.pathname === '/fixture.mid'
        ? await readFile(midiFixture)
        : url.pathname === '/fixture.abc'
          ? await readFile(abcFixture)
          : url.pathname === '/fixture.mei'
            ? await readFile(meiFixture)
            : url.pathname === '/fixture.mscx'
              ? await readFile(mscxFixture)
              : await readFile(path);
    response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream', 'access-control-allow-origin': '*' });
    response.end(body);
  } catch (error) {
    response.writeHead(404);
    response.end(String(error));
  }
});
await writeFile(mxlFixture, zipSync({
  'META-INF/container.xml': strToU8('<?xml version="1.0" encoding="UTF-8"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="score.musicxml" media-type="application/vnd.recordare.musicxml+xml"/></rootfiles></container>'),
  'score.musicxml': strToU8(await readFile(xmlFixture, 'utf8')),
}));
await writeFile(msczFixture, zipSync({ 'score.mscx': strToU8(await readFile(mscxFixture, 'utf8')) }));
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;
const profile = `/tmp/chrome-create-video-${process.pid}`;
const chrome = spawn(process.env.CHROMIUM_BIN ?? '/usr/bin/chromium', [
  '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
  '--autoplay-policy=no-user-gesture-required', '--remote-debugging-port=9225',
  `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
let stderr = '';
chrome.stderr.on('data', (chunk) => { stderr += chunk; });
try {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try { if ((await fetch('http://127.0.0.1:9225/json/version')).ok) break; } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const target = await (await fetch(`http://127.0.0.1:9225/json/new?http://127.0.0.1:${port}/create-video.html%23drum`, { method: 'PUT' })).json();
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
  await send('DOM.enable');
  await new Promise((resolve) => setTimeout(resolve, 1500));
  assert.equal(await evaluate('location.hash'), '#drum');
  const parity = await evaluate(`(async () => {
    const source = await (await fetch('/fixture.musicxml')).text();
    const previewModule = await import('/notation-preview.js');
    const preview = await previewModule.renderMusicXmlPreview(source, 'horizontal', { trimPage: true });
    const engine = globalThis.MSharingNotationEngine;
    const glyphs = engine.createGlyphLibrary(await (await fetch('/Bravura.otf')).arrayBuffer());
    const read = engine.readMusicFile(new TextEncoder().encode(source), { filename: 'fixture.musicxml' });
    const writerModule = await import('/writer-score-adapter.js');
    const canonical = writerModule.toCanonicalScore(writerModule.toWriterDocument(read.score), engine);
    const editor = engine.renderScore(canonical, { glyphs, title: 'fixture', layout: { pageWidth: 80, pageHeight: (80 * 297) / 210 } });
    const firstSystem = (layout) => {
      const system = layout.systems[0];
      const staff = layout.staves[0];
      return { measures: system.measureIndexes.length, width: system.width, y: system.y, staffHeight: staff.height };
    };
    const eventGroups = (svg) => {
      const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
      // The video page can hold fewer measures than the editor page, so the
      // page-local aria set size is not part of the note-shape parity check.
      return [...doc.querySelectorAll('g[id^="event-"]')].map((group) => group.outerHTML
        .replace(/ aria-posinset="[^"]*"/g, '')
        .replace(/ aria-setsize="[^"]*"/g, ''));
    };
    const videoGroups = eventGroups(preview.pages[0].svg);
    const editorGroups = eventGroups(engine.renderPageSvg(editor.layout, 0, { glyphs, title: 'fixture' }));
    const stretchedDocument = writerModule.toWriterDocument(read.score);
    stretchedDocument.parts[0].staves[0].measures.at(-1).length = { numerator: 5, denominator: 4 };
    const stretched = writerModule.toCanonicalScore(stretchedDocument, engine);
    const stretchedLength = stretched.parts[0].staves[0].measures.at(-1).length;
    const overflow = engine.validateScore(stretched).filter((item) => item.code === 'MEASURE_OVERFLOW');
    const durationDocument = writerModule.toWriterDocument(read.score);
    const firstWriterEvent = durationDocument.parts[0].staves[0].measures[0].voices[0].events[0];
    firstWriterEvent.writtenDuration = { base: 8, tuplet: { actual: 3, normal: 2 } };
    firstWriterEvent.duration = { numerator: 1, denominator: 12 };
    const durationCanonical = writerModule.toCanonicalScore(durationDocument, engine);
    const preservedDuration = durationCanonical.parts[0].staves[0].measures[0].voices[0].events[0].writtenDuration;
    return { video: firstSystem(preview.layout), editor: firstSystem(editor.layout), tempo: preview.pages[0].svg.includes('= 30'), composer: canonical.composer, videoGroups, editorGroups: editorGroups.slice(0, videoGroups.length), stretchedLength, overflow, preservedDuration };
  })()`);
  assert.deepEqual(parity.video, parity.editor, 'the video system must use the editor geometry');
  assert.equal(parity.tempo, true, 'the initial tempo must be drawn in the video notation');
  assert.equal(parity.composer, 'Composer / arranger', 'the video score keeps the MusicXML composer');
  assert.deepEqual(parity.videoGroups, parity.editorGroups, 'the video events must use the editor note mapping and shapes');
  assert.deepEqual(parity.stretchedLength, { numerator: 5, denominator: 4 }, 'canonical conversion must preserve a stated measure length');
  assert.deepEqual(parity.overflow, [], 'a longer final measure must not report MEASURE_OVERFLOW');
  assert.deepEqual(parity.preservedDuration, { base: 8, tuplet: { actual: 3, normal: 2 } }, 'canonical conversion must preserve a stated written duration');
  const placementRoundTrip = await evaluate(`(async () => {
    const source = '<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Voice</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions></attributes>'
      + '<note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><dynamics placement="above"><mf/></dynamics><slur type="start" number="1" placement="below"/></notations><lyric number="1" placement="above"><text>la</text></lyric></note>'
      + '<note><pitch><step>D</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><slur type="stop" number="1"/></notations><lyric number="1"><text>lo</text></lyric></note>'
      + '<note><rest><display-step>C</display-step><display-octave>4</display-octave></rest><duration>4</duration><voice>1</voice><type>quarter</type></note>'
      + '</measure></part></score-partwise>';
    const engine = globalThis.MSharingNotationEngine;
    const writerModule = await import('/writer-score-adapter.js');
    const read = engine.readMusicFile(new TextEncoder().encode(source), { filename: 'placement.musicxml' });
    const canonical = writerModule.toCanonicalScore(writerModule.toWriterDocument(read.score), engine);
    const events = canonical.parts[0].staves[0].measures[0].voices[0].events;
    return { dynamics: events[0].dynamics, lyric: events[0].lyrics, slur: events[0].slur, restPitch: events[2].displayPitch };
  })()`);
  assert.deepEqual(placementRoundTrip.dynamics, [{ value: 'mf', placement: 'above' }], 'the Writer round-trip must keep note dynamic placement');
  assert.deepEqual(placementRoundTrip.lyric, [{ verse: '1', text: 'la', placement: 'above' }], 'the Writer round-trip must keep lyric placement');
  assert.deepEqual(placementRoundTrip.slur, { start: true, number: 1, placement: 'below' }, 'the Writer round-trip must keep slur placement');
  assert.deepEqual(placementRoundTrip.restPitch, { step: 'C', alter: 0, octave: 4 }, 'the Writer round-trip must keep rest display pitch');

  const document = (await send('DOM.getDocument')).result.root;
  const nodeId = (await send('DOM.querySelector', { nodeId: document.nodeId, selector: '[data-musicxml-input]' })).result.nodeId;
  await send('DOM.setFileInputFiles', { nodeId, files: [fixture] });
  await evaluate('document.querySelector("[data-musicxml-input]").dispatchEvent(new Event("change", { bubbles: true }))');
  let preview = '';
  for (let attempt = 0; attempt < 80; attempt += 1) {
    preview = await evaluate('document.querySelector("[data-studio-status]").textContent');
    if (/rendered/.test(preview)) break;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert.match(preview, /Notation preview rendered/);
  assert.equal(await evaluate('document.querySelector("[data-preview-canvas]").width'), 1920);
  await send('DOM.setFileInputFiles', { nodeId, files: [midiFixture] });
  await evaluate('document.querySelector("[data-musicxml-input]").dispatchEvent(new Event("change", { bubbles: true }))');
  let midiPreview = '';
  for (let attempt = 0; attempt < 80; attempt += 1) {
    midiPreview = await evaluate('document.querySelector("[data-studio-status]").textContent');
    if (/Notation preview rendered/.test(midiPreview)) break;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert.match(midiPreview, /Notation preview rendered/, `MIDI must render in Drum Studio, got: ${midiPreview}`);
  assert.doesNotMatch(midiPreview, /warning\(s\)|error\(s\)/, `MIDI preview diagnostics must stay out of the status, got: ${midiPreview}`);
  const uniformNotation = await evaluate(`(async () => {
    const previewModule = await import('/notation-preview.js');
    const files = ['/fixture.musicxml', '/fixture.mid'];
    const results = [];
    for (const url of files) {
      const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
      const result = await previewModule.renderMusicXmlPreview(bytes, 'horizontal', {
        filename: url.split('/').pop(), ink: '#FFFFFF', trimPage: true, includeHeader: false,
        ignoreFileLayout: true, pageWidth: 160, staffHeight: 5,
      });
      const dimensions = result.pages.map((page) => {
        const match = page.svg.match(/<svg[^>]*width="([^"]+)"[^>]*height="([^"]+)"/);
        return match ? { width: Number(match[1]), height: Number(match[2]) } : null;
      });
      results.push({ url, dimensions, staffHeights: result.layout.staves.map((staff) => staff.height) });
    }
    return results;
  })()`);
  const [musicXmlNotation, midiNotation] = uniformNotation;
  assert.ok(musicXmlNotation.dimensions.length > 0 && midiNotation.dimensions.length > 0);
  assert.ok(musicXmlNotation.dimensions.every((page) => page.width === midiNotation.dimensions[0].width && page.height === midiNotation.dimensions[0].height), 'MusicXML and MIDI must share one notation page shape');
  assert.ok(musicXmlNotation.staffHeights.every((height) => height === 5) && midiNotation.staffHeights.every((height) => height === 5), 'MusicXML and MIDI must share one staff height');
  assert.equal(await evaluate('document.querySelector("[data-notation-diagnostics]").hidden'), true, 'the generated-MIDI warning must not be shown as a video error');
  assert.ok(await evaluate('document.querySelector("[data-preview-canvas]").width') > 0);
  for (const [file, label] of [[abcFixture, 'ABC'], [meiFixture, 'MEI'], [mscxFixture, 'MuseScore XML'], [mxlFixture, 'Compressed MusicXML'], [msczFixture, 'MuseScore package']]) {
    await send('DOM.setFileInputFiles', { nodeId, files: [file] });
    await evaluate('document.querySelector("[data-musicxml-input]").dispatchEvent(new Event("change", { bubbles: true }))');
    let formatPreview = '';
    for (let attempt = 0; attempt < 80; attempt += 1) {
      formatPreview = await evaluate('document.querySelector("[data-studio-status]").textContent');
      if (/Notation preview rendered/.test(formatPreview)) break;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    assert.match(formatPreview, /Notation preview rendered/, `${label} must render in Drum Studio, got: ${formatPreview}`);
    assert.ok(await evaluate('document.querySelector("[data-preview-canvas]").width') > 0);
  }
  await send('DOM.setFileInputFiles', { nodeId, files: [fixture] });
  await evaluate('document.querySelector("[data-musicxml-input]").dispatchEvent(new Event("change", { bubbles: true }))');
  for (let attempt = 0; attempt < 80; attempt += 1) {
    const restored = await evaluate('document.querySelector("[data-studio-status]").textContent');
    if (/Notation preview rendered/.test(restored)) break;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert.equal(await evaluate('document.querySelector("[data-preview-canvas]").height'), 1080);
  let drumKitReady = false;
  for (let attempt = 0; attempt < 100; attempt += 1) {
    drumKitReady = await evaluate('document.querySelector("[data-preview-canvas]").dataset.drumKit === "true"');
    if (drumKitReady) break;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert.equal(drumKitReady, true, 'the R2 drum body and highlight photos must load into the preview');
  const previewDisplayWidth = await evaluate('document.querySelector("[data-preview-canvas]").getBoundingClientRect().width');
  assert.ok(previewDisplayWidth < 1000, `the canvas must be scaled into the stage, got ${previewDisplayWidth}`);
  await evaluate('(() => { const progress = document.querySelector("[data-preview-progress]"); progress.value = "0"; progress.dispatchEvent(new Event("input", { bubbles: true })); })()');
  assert.equal(await evaluate('document.querySelector("[data-preview-canvas]").dataset.activePads'), undefined);
  const previewInk = await evaluate(`(() => {
    const canvas = document.querySelector("[data-preview-canvas]");
    const context = canvas.getContext("2d");
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const bandTop = Math.round(canvas.height * 0.163 + canvas.width * 0.012 * 2);
    const rowCounts = new Array(canvas.height).fill(0);
    let ink = 0;
    let bandInk = 0;
    let bandMinY = canvas.height;
    let bandMaxY = -1;
    let cursorRed = 0;
    let cursorMinX = canvas.width;
    let cursorMaxX = -1;
    let cursorMinY = canvas.height;
    let cursorMaxY = -1;
    let bottomInk = 0;
    for (let y = 0; y < canvas.height; y += 1) {
      for (let x = 0; x < canvas.width; x += 1) {
        const index = (y * canvas.width + x) * 4;
        if (data[index] > 80 || data[index + 1] > 80 || data[index + 2] > 80) {
          ink += 1;
          if (y >= bandTop && y < canvas.height * 0.55 && data[index] > 120 && data[index + 1] > 120 && data[index + 2] > 120) rowCounts[y] += 1;
          if (y >= bandTop) {
            bandInk += 1;
            bandMinY = Math.min(bandMinY, y);
            bandMaxY = Math.max(bandMaxY, y);
          }
          if (y >= canvas.height * 0.55) bottomInk += 1;
        }
        if (y >= bandTop && y < canvas.height * 0.55 && data[index] > 150 && data[index + 1] < 100 && data[index + 2] < 100) {
          cursorRed += 1;
          cursorMinX = Math.min(cursorMinX, x);
          cursorMaxX = Math.max(cursorMaxX, x);
          cursorMinY = Math.min(cursorMinY, y);
          cursorMaxY = Math.max(cursorMaxY, y);
        }
      }
    }
    const lineRows = [];
    for (let y = bandTop; y < canvas.height * 0.55; y += 1) if (rowCounts[y] > canvas.width * 0.25) lineRows.push(y);
    const centers = [];
    for (let index = 0; index < lineRows.length; index += 1) {
      const start = lineRows[index];
      let end = start;
      while (index + 1 < lineRows.length && lineRows[index + 1] === end + 1) { index += 1; end = lineRows[index]; }
      centers.push((start + end) / 2);
    }
    const gaps = centers.slice(1).map((center, index) => center - centers[index]).filter((gap) => gap >= 4 && gap <= 40).sort((left, right) => left - right);
    const staffSpacing = gaps.length === 0 ? 0 : gaps[Math.floor(gaps.length / 2)];
    return { ink, bandInk, bandHeight: bandMaxY - bandMinY, cursorRed, cursorWidth: cursorMaxX - cursorMinX, cursorHeight: cursorMaxY - cursorMinY, bottomInk, staffSpacing };
  })()`);
  assert.ok(previewInk.ink > 30000, `the canvas preview should show a large notation band, got ${previewInk.ink} ink pixels`);
  assert.ok(previewInk.bandInk > 20000, `the notation band should carry the notation ink, got ${previewInk.bandInk}`);
  assert.ok(previewInk.bandHeight > 220, `the notation should be large inside the band, got ${previewInk.bandHeight}px tall`);
  assert.ok(previewInk.cursorRed > 100, `the red cursor should be visible in the band, got ${previewInk.cursorRed} red pixels`);
  assert.ok(previewInk.cursorHeight > 80, `the cursor should frame the staff, got ${previewInk.cursorHeight}px tall`);
  assert.ok(previewInk.bottomInk > 10000, `the R2 drum kit should fill the lower frame, got ${previewInk.bottomInk} pixels`);
  const previewPng = await evaluate('document.querySelector("[data-preview-canvas]").toDataURL("image/png")');
  await writeFile('/tmp/create-video-preview.png', Buffer.from(previewPng.split(',')[1], 'base64'));
  const firstCursorX = await evaluate('document.querySelector("[data-preview-canvas]").dataset.cursorX');
  assert.ok(firstCursorX, 'the preview should report the cursor position');
  await evaluate('(() => { const progress = document.querySelector("[data-preview-progress]"); progress.value = "25"; progress.dispatchEvent(new Event("input", { bubbles: true })); })()');
  const laterCursorX = await evaluate('document.querySelector("[data-preview-canvas]").dataset.cursorX');
  assert.notEqual(laterCursorX, firstCursorX, 'the cursor should follow playback time');
  await evaluate('(() => { const progress = document.querySelector("[data-preview-progress]"); progress.value = "0"; progress.dispatchEvent(new Event("input", { bubbles: true })); })()');
  const playStartedAt = Date.now();
  await evaluate('document.querySelector("[data-preview-play]").click()');
  let playStatus = '';
  let playTime = '0:00';
  for (let attempt = 0; attempt < 150; attempt += 1) {
    playStatus = await evaluate('document.querySelector("[data-studio-status]").textContent');
    playTime = await evaluate('document.querySelector("[data-preview-time]").textContent');
    if (/playing/.test(playStatus) && playTime !== '0:00') break;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  const playDelayMs = Date.now() - playStartedAt;
  assert.match(playStatus, /playing/);
  assert.notEqual(playTime, '0:00');
  assert.ok(playDelayMs < 2000, `the preview should start its count-in immediately, took ${playDelayMs}ms`);
  await evaluate('document.querySelector("[data-preview-play]").click()');
  await evaluate('(() => { const select = [...document.querySelectorAll("select[data-field]")].find((item) => item.dataset.field === "notation-view"); select.value = "page"; select.dispatchEvent(new Event("change", { bubbles: true })); })()');
  let pages = 0;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    pages = Number(await evaluate('document.querySelector("[data-preview-canvas]").dataset.pageCount'));
    const status = await evaluate('document.querySelector("[data-studio-status]").textContent');
    if (pages > 1 && /Page, 2 pages/.test(status)) break;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  pages = Number(await evaluate('document.querySelector("[data-preview-canvas]").dataset.pageCount'));
  const pageStatus = await evaluate('document.querySelector("[data-studio-status]").textContent');
  assert.equal(pages, 2, pageStatus);
  await new Promise((resolve) => setTimeout(resolve, 400));
  const pageStaff = await evaluate(`(() => {
    const canvas = document.querySelector('[data-preview-canvas]');
    const context = canvas.getContext('2d');
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    const bandTop = Math.round(canvas.height * 0.163 + canvas.width * 0.012 * 2);
    const rowCounts = new Array(canvas.height).fill(0);
    for (let y = bandTop; y < canvas.height * 0.55; y += 1) {
      for (let x = 0; x < canvas.width; x += 1) {
        const index = (y * canvas.width + x) * 4;
        if (data[index] > 120 && data[index + 1] > 120 && data[index + 2] > 120) rowCounts[y] += 1;
      }
    }
    const lineRows = [];
    for (let y = bandTop; y < canvas.height * 0.55; y += 1) if (rowCounts[y] > canvas.width * 0.25) lineRows.push(y);
    const centers = [];
    for (let index = 0; index < lineRows.length; index += 1) {
      const start = lineRows[index];
      let end = start;
      while (index + 1 < lineRows.length && lineRows[index + 1] === end + 1) { index += 1; end = lineRows[index]; }
      centers.push((start + end) / 2);
    }
    const gaps = centers.slice(1).map((center, index) => center - centers[index]).filter((gap) => gap >= 4 && gap <= 40).sort((left, right) => left - right);
    return { staffSpacing: gaps.length === 0 ? 0 : gaps[Math.floor(gaps.length / 2)] };
  })()`);
  assert.ok(pageStaff.staffSpacing > 0, 'Page view must draw visible staff lines');
  assert.ok(Math.abs(pageStaff.staffSpacing - previewInk.staffSpacing) <= 2, `Page staff spacing ${pageStaff.staffSpacing}px must match Horizontal ${previewInk.staffSpacing}px`);
  await evaluate(`(async () => {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const context = canvas.getContext('2d');
    context.fillStyle = '#0000ff';
    context.fillRect(0, 0, 32, 32);
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    const transfer = new DataTransfer();
    transfer.items.add(new File([blob], 'logo.png', { type: 'image/png' }));
    const input = document.querySelector('[data-logo-input]');
    input.files = transfer.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  for (let attempt = 0; attempt < 30; attempt += 1) {
    if (await evaluate('document.querySelector("[data-preview-canvas]").dataset.hasLogo === "true"')) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  assert.equal(await evaluate('document.querySelector("[data-preview-canvas]").dataset.hasLogo'), 'true');
  const highlights = await evaluate(`(async () => {
    const kitModule = await import('/drum-kit.js');
    const composition = await import('/video-composition.js');
    const kit = await kitModule.loadDrumKit({ ratio: '16:9' });
    const canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    const context = canvas.getContext('2d');
    const draw = (hits, timeSeconds) => {
      context.clearRect(0, 0, canvas.width, canvas.height);
      composition.composeVideoFrame(context, {
        width: canvas.width,
        height: canvas.height,
        background: '#080d16',
        ink: '#ffffff',
        drumKit: kit,
        drumHits: hits,
        timeSeconds,
      });
      return context.getImageData(0, 0, canvas.width, canvas.height).data;
    };
    const plain = draw([], 1.1);
    const changedByMidi = {};
    for (const midi of [35, 36, 44]) {
      const active = draw([{ timeSeconds: 1, midiNote: midi, velocity: 1 }], 1.1);
      let changed = 0;
      for (let index = 0; index < plain.length; index += 4) {
        if (Math.abs(plain[index] - active[index]) > 12 || Math.abs(plain[index + 1] - active[index + 1]) > 12 || Math.abs(plain[index + 2] - active[index + 2]) > 12) changed += 1;
      }
      changedByMidi[midi] = changed;
    }
    return {
      names: kit.highlights.map((highlight) => highlight.name),
      midis: kit.highlights.map((highlight) => highlight.midi),
      images: kit.highlights.map((highlight) => ({
        name: highlight.name,
        width: highlight.image?.naturalWidth ?? 0,
        height: highlight.image?.naturalHeight ?? 0,
        src: highlight.image?.src ?? '',
      })),
      changedByMidi,
      diagnostics: kit.diagnostics,
    };
  })()`);
  assert.deepEqual(highlights.names, ['35.png', '36.png', '44.png']);
  assert.deepEqual(highlights.midis, [35, 36, 44]);
  assert.ok(highlights.images.every((image) => image.width === 1920 && image.height === 1080), `R2 highlight images must decode, got ${JSON.stringify(highlights.images)}`);
  assert.ok(highlights.images.every((image) => /drums\/msdrums\/ms1\/16x9\//.test(image.src)), 'highlights must come from the 16:9 R2 folder');
  for (const midi of [35, 36, 44]) {
    assert.ok(highlights.changedByMidi[midi] > 1000, `MIDI ${midi} must draw its R2 highlight, changed ${highlights.changedByMidi[midi]} pixels`);
  }
  await evaluate('document.querySelector("[data-generate-video]").click()');
  let status = '';
  for (let attempt = 0; attempt < 500; attempt += 1) {
    status = await evaluate('document.querySelector("[data-studio-status]").textContent');
    if (/Video ready|failed/.test(status)) break;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  assert.match(status, /Video ready with audio/);
  assert.match(status, /1080p60/, `the best preset must be reported, got: ${status}`);
  assert.match(status, /MP4/, `the export must report MP4, got: ${status}`);
  assert.equal(await evaluate('document.querySelector("[data-download-video]").dataset.videoName.endsWith(".mp4")'), true);
  assert.equal(await evaluate('document.querySelector("[data-download-video]").dataset.videoFrameRate'), '60');
  assert.equal(await evaluate('document.querySelector("[data-export-progress]").hidden'), false);
  assert.equal(await evaluate('Number(document.querySelector("[data-export-progress-bar]").value)'), 100);
  const blob = await evaluate(`(async () => {
    const download = document.querySelector('[data-download-video]');
    if (!download.dataset.videoUrl) return { url: false };
    const file = await (await fetch(download.dataset.videoUrl)).blob();
    const head = new TextDecoder('latin1').decode(new Uint8Array(await file.arrayBuffer()).slice(0, 300000));
    return { url: true, size: file.size, type: file.type, hasOpus: head.includes('A_OPUS'), hasVp9: head.includes('V_VP9'), videoDuration: Number(download.dataset.videoDuration) };
  })()`);
  assert.equal(blob.url, true);
  assert.ok(blob.size > 50_000);
  assert.match(blob.type, /^video\/mp4/, `the Drum export must be MP4, got ${blob.type}`);
  assert.ok(blob.videoDuration > 30, `expected the score-length export, got ${blob.videoDuration}s`);
  assert.doesNotMatch(status, /capped/);
  const thankYou = await evaluate(`(() => {
    const download = document.querySelector('[data-download-video]');
    return {
      url: download.dataset.thankYouUrl,
      duration: Number(download.dataset.thankYouDuration),
      tail: Number(download.dataset.videoTail),
      videoDuration: Number(download.dataset.videoDuration),
    };
  })()`);
  assert.match(thankYou.url, /thankvideo\/drum\/16x9\/16x9%20Black\.mp4$/, 'the 16:9 black export must use the matching Thank You clip');
  assert.equal(thankYou.duration, 6, 'the R2 Thank You clip is six seconds');
  assert.equal(thankYou.tail, 1, 'the music tail is one second');
  assert.ok(thankYou.videoDuration > 65, `the export must include the 1s tail and 6s Thank You clip, got ${thankYou.videoDuration}s`);
  const audio = await evaluate(`(async () => {
    const download = document.querySelector('[data-download-video]');
    const file = await (await fetch(download.dataset.videoUrl)).blob();
    const context = new AudioContext();
    const buffer = await context.decodeAudioData(await file.arrayBuffer());
    const data = buffer.getChannelData(0);
    const rms = (start, end) => {
      const from = Math.max(0, Math.floor(start * buffer.sampleRate));
      const to = Math.min(data.length, Math.floor(end * buffer.sampleRate));
      let sum = 0;
      for (let index = from; index < to; index += 1) sum += data[index] * data[index];
      return to > from ? Math.sqrt(sum / (to - from)) : 0;
    };
    const duration = Number(download.dataset.videoDuration);
    const result = {
      duration: buffer.duration,
      scoreRms: rms(5, 10),
      tailRms: rms(duration - 6.5, duration - 6),
      thankYouRms: rms(duration - 5, duration - 1),
    };
    await context.close();
    return result;
  })()`);
  assert.ok(audio.duration > 65, `decoded audio must cover the export, got ${audio.duration}s`);
  assert.ok(audio.scoreRms > 0.001, `the score must be audible, got RMS ${audio.scoreRms}`);
  assert.ok(audio.thankYouRms > 0.001, `the Thank You clip must be audible, got RMS ${audio.thankYouRms}`);
  const downloadClick = await evaluate(`(() => {
    const button = document.querySelector('[data-download-video]');
    const original = HTMLAnchorElement.prototype.click;
    let captured = null;
    HTMLAnchorElement.prototype.click = function () { captured = { href: this.href, name: this.download }; };
    button.click();
    HTMLAnchorElement.prototype.click = original;
    return captured;
  })()`);
  assert.match(downloadClick?.href ?? '', /^blob:/, 'the download button must point at the recorded blob');
  assert.match(downloadClick?.name ?? '', /^msharing-drum-16x9\.mp4$/, 'the download must carry an MP4 drum video name');
  const visual = await evaluate(`(async () => {
    const download = document.querySelector('[data-download-video]');
    const video = document.createElement('video');
    video.muted = true;
    video.src = download.dataset.videoUrl;
    await new Promise((resolve) => { video.onloadeddata = resolve; video.onerror = resolve; setTimeout(resolve, 1500); });
    video.currentTime = 0.1;
    await new Promise((resolve) => { video.onseeked = resolve; setTimeout(resolve, 800); });
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const context = canvas.getContext('2d');
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let redPixels = 0;
    let bottomInk = 0;
    for (let y = 0; y < canvas.height; y += 1) {
      for (let x = 0; x < canvas.width; x += 1) {
        const index = (y * canvas.width + x) * 4;
        if (data[index] > 100 && data[index + 1] < 90 && data[index + 2] < 90) redPixels += 1;
        if (y >= canvas.height * 0.55 && (data[index] > 80 || data[index + 1] > 80 || data[index + 2] > 80)) bottomInk += 1;
      }
    }
    const logoData = context.getImageData(0, 0, Math.floor(canvas.width * 0.15), Math.floor(canvas.height * 0.15)).data;
    let logoPixels = 0;
    for (let index = 0; index < logoData.length; index += 4) {
      if (logoData[index] < 80 && logoData[index + 1] < 80 && logoData[index + 2] > 100) logoPixels += 1;
    }
    const grab = async (seconds) => {
      video.currentTime = seconds;
      await new Promise((resolve) => { video.onseeked = resolve; setTimeout(resolve, 800); });
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      return context.getImageData(0, 0, canvas.width, canvas.height).data;
    };
    const exportedDuration = Number(download.dataset.videoDuration);
    const musicEnd = await grab(exportedDuration - 8);
    const ending = await grab(exportedDuration - 1);
    let endingDiff = 0;
    for (let index = 0; index < musicEnd.length; index += 4) {
      if (Math.abs(musicEnd[index] - ending[index]) > 20 || Math.abs(musicEnd[index + 1] - ending[index + 1]) > 20 || Math.abs(musicEnd[index + 2] - ending[index + 2]) > 20) endingDiff += 1;
    }
    return { redPixels, logoPixels, bottomInk, videoWidth: video.videoWidth, videoHeight: video.videoHeight, endingDiff };
  })()`);
  assert.ok(visual.redPixels > 0, "the exported frame should show the red logo or metadata border");
  assert.ok(visual.logoPixels > 0, "the exported frame should show the uploaded blue logo");
  assert.ok(visual.bottomInk > 5000, `the exported frame should show the R2 drum kit, got ${visual.bottomInk} pixels`);
  assert.ok(visual.endingDiff > 5000, `the final second must show the Thank You clip, changed pixels ${visual.endingDiff}`);
  const mp4 = await evaluate(`(async () => {
    const { recordCanvasVideo } = await import('/video-encoder.js');
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 180;
    const context = canvas.getContext('2d');
    const audio = new AudioContext();
    await audio.resume();
    const destination = audio.createMediaStreamDestination();
    const oscillator = audio.createOscillator();
    oscillator.connect(destination);
    oscillator.start();
    const file = await recordCanvasVideo({
      canvas,
      durationSeconds: 1,
      drawAt: (seconds) => {
        context.fillStyle = seconds < 0.5 ? '#e53935' : '#1e88e5';
        context.fillRect(0, 0, canvas.width, canvas.height);
      },
      audioTrack: destination.stream.getAudioTracks()[0],
      audioMode: 'required',
      audioContext: audio,
      quality: 'light',
      mimePreference: 'mp4',
    });
    oscillator.stop();
    await audio.close();
    return {
      supportsMp4: MediaRecorder.isTypeSupported('video/mp4;codecs=avc1'),
      type: file.videoMimeType,
      size: file.size,
      hasAudio: file.hasAudio,
      frameRate: file.videoFrameRate,
    };
  })()`);
  assert.equal(mp4.hasAudio, true, 'the MP4/WebM preference smoke export must keep audio');
  assert.ok(mp4.size > 1_000, `the format smoke export must contain frames, got ${mp4.size} bytes`);
  assert.equal(mp4.frameRate, 30);
  if (mp4.supportsMp4) assert.match(mp4.type, /^video\/mp4/, `MP4 preference should record MP4 when supported, got ${mp4.type}`);
  else assert.match(mp4.type, /^video\/webm/, `MP4 preference must fall back to WebM when unsupported, got ${mp4.type}`);
  console.log(JSON.stringify({ pages, previewInk, playTime, playDelayMs, uniformNotation, previewCanvas: { width: 1920, height: 1080, displayWidth: previewDisplayWidth }, highlights, status, blob, audio, downloadClick, visual, mp4 }, null, 2));
  socket.close();
} finally {
  chrome.kill('SIGKILL');
  server.close();
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
  if (stderr.includes('FATAL')) console.error(stderr);
}
