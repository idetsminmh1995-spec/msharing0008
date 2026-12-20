import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  createGlyphLibrary, fraction, layoutScore, makeAttributes, makeClef, makeMeasure, makeNote, makePart,
  makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration, renderSvg,
} from "../dist/index.js";
import { GUITAR_GLYPH_HEIGHT, GUITAR_MARK_BASE, GUITAR_MARK_LANE_GAP, GUITAR_MARK_MAX_ABOVE, GUITAR_TEXT_SIZE } from "../dist/layout/guitar-marks.js";
import { guitarTechniqueScore } from "./fixtures/guitar-technique-score.mjs";

const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const EPSILON = 1e-6;
const quarter = makeWrittenDuration(4);

function anchorOf(event) {
  return event.tablature === true ? event.fretTexts?.[0] ?? event.noteheads[0] : event.noteheads[0] ?? event.fretTexts?.[0];
}

function textBox(mark) {
  const width = Math.max(0.8, mark.value.length * GUITAR_TEXT_SIZE * 0.62);
  return { left: mark.x, right: mark.x + width, top: mark.y - GUITAR_TEXT_SIZE, bottom: mark.y + GUITAR_TEXT_SIZE * 0.25 };
}

function scoreWithTechniques(techniques, display = "tab") {
  const events = techniques.map((technique, index) => makeNote({
    id: `n${index}`, position: fraction(index, 4), writtenDuration: quarter,
    pitch: makePitch("E", 0, 4), string: 1, fret: index, guitarTechniques: [technique],
  }));
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(techniques.length, 4),
    attributes: makeAttributes({ clef: makeClef("TAB"), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events })],
  });
  return makeScore({ id: "marks", parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, lines: 6, display, measures: [measure] })] })] });
}

test("guitar marks sit in one fixed lane grid above the staff", () => {
  const layout = layoutScore(guitarTechniqueScore());
  const staff = layout.staves[0];
  const marks = layout.marks.filter((mark) => mark.kind === "technique" || mark.kind === "fingering");
  assert.ok(marks.length >= 10, `expected the fixture marks, got ${marks.length}`);
  for (const mark of marks) {
    assert.notEqual(mark.lane, undefined, `${mark.kind} ${mark.value} has no lane`);
    if (mark.shape === "bend" || mark.shape === "whammy") continue;
    const expected = staff.y - (GUITAR_MARK_BASE + mark.lane * GUITAR_MARK_LANE_GAP) * staff.lineSpacing;
    assert.ok(Math.abs(mark.y - expected) <= EPSILON, `${mark.kind} ${mark.value} is at ${mark.y}, lane ${mark.lane} expects ${expected}`);
    assert.ok(staff.y - mark.y <= GUITAR_MARK_MAX_ABOVE + EPSILON, `${mark.kind} ${mark.value} floats ${staff.y - mark.y} above the staff`);
  }
});

test("guitar text marks use one size and glyph marks use Bravura's own bbox, centred on the note", () => {
  const layout = layoutScore(guitarTechniqueScore());
  const events = new Map(layout.events.map((event) => [event.eventId, event]));
  const textMarks = layout.marks.filter((mark) => mark.kind === "technique" && mark.glyphName === undefined && mark.shape === undefined);
  assert.ok(textMarks.length >= 5, `expected text techniques, got ${textMarks.length}`);
  for (const mark of textMarks) {
    const event = events.get(mark.sourceId);
    const anchor = anchorOf(event);
    const box = textBox(mark);
    assert.ok(Math.abs((box.left + box.right) / 2 - anchor.x) <= 0.01, `${mark.value} is not centred on its note`);
  }
  const glyphMarks = layout.marks.filter((mark) => mark.glyphName !== undefined);
  assert.ok(glyphMarks.length >= 2, "expected the vibrato and tap glyphs");
  for (const mark of glyphMarks) {
    const bbox = bravura.glyphBBoxes[mark.glyphName];
    const event = events.get(mark.sourceId);
    const anchor = anchorOf(event);
    const scale = mark.glyphScale ?? 1;
    const expectedScale = GUITAR_GLYPH_HEIGHT / (bbox.bBoxNE[1] - bbox.bBoxSW[1]);
    assert.ok(Math.abs(scale - expectedScale) <= 1e-6, `${mark.glyphName} scale ${scale} is not ${expectedScale}`);
    assert.ok(Math.abs((bbox.bBoxNE[1] - bbox.bBoxSW[1]) * scale - GUITAR_GLYPH_HEIGHT) <= 1e-6, `${mark.glyphName} is not ${GUITAR_GLYPH_HEIGHT} high`);
    const center = mark.x + ((bbox.bBoxNE[0] + bbox.bBoxSW[0]) / 2) * scale;
    assert.ok(Math.abs(center - anchor.x) <= 0.01, `${mark.glyphName} is not centred on its note`);
  }
  const svg = renderSvg(guitarTechniqueScore(), { glyphs });
  for (const value of ["Rasg.", "P.M.", "let ring", "natural", "∨", "∧"]) {
    assert.match(svg, new RegExp(`<text data-mark-kind="technique"[^>]*font-size="${GUITAR_TEXT_SIZE}"[^>]*>${value.replace(/[.*+?^${}()|[\\]\\\\]/g, "\\\\$&")}</text>`), `${value} does not use the shared text size`);
  }
});

