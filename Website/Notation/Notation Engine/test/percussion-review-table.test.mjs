import assert from "node:assert/strict";
import test from "node:test";
import { DRUM_INSTRUMENTS } from "../dist/index.js";
import { durationReviewRows, percussionReviewRows } from "../scripts/percussion-review.mjs";

test("the percussion review table has 53 GM rows and every row passes", () => {
  const rows = percussionReviewRows();
  assert.equal(rows.length, 53);
  assert.deepEqual(rows.map((row) => row.key), Array.from({ length: 53 }, (_, index) => 35 + index));
  for (const row of rows) assert.equal(row.verdict, "pass", `GM ${row.key} ${DRUM_INSTRUMENTS[row.key].name}: ${JSON.stringify(row)}`);
});

test("the review table proves the x head follows duration", () => {
  const rows = durationReviewRows();
  assert.deepEqual(rows.map((row) => row.actual), ["noteheadXWhole", "noteheadXHalf", "noteheadXBlack", "noteheadXBlack"]);
  for (const row of rows) assert.equal(row.verdict, "pass");
});
