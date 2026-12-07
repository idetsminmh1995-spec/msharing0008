import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

const generatedUrl = new URL("../dist/browser/notation-engine.js", import.meta.url);
const deployedUrl = new URL("../../../Web/Web/notation-engine-public.js", import.meta.url);

test("the deployed standalone Notation Engine bundle matches the canonical browser build", async () => {
  const [generated, deployed] = await Promise.all([
    readFile(generatedUrl),
    readFile(deployedUrl),
  ]);
  assert.deepEqual(deployed, generated);
});
