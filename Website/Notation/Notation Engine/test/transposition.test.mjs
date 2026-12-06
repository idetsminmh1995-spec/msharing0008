import assert from "node:assert/strict";
import test from "node:test";
import { createScore, exportMusicXml, instrumentTranspositionPolicy, parseMusicXml, transposeScore, transposeScoreByInstrumentInterval, transposeScoreByInstrumentMetadata, validateScore } from "../dist/index.js";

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

test("MusicXML round-trips instrument name and transposition and diagnoses family loss", () => {
  const base = createScore();
  const source = { ...base, parts: [{ ...base.parts[0], instrument: { name: "B-flat Clarinet", family: "woodwind", transposition: { chromaticSemitones: -2, diatonicSteps: -1 } } }] };
  const exported = exportMusicXml(source);
  assert.ok(exported.diagnostics.some(({ code }) => code === "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED"));
  const parsed = parseMusicXml(exported.source);
  assert.deepEqual(parsed.document.parts[0].instrument, { name: "B-flat Clarinet", family: "other", transposition: { chromaticSemitones: -2, diatonicSteps: -1 } });
  const neutralFamily = { ...source, parts: [{ ...source.parts[0], instrument: { ...source.parts[0].instrument, family: "other" } }] };
  const neutralExport = exportMusicXml(neutralFamily);
  assert.deepEqual(parseMusicXml(neutralExport.source).document.parts[0].instrument, neutralFamily.parts[0].instrument);
  assert.ok(!neutralExport.diagnostics.some(({ code }) => code === "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED"));
});

test("transposes A clarinet written C4 to concert A3 and inversely restores the written pitch", () => {
  const base = scoreWithPitch({ step: "C", alter: 0, octave: 4 });
  const interval = instrumentTranspositionPolicy("A clarinet");
  assert.deepEqual(interval, { chromaticSemitones: -3, diatonicSteps: -2 });
  const source = { ...base, parts: [{ ...base.parts[0], instrument: { name: "A clarinet", family: "woodwind", transposition: interval } }] };
  assert.deepEqual(validateScore(source), []);

  const concert = transposeScoreByInstrumentMetadata(source, "written-to-concert");
  assert.deepEqual(concert.diagnostics, []);
  assert.deepEqual(event(concert.document, "n1").pitch, { step: "A", alter: 0, octave: 3 });
  const written = transposeScoreByInstrumentMetadata(concert.document, "concert-to-written");
  assert.deepEqual(written.diagnostics, []);
  assert.deepEqual(event(written.document, "n1").pitch, { step: "C", alter: 0, octave: 4 });
  assert.deepEqual(written.document.parts[0].instrument, source.parts[0].instrument);
});

test("provides bounded written-to-concert policies for named instrument conventions", () => {
  for (const [name, expected] of [
    ["B-flat clarinet", { chromaticSemitones: -2, diatonicSteps: -1 }],
    ["Clarinet in Bb", { chromaticSemitones: -2, diatonicSteps: -1 }],
    ["A clarinet", { chromaticSemitones: -3, diatonicSteps: -2 }],
    ["Clarinet in A", { chromaticSemitones: -3, diatonicSteps: -2 }],
    ["E-flat clarinet", { chromaticSemitones: -9, diatonicSteps: -5 }],
    ["E-flat alto clarinet", { chromaticSemitones: -9, diatonicSteps: -5 }],
    ["Alto clarinet in Eb", { chromaticSemitones: -9, diatonicSteps: -5 }],
    ["Soprano saxophone", { chromaticSemitones: -2, diatonicSteps: -1 }],
    ["B-flat soprano saxophone", { chromaticSemitones: -2, diatonicSteps: -1 }],
    ["Soprano saxophone in Bb", { chromaticSemitones: -2, diatonicSteps: -1 }],
    ["Alto saxophone", { chromaticSemitones: -9, diatonicSteps: -5 }],
    ["Tenor saxophone", { chromaticSemitones: -14, diatonicSteps: -8 }],
    ["Baritone saxophone", { chromaticSemitones: -21, diatonicSteps: -12 }],
    ["E-flat baritone saxophone", { chromaticSemitones: -21, diatonicSteps: -12 }],
    ["Baritone saxophone in Eb", { chromaticSemitones: -21, diatonicSteps: -12 }],
    ["B-flat bass saxophone", { chromaticSemitones: -26, diatonicSteps: -15 }],
    ["Bass saxophone in Bb", { chromaticSemitones: -26, diatonicSteps: -15 }],
    ["Trumpet in Bb", { chromaticSemitones: -2, diatonicSteps: -1 }],
    ["French horn", { chromaticSemitones: -7, diatonicSteps: -4 }],
    ["English horn", { chromaticSemitones: -7, diatonicSteps: -4 }],
    ["Cor anglais", { chromaticSemitones: -7, diatonicSteps: -4 }],
    ["Piccolo", { chromaticSemitones: 0, diatonicSteps: 0, octaveChange: 1 }],
    ["Guitar", { chromaticSemitones: 0, diatonicSteps: 0, octaveChange: -1 }],
    ["Double Bass", { chromaticSemitones: 0, diatonicSteps: 0, octaveChange: -1 }],
  ]) {
    assert.deepEqual(instrumentTranspositionPolicy(name), expected, name);
  }
  assert.equal(instrumentTranspositionPolicy("Clarinet"), undefined);
  assert.equal(instrumentTranspositionPolicy("Oboe"), undefined);
  const result = instrumentTranspositionPolicy("Guitar");
  assert.ok(result);
  assert.notEqual(result, instrumentTranspositionPolicy("Guitar"));
});

