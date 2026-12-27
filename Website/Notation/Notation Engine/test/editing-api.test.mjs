import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import * as engineApi from "../dist/index.js";
import {
  chordFrameFromFrets, createGlyphLibrary, fraction, hitTest, hitTestChordSymbol, hitTestEvent, hitTestMeasure, layoutScore,
  makeAttributes, makeChord, makeClef, makeInstrument, makeKey, makeMeasure, makeNote, makePart,
  addTimingPositions, applyCommand, applyTransaction, createScore, duration, effectiveTimingDuration, makePitch, makeScore, makeStaff,
  makeTime, makeVoice, makeWrittenDuration, renderSvg, timingPosition, transposeScore, validateScore,
} from "../dist/index.js";

const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const p = (step, alter = 0, octave = 4) => makePitch(step, alter, octave);
const d = (base) => makeWrittenDuration(base);
const at = (numerator, denominator = 4) => fraction(numerator, denominator);

function oneNoteScore(extra = {}) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4),
    attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: at(0), writtenDuration: d(4), pitch: p("C"), ...extra }),
      makeNote({ id: "n2", position: at(1), writtenDuration: d(4), pitch: p("E") }),
      makeNote({ id: "n3", position: at(2), writtenDuration: d(4), pitch: p("G") }),
      makeNote({ id: "n4", position: at(3), writtenDuration: d(4), pitch: p("C", 0, 5) }),
    ] })],
    chordSymbols: [{ id: "h1", position: at(0), value: "Cmaj7/E" }],
  });
  const part = makePart({ id: "part-1", name: "Piano", instrumentId: "instrument-1", staves: [makeStaff({ id: "staff-1", number: 1, measures: [measure] })] });
  return makeScore({ id: "score-1", instruments: [makeInstrument({ id: "instrument-1", name: "Piano" })], parts: [part] });
}

test("transposeScore transposes written and sounding pitch, key and chord symbol", () => {
  const score = oneNoteScore();
  const result = transposeScore(score, { semitones: 2, diatonicSteps: 1 });
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events[0].kind, "note");
  assert.deepEqual([events[0].pitch.step, events[0].pitch.alter, events[0].pitch.octave], ["D", 0, 4]);
  assert.deepEqual([events[0].soundingPitch.step, events[0].soundingPitch.alter], ["D", 0]);
  assert.equal(result.score.parts[0].staves[0].measures[0].attributes.key.fifths, 2);
  assert.equal(result.score.parts[0].staves[0].measures[0].chordSymbols[0].value, "Dmaj7/F#");
  assert.equal(score.parts[0].staves[0].measures[0].voices[0].events[0].pitch.step, "C");
});

test("transposeScore supports flat spelling and negative intervals", () => {
  const flat = transposeScore(oneNoteScore(), { semitones: 1, spelling: "flat" });
  const note = flat.score.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual([note.pitch.step, note.pitch.alter], ["D", -1]);
  assert.equal(flat.score.parts[0].staves[0].measures[0].attributes.key.fifths, -5);
  assert.equal(flat.score.parts[0].staves[0].measures[0].chordSymbols[0].value, "Dbmaj7/F");
});

test("transposeScore can skip percussion and unselected parts", () => {
  const score = oneNoteScore();
  const percussion = makePart({ id: "part-2", name: "Drums", instrumentId: "instrument-2", staves: [makeStaff({ id: "staff-2", number: 1, measures: [{
    id: "m2", number: "1", length: fraction(4, 4),
    voices: [makeVoice({ id: "v2", number: 1, events: [makeNote({ id: "d1", position: at(0), writtenDuration: d(4), pitch: p("C", 0, 3) })] })],
  }] })] });
  const withDrums = {
    ...score,
    instruments: [...score.instruments, makeInstrument({ id: "instrument-2", name: "Drums", percussion: true })],
    parts: [...score.parts, percussion],
  };
  const result = transposeScore(withDrums, { semitones: 2, partIds: ["part-1"] });
  assert.equal(result.score.parts[0].staves[0].measures[0].voices[0].events[0].pitch.step, "D");
  assert.equal(result.score.parts[1].staves[0].measures[0].voices[0].events[0].pitch.step, "C");
});

test("transposeScore reports a chord symbol it cannot parse", () => {
  const score = oneNoteScore();
  const measure = score.parts[0].staves[0].measures[0];
  const custom = { ...score, parts: [{ ...score.parts[0], staves: [{ ...score.parts[0].staves[0], measures: [{ ...measure, chordSymbols: [{ id: "h1", position: at(0), value: "N.C." }] }] }] }] };
  const result = transposeScore(custom, { semitones: 2 });
  assert.equal(result.diagnostics.some((diagnostic) => diagnostic.code === "TRANSPOSE_CHORD_SYMBOL_SKIPPED"), true);
});

