import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  createGlyphLibrary, fraction, layoutScore, makeAttributes, makeClef, makeMeasure, makeNote, makePart,
  makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration, renderSvg,
} from "../dist/index.js";

const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const EPSILON = 1e-6;
const TAB_CLEF_MARGIN = 0.1;

function visualBox(symbol) {
  const b = bravura.glyphBBoxes[symbol.glyphName];
  const scale = symbol.scale ?? 1;
  return { left: symbol.x + b.bBoxSW[0] * scale, right: symbol.x + b.bBoxNE[0] * scale, top: symbol.y - b.bBoxNE[1] * scale, bottom: symbol.y - b.bBoxSW[1] * scale };
}

function tabScore(lines, events = [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("C", 0, 4), string: 1, fret: 0 })], display = "tab") {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4),
    attributes: makeAttributes({ clef: makeClef("TAB"), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events })],
  });
  return makeScore({ id: "tab-geometry", parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, lines, display, measures: [measure] })] })] });
}

function staffBounds(layout) {
  const staff = layout.staves[0];
  return { top: staff.y, bottom: staff.y + (staff.lines - 1) * staff.lineSpacing, lineSpacing: staff.lineSpacing, height: (staff.lines - 1) * staff.lineSpacing };
}

for (const lines of [4, 5, 6, 7]) {
  test(`TAB ${lines}-string time signature digits span the staff, centre and clear the clef`, () => {
    const layout = layoutScore(tabScore(lines));
    const staff = staffBounds(layout);
    const clef = layout.symbols.find((symbol) => symbol.kind === "clef");
    const times = layout.symbols.filter((symbol) => symbol.kind === "time");
    assert.ok(clef !== undefined, "no TAB clef");
    assert.equal(times.length, 2, "4/4 must have two digits");
    const clefBox = visualBox(clef);
    const boxes = times.map(visualBox).sort((a, b) => a.top - b.top);
    const expectedHeight = (staff.height - 0.15 * staff.lineSpacing) / 2;
    for (const box of boxes) {
      assert.ok(Math.abs((box.bottom - box.top) - expectedHeight) <= 0.05 * staff.lineSpacing, `digit height ${box.bottom - box.top} is not ${expectedHeight}`);
      assert.ok(box.right - box.left > 0, "digit has no width");
      assert.ok(box.left >= clefBox.right + staff.lineSpacing - EPSILON, `digit starts ${box.left - clefBox.right} from the clef, expected >= ${staff.lineSpacing}`);
    }
    const gap = boxes[1].top - boxes[0].bottom;
    assert.ok(gap >= 0.15 * staff.lineSpacing - EPSILON, `digit rows overlap or touch: gap ${gap}`);
    const center = staff.top + staff.height / 2;
    assert.ok(Math.abs((boxes[0].top + boxes[1].bottom) / 2 - center) <= EPSILON, "digit pair is not centred on the staff");
    assert.ok(Math.abs(boxes[0].top - staff.top) <= 0.05 * staff.lineSpacing);
    assert.ok(Math.abs(boxes[1].bottom - staff.bottom) <= 0.05 * staff.lineSpacing);
  });

  test(`TAB ${lines}-string clef is sized from the staff height and stays within a ${TAB_CLEF_MARGIN}-space margin`, () => {
    const layout = layoutScore(tabScore(lines));
    const staff = staffBounds(layout);
    const clef = layout.symbols.find((symbol) => symbol.kind === "clef");
    assert.ok(clef !== undefined);
    const box = visualBox(clef);
    assert.ok(box.top >= staff.top - TAB_CLEF_MARGIN, `clef top ${box.top} is above ${staff.top}`);
    assert.ok(box.bottom <= staff.bottom + TAB_CLEF_MARGIN, `clef bottom ${box.bottom} is below ${staff.bottom}`);
    assert.ok(box.bottom - box.top <= staff.height + 2 * TAB_CLEF_MARGIN, `clef height ${box.bottom - box.top} exceeds staff ${staff.height}`);
  });
}

const durationEvents = [
  makeNote({ id: "q", position: fraction(0, 16), writtenDuration: makeWrittenDuration(4), pitch: makePitch("C", 0, 4), string: 1, fret: 0 }),
  makeNote({ id: "e", position: fraction(4, 16), writtenDuration: makeWrittenDuration(8), pitch: makePitch("D", 0, 4), string: 1, fret: 2 }),
  makeNote({ id: "s", position: fraction(6, 16), writtenDuration: makeWrittenDuration(16), pitch: makePitch("E", 0, 4), string: 1, fret: 3 }),
  makeNote({ id: "d", position: fraction(7, 16), writtenDuration: makeWrittenDuration(8, { dots: 1 }), pitch: makePitch("F", 0, 4), string: 1, fret: 5 }),
  makeNote({ id: "tie", position: fraction(12, 16), writtenDuration: makeWrittenDuration(8), pitch: makePitch("C", 0, 5), string: 1, fret: 10, tie: { stop: true } }),
  { id: "r", kind: "rest", position: fraction(14, 16), writtenDuration: makeWrittenDuration(8) },
];

