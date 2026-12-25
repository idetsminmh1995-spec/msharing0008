import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const sheet = readFileSync(new URL("./fixtures/glyph-sheets/guitar-techniques.svg", import.meta.url), "utf8");

test("the guitar glyph sheet carries every guitar-specific mark for human review", () => {
  for (const marker of ['data-technique="bend"', 'data-span="hammer-on"', ">Rasg.<", ">∨<", ">∧<", ">1<", "Capo 2", "E2 A2 D3 G3 B3 E4"]) {
    assert.ok(sheet.includes(marker), `glyph sheet is missing ${marker}`);
  }
  assert.match(sheet, /^<svg[^>]+viewBox="0 0 \d+ \d+"/);
});

test("the guitar glyph sheet has a captioned index for every drawn glyph", () => {
  const captions = [...sheet.matchAll(/<g data-caption="([^"]*)" data-glyph="([^"]*)" data-x="([^"]*)" data-y="([^"]*)" data-scale="([^"]*)" data-internal="([^"]*)" data-position="([^"]*)"/g)];
  assert.ok(captions.length >= 2, "guitar glyph sheet has no glyph captions");
  for (const caption of captions) {
    assert.ok(caption[6].length > 0, `${caption[2]} has no internal name`);
    assert.match(caption[7], /TAB|score position/);
  }
});
