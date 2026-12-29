import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repoRoot = resolve(packageRoot, "../../..");

async function read(relativePath) {
  return readFile(resolve(repoRoot, relativePath), "utf8");
}

test("repository SoundFont delivery has no active R2 loader or URL references", async () => {
  const [source, editor, drumStudio, deviceCheck] = await Promise.all([
    read("Website/Sound/Sound Engine/src/index.ts"),
    read("Website/Web/Web/notation-editor.js"),
    read("Website/Web/Web/drum-studio.js"),
    read("Website/Web/Web/device-audio-check.js"),
  ]);
  const activeSources = `${source}\n${editor}\n${drumStudio}\n${deviceCheck}`;
  assert.doesNotMatch(activeSources, /R2SoundFontLoader|R2_PUBLIC_BASE|r2\.dev|soundFontAssetUrl|r2\/SoundEngine/);
  assert.match(source, /class RepoSoundFontLoader/);
  assert.match(editor, /new RepoSoundFontLoader\(\)/);
  assert.match(drumStudio, /new RepoSoundFontLoader\(\)/);
  assert.match(deviceCheck, /new RepoSoundFontLoader\(\)/);
});

test("notation editor does not fetch a large SoundFont during render", async () => {
  const editor = await read("Website/Web/Web/notation-editor.js");
  assert.doesNotMatch(editor, /function render\(\)[\\s\\S]*scheduleSoundPreload\(\);/);
  assert.doesNotMatch(editor, /loadSound\("ms-basic"\)/);
  assert.match(editor, /loadSound\("muse-score-general"\)/);
});
