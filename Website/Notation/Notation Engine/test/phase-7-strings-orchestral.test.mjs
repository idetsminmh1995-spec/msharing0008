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
  const geometry = engraveScore(parsed.document);
  assert.deepEqual(geometry.diagnostics, []);
  assert.deepEqual(parsed.document.parts.map(({ staves }) => staves[0].measures[0].clef.sign), ["G", "C", "F", "G"]);
  const svg = renderScoreSvg(geometry.geometry, { document: parsed.document }).svg;
  assert.match(svg, /data-glyph-id="clef-g"/);
  assert.match(svg, /data-glyph-id="clef-c"/);
  assert.match(svg, /data-glyph-id="clef-f"/);
  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics.map(({ code }) => code), [
    "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED", "EXPORT_INSTRUMENT_CONVENTION_NOT_PRESERVED", "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED", "EXPORT_INSTRUMENT_CONVENTION_NOT_PRESERVED", "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED", "EXPORT_INSTRUMENT_CONVENTION_NOT_PRESERVED", "EXPORT_INSTRUMENT_FAMILY_NOT_PRESERVED", "EXPORT_INSTRUMENT_CONVENTION_NOT_PRESERVED",
  ]);
  const roundTrip = parseMusicXml(exported.source);
  assert.deepEqual(roundTrip.diagnostics, []);
  assert.deepEqual(roundTrip.document.parts.map(({ instrument }) => instrument?.convention), ["violin", "viola", "cello", "orchestral-strings"]);
});