test("a bend starts on its note, ends at a scaled arrow and keeps its label beside the arrow", () => {
  const cases = [
    [{ kind: "bend", alter: 2, bendType: "bend" }, "full", 2],
    [{ kind: "bend", alter: 1, bendType: "bend" }, "1/2", 1],
    [{ kind: "bend", alter: 2, bendType: "pre-bend" }, "full", 2],
    [{ kind: "bend", alter: 2, bendType: "pre-bend-release" }, "full", 2],
  ];
  for (const [technique, label, semitones] of cases) {
    const layout = layoutScore(scoreWithTechniques([technique]));
    const event = layout.events[0];
    const anchor = anchorOf(event);
    const mark = layout.marks.find((candidate) => candidate.shape === "bend");
    assert.ok(mark !== undefined, `no bend mark for ${technique.bendType}`);
    assert.ok(Math.abs(mark.x - anchor.x) <= 0.1, `${technique.bendType} starts ${mark.x - anchor.x} from its note x`);
    assert.ok(Math.abs(mark.y - anchor.y) <= 0.1, `${technique.bendType} starts ${mark.y - anchor.y} from its note y`);
    assert.equal(mark.value, label);
    assert.ok(Math.abs((mark.y - mark.y2) - semitones) <= 0.05, `${technique.bendType} height ${mark.y - mark.y2} does not scale to ${semitones}`);
    assert.ok(mark.labelX !== undefined && Math.abs((mark.labelX + Math.max(0.8, mark.value.length * GUITAR_TEXT_SIZE * 0.62)) - mark.x2) <= 1.0, "bend label is not beside the arrowhead");
    assert.ok(Math.abs(mark.labelY - mark.y2) <= 1.0, "bend label is separated from the arrowhead");
    assert.equal(mark.bendType, technique.bendType);
  }
});

test("hammer-on and slide spans use the two note anchors", () => {
  const events = [
    makeNote({ id: "h1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4), string: 1, fret: 0, guitarTechniques: [{ kind: "hammer-on", type: "start", number: 1 }] }),
    makeNote({ id: "h2", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("G", 0, 4), string: 1, fret: 3, guitarTechniques: [{ kind: "hammer-on", type: "stop", number: 1 }] }),
    makeNote({ id: "s1", position: fraction(2, 4), writtenDuration: quarter, pitch: makePitch("A", 0, 4), string: 1, fret: 5, guitarTechniques: [{ kind: "slide", type: "start", number: 2, text: "sl." }] }),
    makeNote({ id: "s2", position: fraction(3, 4), writtenDuration: quarter, pitch: makePitch("B", 0, 4), string: 1, fret: 7, guitarTechniques: [{ kind: "slide", type: "stop", number: 2 }] }),
  ];
  const measure = makeMeasure({ id: "m1", number: "1", length: fraction(4, 4), attributes: makeAttributes({ clef: makeClef("TAB"), time: makeTime(4, 4) }), voices: [makeVoice({ id: "v1", number: 1, events })] });
  const score = makeScore({ id: "spans", parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, lines: 6, display: "tab", measures: [measure] })] })] });
  const layout = layoutScore(score);
  const byId = new Map(layout.events.map((event) => [event.eventId, event]));
  for (const [kind, startId, stopId] of [["hammer-on", "h1", "h2"], ["slide", "s1", "s2"]]) {
    const span = layout.spans.find((candidate) => candidate.kind === kind);
    assert.ok(span !== undefined, `no ${kind} span`);
    const start = anchorOf(byId.get(startId));
    const stop = anchorOf(byId.get(stopId));
    assert.ok(Math.abs(span.x1 - start.x) <= EPSILON && Math.abs(span.y1 - start.y) <= EPSILON, `${kind} does not start on its note anchor`);
    assert.ok(Math.abs(span.x2 - stop.x) <= EPSILON && Math.abs(span.y2 - stop.y) <= EPSILON, `${kind} does not end on its target anchor`);
  }
});

test("a full lane stack reports an overflow diagnostic instead of floating silently", () => {
  const techniques = ["vibrato", "tap", "pick-up", "pick-down", "harmonic", "rasgueado", "let-ring"].map((kind) => ({ kind }));
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4),
    attributes: makeAttributes({ clef: makeClef("TAB"), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4), string: 1, fret: 0, guitarTechniques: techniques })] })],
  });
  const score = makeScore({ id: "overflow", parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, lines: 6, display: "tab", measures: [measure] })] })] });
  const layout = layoutScore(score);
  assert.ok(layout.diagnostics.some((diagnostic) => diagnostic.code === "GUITAR_MARK_LANE_OVERFLOW"), "no lane overflow diagnostic");
});
