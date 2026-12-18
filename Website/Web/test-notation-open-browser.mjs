import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const require = createRequire(new URL('../Notation/Notation Engine/package.json', import.meta.url));
const { strToU8, zipSync } = require('fflate');

const root = fileURLToPath(new URL('./Web/', import.meta.url));
const musicXmlFixture = fileURLToPath(new URL('../Notation/Notation Engine/test/fixtures/drum-44-30.musicxml', import.meta.url));
const midiFixture = fileURLToPath(new URL('../Notation/Notation Engine/test/fixtures/simple.mid', import.meta.url));
const grandFixture = fileURLToPath(new URL('../Notation/Notation Engine/test/fixtures/grand.musicxml', import.meta.url));
const abcFixture = fileURLToPath(new URL('../Notation/Notation Engine/test/fixtures/simple.abc', import.meta.url));
const meiFixture = fileURLToPath(new URL('../Notation/Notation Engine/test/fixtures/simple.mei', import.meta.url));
const mscxFixture = fileURLToPath(new URL('../Notation/Notation Engine/test/fixtures/simple.mscx', import.meta.url));
const xmlFixture = fileURLToPath(new URL('../Notation/Notation Engine/test/fixtures/simple.musicxml', import.meta.url));
const mxlFixture = `/tmp/notation-fixture-${process.pid}.mxl`;
const msczFixture = `/tmp/notation-fixture-${process.pid}.mscz`;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.otf': 'font/otf', '.xml': 'application/xml', '.musicxml': 'application/xml', '.mid': 'audio/midi', '.css': 'text/css' };
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://127.0.0.1');
    const path = normalize(join(root, decodeURIComponent(url.pathname)));
    if (!path.startsWith(root)) { response.writeHead(403); response.end(); return; }
    const body = url.pathname === '/fixture.musicxml'
      ? await readFile(musicXmlFixture)
      : url.pathname === '/fixture.mid'
        ? await readFile(midiFixture)
        : url.pathname === '/fixture.grand.musicxml'
          ? await readFile(grandFixture)
          : url.pathname === '/fixture.abc'
            ? await readFile(abcFixture)
            : url.pathname === '/fixture.mei'
              ? await readFile(meiFixture)
              : url.pathname === '/fixture.mscx'
                ? await readFile(mscxFixture)
                : await readFile(path);
    response.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' });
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
const profile = `/tmp/chrome-notation-open-${process.pid}`;
const chrome = spawn(process.env.CHROMIUM_BIN ?? '/usr/bin/chromium', [
  '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
  '--remote-debugging-port=9235', `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'pipe'] });
try {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    try { if ((await fetch('http://127.0.0.1:9235/json/version')).ok) break; } catch {}
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  const target = await (await fetch(`http://127.0.0.1:9235/json/new?http://127.0.0.1:${port}/notation-lab.html`, { method: 'PUT' })).json();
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
  const downloadPath = `/tmp/notation-export-${process.pid}`;
  await mkdir(downloadPath, { recursive: true });
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.result?.exceptionDetails) throw new Error(JSON.stringify(result.result.exceptionDetails));
    return result.result?.result?.value;
  };
  const createScore = async (instrument, sheet, label) => {
    if (!(await evaluate('location.pathname.endsWith("notation-lab.html")'))) {
      await send('Page.navigate', { url: `http://127.0.0.1:${port}/notation-lab.html` });
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    await evaluate('document.querySelector("[data-create-score]").click()');
    await new Promise((resolve) => setTimeout(resolve, 250));
    await evaluate(`(() => {
      const form = document.querySelector('[data-create-form]');
      const instrumentSelect = form.elements.instrument;
      instrumentSelect.value = ${JSON.stringify(instrument)};
      instrumentSelect.dispatchEvent(new Event('change', { bubbles: true }));
      const sheetSelect = form.elements.sheet;
      sheetSelect.value = ${JSON.stringify(sheet)};
      sheetSelect.dispatchEvent(new Event('change', { bubbles: true }));
      form.querySelector('[data-create-next]').click();
    })()`);
    await new Promise((resolve) => setTimeout(resolve, 150));
    await evaluate(`(() => {
      const form = document.querySelector('[data-create-form]');
      form.elements.title.value = ${JSON.stringify(`${label} score`)};
      form.requestSubmit();
    })()`);
    let state = null;
    for (let attempt = 0; attempt < 100; attempt += 1) {
      state = await evaluate(`(() => {
        const draft = JSON.parse(localStorage.getItem('msharing.notationEditor.localDraft.v1') || 'null');
        const part = draft?.document?.parts?.[0];
        return {
          path: location.pathname,
          status: document.querySelector('[data-editor-status]')?.textContent ?? '',
          staves: (part?.staves ?? []).map((staff) => ({
            number: staff.number,
            lines: staff.lines,
            clefs: staff.measures.map((measure) => measure.clef?.sign),
          })),
          braces: document.querySelectorAll('[data-system-brace="true"]').length,
          svgs: document.querySelectorAll('main svg').length,
        };
      })()`);
      if (state.path.endsWith('notation-editor.html') && state.staves.length > 0 && state.svgs > 0) break;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    assert.equal(state.path, '/notation-editor.html', `${label} must open the editor`);
    assert.ok(state.svgs > 0, `${label} must render a page, got ${JSON.stringify(state)}`);
    return state;
  };
  const open = async (file, label) => {
    if (!(await evaluate('location.pathname.endsWith("notation-lab.html")'))) {
      await send('Page.navigate', { url: `http://127.0.0.1:${port}/notation-lab.html` });
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    const document = (await send('DOM.getDocument')).result.root;
    const nodeId = (await send('DOM.querySelector', { nodeId: document.nodeId, selector: '[data-score-file-input]' })).result.nodeId;
    await send('DOM.setFileInputFiles', { nodeId, files: [file] });
    await evaluate('document.querySelector("[data-score-file-input]").dispatchEvent(new Event("change", { bubbles: true }))');
    for (let attempt = 0; attempt < 100; attempt += 1) {
      if ((await evaluate('location.pathname')).endsWith('notation-editor.html')) break;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    let state = null;
    for (let attempt = 0; attempt < 100; attempt += 1) {
      state = await evaluate(`({
        path: location.pathname,
        status: document.querySelector('[data-editor-status]')?.textContent ?? '',
        notes: document.querySelectorAll('g[id^="event-"]').length,
        svgs: document.querySelectorAll('main svg').length,
        brace: document.querySelector('[data-system-brace="true"]')?.getAttribute('transform') ?? '',
        edgeBarlines: document.querySelectorAll('[data-system-edge-barline]').length
      })`);
      if (state.path.endsWith('notation-editor.html') && state.notes > 0) break;
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    assert.equal(state.path, '/notation-editor.html', `${label} must open the editor`);
    assert.ok(state.notes > 0, `${label} must render notes, got ${JSON.stringify(state)}`);
    assert.ok(state.svgs > 0, `${label} must render at least one page`);
    return state;
  };
  await send('Runtime.enable');
  await send('DOM.enable');
  await new Promise((resolve) => setTimeout(resolve, 1500));
  const musicXml = await open(musicXmlFixture, 'MusicXML');
  assert.match(musicXml.status, /musicxml was read locally/);
  await evaluate(`document.querySelector('[data-editor-control="view-continuous"]').click()`);
  await new Promise((resolve) => setTimeout(resolve, 300));
  const continuous = await evaluate(`({
    view: document.querySelector('[data-editor-score-pages]')?.dataset.view,
    pages: document.querySelectorAll('[data-editor-score-pages] .writer-editor-score-page').length,
    pressed: document.querySelector('[data-editor-control="view-continuous"]')?.getAttribute('aria-pressed'),
    status: document.querySelector('[data-editor-status]')?.textContent ?? ''
  })`);
  assert.equal(continuous.view, 'continuous');
  assert.equal(continuous.pages, 1);
  assert.equal(continuous.pressed, 'true');
  assert.match(continuous.status, /continuous/i);
  await evaluate(`document.querySelector('[data-editor-control="view-page"]').click()`);
  await new Promise((resolve) => setTimeout(resolve, 300));
  const paged = await evaluate(`({
    view: document.querySelector('[data-editor-score-pages]')?.dataset.view,
    pages: document.querySelectorAll('[data-editor-score-pages] .writer-editor-score-page').length
  })`);
  assert.equal(paged.view, 'page');
  assert.ok(paged.pages >= 1);
  const midi = await open(midiFixture, 'MIDI');
  assert.match(midi.status, /MIDI was read locally/);
  const grand = await open(grandFixture, 'Grand staff MusicXML');
  assert.match(grand.status, /musicxml was read locally/);
  const abc = await open(abcFixture, 'ABC');
  assert.match(abc.status, /abc was read locally/);
  const mei = await open(meiFixture, 'MEI');
  assert.match(mei.status, /mei was read locally/);
  const mscx = await open(mscxFixture, 'MuseScore XML');
  assert.match(mscx.status, /mscx was read locally/);
  const mxl = await open(mxlFixture, 'Compressed MusicXML');
  assert.match(mxl.status, /mxl was read locally/);
  const mscz = await open(msczFixture, 'MuseScore package');
  assert.match(mscz.status, /mscz was read locally/);
  const braceScale = /scale\(([-0-9.]+) ([-0-9.]+)\)/.exec(grand.brace);
  assert.ok(braceScale !== null, `grand staff must draw a brace, got ${JSON.stringify(grand)}`);
  assert.equal(Math.abs(Number(braceScale[1])), Math.abs(Number(braceScale[2])), 'the brace must keep its font proportions');
  assert.equal(grand.edgeBarlines, 2, 'a grand-staff system must close both edges');
  const pianoGrand = await createScore('piano', 'grand-staff', 'Piano grand staff');
  assert.deepEqual(pianoGrand.staves.map((staff) => staff.clefs[0]), ['G', 'F'], 'piano grand staff must pair treble and bass clefs');
  assert.deepEqual(pianoGrand.staves.map((staff) => staff.lines), [5, 5], 'both piano staves must use five lines');
  assert.ok(pianoGrand.braces > 0, 'the piano grand staff must draw one brace');
  const pianoSingle = await createScore('piano', 'single-staff', 'Piano single staff');
  assert.equal(pianoSingle.staves.length, 1, 'piano single staff must create one staff');
  assert.deepEqual(pianoSingle.staves[0].clefs, ['G'], 'piano single staff must use treble clef');
  const guitarTrebleTab = await createScore('guitar', 'treble-tab', 'Guitar treble and tab');
  assert.deepEqual(guitarTrebleTab.staves.map((staff) => staff.clefs[0]), ['G', 'TAB'], 'guitar must pair treble and tab clefs');
  assert.deepEqual(guitarTrebleTab.staves.map((staff) => staff.lines), [5, 6], 'the guitar tab staff must use six lines');
  assert.ok(guitarTrebleTab.braces > 0, 'the guitar treble + tab system must draw one brace');
  const guitarSingle = await createScore('guitar', 'single-staff', 'Guitar single staff');
  assert.equal(guitarSingle.staves.length, 1, 'guitar single staff must create one staff');
  assert.deepEqual(guitarSingle.staves[0].clefs, ['G'], 'guitar single staff must use treble clef');
  const editorFlow = await evaluate(`(async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const clickMeasure = () => {
      const measure = document.querySelector('[data-measure-hit]');
      const bounds = measure.getBoundingClientRect();
      measure.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: bounds.left + bounds.width * 0.25, clientY: bounds.top + bounds.height / 2 }));
    };
    const clickStaffAt = (xRatio) => {
      const measure = document.querySelector('[data-measure-hit]');
      const bounds = measure.getBoundingClientRect();
      measure.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: bounds.left + bounds.width * xRatio, clientY: bounds.top + bounds.height / 2 }));
    };
    const clickControl = (id) => document.querySelector('[data-editor-control="' + id + '"]').click();
    const readDraft = () => {
      const draft = JSON.parse(localStorage.getItem('msharing.notationEditor.localDraft.v1') || 'null');
      const events = (draft?.document?.parts ?? []).flatMap((part) => part.staves).flatMap((staff) => staff.measures).flatMap((measure) => measure.voices).flatMap((voice) => voice.events);
      const highlight = document.querySelector('[data-measure-highlight]');
      const hit = document.querySelector('[data-measure-hit]');
      return {
        events,
        selected: document.querySelectorAll('[data-measure-highlight][data-selected="true"]').length,
        highlightHeight: Number(highlight?.getAttribute('height') ?? 0),
        hitHeight: Number(hit?.getAttribute('height') ?? 0),
        status: document.querySelector('[data-editor-status]')?.textContent ?? '',
      };
    };
    clickControl('mode-select');
    await wait(80);
    clickMeasure();
    await wait(120);
    const selected = readDraft();
    clickControl('mode-note-entry');
    await wait(80);
    clickControl('note-quarter');
    await wait(80);
    clickStaffAt(0.25);
    await wait(120);
    clickStaffAt(0.5);
    await wait(120);
    clickStaffAt(0.75);
    await wait(160);
    const written = readDraft();
    clickControl('mode-select');
    await wait(80);
    clickMeasure();
    await wait(80);
    clickControl('accent');
    await wait(160);
    const accented = readDraft();
    clickMeasure();
    await wait(80);
    clickControl('tie');
    await wait(160);
    const tied = readDraft();
    clickMeasure();
    await wait(80);
    clickControl('slur');
    await wait(160);
    const slurred = readDraft();
    clickMeasure();
    await wait(80);
    clickControl('beam');
    await wait(160);
    const beamed = readDraft();
    clickMeasure();
    await wait(80);
    clickControl('tuplet-3-2');
    await wait(160);
    const tupleted = readDraft();
    const first = document.querySelector('g[data-source-id]');
    first.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    await wait(80);
    clickControl('accidental-sharp');
    await wait(160);
    const altered = readDraft();
    return {
      selected, written, accented, altered, slurred, beamed, tupleted, tied,
      eventCount: document.querySelectorAll('g[id^="event-"]').length,
      measureHits: document.querySelectorAll('[data-measure-hit]').length,
    };
  })()`);
  const barTools = await evaluate(`(async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const control = (id) => document.querySelector('[data-editor-control="' + id + '"]').click();
    const draft = () => JSON.parse(localStorage.getItem('msharing.notationEditor.localDraft.v1') || 'null');
    const measureCount = () => draft().document.parts[0].staves[0].measures.length;
    const voiceCount = () => draft().document.parts[0].staves[0].measures[0].voices.length;
    control('add-measure');
    await wait(160);
    const added = measureCount();
    control('undo');
    await wait(160);
    const undone = measureCount();
    control('redo');
    await wait(160);
    const redone = measureCount();
    control('add-measure');
    await wait(160);
    control('add-measure');
    await wait(160);
    const addedTwice = measureCount();
    control('mode-note-entry');
    await wait(80);
    control('note-quarter');
    await wait(80);
    const clickLast = async (xRatio) => {
      const measure = [...document.querySelectorAll('[data-measure-hit]')].at(-1);
      const bounds = measure.getBoundingClientRect();
      measure.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: bounds.left + bounds.width * xRatio, clientY: bounds.top + bounds.height / 2 }));
      await wait(100);
    };
    for (const xRatio of [0.1, 0.35, 0.6, 0.85, 0.95]) await clickLast(xRatio);
    const autoAdded = measureCount();
    control('voice-2');
    await wait(160);
    const voices = voiceCount();
    control('rest');
    const restStatus = document.querySelector('[data-editor-status]')?.textContent ?? '';
    await wait(160);
    control('mode-select');
    await wait(80);
    const selectPressed = document.querySelector('[data-editor-control="mode-select"]')?.getAttribute('aria-pressed') ?? '';
    control('mode-note-entry');
    await wait(80);
    return { added, undone, redone, addedTwice, autoAdded, voices, restStatus, selectPressed };
  })()`);
  assert.ok(barTools.added > barTools.undone, 'Add Measure must add a bar and Undo must remove it');
  assert.equal(barTools.redone, barTools.added, 'Redo must restore the added bar');
  const addBarPointer = await (async () => {
    const count = () => evaluate(`JSON.parse(localStorage.getItem('msharing.notationEditor.localDraft.v1') || 'null').document.parts[0].staves[0].measures.length`);
    const before = await count();
    const point = await evaluate(`(() => {
      const button = document.querySelector('[data-editor-control="add-measure"]');
      const bounds = button.getBoundingClientRect();
      return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
    })()`);
    for (let index = 0; index < 2; index += 1) {
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'left', clickCount: 1 });
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
    return { before, after: await count() };
  })();
  assert.equal(barTools.addedTwice, barTools.redone + 2, 'Add Measure must be callable again and again');
  assert.equal(addBarPointer.after, addBarPointer.before + 2, 'pointer clicks must add bars repeatedly');
  assert.ok(barTools.autoAdded > barTools.redone, 'writing past a bar must append the next bar');
  assert.ok(barTools.voices >= 2, 'Voice 2 must add a second voice');
  assert.match(barTools.restStatus, /Rest inserted/);
  assert.equal(barTools.selectPressed, 'true', 'Select mode must become the active mode');
  const drumMapping = await (async () => {
    await createScore('drums', 'drum-staff', 'Drum mapping');
    const clickAt = async (xRatio, staffRatio) => {
      const point = await evaluate(`(() => {
        const hit = document.querySelector('[data-measure-hit]');
        const bounds = hit.getBoundingClientRect();
        const top = Number(hit.getAttribute('data-staff-ratio-top') ?? 0);
        const height = Number(hit.getAttribute('data-staff-ratio-height') ?? 1);
        return { x: bounds.left + bounds.width * ${xRatio}, y: bounds.top + bounds.height * (top + ${staffRatio} * height) };
      })()`);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'left', clickCount: 1 });
      await new Promise((resolve) => setTimeout(resolve, 100));
    };
    const readLastEvent = () => evaluate(`(() => {
      const draft = JSON.parse(localStorage.getItem('msharing.notationEditor.localDraft.v1') || 'null');
      const events = (draft?.document?.parts ?? []).flatMap((part) => part.staves).flatMap((staff) => staff.measures).flatMap((measure) => measure.voices).flatMap((voice) => voice.events);
      return events.map((event) => ({ pitch: event.pitch, soundingPitch: event.soundingPitch, notehead: event.notehead, stem: event.stem })).at(-1);
    })()`);
    await evaluate(`document.querySelector('[data-editor-control="note-quarter"]').click()`);
    await new Promise((resolve) => setTimeout(resolve, 80));
    await clickAt(0.5, 0.375);
    const snare = await readLastEvent();
    await clickAt(0.75, 0.875);
    const kick = await readLastEvent();
    await clickAt(0.25, -0.125);
    const hiHat = await readLastEvent();
    return { snare, kick, hiHat };
  })();
  assert.deepEqual(drumMapping.snare.pitch, { step: 'C', alter: 0, octave: 5 }, 'a click on the snare line must write C5');
  assert.equal(drumMapping.snare.stem, 'up', 'the snare must keep its drum stem direction');
  assert.equal(drumMapping.snare.notehead, undefined, 'the snare must use a normal notehead');
  assert.deepEqual(drumMapping.snare.soundingPitch, { step: 'D', alter: 0, octave: 2 }, 'the snare must record GM drum key 38');
  assert.deepEqual(drumMapping.kick.pitch, { step: 'F', alter: 0, octave: 4 }, 'a click on the kick space must write F4');
  assert.equal(drumMapping.kick.stem, 'down', 'the kick must keep its drum stem direction');
  assert.deepEqual(drumMapping.kick.soundingPitch, { step: 'C', alter: 0, octave: 2 }, 'the kick must record GM drum key 36');
  assert.deepEqual(drumMapping.hiHat.pitch, { step: 'G', alter: 0, octave: 5 }, 'a click above the staff must write G5');
  assert.equal(drumMapping.hiHat.notehead, 'x', 'the hi-hat must use its x notehead');
  assert.equal(drumMapping.hiHat.stem, 'up', 'the hi-hat must keep its drum stem direction');
  assert.deepEqual(drumMapping.hiHat.soundingPitch, { step: 'F', alter: 1, octave: 2 }, 'the hi-hat must record GM drum key 42');
  const entryModes = await (async () => {
    await createScore('drums', 'drum-staff', 'Entry modes');
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const control = (id) => evaluate(`document.querySelector('[data-editor-control="${id}"]').click()`);
    const pressed = (id) => evaluate(`document.querySelector('[data-editor-control="${id}"]')?.getAttribute('aria-pressed') ?? ''`);
    const readEvents = () => evaluate(`(() => {
      const draft = JSON.parse(localStorage.getItem('msharing.notationEditor.localDraft.v1') || 'null');
      return (draft?.document?.parts ?? []).flatMap((part) => part.staves).flatMap((staff) => staff.measures).flatMap((measure) => measure.voices).flatMap((voice) => voice.events).map((event) => ({ onsetPosition: event.onsetPosition, pitch: event.pitch }));
    })()`);
    const clickAt = async (xRatio, staffRatio) => {
      const point = await evaluate(`(() => {
        const hit = document.querySelector('[data-measure-hit]');
        const bounds = hit.getBoundingClientRect();
        const top = Number(hit.getAttribute('data-staff-ratio-top') ?? 0);
        const height = Number(hit.getAttribute('data-staff-ratio-height') ?? 1);
        return { x: bounds.left + bounds.width * ${xRatio}, y: bounds.top + bounds.height * (top + ${staffRatio} * height) };
      })()`);
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: point.x, y: point.y });
      await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: point.x, y: point.y, button: 'left', clickCount: 1 });
      await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: point.x, y: point.y, button: 'left', clickCount: 1 });
      await wait(120);
    };
    await control('mode-select');
    await wait(80);
    const selectState = {
      select: await pressed('mode-select'),
      noteEntry: await pressed('mode-note-entry'),
      duration: await pressed('note-quarter'),
      chord: await pressed('mode-chord'),
    };
    await control('mode-note-entry');
    await wait(80);
    const noteState = {
      select: await pressed('mode-select'),
      noteEntry: await pressed('mode-note-entry'),
      duration: await pressed('note-quarter'),
    };
    await control('note-quarter');
    await wait(80);
    await clickAt(0.25, 0.5);
    await clickAt(0.25, 0.5);
    const normal = await readEvents();
    await evaluate(`document.querySelector('g[data-source-id]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`);
    await wait(120);
    const afterNoteClick = await readEvents();
    await control('mode-chord');
    await wait(80);
    const chordState = {
      select: await pressed('mode-select'),
      noteEntry: await pressed('mode-note-entry'),
      chord: await pressed('mode-chord'),
    };
    await clickAt(0.25, 0.25);
    await clickAt(0.25, 0.75);
    const chorded = await readEvents();
    await control('mode-select');
    await wait(80);
    const afterSelect = {
      select: await pressed('mode-select'),
      noteEntry: await pressed('mode-note-entry'),
      chord: await pressed('mode-chord'),
    };
    return { selectState, noteState, chordState, afterSelect, normal, afterNoteClick, chorded };
  })();
  const keyboardEntry = await (async () => {
    await createScore('piano', 'single-staff', 'Keyboard entry');
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const read = () => evaluate(`(() => {
      const draft = JSON.parse(localStorage.getItem('msharing.notationEditor.localDraft.v1') || 'null');
      return (draft?.document?.parts ?? []).flatMap((part) => part.staves).flatMap((staff) => staff.measures).flatMap((measure) => measure.voices).flatMap((voice) => voice.events).map((event) => ({ onsetPosition: event.onsetPosition, pitch: event.pitch }));
    })()`);
    await evaluate(`document.querySelector('[data-editor-control="mode-note-entry"]').click()`);
    await wait(80);
    await evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: '5', bubbles: true }))`);
    await evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'c', bubbles: true }))`);
    await wait(160);
    await evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', bubbles: true }))`);
    await wait(160);
    const afterKeys = await read();
    const cursor = await evaluate(`Boolean(document.querySelector('[data-entry-cursor]'))`);
    await evaluate(`window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))`);
    await wait(80);
    const status = await evaluate(`document.querySelector('[data-editor-status]')?.textContent ?? ''`);
    return { afterKeys, cursor, status };
  })();
  const transposeHistory = await (async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const read = () => evaluate(`(() => {
      const draft = JSON.parse(localStorage.getItem('msharing.notationEditor.localDraft.v1') || 'null');
      return (draft?.document?.parts ?? []).flatMap((part) => part.staves).flatMap((staff) => staff.measures).flatMap((measure) => measure.voices).flatMap((voice) => voice.events).filter((event) => event.kind === 'note').map((event) => event.pitch);
    })()`);
    const before = await read();
    await evaluate(`document.querySelector('[data-editor-control="transpose-up"]').click()`);
    await wait(180);
    const afterUp = await read();
    const undoTitle = await evaluate(`document.querySelector('[data-editor-control="undo"]')?.title ?? ''`);
    await evaluate(`document.querySelector('[data-editor-control="undo"]').click()`);
    await wait(180);
    const afterUndo = await read();
    const redoTitle = await evaluate(`document.querySelector('[data-editor-control="redo"]')?.title ?? ''`);
    await evaluate(`document.querySelector('[data-editor-control="redo"]').click()`);
    await wait(180);
    const afterRedo = await read();
    return { before, afterUp, afterUndo, afterRedo, undoTitle, redoTitle };
  })();
  const exportFlow = await (async () => {
    const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const waitForDownload = async (extension) => {
      for (let attempt = 0; attempt < 100; attempt += 1) {
        const names = await readdir(downloadPath).catch(() => []);
        const name = names.find((candidate) => candidate.endsWith(extension));
        if (name !== undefined) {
          const path = join(downloadPath, name);
          if ((await stat(path)).size > 0) return path;
        }
        await wait(100);
      }
      throw new Error(`No ${extension} download appeared`);
    };
    const status = () => evaluate(`document.querySelector('[data-editor-status]')?.textContent ?? ''`);
    await evaluate(`document.querySelector('[data-editor-control="export"]').click()`);
    await wait(80);
    const dialogOpen = await evaluate(`document.querySelector('[data-editor-export]')?.open === true`);
    await evaluate(`document.querySelector('[data-editor-export-format="musicxml"]').click()`);
    const musicXmlPath = await waitForDownload('.musicxml');
    const musicXmlStatus = await status();
    const musicXmlText = await readFile(musicXmlPath, 'utf8');
    await evaluate(`document.querySelector('[data-editor-control="export"]').click()`);
    await wait(80);
    await evaluate(`document.querySelector('[data-editor-export-format="midi"]').click()`);
    const midiPath = await waitForDownload('.mid');
    const midiHeader = (await readFile(midiPath)).subarray(0, 4).toString('ascii');
    await evaluate(`document.querySelector('[data-editor-control="export"]').click()`);
    await wait(80);
    await evaluate(`document.querySelector('[data-editor-export-format="png"]').click()`);
    const pngPath = await waitForDownload('.png');
    const pngSignature = (await readFile(pngPath)).subarray(0, 8).toString('hex');
    const pngStatus = await status();
    return { dialogOpen, musicXmlStatus, musicXmlText, midiHeader, pngSignature, pngStatus };
  })();
  assert.match(editorFlow.selected.status, /Measure 1 selected/);
  assert.equal(editorFlow.selected.events.length, 0, 'select mode must select the bar without writing a note');
  assert.equal(editorFlow.selected.selected, 1, 'select mode must highlight one whole bar');
  assert.ok(editorFlow.selected.highlightHeight > 0 && editorFlow.selected.highlightHeight < editorFlow.selected.hitHeight, 'the selected bar highlight must stay at staff height, not the expanded hit area');
  assert.equal(editorFlow.written.selected, 0, 'note-entry clicks must not select the whole bar');
  assert.ok(editorFlow.written.events.every((event) => event.pitch.step === 'B' && event.pitch.octave === 4), 'the treble click must write the staff pitch under the pointer');
  assert.equal(editorFlow.written.events.length, 3, 'duration tools must write notes into the selected bar');
  assert.equal(editorFlow.eventCount, 3, 'the score must redraw the written notes');
  assert.ok(editorFlow.accented.events.every((event) => event.articulations?.includes('accent')), 'whole-bar selection must apply articulation to every note');
  assert.equal(editorFlow.altered.events[0].pitch.alter, 1, 'the accidental tool must alter the selected note');
  assert.equal(editorFlow.slurred.events[0].slurStart, true, 'the slur tool must start at the first selected note');
  assert.equal(editorFlow.slurred.events.at(-1).slurStop, true, 'the slur tool must stop at the last selected note');
  assert.ok(editorFlow.beamed.events.every((event) => event.beamMarkers?.length > 0), 'the beam tool must mark every selected note');
  assert.ok(editorFlow.tupleted.events.slice(0, 3).every((event) => event.tuplet?.actual === 3), 'the tuplet tool must mark the first three notes');
  assert.ok(editorFlow.tied.events.some((event) => event.tieStart === true) && editorFlow.tied.events.some((event) => event.tieStop === true), 'the tie tool must tie matching notes');
  assert.equal(keyboardEntry.afterKeys.length, 2, 'keyboard A-G must write notes at the cursor');
  assert.deepEqual(keyboardEntry.afterKeys.map((event) => event.pitch), [{ step: 'C', alter: 0, octave: 4 }, { step: 'D', alter: 0, octave: 4 }], 'keyboard note entry must use the chosen pitch');
  assert.equal(keyboardEntry.cursor, true, 'Note Entry must show its insertion cursor');
  assert.match(keyboardEntry.status, /cursor/i, 'ArrowRight must move the Note Entry cursor');
  assert.equal(transposeHistory.before.length, 2, 'transpose needs the two keyboard notes');
  assert.notDeepEqual(transposeHistory.afterUp, transposeHistory.before, 'Transpose up must change written pitches');
  assert.deepEqual(transposeHistory.afterUndo, transposeHistory.before, 'Undo must restore the pre-transpose pitches');
  assert.deepEqual(transposeHistory.afterRedo, transposeHistory.afterUp, 'Redo must restore the transposed pitches');
  assert.match(transposeHistory.undoTitle, /transpose up 1 semitone/i, 'Undo must name the transposed edit');
  assert.match(transposeHistory.redoTitle, /transpose up 1 semitone/i, 'Redo must name the transposed edit');
  assert.equal(exportFlow.dialogOpen, true, 'the Export button must open the export menu');
  assert.match(exportFlow.musicXmlStatus, /MusicXML downloaded/, 'MusicXML export must report its download');
  assert.match(exportFlow.musicXmlText, /<score-partwise/, 'MusicXML export must write a score-partwise document');
  assert.equal(exportFlow.midiHeader, 'MThd', 'MIDI export must write a standard MIDI header');
  assert.equal(exportFlow.pngSignature, '89504e470d0a1a0a', 'PNG export must write a PNG file');
  assert.match(exportFlow.pngStatus, /Downloaded \d+ PNG page/, 'PNG export must report its downloaded pages');
  assert.equal(entryModes.selectState.select, 'true', 'Select mode must be the only active mode');
  assert.equal(entryModes.selectState.noteEntry, 'false', 'Select mode must release Note Entry mode');
  assert.equal(entryModes.selectState.duration, 'false', 'Select mode must not keep a Note Entry duration active');
  assert.equal(entryModes.selectState.chord, 'false', 'Select mode must release Chord mode');
  assert.equal(entryModes.noteState.noteEntry, 'true', 'Note Entry mode must be active after choosing it');
  assert.equal(entryModes.noteState.select, 'false', 'Note Entry mode must release Select mode');
  assert.equal(entryModes.normal.length, 2, 'two note-entry clicks must write two notes');
  assert.notDeepEqual(entryModes.normal[0].onsetPosition, entryModes.normal[1].onsetPosition, 'a note-entry click must advance to the next position');
  assert.equal(entryModes.afterNoteClick.length, 3, 'clicking an existing note in Note Entry must write the next note');
  assert.deepEqual(entryModes.afterNoteClick.at(-1).onsetPosition, { numerator: 3, denominator: 4 }, 'clicking a note must advance to the next free onset');
  assert.equal(entryModes.chordState.chord, 'true', 'Chord mode must become active');
  assert.equal(entryModes.chordState.noteEntry, 'true', 'Chord mode must be held with Note Entry mode');
  assert.equal(entryModes.chordState.select, 'false', 'Chord mode must not activate Select mode');
  assert.deepEqual(entryModes.chorded.at(-2).onsetPosition, entryModes.chorded.at(-1).onsetPosition, 'Chord mode must keep both notes at the same position');
  assert.equal(entryModes.afterSelect.select, 'true', 'Select mode must be active after leaving Chord mode');
  assert.equal(entryModes.afterSelect.noteEntry, 'false', 'Select mode must still release Note Entry mode');
  assert.equal(entryModes.afterSelect.chord, 'false', 'Select mode must release Chord mode');
  console.log(JSON.stringify({ musicXml, continuous, paged, midi, grand, abc, mei, mscx, mxl, mscz, pianoGrand, pianoSingle, guitarTrebleTab, guitarSingle, editorFlow, barTools, drumMapping, entryModes, keyboardEntry, transposeHistory, exportFlow, addBarPointer }, null, 2));
} finally {
  chrome.kill('SIGTERM');
  server.close();
}
