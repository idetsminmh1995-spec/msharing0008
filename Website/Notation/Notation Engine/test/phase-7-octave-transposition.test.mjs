import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { exportMusicXml, instrumentTranspositionPolicy, parseMusicXml, transposeScoreByInstrumentMetadata, validateScore } from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-7-octave-guitar.musicxml", import.meta.url);
const policyFixturePath = new URL("./fixtures/phase-7-octave-policies.musicxml", import.meta.url);

function firstPitch(document) {
  return document.parts[0].staves[0].measures[0].voices[0].events[0].pitch;
}

test("retains octave-transposing instrument metadata and converts written and concert pitch", async () => {
  const source = await readFile(fixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.deepEqual(parsed.diagnostics, []);
  assert.ok(parsed.document);
  assert.deepEqual(validateScore(parsed.document), []);
  assert.deepEqual(parsed.document.parts[0].instrument, {
    name: "Guitar",
    family: "plucked",
    transposition: { chromaticSemitones: 0, diatonicSteps: 0, octaveChange: -1 },
  });
  assert.deepEqual(firstPitch(parsed.document), { step: "E", alter: 0, octave: 4 });

  const concert = transposeScoreByInstrumentMetadata(parsed.document);
  assert.deepEqual(concert.diagnostics, []);
  assert.deepEqual(firstPitch(concert.document), { step: "E", alter: 0, octave: 3 });
  const written = transposeScoreByInstrumentMetadata(concert.document, "concert-to-written");
  assert.deepEqual(written.diagnostics, []);
  assert.deepEqual(firstPitch(written.document), { step: "E", alter: 0, octave: 4 });

  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics.map(({ code }) => code), ["EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED"]);
  assert.match(exported.source, /<transpose><diatonic>0<\/diatonic><chromatic>0<\/chromatic><octave-change>-1<\/octave-change><\/transpose>/);
  const roundTrip = parseMusicXml(exported.source);
  assert.deepEqual(roundTrip.diagnostics, []);
  assert.deepEqual(roundTrip.document.parts[0].instrument, parsed.document.parts[0].instrument);
  assert.deepEqual(firstPitch(roundTrip.document), firstPitch(parsed.document));
});

test("rejects malformed octave-change values in score metadata and MusicXML", async () => {
  const source = await readFile(fixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.ok(parsed.document);
  const invalidMetadata = structuredClone(parsed.document);
  invalidMetadata.parts[0].instrument.transposition.octaveChange = 0.5;
  assert.ok(validateScore(invalidMetadata).some(({ code }) => code === "INVALID_INSTRUMENT_TRANSPOSITION"));

  const malformed = parseMusicXml(source.replace("<octave-change>-1</octave-change>", "<octave-change>0.5</octave-change>"));
  assert.ok(malformed.diagnostics.some(({ code }) => code === "INVALID_INSTRUMENT_TRANSPOSITION"));
});

test("round-trips octave-up and octave-down instrument policies across multiple parts", async () => {
  const source = await readFile(policyFixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.deepEqual(parsed.diagnostics, []);
  assert.ok(parsed.document);
  assert.deepEqual(validateScore(parsed.document), []);
  assert.deepEqual(parsed.document.parts.map(({ instrument }) => instrument?.transposition), [
    instrumentTranspositionPolicy("Piccolo"),
    instrumentTranspositionPolicy("Double Bass"),
  ]);

  const concert = transposeScoreByInstrumentMetadata(parsed.document, "written-to-concert");
  assert.deepEqual(concert.diagnostics, []);
  assert.deepEqual(concert.document.parts.map((part) => part.staves[0].measures[0].voices[0].events[0].pitch), [
    { step: "C", alter: 0, octave: 5 },
    { step: "G", alter: 0, octave: 2 },
  ]);
  const written = transposeScoreByInstrumentMetadata(concert.document, "concert-to-written");
  assert.deepEqual(written.diagnostics, []);
  assert.deepEqual(written.document.parts.map((part) => part.staves[0].measures[0].voices[0].events[0].pitch), [
    { step: "C", alter: 0, octave: 4 },
    { step: "G", alter: 0, octave: 3 },
  ]);

  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics.map(({ code }) => code), ["EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED", "EXPORT_INSTRUMENT_CONVENTION_NOT_PRESERVED"]);
  const roundTrip = parseMusicXml(exported.source);
  assert.deepEqual(roundTrip.diagnostics, []);
  assert.deepEqual(roundTrip.document.parts.map(({ instrument }) => instrument?.transposition), [
    instrumentTranspositionPolicy("Piccolo"),
    instrumentTranspositionPolicy("Double Bass"),
  ]);
});