test("hitTest finds a notehead, its stem and a bare measure", () => {
  const score = oneNoteScore();
  const layout = layoutScore(score, { pageWidth: 80, pageHeight: 110 });
  const event = layout.events[0];
  const atHead = hitTestEvent(layout, { x: event.x, y: event.y });
  assert.equal(atHead?.kind, "note");
  assert.equal(atHead?.eventId, event.eventId);
  assert.equal(atHead?.sourceId, event.sourceId);
  const stem = event.stem;
  const atStem = stem === undefined ? undefined : hitTestEvent(layout, { x: stem.x, y: (stem.y1 + stem.y2) / 2 });
  assert.equal(atStem?.eventId, event.eventId);
  const measureBounds = layout.measures[0];
  const measure = hitTestMeasure(layout, { x: measureBounds.x + measureBounds.width / 2, y: measureBounds.y + measureBounds.height / 2 });
  assert.equal(measure?.kind, "measure");
  assert.equal(measure?.measureId, "m1");
  assert.equal(hitTest(layout, { x: -100, y: -100 }), undefined);
});

test("hitTest uses the requested page and a tolerance", () => {
  const score = oneNoteScore();
  const layout = layoutScore(score, { pageWidth: 80, pageHeight: 110 });
  const event = layout.events[0];
  assert.equal(hitTestEvent(layout, { x: event.x, y: event.y, pageIndex: 1 }), undefined);
  const near = hitTestEvent(layout, { x: event.x + 2.4, y: event.y }, { tolerance: 3 });
  assert.equal(near?.eventId, event.eventId);
});

test("chordFrameFromFrets builds a diagram and handles muted/open strings", () => {
  const frame = chordFrameFromFrets([null, 0, 2, 2, 1, 0]);
  assert.deepEqual(frame, {
    strings: 6, frets: 4, firstFret: 1,
    notes: [{ string: 1, fret: null }, { string: 2, fret: 0 }, { string: 3, fret: 2 }, { string: 4, fret: 2 }, { string: 5, fret: 1 }, { string: 6, fret: 0 }],
  });
  const high = chordFrameFromFrets([8, 10, 10, 9, 8, 8]);
  assert.equal(high?.firstFret, 8);
  assert.equal(high?.frets, 4);
  assert.deepEqual(chordFrameFromFrets([null, null])?.notes, [{ string: 1, fret: null }, { string: 2, fret: null }]);
  const fingered = chordFrameFromFrets([null, 1, 2, 2, 0, null], { fingerings: [undefined, "1", "2", "3", undefined] });
  assert.equal(fingered?.notes[1].fingering, "1");
});

test("hitTest returns a chord symbol and its diagram with the measure", () => {
  const score = oneNoteScore();
  const measure = score.parts[0].staves[0].measures[0];
  const frame = chordFrameFromFrets([null, 0, 2, 2, 1, 0]);
  const withFrame = {
    ...score,
    parts: [{ ...score.parts[0], staves: [{ ...score.parts[0].staves[0], measures: [{
      ...measure,
      chordSymbols: [{ ...measure.chordSymbols[0], frame, placement: "above" }],
    }] }] }],
  };
  const layout = layoutScore(withFrame, { pageWidth: 80, pageHeight: 110 });
  const symbol = layout.chordSymbols[0];
  assert.ok(symbol);
  const atText = hitTestChordSymbol(layout, { x: symbol.x, y: symbol.y });
  assert.equal(atText?.kind, "chord-symbol");
  assert.equal(atText?.sourceId, "h1");
  assert.equal(atText?.measureId, "m1");
  assert.equal(atText?.chordSymbol?.frame?.strings, 6);
  assert.equal(hitTestEvent(layout, { x: symbol.x, y: symbol.y }), undefined);
  const atFrame = hitTest(layout, { x: (symbol.frameX ?? symbol.x + 4) + 1, y: symbol.y - 3 });
  assert.equal(atFrame?.kind, "chord-symbol");
  assert.equal(atFrame?.sourceId, "h1");
});


test("editor history and PDF/PNG writers are not Notation APIs", () => {
  for (const name of ["ScoreHistory", "transposeCommand", "exportPdf", "exportPng", "writePdf", "writePng"]) {
    assert.equal(name in engineApi, false, `${name} belongs to Writer/Web, not Notation`);
  }
});

test("a chord frame built from frets reaches the SVG as a diagram", () => {
  const score = oneNoteScore();
  const measure = score.parts[0].staves[0].measures[0];
  const frame = chordFrameFromFrets([null, 0, 2, 2, 1, 0]);
  const withFrame = {
    ...score,
    parts: [{ ...score.parts[0], staves: [{ ...score.parts[0].staves[0], measures: [{
      ...measure,
      chordSymbols: [{ ...measure.chordSymbols[0], frame }],
    }] }] }],
  };
  const svg = renderSvg(withFrame, { glyphs });
  assert.match(svg, /data-chord-frame="6x4"/);
  assert.match(svg, /data-chord-symbol-id="h1"/);
});

