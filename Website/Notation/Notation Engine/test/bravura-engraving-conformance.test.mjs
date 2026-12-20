import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createGlyphLibrary, layoutScore, readMusicFile, renderScore } from "../dist/index.js";

const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const engraving = bravura.engravingDefaults;
const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const fixture = fileURLToPath(new URL("./corpus/musicxml/beach-o-mistress-mine.musicxml", import.meta.url));
const close = (actual, expected, what) => assert.ok(Math.abs(actual - expected) <= 1e-9, `${what}: ${actual} !== ${expected}`);

function load() {
  const read = readMusicFile(new Uint8Array(readFileSync(fixture)), { filename: "beach-o-mistress-mine.musicxml" });
  assert.ok(read.score);
  return read.score;
}

test("rendered strokes use Bravura's engravingDefaults", () => {
  const score = load();
  const layout = layoutScore(score);
  const svg = renderScore(score, { glyphs }).svg;
  for (const event of layout.events) {
    if (event.stem !== undefined) close(event.stem.thickness, engraving.stemThickness * (event.noteheads[0]?.scale ?? 1), `${event.eventId} stem thickness`);
  }
  for (const beam of layout.beams) close(beam.thickness, engraving.beamThickness, `${beam.eventIds[0]} beam thickness`);
  const staffLine = `stroke-width="${engraving.staffLineThickness}"`;
  assert.ok(svg.split(staffLine).length - 1 >= layout.staves.length * 5, "every staff line must use staffLineThickness");
  assert.ok(svg.includes(`stroke-width="${engraving.legerLineThickness}"`), "ledger lines must use legerLineThickness");
  assert.ok(svg.includes(`stroke-width="${engraving.hairpinThickness}"`), "hairpins must use hairpinThickness");
  assert.ok(svg.includes(`stroke-width="${engraving.tupletBracketThickness}"`), "tuplet brackets must use tupletBracketThickness");
});

test("every drawn notehead keeps Bravura's own bBox", () => {
  const layout = layoutScore(load());
  for (const event of layout.events) {
    for (const notehead of event.noteheads) {
      const expected = bravura.glyphBBoxes[notehead.glyphName];
      assert.ok(expected !== undefined, `${notehead.glyphName} has no Bravura bBox`);
      assert.deepEqual(notehead.bBox.bBoxNE, expected.bBoxNE, `${notehead.glyphName} bBoxNE`);
      assert.deepEqual(notehead.bBox.bBoxSW, expected.bBoxSW, `${notehead.glyphName} bBoxSW`);
    }
  }
});
