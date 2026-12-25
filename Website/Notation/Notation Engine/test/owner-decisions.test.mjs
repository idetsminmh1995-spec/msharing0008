import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const doc = readFileSync(fileURLToPath(new URL("../../Notation Doc/DOC.md", import.meta.url)), "utf8");
const api = readFileSync(fileURLToPath(new URL("../../Notation Doc/API.md", import.meta.url)), "utf8");
const plan = readFileSync(fileURLToPath(new URL("../../Notation Plan/NOTATION_ENGINE_PLAN.md", import.meta.url)), "utf8");

test("the owner-decision report states both export/transpose options", () => {
  assert.ok(doc.includes("Owner decisions still pending"));
  assert.ok(doc.includes("Option A"));
  assert.ok(doc.includes("Option B"));
  assert.ok(doc.includes("ScoreHistory"));
});

test("the owner-decision report records the unreproduced drum case", () => {
  assert.ok(doc.includes("Second red-circle drum case"));
  assert.ok(doc.includes("could not reproduce"));
});

test("Plan, DOC and API describe the same shipped boundary", () => {
  assert.ok(plan.includes("Owner decision on export/transpose boundary"));
  assert.ok(plan.includes("no `ScoreHistory`"));
  assert.ok(api.includes("dispatcher"));
  assert.ok(doc.includes("`exportScore()` is a data dispatcher"));
});
