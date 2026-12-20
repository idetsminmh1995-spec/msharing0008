import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { buildHintReport, renderHintReport } from "../scripts/musescore-hint-report.mjs";

const root = fileURLToPath(new URL("./corpus/musescore", import.meta.url));

test("MuseScore hint report covers every corpus score and records the diffs", () => {
  const rows = buildHintReport(root);
  assert.equal(rows.length, 9);
  assert.ok(rows.some((row) => row.file === "wolf-der-musikant.mscx"));
  assert.ok(rows.some((row) => row.upDiff !== 0 || row.downDiff !== 0), "at least one stem disagreement must be reported");
  assert.ok(rows.reduce((total, row) => total + row.offsets, 0) > 0, "offset hints must be counted");
  const markdown = renderHintReport(rows);
  assert.ok(markdown.includes("| File | MuseScore up/down |"));
  assert.ok(markdown.includes("wolf-der-musikant.mscx"));
});
