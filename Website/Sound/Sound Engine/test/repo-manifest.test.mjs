import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import {
  loadSoundFontManifest,
  parseSoundFontManifest,
  RepoSoundFontLoader,
  SOUND_FONT_MODELS,
  soundFontModelsFromManifest,
  soundFontUrl,
} from "../dist/index.js";

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = resolve(packageRoot, "assets/soundfonts/manifest.json");
const fixtureBytes = new Uint8Array([1, 2, 3, 4]);
const fixtureHash = createHash("sha256").update(fixtureBytes).digest("hex");
const fixtureModel = {
  id: "fixture",
  displayName: "Fixture SoundFont",
  format: "sf2",
  path: "fixtures/fixture.sf2",
  bytes: fixtureBytes.byteLength,
  sha256: fixtureHash,
  licenseId: "MIT",
  sourceUrl: "https://example.test/fixture.sf2",
};
const fixtureModels = soundFontModelsFromManifest(parseSoundFontManifest({ version: 1, models: [fixtureModel] }));

function response(bytes = fixtureBytes, status = 200) {
  return new Response(bytes, { status, headers: { "content-length": String(bytes.byteLength) } });
}

test("committed repository manifest is valid and contains only acquired assets", async () => {
  const manifest = parseSoundFontManifest(JSON.parse(await readFile(manifestPath, "utf8")));
  assert.deepEqual(manifest.models, Object.values(SOUND_FONT_MODELS));
  assert.deepEqual(manifest.models.map(({ id }) => id), ["muse-score-general"]);
  assert.equal(manifest.models[0].licenseId, "MIT");
  assert.equal(manifest.models[0].path, "../../Sound/Sound Engine/assets/soundfonts/MuseScore_General/MuseScore_General.sf2");
});

test("manifest loader fetches and validates a repository model list", async () => {
  let requested = "";
  const manifest = await loadSoundFontManifest("https://example.test/assets/soundfonts/manifest.json", async (url) => {
    requested = String(url);
    return new Response(JSON.stringify({ version: 1, models: [fixtureModel] }), { status: 200 });
  });
  assert.equal(requested, "https://example.test/assets/soundfonts/manifest.json");
  assert.equal(manifest.models[0].id, "fixture");
});

test("manifest parser rejects missing files, unsafe paths, bad sizes, and bad hashes", () => {
  const base = { id: "bad", displayName: "Bad", format: "sf2", path: "fixtures/bad.sf2", bytes: 2, sha256: "a".repeat(64), licenseId: "MIT", sourceUrl: "https://example.test" };
  assert.throws(() => parseSoundFontManifest({ version: 1, models: [{ ...base, path: "" }] }), /path/);
  assert.throws(() => parseSoundFontManifest({ version: 1, models: [{ ...base, bytes: 0 }] }), /bytes/);
  assert.throws(() => parseSoundFontManifest({ version: 1, models: [{ ...base, sha256: "bad" }] }), /sha256/);
  assert.throws(() => parseSoundFontManifest({ version: 1, models: [{ ...base, licenseId: "" }] }), /licenseId/);
});

test("repository loader verifies a generated fixture and reports streaming progress", async () => {
  const progress = [];
  let requested = "";
  const loader = new RepoSoundFontLoader(async (url) => {
    requested = String(url);
    return response();
  }, fixtureModels, (id) => soundFontUrl(id, fixtureModels, "https://example.test/Web/sound-engine.js"));
  const bytes = await loader.load("fixture", undefined, (update) => progress.push(update));
  assert.equal(requested, "https://example.test/Web/fixtures/fixture.sf2");
  assert.deepEqual([...new Uint8Array(bytes)], [1, 2, 3, 4]);
  assert.ok(progress.length >= 1);
  assert.equal(progress.at(-1).loadedBytes, 4);
  assert.equal(progress.at(-1).totalBytes, 4);
});

test("repository loader reports 404 and hash mismatch clearly", async () => {
  const missing = new RepoSoundFontLoader(async () => response(new Uint8Array(), 404), fixtureModels);
  await assert.rejects(missing.load("fixture"), /SOUNDFONT_FETCH_FAILED: 404/);
  const mismatchModels = { fixture: { ...fixtureModel, sha256: "0".repeat(64) } };
  const mismatch = new RepoSoundFontLoader(async () => response(), mismatchModels);
  await assert.rejects(mismatch.load("fixture"), /SOUNDFONT_HASH_MISMATCH/);
});

test("repository loader forwards AbortSignal to same-origin fetch", async () => {
  const controller = new AbortController();
  let requestedSignal;
  const loader = new RepoSoundFontLoader(async (_url, init) => {
    requestedSignal = init?.signal;
    return response();
  }, fixtureModels);
  await loader.load("fixture", controller.signal);
  assert.equal(requestedSignal, controller.signal);
});
