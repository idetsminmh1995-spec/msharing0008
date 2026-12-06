import assert from "node:assert/strict";
import { copyFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";
import * as engine from "../dist/index.js";

const mirror = new URL("../../../Web/Web/notation-engine.js", import.meta.url);
const fixtures = new URL("./fixtures/", import.meta.url);

test("the published ESM mirror renders byte-identical output to the canonical build", async () => {
  const temporary = join(tmpdir(), `notation-engine-parity-${process.pid}.mjs`);
  await copyFile(mirror, temporary);
  try {
    const published = await import(pathToFileURL(temporary).href);
    assert.equal(published.BRAVURA_VERSION, engine.BRAVURA_VERSION);
    assert.equal(published.SMUFL_FONT_NAME, engine.SMUFL_FONT_NAME);
    assert.deepEqual(Object.keys(published.SMUFL_GLYPH_DATA).sort(), Object.keys(engine.SMUFL_GLYPH_DATA).sort());

    const documents = [JSON.parse(await readFile(new URL("phase-4-geometry.json", fixtures), "utf8"))];
    const parsed = engine.parseMusicXml(await readFile(new URL("phase-7-linked-tablature.musicxml", fixtures), "utf8"));
    assert.ok(parsed.document);
    documents.push(parsed.document);

    for (const document of documents) {
      const canonical = engine.renderScoreSvg(engine.engraveScore(document).geometry, { document });
      const mirrored = published.renderScoreSvg(published.engraveScore(document).geometry, { document });
      assert.deepEqual(mirrored.diagnostics, canonical.diagnostics);
      assert.equal(mirrored.svg, canonical.svg);
    }
  } finally {
    await rm(temporary, { force: true });
  }
});
