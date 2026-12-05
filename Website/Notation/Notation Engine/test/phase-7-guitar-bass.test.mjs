import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { exportMusicXml, parseMusicXml, transposeScoreByInstrumentMetadata, validateScore } from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-7-guitar-bass.musicxml", import.meta.url);

function firstPitch(document, partIndex) {
  return document.parts[partIndex].staves[0].measures[0].voices[0].events[0].pitch;
}

test("owned Guitar/Bass standard-notation fixture infers plucked family and preserves transposition", async () => {
  const source = await readFile(fixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.deepEqual(parsed.diagnostics, []);
  assert.ok(parsed.document);
  assert.deepEqual(parsed.document.parts.map(({ instrument }) => instrument), [
    { name: "Electric Guitar", family: "plucked", transposition: { chromaticSemitones: 0, diatonicSteps: 0, octaveChange: -1 } },
    { name: "Electric Bass", family: "plucked", transposition: { chromaticSemitones: 0, diatonicSteps: 0, octaveChange: -1 } },
  ]);
  const concert = transposeScoreByInstrumentMetadata(parsed.document);
  assert.deepEqual(concert.diagnostics, []);
  assert.deepEqual(firstPitch(concert.document, 0), { step: "E", alter: 0, octave: 3 });
  assert.deepEqual(firstPitch(concert.document, 1), { step: "E", alter: 0, octave: 1 });
  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics.map(({ code }) => code), ["EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED", "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED"]);
  const roundTrip = parseMusicXml(exported.source);
  assert.deepEqual(roundTrip.diagnostics, []);
  assert.deepEqual(roundTrip.document.parts.map(({ instrument }) => instrument?.family), ["plucked", "plucked"]);
  assert.deepEqual(firstPitch(roundTrip.document, 1), firstPitch(parsed.document, 1));
});

test("Guitar/Bass written-range policy is validated without changing standard notation semantics", async () => {
  const parsed = parseMusicXml(await readFile(fixturePath, "utf8"));
  assert.ok(parsed.document);
  const ranged = structuredClone(parsed.document);
  ranged.parts[0].instrument.range = { lowest: { step: "E", alter: 0, octave: 2 }, highest: { step: "E", alter: 0, octave: 6 } };
  ranged.parts[1].instrument.range = { lowest: { step: "E", alter: 0, octave: 1 }, highest: { step: "C", alter: 0, octave: 5 } };
  assert.deepEqual(validateScore(ranged), []);
  ranged.parts[1].staves[0].measures[0].voices[0].events[0].pitch = { step: "D", alter: 0, octave: 6 };
  assert.deepEqual(validateScore(ranged).map(({ code }) => code), ["INSTRUMENT_RANGE_EXCEEDED"]);
  const exported = exportMusicXml(ranged);
  assert.deepEqual(exported.diagnostics.map(({ code }) => code), [
    "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED",
    "EXPORT_INSTRUMENT_RANGE_NOT_PRESERVED",
    "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED",
    "EXPORT_INSTRUMENT_RANGE_NOT_PRESERVED",
  ]);
});

test("unsupported guitar-specific technical marks are diagnosed instead of silently discarded", async () => {
  const source = await readFile(fixturePath, "utf8");
  const withTechnicalMark = source.replace("<type>quarter</type>", "<type>quarter</type><notations><technical><string>6</string><fret>0</fret><tap/></technical></notations>");
  const parsed = parseMusicXml(withTechnicalMark);
  assert.ok(parsed.document);
  assert.ok(parsed.diagnostics.some(({ code }) => code === "UNSUPPORTED_TAB_TECHNICAL"));
  assert.deepEqual(firstPitch(parsed.document, 0), { step: "E", alter: 0, octave: 4 });
});
