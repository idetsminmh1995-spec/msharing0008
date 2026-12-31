import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { createNotationWorkspaceMarkup } from "../notation-workspace.js";
import { toCanonicalScore, toWriterDocument, transposeWriterDocument } from "../score-adapter.js";
import * as notationEngine from "../../../Notation/Notation Engine/dist/index.js";

const writerRoot = new URL("../", import.meta.url);
const webRoot = new URL("../../../Web/Web/", import.meta.url);

for (const [sourceName, publishedName] of [
  ["notation-workspace.js", "writer-notation-workspace.js"],
  ["notation-workspace.css", "writer-notation-workspace.css"],
  ["score-adapter.js", "writer-score-adapter.js"],
  ["history.js", "writer-history.js"],
  ["output.js", "writer-output.js"],
]) {
  test(`${publishedName} is byte-identical to Writer Engine source`, async () => {
    const [source, published] = await Promise.all([
      readFile(new URL(sourceName, writerRoot)),
      readFile(new URL(publishedName, webRoot)),
    ]);
    assert.deepEqual(published, source);
  });
}

test("Editor Header renders the established 36 controls enabled in order after Back", () => {
  const markup = createNotationWorkspaceMarkup();
  const headerStart = markup.indexOf('<header class="writer-editor-header"');
  const headerEnd = markup.indexOf("</header>", headerStart) + "</header>".length;
  assert.ok(headerStart >= 0, "Editor Header should render");
  const header = markup.slice(headerStart, headerEnd);
  const ids = [
    "mode-note-entry", "mode-select", "mode-chord", "add-measure",
    "note-64th", "note-32nd", "note-16th", "note-eighth", "note-quarter", "note-half", "note-whole", "note-dotted-quarter", "rest",
    "accidental-double-flat", "accidental-flat", "accidental-natural", "accidental-sharp", "accidental-double-sharp",
    "tie", "beam", "marcato", "accent", "tenuto", "staccato", "tuplet-3-2", "slur", "voice-1", "voice-2", "settings",
    "transpose-down", "transpose-up", "export", "undo", "redo",
    "view-page", "view-continuous",
  ];
  assert.deepEqual([...header.matchAll(/data-editor-control="([^"]+)"/g)].map(([, id]) => id), ids);
  assert.equal((header.match(/<button class="writer-editor-header__control/g) || []).length, 36);
  assert.ok(header.indexOf("data-editor-header-back") < header.indexOf(`data-editor-control="${ids[0]}"`));
  assert.doesNotMatch(header, /\sdisabled(?:\s|>)/, "Header controls must be enabled until history state is applied");
  assert.match(header, /data-editor-settings/);
  assert.match(header, /data-editor-export/);
  for (const format of ["musicxml", "midi", "pdf", "png"]) assert.match(header, new RegExp(`data-editor-export-format="${format}"`));
  assert.match(header, /data-editor-status role="status" aria-live="polite"/);
  assert.match(header, /data-editor-swing/);
  assert.match(header, /Eighth swing/);
});

test("Editor route contains the Engine score surface and no obsolete below-Header UI", async () => {
  const [markup, host] = await Promise.all([
    Promise.resolve(createNotationWorkspaceMarkup()),
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8"),
  ]);
  for (const oldSurface of ["data-score-canvas", "data-score-viewport", "writer-workspace__body", "writer-inspector", "writer-sound-disclosure", "data-diagnostic-list"]) {
    assert.ok(!markup.includes(oldSurface), `Unexpected old visible surface: ${oldSurface}`);
  }
  assert.match(markup, /data-editor-score-surface/);
  assert.match(markup, /data-editor-score-pages/);
  assert.match(host, /const canonical = score;/);
  assert.match(host, /renderScore\(canonical/);
  assert.match(host, /sourceMap: rendered\.sourceMap/);
  assert.match(host, /layoutMode: view/);
  assert.match(host, /view === "continuous"/);
  assert.match(host, /onSwingChange/);
  assert.match(host, /swing === "hard"/);
  assert.match(host, /editor\.setNotation\(renderNotation\(\)\)/);
  assert.doesNotMatch(host, /engraveScore\(|renderScoreLayoutSvg\(/);
});

test("score pages are A4 sheets and each engine page gets its own sheet", async () => {
  const [css, host] = await Promise.all([
    readFile(new URL("notation-workspace.css", writerRoot), "utf8"),
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8"),
  ]);
  assert.match(css, /\.writer-editor-score-page \{[^}]*width:\s*min\(100%,\s*880px\)/);
  assert.match(css, /\.writer-editor-score-page \{[^}]*padding:\s*0;/);
  assert.match(css, /\.writer-editor-score-surface \{[^}]*padding:\s*22px 18px /);
  assert.match(host, /const A4_PAGE_WIDTH = 80;/);
  assert.match(host, /const A4_PAGE_HEIGHT = \(A4_PAGE_WIDTH \* 297\) \/ 210;/);
  assert.match(host, /renderScore\(canonical, \{[\s\S]*pageWidth: A4_PAGE_WIDTH, pageHeight: A4_PAGE_HEIGHT/);
  assert.match(host, /rendered\.layout\.pages\.map\(\(page\) => \(\{/);
  assert.match(host, /renderPageSvg\(rendered\.layout, page\.index/);
});

test("Bottom Bar is compact, fixed, and carries only Play, Pause and Stop", async () => {
  const [markup, css] = await Promise.all([
    Promise.resolve(createNotationWorkspaceMarkup()),
    readFile(new URL("notation-workspace.css", writerRoot), "utf8"),
  ]);
  const barStart = markup.indexOf('<footer class="writer-editor-bottom-bar"');
  const barEnd = markup.indexOf("</footer>", barStart) + "</footer>".length;
  assert.ok(barStart > markup.indexOf("data-editor-score-pages"), "Bottom Bar should follow the score surface");
  const bar = markup.slice(barStart, barEnd);
  assert.match(bar, /data-editor-bottom-bar/);
  assert.match(bar, /Notation Editor/);
  assert.deepEqual(
    [...bar.matchAll(/data-editor-transport="([^"]+)"/g)].map(([, id]) => id),
    ["play", "pause", "stop"],
  );
  assert.equal((bar.match(/<button\b/g) || []).length, 3);
  const rule = css.match(/\.writer-editor-bottom-bar\s*\{([^}]+)\}/)?.[1] || "";
  assert.match(rule, /position:\s*fixed/);
  assert.match(rule, /bottom:\s*0/);
  assert.match(rule, /height:\s*calc\(32px \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(rule, /z-index:\s*8/);
  assert.match(css, /padding:\s*22px 18px calc\(44px \+ env\(safe-area-inset-bottom\)\)/);
});

test("Header stays pinned under Main Header and follows shared theme variables", async () => {
  const css = await readFile(new URL("notation-workspace.css", writerRoot), "utf8");
  assert.match(css, /position:\s*fixed/);
  assert.match(css, /top:\s*var\(--header-height\)/);
  for (const token of ["--surface", "--surface-muted", "--ink", "--muted-ink", "--header-border", "--accent"]) {
    assert.ok(css.includes(`var(${token})`), `Expected shared theme token ${token}`);
  }
  assert.match(css, /overflow-x:\s*auto/);
  assert.doesNotMatch(css, /#(?:2d2d30|ebebeb|1e1e1e)/i, "Do not hard-code the old dark Header palette");
});

test("host routes notation actions through Writer history and persists local drafts", async () => {
  const source = await readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8");
  for (const contract of [
    "onEditorControl: (id) => handleEditorControl(id)",
    "onExport: (format) => exportScore(format)",
    "onBack: () => window.location.assign(\"notation-lab.html\")",
    'import { WriterHistory } from "./writer-history.js',
    "history = new WriterHistory(score)",
    "history.execute({",
    "applyCanonicalEditorCommand(score, command)",
    "applyCanonicalEditorTransaction(score, commands)",
    "const activeTarget = selectedEditorTarget()",
    "const measureId = selection.measureId || activeTarget?.measure.id",
    "const voiceId = selection.voiceId || activeTarget?.voice.id",
    'type: "insert-event"',
    'type: "replace-event"',
    'type: "add-measure"',
    'type: "add-voice"',
    'type: "set-beam-group',
    'type: "set-tie',
    'type: "set-slur',
    'type: "set-tuplet',
    'type: "set-articulation',
    "localStorage.setItem(DRAFT_KEY",
    'if (id === "transpose-down") return transposeScore(-1)',
    'if (id === "transpose-up") return transposeScore(1)',
    'if (id === "undo") return changeHistory("undo")',
    'if (id === "redo") return changeHistory("redo")',
    "canUndo: history?.canUndo === true",
    "canRedo: history?.canRedo === true",
    "undoLabel: history?.undoLabel",
    'changeHistory(event.shiftKey ? "redo" : "undo")',
    'notationEngine.applyCommand(document, { type: "transpose", semitones })',
    'from "./writer-output.js',
    "exportMusicXml(canonical)",
    "exportMidi(canonical)",
    "createExportPlan(pages",
    "buildPrintDocument(plan)",
  ]) assert.ok(source.includes(contract), `Missing host action contract: ${contract}`);
  assert.ok(source.includes("type: \"insert-event\""));
  assert.ok(source.includes("history.score"));
  assert.doesNotMatch(source, /createHistory\(/);
  assert.doesNotMatch(source, /\bundo,\s*\n/);
  assert.doesNotMatch(source, /notation-engine\.js/);
});

test("Notation Lab still hands off local files without uploading them", async () => {
  const [lab, host] = await Promise.all([
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-lab.js", import.meta.url)), "utf8"),
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8"),
  ]);
  for (const contract of ["indexedDB.open(handoffDbName, 1)", "put(file, 'pending-file')", "await saveLocalFileHandoff(file)", "window.location.assign('notation-editor.html')"]) {
    assert.ok(lab.includes(contract), `Missing local-file handoff contract: ${contract}`);
  }
  for (const contract of ['indexedDB.open(HANDOFF_DB_NAME, 1)', 'store.get("pending-file")', 'store.delete("pending-file")', "await openLocalFile(pendingFile)"]) {
    assert.ok(host.includes(contract), `Missing Editor file-consumption contract: ${contract}`);
  }
  assert.ok(!lab.includes("fetch(file"), "The selected file must not be uploaded");
});

test("Editor Open renders through the standalone Engine renderScore and source map", async () => {
  const [host, html, bundle] = await Promise.all([
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8"),
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.html", import.meta.url)), "utf8"),
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-engine-public.js", import.meta.url)), "utf8"),
  ]);
  assert.doesNotMatch(host, /writer-score-adapter\.js/);
  assert.match(host, /globalThis\.MSharingNotationEngine/);
  assert.match(host, /renderScore\(canonical/);
  assert.match(host, /sourceMap: rendered\.sourceMap/);
  assert.doesNotMatch(host, /renderScoreLayoutSvg|engraveScore\(/);
  assert.match(html, /notation-engine-public\.js/);
  assert.match(bundle, /MSharingNotationEngine/);
});

test("only the canonical browser Notation Engine remains active", async () => {
  const host = await readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8");
  assert.doesNotMatch(host, /notation-engine\.js/);
  await assert.rejects(access(new URL("notation-engine.js", webRoot)), /ENOENT/);
  assert.match(await readFile(new URL("notation-engine-public.js", webRoot), "utf8"), /MSharingNotationEngine/);
});

test("video-browser compatibility checks use canonical scores without the Writer adapter", async () => {
  const source = await readFile(fileURLToPath(new URL("../../../Web/test-create-video-browser.mjs", import.meta.url)), "utf8");
  assert.doesNotMatch(source, /writer-score-adapter\.js/);
  assert.match(source, /const canonical = read\.score/);
  assert.match(source, /structuredClone\(read\.score\)/);
  assert.match(source, /engine\.renderScore\(canonical/);
});

test("legacy Writer documents convert to canonical scores and render with source IDs", async () => {
  const score = notationEngine.createScore({ id: "adapter-score", title: "Adapter", partName: "Piano", meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" } });
  const measure = score.parts[0].staves[0].measures[0];
  const inserted = notationEngine.applyCommand(score, {
    type: "insert-event", partId: score.parts[0].id, staffId: score.parts[0].staves[0].id, measureId: measure.id, voiceId: measure.voices[0].id,
    event: notationEngine.makeNote({
      id: "source-note",
      position: notationEngine.fraction(0, 1),
      writtenDuration: notationEngine.makeWrittenDuration(4),
      pitch: notationEngine.makePitch("C", 0, 4),
    }),
  });
  assert.equal(inserted.applied, true);
  const canonical = inserted.score;
  const font = await readFile(new URL("../../../Notation/Notation Engine/third_party/bravura/Bravura.otf", import.meta.url));
  const glyphs = notationEngine.createGlyphLibrary(font);
  const rendered = notationEngine.renderScore(canonical, { glyphs });
  assert.equal(rendered.sourceMap.length, 1);
  assert.equal(rendered.sourceMap[0].sourceId, "source-note");
  assert.match(rendered.svg, /data-source-id="source-note"/);
});

test("Notation Lab advertises every format the Engine reader can open", async () => {
  const [html, lab, host] = await Promise.all([
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-lab.html", import.meta.url)), "utf8"),
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-lab.js", import.meta.url)), "utf8"),
    readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8"),
  ]);
  for (const extension of [".musicxml", ".xml", ".mxl", ".mscx", ".mscz", ".abc", ".mei", ".mid", ".midi"]) {
    assert.ok(html.includes(extension), `File picker should advertise ${extension}`);
  }
  assert.match(lab, /data-score-file-input|saveLocalFileHandoff/);
  assert.match(host, /converted to a notation preview/, "MIDI must be described as a generated notation preview");
});


test("notation toolbar controls name Bravura glyphs and the published glyph asset matches", async () => {
  const markup = createNotationWorkspaceMarkup();
  const expected = {
    "note-64th": "note64thUp", "note-32nd": "note32ndUp", "note-16th": "note16thUp", "note-eighth": "note8thUp",
    "note-quarter": "noteQuarterUp", "note-half": "noteHalfUp", "note-whole": "noteWhole", "note-dotted-quarter": "noteQuarterUp",
    rest: "restQuarter",
    "accidental-double-flat": "accidentalDoubleFlat", "accidental-flat": "accidentalFlat", "accidental-natural": "accidentalNatural",
    "accidental-sharp": "accidentalSharp", "accidental-double-sharp": "accidentalDoubleSharp",
    tie: "textTie", beam: "note8thUp", marcato: "articMarcatoAbove", accent: "articAccentAbove",
    tenuto: "articTenutoAbove", staccato: "articStaccatoAbove", "tuplet-3-2": "tuplet3", slur: "textTie",
    "voice-1": "note8thUp", "voice-2": "note8thUp",
  };
  for (const [id, glyph] of Object.entries(expected)) {
    const button = markup.match(new RegExp(`data-editor-control="${id}"[^>]*>`))?.[0] || "";
    assert.match(button, new RegExp(`data-glyph="${glyph}"`), `${id} should name Bravura glyph ${glyph}`);
  }
  const source = await readFile(new URL("notation-workspace.js", writerRoot), "utf8");
  for (const id of ["rest", "tie", "marcato", "accent", "tenuto", "staccato", "tuplet-3-2", "slur"]) {
    assert.doesNotMatch(source, new RegExp(`id: "${id}"[^\\n]*editorSvg`), `${id} must not use a hand-drawn glyph`);
  }
  const asset = await readFile(new URL("writer-notation-glyphs.js", webRoot), "utf8");
  for (const glyph of new Set(Object.values(expected))) {
    assert.match(asset, new RegExp(`"${glyph}":"<svg`), `Published glyph asset should contain ${glyph}`);
  }
});

test("Writer score surface exposes source-map selection to the host", async () => {
  const source = await readFile(new URL("notation-workspace.js", writerRoot), "utf8");
  for (const contract of ["onSourceSelect", "onScoreHit", "scorePointFromEvent", "getScreenCTM", "data-source-id", "scorePages.dataset.sourceMap = JSON.stringify(sourceMap)", "sourceMap = []"]) {
    assert.ok(source.includes(contract), `Missing source-map contract: ${contract}`);
  }
});

test("Editor uses the Engine hit-test and resolves chord-tone hits to the parent event", async () => {
  const host = await readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8");
  for (const contract of [
    "notationEngine.hitTest(currentLayout, { pageIndex, x, y })",
    "onScoreHit: (point) => handleScoreHit(point)",
    "function sourceMapEntryFor(sourceId)",
    "selectedSourceId = location?.event.id ?? sourceId",
    "candidate.tones.some((_, index) => `${candidate.id}-${index + 1}` === sourceId)",
    'hit.sourceId?.startsWith("measure-rest-")',
    "function selectChordSymbol(sourceId)",
    "findChordSymbolLocation(sourceId)",
    "buildCursorMap(canonical, rendered.layout, timeline",
    "cursorAtTime(map, Math.max(0, seconds))",
    "setPlaybackCursorAtTime",
  ]) assert.ok(host.includes(contract), `Missing hit-test contract: ${contract}`);

  const engine = notationEngine;
  const quarter = engine.makeWrittenDuration(4);
  const attributes = engine.makeAttributes({ clef: engine.makeClef("G", 2), key: engine.makeKey(0), time: engine.makeTime(4, 4) });
  const chord = engine.makeChord({
    id: "chord-hit", position: engine.fraction(0, 4), writtenDuration: quarter,
    pitches: [engine.makePitch("C", 0, 5), engine.makePitch("E", 0, 5)],
  });
  const measure = engine.makeMeasure({ id: "m1", number: "1", attributes, voices: [engine.makeVoice({ id: "v1", number: 1, events: [chord] })] });
  const score = engine.makeScore({
    id: "hit-score", instruments: [engine.makeInstrument({ id: "i1", name: "Piano" })],
    parts: [engine.makePart({ id: "p1", name: "Piano", instrumentId: "i1", staves: [engine.makeStaff({ id: "s1", number: 1, measures: [measure] })] })],
  });
  const layout = engine.layoutScore(score);
  const event = layout.events.find((candidate) => candidate.kind === "chord");
  const head = event?.noteheads[0];
  assert.ok(event && head, "the chord should lay out");
  const hit = engine.hitTest(layout, { x: head.x, y: head.y });
  assert.equal(hit?.sourceId, "chord-hit-1");
  assert.equal(hit?.sourceId?.startsWith(`${event.eventId}-`), true);
  const timeline = engine.buildPlaybackTimeline(score);
  const cursorMap = engine.buildCursorMap(score, layout, timeline, { partId: "p1", staffNumber: 1 });
  assert.ok(cursorMap.anchors.length >= 3, "the cursor map must carry measure and event anchors");
  const atStart = engine.cursorAtTime(cursorMap, 0);
  assert.equal(atStart?.pageIndex, 0);
  assert.equal(atStart?.measureNumber, "1");
  assert.equal(typeof atStart?.x, "number");
  assert.equal(typeof atStart?.staffTop, "number");
});


test("Editor chord mode merges notes into canonical ChordEvent tones", async () => {
  const host = await readFile(fileURLToPath(new URL("../../../Web/Web/notation-editor.js", import.meta.url)), "utf8");
  assert.match(host, /existing\?\.kind === "note" \|\| existing\?\.kind === "chord"/);
  assert.match(host, /tones: \[\.\.\.existing\.tones, tone\]/);
  assert.match(host, /type: "replace-event", eventId: existing\.id, event: chord/);
});


test("Writer toolbar uses the published glyph map, not the low-level font signature", async () => {
  const source = await readFile(new URL("notation-workspace.js", writerRoot), "utf8");
  assert.match(source, /globalThis\.WriterNotationGlyphs\?\.\[name\]/);
  assert.doesNotMatch(source, /MSharingNotationEngine\?\.glyphSvg/);
});

test("Writer round-trip keeps metadata, part groups, endings, chord symbols and reduced-note fields", () => {
  const engine = notationEngine;
  const quarter = engine.makeWrittenDuration(4);
  const attributes = engine.makeAttributes({ clef: engine.makeClef("G", 2), key: engine.makeKey(0), time: engine.makeTime(4, 4) });
  const note = engine.makeNote({
    id: "n1", position: engine.fraction(0, 4), writtenDuration: quarter, pitch: engine.makePitch("C", 0, 4),
    cue: true, noteSize: 0.8, grace: true, graceSlash: true, wavyLines: [{ type: "start", number: 1 }], string: 1, fret: 3,
    fingering: ["1", "3"], guitarTechniques: [{ kind: "bend", alter: 1 }, { kind: "hammer-on" }], accidentalDisplay: "cautionary",
    arpeggio: { direction: "down" }, tremolo: { marks: 3, type: "single" }, glissando: { type: "start", number: 1, lineType: "wavy", text: "gliss." },
    soundingPitch: engine.makePitch("D", 0, 4),
  });
  const chord = engine.makeChord({
    id: "c1", position: engine.fraction(1, 4), writtenDuration: quarter,
    pitches: [engine.makePitch("E", 0, 4), engine.makePitch("G", 0, 4)],
    toneStrings: [1, 2], toneFrets: [3, 5], toneTies: [{ start: true }, undefined], toneAccidentalDisplays: ["editorial", "parentheses"],
    soundingPitches: [engine.makePitch("F", 0, 4), engine.makePitch("A", 0, 4)],
    cue: true, noteSize: 0.9, grace: true, wavyLines: [{ type: "stop", number: 1 }], nonArpeggiate: { direction: "up" },
  });
  const measure = engine.makeMeasure({
    id: "m1", number: "1", attributes, layoutBreak: "page", multiMeasureRest: 4,
    spacing: { systemDistance: 10, staffDistances: { "1": 8 } },
    voices: [engine.makeVoice({ id: "v1", number: 1, events: [note, chord] })],
    barlines: [engine.makeBarline({ location: "right", repeat: { direction: "backward", times: 2 }, endings: [{ number: "1", type: "start" }, { number: "1", type: "stop" }] })],
    directions: [
      { id: "d1", position: engine.fraction(0, 4), kind: "hairpin", value: "crescendo", placement: "below" },
      { id: "d2", position: engine.fraction(0, 4), kind: "ottava", value: "8", octaveShift: { type: "up", size: 8, number: 1 } },
      { id: "d3", position: engine.fraction(0, 4), kind: "pedal", value: "start", pedal: { type: "start", number: 1, line: true } },
    ],
    chordSymbols: [{ id: "cs1", position: engine.fraction(0, 4), value: "Cm/G", placement: "below", frame: { strings: 6, frets: 4, notes: [{ string: 1, fret: 3 }] } }],
    figuredBass: [{ id: "fb1", position: engine.fraction(0, 4), value: "6 4", placement: "below" }],
    navigation: [{ kind: "segno", position: engine.fraction(0, 4) }],
  });
  const score = engine.makeScore({
    id: "roundtrip", title: "Title", subtitle: "Subtitle", composer: "Composer", lyricist: "Lyricist", copyright: "Copyright",
    layout: { systemDistance: 13, topSystemDistance: 20, staffDistances: { "1": 8 } },
    instruments: [engine.makeInstrument({ id: "i1", name: "Piano", midiProgram: 0, midiBank: 0, midiChannel: 0 })],
    parts: [engine.makePart({ id: "p1", name: "Piano", instrumentId: "i1", staves: [engine.makeStaff({ id: "s1", number: 1, measures: [measure] })] })],
    partGroups: [{ id: "g1", symbol: "bracket", barline: true, partIds: ["p1"] }],
  });
  const canonical = toCanonicalScore(toWriterDocument(score), engine);
  assert.equal(canonical.subtitle, "Subtitle");
  assert.equal(canonical.lyricist, "Lyricist");
  assert.equal(canonical.copyright, "Copyright");
  assert.deepEqual(canonical.partGroups, score.partGroups);
  const roundTripMeasure = canonical.parts[0].staves[0].measures[0];
  assert.equal(roundTripMeasure.barlines?.[0].endings?.length, 2);
  assert.equal(roundTripMeasure.directions?.[0].kind, "hairpin");
  assert.equal(roundTripMeasure.directions?.[0].placement, "below");
  assert.equal(roundTripMeasure.navigation?.[0].kind, "segno");
  assert.equal(roundTripMeasure.chordSymbols?.[0].value, "Cm/G");
  assert.equal(roundTripMeasure.chordSymbols?.[0].placement, "below");
  assert.deepEqual(roundTripMeasure.chordSymbols?.[0].frame, { strings: 6, frets: 4, notes: [{ string: 1, fret: 3 }] });
  assert.equal(roundTripMeasure.figuredBass?.[0].value, "6 4");
  assert.equal(roundTripMeasure.figuredBass?.[0].placement, "below");
  assert.deepEqual(roundTripMeasure.voices[0].events[1].nonArpeggiate, { direction: "up" });
  assert.equal(roundTripMeasure.directions?.find((direction) => direction.kind === "ottava")?.octaveShift?.type, "up");
  assert.equal(roundTripMeasure.directions?.find((direction) => direction.kind === "pedal")?.pedal?.type, "start");
  assert.equal(roundTripMeasure.layoutBreak, "page");
  assert.equal(roundTripMeasure.multiMeasureRest, 4);
  assert.deepEqual(canonical.layout, { systemDistance: 13, topSystemDistance: 20, staffDistances: { "1": 8 } });
  assert.deepEqual(roundTripMeasure.spacing, { systemDistance: 10, staffDistances: { "1": 8 } });
  assert.equal(canonical.instruments[0].midiProgram, 0);
  assert.equal(canonical.parts[0].instrumentId, "i1");
  assert.equal(roundTripMeasure.voices[0].events[0].cue, true);
  assert.equal(roundTripMeasure.voices[0].events[0].noteSize, 0.8);
  assert.equal(roundTripMeasure.voices[0].events[0].grace, true);
  assert.equal(roundTripMeasure.voices[0].events[0].graceSlash, true);
  assert.equal(roundTripMeasure.voices[0].events[0].string, 1);
  assert.equal(roundTripMeasure.voices[0].events[0].fret, 3);
  assert.deepEqual(roundTripMeasure.voices[0].events[0].fingering, ["1", "3"]);
  assert.deepEqual(roundTripMeasure.voices[0].events[0].guitarTechniques, [{ kind: "bend", alter: 1 }, { kind: "hammer-on" }]);
  assert.equal(roundTripMeasure.voices[0].events[0].accidentalDisplay, "cautionary");
  assert.deepEqual(roundTripMeasure.voices[0].events[1].tones.map((tone) => tone.accidentalDisplay), ["editorial", "parentheses"]);
  assert.equal(roundTripMeasure.voices[0].events[0].soundingPitch?.step, "D");
  assert.deepEqual(roundTripMeasure.voices[0].events[0].arpeggio, { direction: "down" });
  assert.deepEqual(roundTripMeasure.voices[0].events[0].tremolo, { marks: 3, type: "single" });
  assert.deepEqual(roundTripMeasure.voices[0].events[0].glissando, { type: "start", number: 1, lineType: "wavy", text: "gliss." });
  const roundTripChord = roundTripMeasure.voices[0].events[1];
  assert.equal(roundTripChord.noteSize, 0.9);
  assert.equal(roundTripChord.tones[0].string, 1);
  assert.equal(roundTripChord.tones[1].fret, 5);
  assert.equal(roundTripChord.tones[0].soundingPitch?.step, "F");
});

test("Writer transpose updates pitches and keys while preserving Writer-only part fields", () => {
  const measure = notationEngine.makeMeasure({
    id: "m1", number: "1", length: notationEngine.fraction(4, 4),
    attributes: notationEngine.makeAttributes({ clef: notationEngine.makeClef("G", 2), key: notationEngine.makeKey(0), time: notationEngine.makeTime(4, 4) }),
    voices: [notationEngine.makeVoice({ id: "v1", number: 1, events: [
      notationEngine.makeNote({ id: "n1", position: notationEngine.fraction(0, 4), writtenDuration: notationEngine.makeWrittenDuration(4), pitch: notationEngine.makePitch("C", 0, 4) }),
    ] })],
  });
  const score = notationEngine.makeScore({
    id: "transpose-score", title: "Transpose",
    instruments: [notationEngine.makeInstrument({ id: "i1", name: "Piano" })],
    parts: [notationEngine.makePart({ id: "p1", name: "Piano", instrumentId: "i1", staves: [notationEngine.makeStaff({ id: "s1", number: 1, measures: [measure] })] })],
  });
  const writer = toWriterDocument(score);
  writer.parts[0].instrument = { name: "Piano", family: "keyboard" };
  const result = transposeWriterDocument(writer, notationEngine, { semitones: 2 });
  const nextMeasure = result.document.parts[0].staves[0].measures[0];
  assert.equal(nextMeasure.voices[0].events[0].pitch.step, "D");
  assert.equal(nextMeasure.keySignature.fifths, 2);
  assert.deepEqual(result.document.parts[0].instrument, { name: "Piano", family: "keyboard" });
  assert.equal(writer.parts[0].staves[0].measures[0].voices[0].events[0].pitch.step, "C");
  assert.throws(() => transposeWriterDocument(writer, {}, { semitones: 2 }), /transposeScore/);
});

test("canonical reader output round-trips through the Writer document and keeps slurs", async () => {
  const xml = await readFile(new URL("../../../Notation/Notation Engine/test/fixtures/simple.musicxml", import.meta.url), "utf8");
  const read = notationEngine.readMusicFile(new TextEncoder().encode(xml), { filename: "simple.musicxml" });
  assert.equal(read.format, "musicxml");
  const writer = toWriterDocument(read.score);
  const canonical = toCanonicalScore(writer, notationEngine);
  const rendered = notationEngine.layoutScore(canonical);
  assert.ok(rendered.spans.some((span) => span.kind === "slur"));
  const tempo = rendered.symbols.find((symbol) => symbol.kind === "tempo");
  assert.equal(tempo?.text, "= 120");
  assert.equal(tempo?.glyphName, "metNoteQuarterUp");
  assert.ok(rendered.symbols.some((symbol) => symbol.kind === "title" && symbol.text === "Test & Tune"));
});

test("Stage 3 parity: direct canonical state matches the old Writer round-trip for score, SVG and playback", async () => {
  const xml = await readFile(new URL("../../../Notation/Notation Engine/test/fixtures/simple.musicxml", import.meta.url), "utf8");
  const direct = notationEngine.readMusicFile(new TextEncoder().encode(xml), { filename: "simple.musicxml" }).score;
  assert.ok(direct);
  const roundTrip = toCanonicalScore(toWriterDocument(direct), notationEngine);
  assert.deepEqual(roundTrip, direct);

  const glyphs = notationEngine.createGlyphLibrary(await readFile(new URL("../../../Notation/Notation Engine/third_party/bravura/Bravura.otf", import.meta.url)));
  assert.equal(notationEngine.renderSvg(roundTrip, { glyphs }), notationEngine.renderSvg(direct, { glyphs }));
  assert.deepEqual(notationEngine.buildPlaybackTimeline(roundTrip), notationEngine.buildPlaybackTimeline(direct));
});

test("editor transport preloads sound, keeps Play usable, and draws both cursors", async () => {
  const [editor, workspace] = await Promise.all([
    readFile(new URL("../../../Web/Web/notation-editor.js", import.meta.url), "utf8"),
    readFile(new URL("../../../Web/Web/writer-notation-workspace.js", import.meta.url), "utf8"),
  ]);
  assert.match(editor, /function scheduleSoundPreload\(\)/);
  assert.match(editor, /function ensureAudioContext\(\)/);
  assert.match(editor, /soundLoadPromise/);
  assert.match(editor, /function setEditCursor\(eventId\)/);
  assert.match(editor, /entry\.pageIndex/);
  assert.doesNotMatch(editor, /await soundContext\.resume\(\)/);
  assert.match(workspace, /aria-busy/);
  assert.doesNotMatch(workspace, /play\.disabled = state\.soundLoading === true/);
});
