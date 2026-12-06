import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { engraveScore, exportMusicXml, parseMusicXml, renderScoreSvg, validateScore } from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-7-snap-pizzicato.musicxml", import.meta.url);

test("MusicXML snap-pizzicato is validated, engraved, rendered, and round-tripped for the string family", async () => {
  const source = await readFile(fixturePath, "utf8");
  const parsed = parseMusicXml(source);
  assert.deepEqual(parsed.diagnostics, []);
  assert.ok(parsed.document);
  const event = parsed.document.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual(event.stringTechniques, ["snap-pizzicato"]);
  assert.equal(parsed.document.parts[0].instrument.family, "strings");
  assert.deepEqual(validateScore(parsed.document), []);

  const geometry = engraveScore(parsed.document);
  assert.deepEqual(geometry.diagnostics, []);
  const mark = geometry.geometry.staves[0].measures[0].marks.find(({ value }) => value === "snap-pizzicato");
  assert.ok(mark);
  assert.equal(mark.kind, "technique");
  assert.equal(mark.bounds.width, mark.bounds.height);

  const rendered = renderScoreSvg(geometry.geometry, { document: parsed.document });
  const repeated = renderScoreSvg(geometry.geometry, { document: parsed.document });
  assert.deepEqual(rendered, repeated);
  assert.deepEqual(rendered.diagnostics, []);
  assert.match(rendered.svg, /data-glyph-font="Bravura"/);
  assert.match(rendered.svg, /data-kind="technique"[^>]*data-glyph-id="pluckedSnapPizzicato(Above|Below)"[^>]*aria-label="snap-pizzicato"/);
  assert.match(rendered.svg, /data-glyph-id="pluckedSnapPizzicato(Above|Below)"[^>]*><path d="[^"]+" transform="[^"]+" fill="currentColor"\/>/);

  const exported = exportMusicXml(parsed.document);
  assert.match(exported.source, /<technical><snap-pizzicato\/><\/technical>/);
  const roundTrip = parseMusicXml(exported.source);
  assert.deepEqual(roundTrip.diagnostics, []);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events[0].stringTechniques, ["snap-pizzicato"]);

  const nonString = structuredClone(parsed.document);
  nonString.parts[0].instrument.family = "keyboard";
  assert.ok(validateScore(nonString).some(({ code, severity }) => code === "STRING_TECHNIQUE_ON_NON_STRING_INSTRUMENT" && severity === "warning"));

  const attributed = parseMusicXml(source.replace("<snap-pizzicato/>", '<snap-pizzicato placement="below"/>'));
  assert.ok(attributed.diagnostics.some(({ code }) => code === "UNSUPPORTED_STRING_TECHNIQUE_ATTRIBUTE"));
  assert.deepEqual(attributed.document.parts[0].staves[0].measures[0].voices[0].events[0].stringTechniques, ["snap-pizzicato"]);
});
