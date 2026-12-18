import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

test("the documented public API example runs", () => {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL("../examples/public-api.mjs", import.meta.url))], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  const summary = JSON.parse(result.stdout);
  assert.equal(summary.diagnostics, 0);
  assert.equal(summary.pages, 1);
  assert.equal(summary.systems, 1);
  assert.equal(summary.events, 2);
  assert.equal(summary.notes, 3);
  assert.ok(summary.musicXmlBytes > 100);
  assert.equal(summary.roundTrip, "example-score");
});
