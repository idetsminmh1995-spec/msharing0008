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
