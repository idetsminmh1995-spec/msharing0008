import assert from "node:assert/strict";
import test from "node:test";
import { fraction, makePitch, validateScore } from "../dist/index.js";
import { validScore } from "./helpers/fixture.mjs";

function codes(score) {
  return validateScore(score).map((diagnostic) => diagnostic.code);
}

function clone() {
  return structuredClone(validScore());
}

test("the valid fixture has no diagnostics", () => {
  assert.deepEqual(validateScore(validScore()), []);
});

test("duplicate and missing IDs are reported", () => {
  const duplicate = clone();
  duplicate.parts[1].id = "part-piano";
  assert.ok(codes(duplicate).includes("DUPLICATE_ID"));

  const missing = clone();
  missing.parts[0].staves[0].measures[0].voices[0].events[0].id = "";
  assert.ok(codes(missing).includes("MISSING_ID"));
});

test("bad durations and duration mismatches are reported", () => {
  const zero = clone();
  zero.parts[0].staves[0].measures[0].voices[0].events[0].duration = fraction(0, 1);
  assert.ok(codes(zero).includes("INVALID_DURATION"));

  const unreduced = clone();
  unreduced.parts[0].staves[0].measures[0].voices[0].events[0].duration = { numerator: 2, denominator: 8 };
  assert.ok(codes(unreduced).includes("INVALID_FRACTION"));

  const mismatch = clone();
  mismatch.parts[0].staves[0].measures[0].voices[0].events[0].duration = fraction(1, 2);
  assert.ok(codes(mismatch).includes("DURATION_MISMATCH"));
});

test("measure overflow and voice overlap are reported", () => {
  const overflow = clone();
  overflow.parts[0].staves[0].measures[0].voices[0].events[0].position = fraction(7, 8);
  assert.ok(codes(overflow).includes("MEASURE_OVERFLOW"));

  const overlap = clone();
  const events = overlap.parts[0].staves[0].measures[0].voices[0].events;
  const extra = structuredClone(events[0]);
  extra.id = "n-extra";
  events.splice(1, 0, extra);
  assert.ok(codes(overlap).includes("VOICE_OVERLAP"));
});

test("broken instrument references are reported", () => {
  const score = clone();
  score.parts[0].instrumentId = "missing-instrument";
  assert.ok(codes(score).includes("BROKEN_INSTRUMENT_REFERENCE"));
});

test("invalid pitches, time signatures, tuplets and transpositions are reported", () => {
  const badPitch = clone();
  badPitch.parts[0].staves[0].measures[0].voices[0].events[0].pitch.step = "H";
  assert.ok(codes(badPitch).includes("INVALID_PITCH"));

  const badTime = clone();
  badTime.parts[0].staves[0].measures[0].attributes.time = { beats: 0, beatUnit: 4 };
  assert.ok(codes(badTime).includes("INVALID_TIME_SIGNATURE"));

  const badTuplet = clone();
  badTuplet.parts[0].staves[0].measures[1].voices[0].events[0].writtenDuration.tuplet.actual = 0;
  assert.ok(codes(badTuplet).includes("INVALID_WRITTEN_DURATION"));

  const badTransposition = clone();
  badTransposition.instruments[1].transposition.chromatic = 1.5;
  assert.ok(codes(badTransposition).includes("INVALID_TRANSPOSITION"));
});

test("sounding-pitch mismatches and missing sounding pitches are reported", () => {
  const mismatch = clone();
  mismatch.parts[1].staves[0].measures[0].voices[0].events[0].soundingPitch = makePitch("C", 0, 4);
  assert.ok(codes(mismatch).includes("SOUNDING_PITCH_MISMATCH"));

  const missing = clone();
  delete missing.parts[1].staves[0].measures[0].voices[0].events[0].soundingPitch;
  assert.ok(codes(missing).includes("MISSING_SOUNDING_PITCH"));
});

test("unmatched tie starts and stops are reported", () => {
  const start = clone();
  delete start.parts[0].staves[0].measures[0].voices[0].events[1].tie;
  assert.ok(codes(start).includes("UNMATCHED_TIE_START"));

  const stop = clone();
  stop.parts[0].staves[0].measures[0].voices[0].events[0].tie = { stop: true };
  delete stop.parts[0].staves[0].measures[0].voices[0].events[1].tie;
  assert.ok(codes(stop).includes("UNMATCHED_TIE_STOP"));
});

test("ending and repeat relationships are reported", () => {
  const endingStart = clone();
  endingStart.parts[0].staves[0].measures[0].barlines.push({ location: "right", ending: { number: "1", type: "start" } });
  assert.ok(codes(endingStart).includes("ENDING_WITHOUT_STOP"));

  const endingStop = clone();
  endingStop.parts[0].staves[0].measures[0].barlines.push({ location: "right", ending: { number: "1", type: "stop" } });
  assert.ok(codes(endingStop).includes("ENDING_WITHOUT_START"));

  const repeat = clone();
  repeat.parts[0].staves[0].measures[0].barlines = [];
  assert.ok(codes(repeat).includes("REPEAT_WITHOUT_START"));
});

test("broken navigation targets are reported", () => {
  const score = clone();
  score.parts[0].staves[0].measures[1].navigation[0].targetId = "missing";
  assert.ok(codes(score).includes("BROKEN_NAVIGATION_TARGET"));
});

test("invalid directions, chord symbols, barlines and grace notes are reported", () => {
  const direction = clone();
  direction.parts[0].staves[0].measures[0].directions[0].position = fraction(2, 1);
  assert.ok(codes(direction).includes("INVALID_DIRECTION"));

  const symbol = clone();
  symbol.parts[0].staves[0].measures[0].chordSymbols[0].value = "";
  assert.ok(codes(symbol).includes("INVALID_CHORD_SYMBOL"));

  const barline = clone();
  barline.parts[0].staves[0].measures[0].barlines[0].location = "center";
  assert.ok(codes(barline).includes("INVALID_BARLINE"));

  const grace = clone();
  grace.parts[0].staves[0].measures[0].voices[0].events[0].grace = { stealTimePrevious: fraction(-1, 2) };
  assert.ok(codes(grace).includes("INVALID_GRACE_NOTE"));
});

test("validation never modifies the input and never throws on a malformed root", () => {
  const score = clone();
  const before = structuredClone(score);
  validateScore(score);
  assert.deepEqual(score, before);
  assert.ok(codes(null).includes("INVALID_DOCUMENT"));
  assert.ok(codes({}).includes("INVALID_DOCUMENT"));
});
