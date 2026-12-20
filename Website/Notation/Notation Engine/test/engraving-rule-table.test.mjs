import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  createGlyphLibrary, fraction, layoutScore, makeAttributes, makeChord, makeClef, makeInstrument,
  makeKey, makeMeasure, makeNote, makePart, makePitch, makeRest, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration, renderScore,
} from "../dist/index.js";

const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const engraving = bravura.engravingDefaults;
const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const pitch = (step, alter = 0, octave = 4) => makePitch(step, alter, octave);
const duration = (base, dots = 0) => makeWrittenDuration(base, dots === 0 ? {} : { dots });
const at = (numerator, denominator = 4) => fraction(numerator, denominator);
const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });

function score(events) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4), attributes,
    voices: [makeVoice({ id: "v1", number: 1, events })],
  });
  const second = makeMeasure({
    id: "m2", number: "2", length: fraction(4, 4), attributes,
    voices: [makeVoice({ id: "v2", number: 1, events: [makeRest({ id: "r1", position: at(0), writtenDuration: duration(4) })] })],
  });
  const staff = makeStaff({ id: "staff-1", number: 1, measures: [measure, second] });
  const part = makePart({ id: "part-1", name: "Piano", instrumentId: "instrument-1", staves: [staff] });
  return makeScore({ id: "score-1", title: "Rule table", instruments: [makeInstrument({ id: "instrument-1", name: "Piano" })], parts: [part] });
}

function inkBox(glyphName, x, y, scale = 1) {
  const box = bravura.glyphBBoxes[glyphName];
  return { left: x + box.bBoxSW[0] * scale, right: x + box.bBoxNE[0] * scale, top: y - box.bBoxNE[1] * scale, bottom: y - box.bBoxSW[1] * scale };
}

test("staff and ledger strokes follow Bravura engravingDefaults", () => {
  const svg = renderScore(score([makeNote({ id: "n1", position: at(0), writtenDuration: duration(4), pitch: pitch("C", 0, 6) })]), { glyphs }).svg;
  assert.ok(svg.includes(`stroke-width="${engraving.staffLineThickness}"`), "staff lines");
  assert.ok(svg.includes(`stroke-width="${engraving.legerLineThickness}"`), "ledger lines");
});

test("the first accidental keeps at least 0.5 staff spaces from a time signature", () => {
  const layout = layoutScore(score([makeNote({ id: "n1", position: at(0), writtenDuration: duration(4), pitch: pitch("C", 1) })]));
  const event = layout.events[0];
  const accidental = event.accidentals[0];
  const time = layout.symbols.find((symbol) => symbol.kind === "time");
  const accidentalBox = inkBox(accidental.glyphName, accidental.x, accidental.y);
  const timeBox = inkBox(time.glyphName, time.x, time.y, time.scale ?? 1);
  assert.ok(accidentalBox.left - timeBox.right >= 0.5 - 1e-6, `gap ${accidentalBox.left - timeBox.right}`);
});

test("accidentals whose ink would overlap use different columns", () => {
  const layout = layoutScore(score([makeChord({ id: "c1", position: at(0), writtenDuration: duration(4), pitches: [pitch("C", 1), pitch("D", 1)] })]));
  const accidentals = layout.events[0].accidentals;
  assert.equal(accidentals.length, 2);
  assert.ok(Math.abs(accidentals[0].x - accidentals[1].x) >= 0.9, "the second accidental must move to its own column");
});

test("a measure number sits above the clef, not on it", () => {
  const layout = layoutScore(score([makeNote({ id: "n1", position: at(0), writtenDuration: duration(4), pitch: pitch("C") })]), { maxMeasuresPerSystem: 1 });
  const number = layout.symbols.find((symbol) => symbol.kind === "measureNumber");
  const clef = layout.symbols.find((symbol) => symbol.kind === "clef" && symbol.measureIndex === number.measureIndex && symbol.pageIndex === number.pageIndex && symbol.partId === number.partId && symbol.staffNumber === number.staffNumber);
  const clefBox = inkBox(clef.glyphName, clef.x, clef.y);
  assert.ok(number.y + 0.275 < clefBox.top, `measure number ${number.y} is not above clef top ${clefBox.top}`);
});

test("a beam slope never exceeds one third of its run", () => {
  const layout = layoutScore(score([
    makeNote({ id: "n1", position: at(0), writtenDuration: duration(8), pitch: pitch("C") }),
    makeNote({ id: "n2", position: at(1, 8), writtenDuration: duration(8), pitch: pitch("E") }),
    makeNote({ id: "n3", position: at(2, 8), writtenDuration: duration(8), pitch: pitch("G") }),
    makeNote({ id: "n4", position: at(3, 8), writtenDuration: duration(8), pitch: pitch("C", 0, 5) }),
  ]));
  for (const beam of layout.beams) assert.ok(Math.abs(beam.y2 - beam.y1) <= Math.abs(beam.x2 - beam.x1) / 3 + 1e-6, "beam slope");
});
