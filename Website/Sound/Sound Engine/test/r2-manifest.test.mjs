import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import {
  loadSoundFontManifest,
  parseSoundFontManifest,
  R2SoundFontLoader,
  SOUND_FONT_MODELS,
  soundFontAssetUrl,
  soundFontModelsFromManifest,
} from "../dist/index.js";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = resolve(packageRoot, "r2/SoundEngine/manifest.json");

test("committed R2 manifest is valid JSON and matches the exported model registry", async () => {
  const manifest = parseSoundFontManifest(JSON.parse(await readFile(manifestPath, "utf8")));
  assert.deepEqual(manifest.models, Object.values(SOUND_FONT_MODELS));
  assert.equal(soundFontModelsFromManifest(manifest)["muse-score-general"].format, "sf2");
});

test("manifest loader fetches and validates a JSON model list", async () => {
  let requested = "";
  const manifest = await loadSoundFontManifest("https://worker.example/api/sound-engine", async (url) => {
    requested = String(url);
    return new Response(JSON.stringify({
      version: 1,
      models: [{
        id: "test-bank",
        displayName: "Test Bank",
        format: "sf2",
        objectKey: "SoundEngine/Test/test.sf2",
        bytes: 2,
        sha256: "a".repeat(64),
        source: "https://example.test/test.sf2",
      }],
    }), { status: 200, headers: { "content-type": "application/json" } });
  });
  assert.equal(requested, "https://worker.example/api/sound-engine");
  assert.equal(manifest.models[0].id, "test-bank");
});

test("manifest parser rejects unsafe object keys and bad sizes", () => {
  assert.throws(() => parseSoundFontManifest({
    version: 1,
    models: [{
      id: "bad", displayName: "Bad", format: "sf2", objectKey: "../secret.sf2",
      bytes: 2, sha256: "a".repeat(64), source: "https://example.test",
    }],
  }), /SOUNDFONT_MANIFEST_INVALID/);
  assert.throws(() => parseSoundFontManifest({
    version: 1,
    models: [{
      id: "bad", displayName: "Bad", format: "sf2", objectKey: "SoundEngine/bad.sf2",
      bytes: 0, sha256: "a".repeat(64), source: "https://example.test",
    }],
  }), /SOUNDFONT_MANIFEST_INVALID/);
});

test("a manifest model can be loaded through the Worker asset route", async () => {
  let requested = "";
  const models = soundFontModelsFromManifest(parseSoundFontManifest({
    version: 1,
    models: [{
      id: "test-bank", displayName: "Test Bank", format: "sf2",
      objectKey: "SoundEngine/Test/test.sf2", bytes: 2,
      sha256: "a".repeat(64), source: "https://example.test/test.sf2",
    }],
  }));
  const loader = new R2SoundFontLoader(
    async (url) => {
      requested = String(url);
      return new Response(new Uint8Array([1, 2]), { status: 200 });
    },
    models,
    (id) => soundFontAssetUrl(id, "https://worker.example"),
  );
  const bytes = await loader.load("test-bank");
  assert.equal(requested, "https://worker.example/api/sound-engine/asset/test-bank");
  assert.deepEqual([...new Uint8Array(bytes)], [1, 2]);
});
