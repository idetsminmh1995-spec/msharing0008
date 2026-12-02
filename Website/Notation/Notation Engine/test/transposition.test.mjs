import assert from "node:assert/strict";
import test from "node:test";
import { createScore, transposeScore, transposeScoreByInstrumentInterval } from "../dist/index.js";

function scoreWithPitch(pitch, fifths = 0) {
  const base = createScore({ keySignature: { fifths, mode: "major" } });
  const measure = base.parts[0].staves[0].measures[0];
  const voice = measure.voices[0];
  return {
    ...base,
    parts: [{ ...base.parts[0], staves: [{ ...base.parts[0].staves[0], measures: [{ ...measure, voices: [{ ...voice, events: [
      { kind: "note", id: "n1", duration: { numerator: 1, denominator: 4 }, pitch },
      { kind: "chord", id: "c1", duration: { numerator: 1, denominator: 4 }, pitches: [pitch, { step: "E", alter: -1, octave: 4 }] },
      { kind: "rest", id: "r1", duration: { numerator: 1, denominator: 4 } },
    ] }] }] }] }],
  };
}

function event(document, id) {
  return document.parts[0].staves[0].measures[0].voices[0].events.find((item) => item.id === id);
}

test("transposes chromatic and diatonic intervals while preserving event semantics", () => {
  const source = scoreWithPitch({ step: "C", alter: 0, octave: 4 });
  const result = transposeScore(source, { chromaticSemitones: 2, diatonicSteps: 1 }, { keySignaturePolicy: "transpose" });
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(event(result.document, "n1").pitch, { step: "D", alter: 0, octave: 4 });
  assert.deepEqual(event(result.document, "c1").pitches, [
    { step: "D", alter: 0, octave: 4 },
    { step: "F", alter: 0, octave: 4 },
  ]);
  assert.equal(result.document.parts[0].staves[0].measures[0].keySignature.fifths, 2);
  assert.equal(event(result.document, "r1").kind, "rest");
  assert.notEqual(result.document, source);
  assert.deepEqual(event(source, "n1").pitch, { step: "C", alter: 0, octave: 4 });
});

test("supports chromatic spelling policy and explicit instrument intervals", () => {
  const source = scoreWithPitch({ step: "C", alter: 0, octave: 4 });
  const chromatic = transposeScore(source, { chromaticSemitones: 1, diatonicSteps: 0 });
  assert.deepEqual(event(chromatic.document, "n1").pitch, { step: "C", alter: 1, octave: 4 });
  assert.equal(chromatic.document.parts[0].staves[0].measures[0].keySignature.fifths, 0);
  const instrument = transposeScoreByInstrumentInterval(source, { chromaticSemitones: -2, diatonicSteps: -1 }, { keySignaturePolicy: "transpose" });
  assert.deepEqual(instrument.diagnostics, []);
  assert.deepEqual(event(instrument.document, "n1").pitch, { step: "B", alter: -1, octave: 3 });
  assert.equal(instrument.document.parts[0].staves[0].measures[0].keySignature.fifths, -2);
});

test("rolls back when transposition exceeds accidental, octave, or key-signature bounds", () => {
  const source = scoreWithPitch({ step: "C", alter: 0, octave: 4 }, 7);
  const accidental = transposeScore(source, { chromaticSemitones: 3, diatonicSteps: 0 });
  assert.equal(accidental.document, source);
  assert.ok(accidental.diagnostics.some(({ code }) => code === "TRANSPOSITION_ACCIDENTAL_OUT_OF_RANGE"));

  const octave = transposeScore(source, { chromaticSemitones: 12, diatonicSteps: 7 }, { octaveRange: { minimum: 0, maximum: 4 } });
  assert.equal(octave.document, source);
  assert.ok(octave.diagnostics.some(({ code }) => code === "TRANSPOSITION_OCTAVE_OUT_OF_RANGE"));

  const key = transposeScore(source, { chromaticSemitones: 2, diatonicSteps: 1 }, { keySignaturePolicy: "transpose" });
  assert.equal(key.document, source);
  assert.ok(key.diagnostics.some(({ code }) => code === "TRANSPOSITION_KEY_SIGNATURE_OUT_OF_RANGE"));
});

test("rejects invalid transposition intervals and options without changing input", () => {
  const source = scoreWithPitch({ step: "C", alter: 0, octave: 4 });
  for (const [interval, options, code] of [
    [{ chromaticSemitones: 0.5, diatonicSteps: 0 }, {}, "INVALID_TRANSPOSITION_INTERVAL"],
    [{ chromaticSemitones: 1, diatonicSteps: 0 }, { keySignaturePolicy: "guess" }, "INVALID_KEY_SIGNATURE_POLICY"],
    [{ chromaticSemitones: 1, diatonicSteps: 0 }, { accidentalLimit: -1 }, "INVALID_TRANSPOSITION_BOUNDS"],
  ]) {
    const result = transposeScore(source, interval, options);
    assert.equal(result.document, source);
    assert.equal(result.diagnostics[0]?.code, code);
  }
});
