import assert from "node:assert/strict";
import test from "node:test";
import {
  PUBLIC_API_VERSION,
  ScoreSerializationError,
  addFractions,
  fraction,
  fractionEquals,
  fractionToNumber,
  makeAttributes,
  makeChord,
  makeClef,
  makeInstrument,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeRest,
  makeScore,
  makeStaff,
  makeTempo,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  serializeScore,
  deserializeScore,
  validateScore,
  writtenDurationToFraction,
} from "../dist/index.js";

const quarter = makeWrittenDuration(4);

function simpleScore() {
  const measure = makeMeasure({
    id: "m1",
    number: "1",
    attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(120, 4) }),
    voices: [makeVoice({
      id: "v1",
      number: 1,
      events: [
        makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
        makeNote({ id: "n2", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4) }),
        makeRest({ id: "r1", position: fraction(2, 4), writtenDuration: makeWrittenDuration(2) }),
      ],
    })],
  });
  return makeScore({
    id: "score",
    title: "Core fixture",
    instruments: [makeInstrument({ id: "i1", name: "Piano" })],
    parts: [makePart({ id: "p1", name: "Piano", instrumentId: "i1", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })],
  });
}

test("fraction arithmetic is exact and reduced", () => {
  assert.deepEqual(addFractions(fraction(1, 3), fraction(1, 6)), fraction(1, 2));
  assert.equal(fractionEquals(fraction(2, 4), fraction(1, 2)), true);
  assert.equal(fractionToNumber(fraction(3, 8)), 0.375);
  assert.throws(() => fraction(1, 0), /denominator/);
});

test("written duration is exact", () => {
  assert.deepEqual(writtenDurationToFraction(makeWrittenDuration(4)), fraction(1, 4));
  assert.deepEqual(writtenDurationToFraction(makeWrittenDuration(2, { dots: 1 })), fraction(3, 4));
  assert.deepEqual(writtenDurationToFraction(makeWrittenDuration(8, { tuplet: { actual: 3, normal: 2 } })), fraction(1, 12));
});

test("a valid score passes validation and serialization round-trips", () => {
  const score = simpleScore();
  assert.deepEqual(validateScore(score), []);
  const text = serializeScore(score);
  const restored = deserializeScore(text);
  assert.deepEqual(restored.diagnostics, []);
  assert.deepEqual(restored.score, score);
});

test("invalid IDs, pitches, overlaps, and overflow are reported", () => {
  const score = simpleScore();
  const measure = score.parts[0].staves[0].measures[0];
  const voice = measure.voices[0];
  const broken = {
    ...score,
    parts: [{
      ...score.parts[0],
      staves: [{
        ...score.parts[0].staves[0],
        measures: [{
          ...measure,
          voices: [{
            ...voice,
            events: [
              voice.events[0],
              { ...voice.events[1], id: "n1", pitch: { step: "H", alter: 0, octave: 4 }, position: fraction(0, 1) },
              { ...voice.events[1], id: "n3", position: fraction(3, 4), writtenDuration: makeWrittenDuration(2), duration: fraction(1, 2) },
            ],
          }],
        }],
      }],
    }],
  };
  const codes = validateScore(broken).map((entry) => entry.code);
  assert.ok(codes.includes("DUPLICATE_ID"));
  assert.ok(codes.includes("INVALID_PITCH"));
  assert.ok(codes.includes("VOICE_OVERLAP"));
  assert.ok(codes.includes("MEASURE_OVERFLOW"));
});

test("serialization rejects invalid scores with structured diagnostics", () => {
  const score = simpleScore();
  const invalid = { ...score, parts: [] };
  assert.throws(() => serializeScore(invalid), (error) => {
    assert.equal(error instanceof ScoreSerializationError, true);
    assert.ok(error.diagnostics.some((diagnostic) => diagnostic.severity === "error"));
    return true;
  });
});

test("deserialization reports malformed JSON and non-object scores", () => {
  assert.deepEqual(deserializeScore("{").diagnostics, [{
    code: "INVALID_JSON", severity: "error", message: "Score text is not valid JSON",
  }]);
  assert.deepEqual(deserializeScore("[]").diagnostics, [{
    code: "INVALID_SCORE", severity: "error", message: "Score must be an object",
  }]);
});

test("makeChord keeps reduced-note and TAB fields", () => {
  const chord = makeChord({
    id: "c1", position: fraction(0, 4), writtenDuration: quarter,
    pitches: [makePitch("E", 0, 4), makePitch("G", 0, 4)], toneStrings: [1, 2], toneFrets: [3, 5],
    cue: true, noteSize: 0.9, grace: true, graceSlash: true, string: 1, fret: 3,
  });
  assert.equal(chord.cue, true);
  assert.equal(chord.noteSize, 0.9);
  assert.equal(chord.grace, true);
  assert.equal(chord.graceSlash, true);
  assert.equal(chord.string, 1);
  assert.equal(chord.fret, 3);
  assert.deepEqual(chord.tones.map((tone) => [tone.string, tone.fret]), [[1, 3], [2, 5]]);
});

test("public API version is 0.1.0", () => {
  assert.equal(PUBLIC_API_VERSION, "0.1.0");
});
