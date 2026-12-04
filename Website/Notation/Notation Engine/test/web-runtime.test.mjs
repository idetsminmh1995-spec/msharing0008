import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const distRoot = fileURLToPath(new URL("../dist/", import.meta.url));
const webRuntimeRoot = fileURLToPath(new URL("../../../Web/Web/notation-engine/", import.meta.url));

async function collectJavaScript(directory, root = directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await collectJavaScript(path, root));
    else if (entry.isFile() && entry.name.endsWith(".js")) files.push(relative(root, path));
  }
  return files.sort();
}

test("published Web ESM runtime exactly mirrors every compiled Engine module", async () => {
  const [engineFiles, webFiles] = await Promise.all([
    collectJavaScript(distRoot),
    collectJavaScript(webRuntimeRoot),
  ]);
  assert.deepEqual(webFiles, engineFiles, "the static Web root must include the complete compiled ESM import graph");
  for (const file of engineFiles) {
    assert.equal(
      await readFile(join(webRuntimeRoot, file), "utf8"),
      await readFile(join(distRoot, file), "utf8"),
      `the published Web module ${file} must match the Engine build`,
    );
  }
  const runtime = await import("../dist/index.js");
  assert.equal(typeof runtime.renderScoreLayoutSvg, "function");
});
