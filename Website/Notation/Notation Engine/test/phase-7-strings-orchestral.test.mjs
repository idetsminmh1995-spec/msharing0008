import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { engraveScore, exportMusicXml, parseMusicXml, renderScoreSvg, validateScore } from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-7-strings-orchestral.musicxml", import.meta.url);

test("owned violin, viola, cello, and orchestral string conventions round-trip with clef-aware evidence", async () => {
  const parsed = parseMusicXml(await readFile(fixturePath, "utf8"));
  assert.deepEqual(parsed.diagnostics, []);
  assert.ok(parsed.document);
  assert.deepEqual(parsed.document.parts.map(({ instrument }) => ({ name: instrument?.name, family: instrument?.family, convention: instrument?.convention })), [
    { name: "Violin", family: "strings", convention: "violin" },
    { name: "Viola", family: "strings", convention: "viola" },
    { name: "Violoncello", family: "strings", convention: "cello" },
    { name: "String Orchestra", family: "strings", convention: "orchestral-strings" },
  ]);
  assert.deepEqual(validateScore(parsed.document), []);
  assert.deepEqual(parsed.document.parts.map(({ staves }) => staves[0].measures[0].voices[0].events[0]?.stringTechniques ?? []), [
    ["up-bow"], ["down-bow"], ["natural-harmonic"], [],
  ]);
  const geometry = engraveScore(parsed.document);
  assert.deepEqual(geometry.diagnostics, []);
  assert.deepEqual(parsed.document.parts.map(({ staves }) => staves[0].measures[0].clef.sign), ["G", "C", "F", "G"]);
  const svg = renderScoreSvg(geometry.geometry, { document: parsed.document }).svg;
  assert.match(svg, /data-glyph-id="clef-g"/);
  assert.match(svg, /data-glyph-id="clef-c"/);
  assert.match(svg, /data-glyph-id="clef-f"/);
  assert.equal((svg.match(/data-kind="technique"/g) ?? []).length, 3);
  assert.match(svg, /aria-label="up-bow"/);
  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics.map(({ code }) => code), [
    "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED", "EXPORT_INSTRUMENT_CONVENTION_NOT_PRESERVED", "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED", "EXPORT_INSTRUMENT_CONVENTION_NOT_PRESERVED", "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED", "EXPORT_INSTRUMENT_CONVENTION_NOT_PRESERVED", "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED", "EXPORT_INSTRUMENT_CONVENTION_NOT_PRESERVED",
  ]);
  const roundTrip = parseMusicXml(exported.source);
  assert.deepEqual(roundTrip.diagnostics, []);
  assert.deepEqual(roundTrip.document.parts.map(({ instrument }) => instrument?.convention), ["violin", "viola", "cello", "orchestral-strings"]);
  assert.deepEqual(roundTrip.document.parts.map(({ staves }) => staves[0].measures[0].voices[0].events[0]?.stringTechniques ?? []), [
    ["up-bow"], ["down-bow"], ["natural-harmonic"], [],
  ]);
});

test("validates declared string-family ranges and warns on string techniques for non-string parts", async () => {
  const parsed = parseMusicXml(await readFile(fixturePath, "utf8"));
  assert.ok(parsed.document);
  const ranged = structuredClone(parsed.document);
  ranged.parts[0].instrument.range = { lowest: { step: "G", alter: 0, octave: 3 }, highest: { step: "E", alter: 0, octave: 7 } };
  ranged.parts[1].instrument.range = { lowest: { step: "C", alter: 0, octave: 3 }, highest: { step: "A", alter: 0, octave: 6 } };
  ranged.parts[2].instrument.range = { lowest: { step: "C", alter: 0, octave: 2 }, highest: { step: "A", alter: 0, octave: 5 } };
  assert.deepEqual(validateScore(ranged), []);
  ranged.parts[0].staves[0].measures[0].voices[0].events[0].pitch = { step: "C", alter: 0, octave: 2 };
  assert.ok(validateScore(ranged).some(({ code }) => code === "INSTRUMENT_RANGE_EXCEEDED"));

  const incompatible = structuredClone(parsed.document);
  incompatible.parts[0].instrument.family = "woodwind";
  assert.ok(validateScore(incompatible).some(({ code, severity }) => code === "STRING_TECHNIQUE_ON_NON_STRING_INSTRUMENT" && severity === "warning"));
});

test("diagnoses unsupported artificial string harmonics instead of silently approximating them", async () => {
  const source = await readFile(fixturePath, "utf8");
  const parsed = parseMusicXml(source.replace("<natural/>", "<artificial/>"));
  assert.ok(parsed.diagnostics.some(({ code }) => code === "UNSUPPORTED_STRING_HARMONIC_TYPE"));
  assert.deepEqual(parsed.document.parts[2].staves[0].measures[0].voices[0].events[0].stringTechniques ?? [], []);
});