test("converts B-flat soprano saxophone written pitch and preserves its policy through MusicXML", () => {
  const interval = instrumentTranspositionPolicy("B-flat soprano saxophone");
  assert.deepEqual(interval, { chromaticSemitones: -2, diatonicSteps: -1 });
  const base = scoreWithPitch({ step: "C", alter: 0, octave: 4 });
  const source = {
    ...base,
    parts: [{
      ...base.parts[0],
      instrument: { name: "B-flat soprano saxophone", family: "woodwind", transposition: interval },
    }],
  };
  assert.deepEqual(validateScore(source), []);

  const concert = transposeScoreByInstrumentMetadata(source, "written-to-concert");
  assert.deepEqual(concert.diagnostics, []);
  assert.deepEqual(event(concert.document, "n1").pitch, { step: "B", alter: -1, octave: 3 });
  const written = transposeScoreByInstrumentMetadata(concert.document, "concert-to-written");
  assert.deepEqual(written.diagnostics, []);
  assert.deepEqual(event(written.document, "n1").pitch, { step: "C", alter: 0, octave: 4 });
  assert.deepEqual(written.document.parts[0].instrument, source.parts[0].instrument);

  const exported = exportMusicXml(source);
  assert.match(exported.source, /<transpose><diatonic>-1<\/diatonic><chromatic>-2<\/chromatic><\/transpose>/);
  const roundTrip = parseMusicXml(exported.source);
  assert.ok(roundTrip.document);
  assert.deepEqual(roundTrip.document.parts[0].instrument.transposition, interval);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events[0].pitch, { step: "C", alter: 0, octave: 4 });
});

test("transposes E-flat baritone saxophone written C4 to concert E-flat2 and inversely restores it", () => {
  const interval = instrumentTranspositionPolicy("E-flat baritone saxophone");
  assert.deepEqual(interval, { chromaticSemitones: -21, diatonicSteps: -12 });
  const base = scoreWithPitch({ step: "C", alter: 0, octave: 4 });
  const source = {
    ...base,
    parts: [{
      ...base.parts[0],
      instrument: { name: "E-flat baritone saxophone", family: "woodwind", transposition: interval },
    }],
  };
  assert.deepEqual(validateScore(source), []);

  const concert = transposeScoreByInstrumentMetadata(source, "written-to-concert");
  assert.deepEqual(concert.diagnostics, []);
  assert.deepEqual(event(concert.document, "n1").pitch, { step: "E", alter: -1, octave: 2 });
  const written = transposeScoreByInstrumentMetadata(concert.document, "concert-to-written");
  assert.deepEqual(written.diagnostics, []);
  assert.deepEqual(event(written.document, "n1").pitch, { step: "C", alter: 0, octave: 4 });
  assert.deepEqual(written.document.parts[0].instrument, source.parts[0].instrument);

  const exported = exportMusicXml(source);
  assert.match(exported.source, /<transpose><diatonic>-12<\/diatonic><chromatic>-21<\/chromatic><\/transpose>/);
  const roundTrip = parseMusicXml(exported.source);
  assert.ok(roundTrip.document);
  assert.deepEqual(roundTrip.document.parts[0].instrument.transposition, interval);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events[0].pitch, { step: "C", alter: 0, octave: 4 });
});

