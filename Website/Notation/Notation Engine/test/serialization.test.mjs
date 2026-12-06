import assert from "node:assert/strict";
import test from "node:test";
import {
  deserializeScore,
  fraction,
  serializeScore,
  validateScore,
} from "../dist/index.js";
import { validScore } from "./helpers/fixture.mjs";

test("a valid score serializes deterministically and round-trips", () => {
  const score = validScore();
  const first = serializeScore(score);
  const second = serializeScore(score);
  assert.equal(first, second);
  const parsed = JSON.parse(first);
  assert.deepEqual(Object.keys(parsed), Object.keys(parsed).slice().sort());
  const result = deserializeScore(first);
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.score, score);
});

test("the schema version is explicit and unsupported versions are reported", () => {
  const score = validScore();
  const json = serializeScore(score).replace('"schemaVersion": 1', '"schemaVersion": 2');
  const result = deserializeScore(json);
  assert.deepEqual(result.diagnostics.map((diagnostic) => diagnostic.code), ["UNSUPPORTED_SCHEMA_VERSION"]);
});

test("invalid JSON is reported as a stable diagnostic", () => {
  const result = deserializeScore("{not json");
  assert.deepEqual(result.diagnostics.map((diagnostic) => diagnostic.code), ["INVALID_JSON"]);
});

test("serialization refuses a score with validation errors", () => {
  const score = validScore();
  score.parts[0].staves[0].measures[0].voices[0].events[0].duration = fraction(0, 1);
  assert.throws(() => serializeScore(score), (error) => {
    assert.equal(error.name, "ScoreSerializationError");
    assert.ok(error.diagnostics.some((diagnostic) => diagnostic.code === "INVALID_DURATION"));
    return true;
  });
});

test("validation does not modify the input", () => {
  const score = validScore();
  const before = structuredClone(score);
  validateScore(score);
  assert.deepEqual(score, before);
});
