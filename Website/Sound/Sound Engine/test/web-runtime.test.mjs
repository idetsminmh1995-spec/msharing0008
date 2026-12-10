import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const runtimeRoot = resolve(packageRoot, "../../Web/Web");

test("browser Sound Engine bundle exposes the public host API without unresolved module imports", async () => {
  const bundle = await readFile(resolve(runtimeRoot, "sound-engine.js"), "utf8");
  for (const name of ["SOUND_ENGINE_VERSION", "SOUND_FONT_MODELS", "SOUND_ENGINE_MANIFEST_URL", "loadSoundFontManifest", "parseSoundFontManifest", "soundFontModelsFromManifest", "soundFontAssetUrl", "R2SoundFontLoader", "SoundEngine", "SpessaSynthBrowserBackend", "buildPlaybackEvents"]) {
    assert.ok(bundle.includes(name), `Missing browser public export: ${name}`);
  }
  assert.deepEqual(bundle.match(/\bimport\s*(?:\(|["'{*])/g) || [], [], "Browser bundle should not retain imports");
});

test("browser worklet byte hash matches the pinned spessasynth_lib distribution", async () => {
  const manifest = JSON.parse(await readFile(resolve(runtimeRoot, "sound-engine-manifest.json"), "utf8"));
  const [published, source] = await Promise.all([
    readFile(resolve(runtimeRoot, manifest.worklet)),
    readFile(resolve(packageRoot, "node_modules/spessasynth_lib/dist/spessasynth_processor.min.js")),
  ]);
  assert.deepEqual(published, source);
  assert.equal(createHash("sha256").update(published).digest("hex"), manifest.workletSha256);
});

test("browser backend connects the synthesizer to the audio destination", async () => {
  const bundle = await readFile(resolve(runtimeRoot, "sound-engine.js"), "utf8");
  assert.match(bundle, /synth\.connect\(this\.context\.destination\)/);
});
