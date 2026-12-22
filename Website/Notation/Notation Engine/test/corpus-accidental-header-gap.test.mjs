import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { layoutScore, readMusicFile } from "../dist/index.js";
import { corpusFiles } from "./corpus-metrics.mjs";

const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const root = fileURLToPath(new URL("./corpus", import.meta.url));
const MIN_GAP = 0.75;

function inkBox(glyphName, x, y, scale = 1) {
  const bBox = bravura.glyphBBoxes[glyphName];
  if (bBox === undefined) return undefined;
  return {
    left: x + bBox.bBoxSW[0] * scale,
    right: x + bBox.bBoxNE[0] * scale,
    top: y - bBox.bBoxNE[1] * scale,
    bottom: y - bBox.bBoxSW[1] * scale,
  };
}

test("no accidental sits on a clef, key or time signature in the corpus", () => {
  const failures = [];
  for (const entry of corpusFiles(root)) {
    const read = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
    assert.ok(read.score, `${entry.key} produced no score`);
    const layout = layoutScore(read.score);
    const header = layout.symbols.filter((symbol) => symbol.kind === "clef" || symbol.kind === "key" || symbol.kind === "time" && symbol.glyphName !== undefined);
    for (const event of layout.events) {
      for (const accidental of event.accidentals ?? []) {
        const accidentalBox = inkBox(accidental.glyphName, accidental.x, accidental.y);
        if (accidentalBox === undefined) continue;
        for (const symbol of header) {
          if (symbol.partId !== event.partId || symbol.staffNumber !== event.staffNumber) continue;
          if (symbol.pageIndex !== event.pageIndex || symbol.measureIndex !== event.measureIndex) continue;
          if (symbol.x > accidental.x + 0.01) continue;
          const symbolBox = inkBox(symbol.glyphName, symbol.x, symbol.y, symbol.scale ?? 1);
          if (symbolBox === undefined) continue;
          const vertical = accidentalBox.top < symbolBox.bottom - 0.01 && symbolBox.top < accidentalBox.bottom - 0.01;
          if (!vertical) continue;
          const gap = accidentalBox.left - symbolBox.right;
          if (gap < MIN_GAP - 1e-6) failures.push(`${entry.key} ${event.eventId} ${accidental.glyphName}: gap ${gap.toFixed(3)} to ${symbol.kind} ${symbol.glyphName}`);
        }
      }
    }
  }
  assert.deepEqual(failures, []);
});
