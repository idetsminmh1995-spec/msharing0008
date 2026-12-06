import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import test from "node:test";

const distEntry = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const canonicalBundle = fileURLToPath(new URL("../dist/notation-engine.js", import.meta.url));
const webRuntimeBundle = fileURLToPath(new URL("../../../Web/Web/notation-engine.js", import.meta.url));
const legacyWebRuntimeDirectory = fileURLToPath(new URL("../../../Web/Web/notation-engine/", import.meta.url));

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

test("published Web runtime is one bundle derived from the canonical Engine build", async () => {
  assert.equal(await exists(legacyWebRuntimeDirectory), false, "the Web root must not contain a second notation-engine module tree");
  assert.equal(await exists(canonicalBundle), true, "the Engine package must contain the canonical browser bundle");
  assert.equal(await exists(webRuntimeBundle), true, "the Web root must contain the published notation-engine.js copy");

  const [engine, canonical, published] = await Promise.all([
    import(distEntry),
    readFile(canonicalBundle, "utf8"),
    readFile(webRuntimeBundle, "utf8"),
  ]);
  assert.equal(published, canonical, "the published copy must be byte-identical to the canonical Engine bundle");
  assert.ok(canonical.includes("NOTATION_ENGINE_VERSION"), "the browser bundle must include the Engine public boundary");
  assert.equal(typeof engine.renderScoreLayoutSvg, "function");
  assert.equal(typeof engine.parseMusicXml, "function");
});