test("timing compatibility helpers normalize exact values and apply tuplets", () => {
  assert.deepEqual(duration(2, 4), fraction(1, 2));
  assert.deepEqual(timingPosition(3, 6), fraction(1, 2));
  assert.deepEqual(addTimingPositions(fraction(1, 3), fraction(1, 6)), fraction(1, 2));
  assert.deepEqual(effectiveTimingDuration(fraction(1, 4), { actual: 3, normal: 2 }), fraction(1, 6));
  assert.throws(() => duration(0), /positive/);
  assert.throws(() => timingPosition(-1), /non-negative/);
  assert.throws(() => effectiveTimingDuration(fraction(1, 4), { actual: 0, normal: 2 }), /positive/);
});

test("createScore builds a valid canonical blank score without editor history", () => {
  const score = createScore({
    id: "blank-score",
    title: "Blank",
    partName: "Piano",
    meter: { beats: 3, beatUnit: 4 },
    clef: makeClef("G", 2),
  });
  assert.equal(score.schemaVersion, 1);
  assert.equal(score.title, "Blank");
  assert.equal(score.parts[0].staves[0].measures[0].length.numerator, 3);
  assert.equal(score.parts[0].staves[0].measures[0].length.denominator, 4);
  assert.deepEqual(score.parts[0].staves[0].measures[0].voices[0].events, []);
  assert.equal(validateScore(score).some((item) => item.severity === "error"), false);
  assert.equal("history" in score, false);
});

test("typed commands apply immutably with stable IDs across insert, replace, measure, and voice", () => {
  const score = oneNoteScore();
  const before = structuredClone(score);
  const emptyVoice = makeVoice({ id: "v2", number: 2, events: [] });
  const addedVoice = applyCommand(score, { type: "add-voice", measureId: "m1", index: 1, voice: emptyVoice });
  assert.equal(addedVoice.applied, true);
  assert.equal(addedVoice.score.parts[0].staves[0].measures[0].voices[1].id, "v2");
  assert.deepEqual(score, before);

  const inserted = applyCommand(addedVoice.score, {
    type: "insert-event", partId: "part-1", staffId: "staff-1", measureId: "m1", voiceId: "v2",
    event: makeNote({ id: "n5", position: at(0), writtenDuration: d(4), pitch: p("D") }),
  });
  assert.equal(inserted.applied, true);
  assert.equal(inserted.score.parts[0].staves[0].measures[0].voices[1].events[0].id, "n5");

  const replacement = makeNote({ id: "n1", position: at(0), writtenDuration: d(4), pitch: p("D") });
  const replaced = applyCommand(score, { type: "replace-event", eventId: "n1", event: replacement });
  assert.equal(replaced.applied, true);
  assert.equal(replaced.score.parts[0].staves[0].measures[0].voices[0].events[0].id, "n1");
  assert.equal(replaced.score.parts[0].staves[0].measures[0].voices[0].events[0].pitch.step, "D");

  const measure = makeMeasure({ id: "m2", number: "2", length: fraction(4, 4), voices: [makeVoice({ id: "v3", number: 1, events: [] })] });
  const measured = applyCommand(score, { type: "add-measure", staffId: "staff-1", index: 1, measure });
  assert.equal(measured.applied, true);
  assert.deepEqual(measured.score.parts[0].staves[0].measures.map((item) => item.id), ["m1", "m2"]);
});

test("typed edit failures are diagnosed and transactions are atomic", () => {
  const score = oneNoteScore();
  const missing = applyCommand(score, { type: "replace-event", eventId: "missing", event: makeNote({ id: "missing", position: at(0), writtenDuration: d(4), pitch: p("D") }) });
  assert.equal(missing.applied, false);
  assert.equal(missing.score, score);
  assert.equal(missing.diagnostics[0].code, "EDIT_TARGET_NOT_FOUND");

  const mismatch = applyCommand(score, { type: "replace-event", eventId: "n1", event: makeNote({ id: "other", position: at(0), writtenDuration: d(4), pitch: p("D") }) });
  assert.equal(mismatch.applied, false);
  assert.equal(mismatch.diagnostics[0].code, "EDIT_EVENT_ID_MISMATCH");

  const transaction = applyTransaction(score, [
    { type: "replace-event", eventId: "n1", event: makeNote({ id: "n1", position: at(0), writtenDuration: d(4), pitch: p("D") }) },
    { type: "replace-event", eventId: "missing", event: makeNote({ id: "missing", position: at(0), writtenDuration: d(4), pitch: p("E") }) },
  ]);
  assert.equal(transaction.applied, false);
  assert.equal(transaction.score, score);
  assert.equal(transaction.diagnostics.at(-1)?.code, "EDIT_TRANSACTION_ABORTED");
  assert.equal(score.parts[0].staves[0].measures[0].voices[0].events[0].pitch.step, "C");
});
