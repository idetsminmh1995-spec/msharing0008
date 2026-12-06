import assert from "node:assert/strict";
import test from "node:test";
import * as engine from "../dist/index.js";

test("the public entry point loads", () => {
  assert.equal(typeof engine, "object");
});

test("the baseline does not require browser globals", () => {
  assert.equal(typeof globalThis.document, "undefined");
  assert.equal(typeof globalThis.window, "undefined");
});
