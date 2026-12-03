import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createScore, exportMusicXml, parseMusicXml, transposeScore, transposeScoreByInstrumentInterval, transposeScoreByInstrumentMetadata, validateScore } from "../dist/index.js";

function scoreWithPitch(pitch, fifths = 0) {
  const base = createScore({ keySignature: { fifths, mode: "major" } });
  const measure = base.parts[0].staves[0].measures[0];
  const voice = measure.voices[0];
  return {
    ...base,
    parts: [{ ...base.parts[0], staves: [{ ...base.parts[0].staves[0], measures: [{ ...measure, voices: [{ ...voice, events: [
      { kind: "note", id: "n1", duration: { numerator: 1, denominator: 4 }, pitch, graceNotes: [{ pitch: { step: "C", alter: 0, octave: 4 }, slash: true }] },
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
  assert.deepEqual(event(result.document, "n1").graceNotes, [{ pitch: { step: "D", alter: 0, octave: 4 }, slash: true }]);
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

test("uses modeled instrument identity and written-to-concert interval, with an inverse round-trip", () => {
  const base = scoreWithPitch({ step: "C", alter: 0, octave: 4 });
  const source = { ...base, parts: [{ ...base.parts[0], instrument: { name: "B-flat clarinet", family: "woodwind", transposition: { chromaticSemitones: -2, diatonicSteps: -1 } } }] };
  assert.deepEqual(validateScore(source), []);
  const concert = transposeScoreByInstrumentMetadata(source, "written-to-concert");
  assert.deepEqual(concert.diagnostics, []);
  assert.deepEqual(event(concert.document, "n1").pitch, { step: "B", alter: -1, octave: 3 });
  const written = transposeScoreByInstrumentMetadata(concert.document, "concert-to-written");
  assert.deepEqual(written.diagnostics, []);
  assert.deepEqual(event(written.document, "n1").pitch, { step: "C", alter: 0, octave: 4 });
  assert.deepEqual(written.document.parts[0].instrument, source.parts[0].instrument);
});

test("rejects missing or malformed instrument transposition metadata atomically", () => {
  const source = scoreWithPitch({ step: "C", alter: 0, octave: 4 });
  const missing = transposeScoreByInstrumentMetadata(source);
  assert.equal(missing.document, source);
  assert.equal(missing.diagnostics[0]?.code, "MISSING_INSTRUMENT_TRANSPOSITION");
  const malformed = { ...source, parts: [{ ...source.parts[0], instrument: { name: "Bad", family: "other", transposition: { chromaticSemitones: 1.5, diatonicSteps: 0 } } }] };
  assert.ok(validateScore(malformed).some(({ code }) => code === "INVALID_INSTRUMENT_TRANSPOSITION"));
  const rejected = transposeScoreByInstrumentMetadata(malformed);
  assert.equal(rejected.document, malformed);
  assert.equal(rejected.diagnostics[0]?.code, "INVALID_TRANSPOSITION_INTERVAL");
});

test("applies explicit instrument range policy at boundaries without inferring family ranges", () => {
  const fixture = JSON.parse(readFileSync(new URL("./fixtures/phase-7-instrument-range.json", import.meta.url), "utf8"));
  assert.deepEqual(validateScore(fixture), []);
  const outsideRange = (rangePolicy) => ({
    ...fixture,
    parts: fixture.parts.map((part) => ({
      ...part,
      instrument: { ...part.instrument, rangePolicy },
      staves: part.staves.map((staff) => ({
        ...staff,
        measures: staff.measures.map((measure) => ({
          ...measure,
          voices: measure.voices.map((voice) => ({
            ...voice,
            events: voice.events.map((item) => ({ ...item, pitch: { step: "G", alter: 0, octave: 6 } })),
          })),
        })),
      })),
    })),
  });
  assert.ok(validateScore(outsideRange("warn")).some(({ code, severity }) => code === "INSTRUMENT_RANGE_EXCEEDED" && severity === "warning"));
  assert.ok(validateScore(outsideRange("error")).some(({ code, severity }) => code === "INSTRUMENT_RANGE_EXCEEDED" && severity === "error"));
  assert.equal(validateScore(outsideRange("ignore")).some(({ code }) => code === "INSTRUMENT_RANGE_EXCEEDED"), false);

  const source = fixture;
  const strict = transposeScore(source, { chromaticSemitones: 1, diatonicSteps: 0 });
  assert.equal(strict.document, source);
  assert.ok(strict.diagnostics.some(({ code, severity }) => code === "INSTRUMENT_RANGE_EXCEEDED" && severity === "error"));

  const warning = transposeScore(source, { chromaticSemitones: 1, diatonicSteps: 0 }, { rangePolicy: "warn" });
  assert.notEqual(warning.document, source);
  assert.ok(warning.diagnostics.some(({ code, severity }) => code === "INSTRUMENT_RANGE_EXCEEDED" && severity === "warning"));

  const noDeclaredRange = { ...source, parts: [{ ...source.parts[0], instrument: { name: "Other woodwind", family: "woodwind" } }] };
  const noRangeResult = transposeScore(noDeclaredRange, { chromaticSemitones: 12, diatonicSteps: 7 });
  assert.equal(noRangeResult.diagnostics.some(({ code }) => code === "INSTRUMENT_RANGE_EXCEEDED"), false);
});

test("instrument written-to-concert policy retains chromatic and diatonic identity but checks written output range on inverse", () => {
  const fixture = JSON.parse(readFileSync(new URL("./fixtures/phase-7-instrument-range.json", import.meta.url), "utf8"));
  const concert = transposeScoreByInstrumentMetadata(fixture, "written-to-concert");
  assert.deepEqual(concert.diagnostics, []);
  assert.deepEqual(event(concert.document, "upper-boundary-note").pitch, { step: "E", alter: -1, octave: 5 });
  const written = transposeScoreByInstrumentMetadata(concert.document, "concert-to-written");
  assert.deepEqual(written.diagnostics, []);
  assert.deepEqual(event(written.document, "upper-boundary-note").pitch, { step: "F", alter: 0, octave: 6 });
});

test("MusicXML round-trips instrument name and transposition and diagnoses family loss", () => {
  const base = createScore();
  const source = { ...base, parts: [{ ...base.parts[0], instrument: {
    name: "B-flat Clarinet",
    family: "woodwind",
    transposition: { chromaticSemitones: -2, diatonicSteps: -1 },
    range: { lowest: { step: "E", alter: 0, octave: 3 }, highest: { step: "G", alter: 0, octave: 6 } },
  } }] };
  const exported = exportMusicXml(source);
  assert.ok(exported.diagnostics.some(({ code }) => code === "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED"));
  assert.ok(exported.diagnostics.some(({ code }) => code === "EXPORT_INSTRUMENT_RANGE_NOT_PRESERVED"));
  const parsed = parseMusicXml(exported.source);
  assert.deepEqual(parsed.document.parts[0].instrument, { name: "B-flat Clarinet", family: "other", transposition: { chromaticSemitones: -2, diatonicSteps: -1 } });
  assert.equal(parsed.document.parts[0].instrument.range, undefined);
  const neutralFamily = { ...source, parts: [{ ...source.parts[0], instrument: { ...source.parts[0].instrument, family: "other" } }] };
  const neutralExport = exportMusicXml(neutralFamily);
  assert.deepEqual(parseMusicXml(neutralExport.source).document.parts[0].instrument, { name: "B-flat Clarinet", family: "other", transposition: { chromaticSemitones: -2, diatonicSteps: -1 } });
  assert.ok(neutralExport.diagnostics.some(({ code }) => code === "EXPORT_INSTRUMENT_RANGE_NOT_PRESERVED"));
  assert.ok(!neutralExport.diagnostics.some(({ code }) => code === "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED"));
});