test("TAB rhythm stems, flags, dots, ties and rests follow the staff, not the note", () => {
  const layout = layoutScore(tabScore(6, durationEvents));
  const staff = staffBounds(layout);
  const system = layout.systems[0];
  for (const event of layout.events) {
    if (event.restGlyph !== undefined) {
      assert.equal(event.stem, undefined, "a rest must not carry a stem");
      continue;
    }
    assert.ok(event.stem !== undefined, `${event.eventId} has no stem`);
    const length = event.stem.y2 - event.stem.y1;
    assert.ok(length >= 3 - EPSILON && length <= 3.5 + EPSILON, `${event.eventId} stem length ${length}`);
    assert.ok(Math.abs(event.stem.y1 - staff.bottom) <= EPSILON, `${event.eventId} stem does not start at the staff bottom`);
    assert.ok(event.fretTexts.every((fret) => Math.abs(fret.x - event.stem.x) <= EPSILON), `${event.eventId} stem is not tied to its fret text`);
    assert.ok(event.stem.y2 <= system.y + system.height + EPSILON, `${event.eventId} stem ${event.stem.y2} leaves its system ${system.y + system.height}`);
  }
  const byId = new Map(layout.events.map((event) => [event.eventId, event]));
  assert.equal(byId.get("e").flags[0]?.glyphName, "flag8thDown");
  assert.equal(byId.get("s").flags[0]?.glyphName, "flag16thDown");
  assert.equal(byId.get("d").flags[0]?.glyphName, "flag8thDown");
  const dotted = byId.get("d").dots;
  assert.equal(dotted.length, 1, "dotted TAB note has no dot");
  assert.ok(dotted[0].y >= staff.top - EPSILON && dotted[0].y <= staff.bottom + EPSILON, `TAB dot ${dotted[0].y} is outside the staff`);
  assert.ok(dotted[0].x > byId.get("d").fretTexts[0].x, "TAB dot is not after the fret text");
  assert.equal(byId.get("tie").fretTexts[0].tied, true, "tied TAB note lost its tie marker");
});

test("combined standard + TAB share barline, measure number and note x positions", () => {
  const events = [
    makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("E", 0, 4), string: 1, fret: 0 }),
    makeNote({ id: "n2", position: fraction(1, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("G", 0, 4), string: 2, fret: 3 }),
    makeNote({ id: "n3", position: fraction(2, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("B", 0, 4), string: 3, fret: 4 }),
    makeNote({ id: "n4", position: fraction(3, 4), writtenDuration: makeWrittenDuration(4), pitch: makePitch("D", 0, 5), string: 4, fret: 5 }),
  ];
  const base = tabScore(6, events, "both");
  const second = makeMeasure({ id: "m2", number: "2", attributes: makeAttributes({ clef: makeClef("TAB"), time: makeTime(4, 4) }), voices: [makeVoice({ id: "v2", number: 1, events: [] })] });
  const layout = layoutScore({ ...base, parts: [{ ...base.parts[0], staves: [{ ...base.parts[0].staves[0], measures: [...base.parts[0].staves[0].measures, second] }] }] }, { maxMeasuresPerSystem: 1 });
  for (const event of layout.events) {
    if (event.restGlyph !== undefined) continue;
    assert.ok(event.noteheads.length > 0 && event.fretTexts.length > 0, `${event.eventId} is missing one of the two staves`);
    assert.ok(event.fretTexts.every((fret) => Math.abs(fret.x - event.noteheads[0].x) <= EPSILON), `${event.eventId} standard and TAB x positions differ`);
  }
  const measure = layout.measures[1] ?? layout.measures[0];
  assert.ok(measure !== undefined);
  const numbers = layout.symbols.filter((symbol) => symbol.kind === "measureNumber");
  assert.ok(numbers.length > 0, "measure number is missing");
  for (const number of numbers) assert.ok(Math.abs(number.x - measure.x) <= EPSILON, "measure number does not start at the measure edge");
  const svg = renderSvg(tabScore(6, events, "both"), { glyphs });
  const barlines = [...svg.matchAll(/data-system-edge-barline="start" x1="([^"]+)" y1="([^"]+)" x2="[^"]+" y2="([^"]+)"/g)];
  assert.ok(barlines.length > 0, "combined display has no system barline");
  const [x1, y1, y2] = barlines[0].slice(1).map(Number);
  assert.ok(Math.abs(x1 - measure.x) <= EPSILON, "barline does not start at the measure x");
  assert.ok(y1 <= layout.staves[0].y + EPSILON, "barline starts below the standard staff");
  assert.ok(y2 >= Math.max(...layout.events.flatMap((event) => (event.fretTexts ?? []).map((fret) => fret.y))) + 0.5, "barline does not reach the TAB band");
});

test("a beamed TAB tuplet keeps its bracket and number", () => {
  const triplet = (id, position, step, fret) => makeNote({
    id, position: fraction(position, 12), writtenDuration: makeWrittenDuration(8, { tuplet: { actual: 3, normal: 2 } }),
    pitch: makePitch(step, 0, 4), string: 1, fret,
  });
  const layout = layoutScore(tabScore(6, [triplet("t1", 0, "G", 7), triplet("t2", 1, "A", 8), triplet("t3", 2, "B", 9)]));
  assert.equal(layout.tuplets.length, 1, "tuplet bracket is missing");
  assert.equal(layout.tuplets[0].actual, 3);
  assert.ok(layout.tuplets[0].x2 > layout.tuplets[0].x1, "tuplet bracket has no width");
});