test("transposes E-flat alto clarinet written C4 to concert E-flat3 and inversely restores it", () => {
  const interval = instrumentTranspositionPolicy("E-flat alto clarinet");
  assert.deepEqual(interval, { chromaticSemitones: -9, diatonicSteps: -5 });
  const base = scoreWithPitch({ step: "C", alter: 0, octave: 4 });
  const source = {
    ...base,
    parts: [{
      ...base.parts[0],
      instrument: { name: "E-flat alto clarinet", family: "woodwind", transposition: interval },
    }],
  };
  assert.deepEqual(validateScore(source), []);

  const concert = transposeScoreByInstrumentMetadata(source, "written-to-concert");
  assert.deepEqual(concert.diagnostics, []);
  assert.deepEqual(event(concert.document, "n1").pitch, { step: "E", alter: -1, octave: 3 });
  const written = transposeScoreByInstrumentMetadata(concert.document, "concert-to-written");
  assert.deepEqual(written.diagnostics, []);
  assert.deepEqual(event(written.document, "n1").pitch, { step: "C", alter: 0, octave: 4 });
  assert.deepEqual(written.document.parts[0].instrument, source.parts[0].instrument);

  const exported = exportMusicXml(source);
  assert.match(exported.source, /<transpose><diatonic>-5<\/diatonic><chromatic>-9<\/chromatic><\/transpose>/);
  const roundTrip = parseMusicXml(exported.source);
  assert.ok(roundTrip.document);
  assert.deepEqual(roundTrip.document.parts[0].instrument.transposition, interval);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events[0].pitch, { step: "C", alter: 0, octave: 4 });
});

test("transposes B-flat bass saxophone written C4 to concert B-flat1 and inversely restores it", () => {
  const interval = instrumentTranspositionPolicy("B-flat bass saxophone");
  assert.deepEqual(interval, { chromaticSemitones: -26, diatonicSteps: -15 });
  const base = scoreWithPitch({ step: "C", alter: 0, octave: 4 });
  const source = {
    ...base,
    parts: [{
      ...base.parts[0],
      instrument: { name: "B-flat bass saxophone", family: "woodwind", transposition: interval },
    }],
  };
  assert.deepEqual(validateScore(source), []);

  const concert = transposeScoreByInstrumentMetadata(source, "written-to-concert");
  assert.deepEqual(concert.diagnostics, []);
  assert.deepEqual(event(concert.document, "n1").pitch, { step: "B", alter: -1, octave: 1 });
  const written = transposeScoreByInstrumentMetadata(concert.document, "concert-to-written");
  assert.deepEqual(written.diagnostics, []);
  assert.deepEqual(event(written.document, "n1").pitch, { step: "C", alter: 0, octave: 4 });
  assert.deepEqual(written.document.parts[0].instrument, source.parts[0].instrument);

  const exported = exportMusicXml(source);
  assert.match(exported.source, /<transpose><diatonic>-15<\/diatonic><chromatic>-26<\/chromatic><\/transpose>/);
  const roundTrip = parseMusicXml(exported.source);
  assert.ok(roundTrip.document);
  assert.deepEqual(roundTrip.document.parts[0].instrument.transposition, interval);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events[0].pitch, { step: "C", alter: 0, octave: 4 });
});

test("transposes F English horn written C4 to concert F3 and inversely restores it", () => {
  const interval = instrumentTranspositionPolicy("F English horn");
  assert.deepEqual(interval, { chromaticSemitones: -7, diatonicSteps: -4 });
  const base = scoreWithPitch({ step: "C", alter: 0, octave: 4 });
  const source = {
    ...base,
    parts: [{
      ...base.parts[0],
      instrument: { name: "F English horn", family: "woodwind", transposition: interval },
    }],
  };
  assert.deepEqual(validateScore(source), []);

  const concert = transposeScoreByInstrumentMetadata(source, "written-to-concert");
  assert.deepEqual(concert.diagnostics, []);
  assert.deepEqual(event(concert.document, "n1").pitch, { step: "F", alter: 0, octave: 3 });
  const written = transposeScoreByInstrumentMetadata(concert.document, "concert-to-written");
  assert.deepEqual(written.diagnostics, []);
  assert.deepEqual(event(written.document, "n1").pitch, { step: "C", alter: 0, octave: 4 });
  assert.deepEqual(written.document.parts[0].instrument, source.parts[0].instrument);

  const exported = exportMusicXml(source);
  assert.match(exported.source, /<transpose><diatonic>-4<\/diatonic><chromatic>-7<\/chromatic><\/transpose>/);
  const roundTrip = parseMusicXml(exported.source);
  assert.ok(roundTrip.document);
  assert.deepEqual(roundTrip.document.parts[0].instrument.transposition, interval);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events[0].pitch, { step: "C", alter: 0, octave: 4 });
});
