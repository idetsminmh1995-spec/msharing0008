import assert from "node:assert/strict";
import { test } from "node:test";
import worker, { normalizeSoundEngineManifest } from "../../../Worker/worker.js";

const manifest = {
  version: 1,
  models: [{
    id: "muse-score-general",
    displayName: "MuseScore General SF2",
    format: "sf2",
    objectKey: "SoundEngine/Model 1/MuseScore_General.sf2",
    bytes: 2,
    sha256: "a".repeat(64),
    source: "https://example.test/MuseScore_General.sf2",
    contentType: "audio/x-soundfont",
  }],
};

function fakeBucket(objects) {
  return {
    async get(key) { return objects.get(key) ?? null; },
    async list({ prefix }) {
      return { objects: [...objects.entries()].filter(([key]) => key.startsWith(prefix)).map(([key, value]) => ({ key, size: value.size })) };
    },
  };
}

function jsonObject(value) {
  return { async text() { return JSON.stringify(value); } };
}

function audioObject(bytes) {
  return {
    body: new Uint8Array(bytes),
    size: bytes.length,
    httpMetadata: { contentType: "audio/x-soundfont" },
    httpEtag: '"test-etag"',
  };
}

function request(path) {
  return new Request(`https://worker.example${path}`);
}

test("Sound Engine manifest route returns JSON with Worker asset paths", async () => {
  const env = { SOUND_ENGINE_BUCKET: fakeBucket(new Map([["SoundEngine/manifest.json", jsonObject(manifest)]])) };
  const response = await worker.fetch(request("/api/sound-engine"), env, { waitUntil() {} });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.source, "r2-manifest");
  assert.equal(body.models[0].assetPath, "/api/sound-engine/asset/muse-score-general");
});

test("Sound Engine asset route streams the manifest-selected object", async () => {
  const env = {
    SOUND_ENGINE_BUCKET: fakeBucket(new Map([
      ["SoundEngine/manifest.json", jsonObject(manifest)],
      ["SoundEngine/Model 1/MuseScore_General.sf2", audioObject([1, 2, 3])],
    ])),
  };
  const response = await worker.fetch(request("/api/sound-engine/asset/muse-score-general"), env, { waitUntil() {} });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "audio/x-soundfont");
  assert.equal(response.headers.get("etag"), '"test-etag"');
  assert.deepEqual([...new Uint8Array(await response.arrayBuffer())], [1, 2, 3]);
});

test("missing manifest and unknown model are named JSON errors", async () => {
  const empty = { SOUND_ENGINE_BUCKET: fakeBucket(new Map()) };
  const missing = await worker.fetch(request("/api/sound-engine"), empty, { waitUntil() {} });
  assert.equal(missing.status, 404);
  assert.equal((await missing.json()).code, "SOUND_ENGINE_MANIFEST_MISSING");

  const env = { SOUND_ENGINE_BUCKET: fakeBucket(new Map([["SoundEngine/manifest.json", jsonObject(manifest)]])) };
  const unknown = await worker.fetch(request("/api/sound-engine/asset/not-a-model"), env, { waitUntil() {} });
  assert.equal(unknown.status, 404);
  assert.equal((await unknown.json()).code, "SOUND_ENGINE_MODEL_NOT_FOUND");
});

test("Sound Engine inventory lists R2 objects as JSON", async () => {
  const env = {
    SOUND_ENGINE_BUCKET: fakeBucket(new Map([
      ["SoundEngine/Model 1/MuseScore_General.sf2", audioObject([1, 2])],
      ["SoundEngine/README.txt", { size: 4 }],
    ])),
  };
  const response = await worker.fetch(request("/api/sound-engine/inventory"), env, { waitUntil() {} });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.deepEqual(body.objects.map((object) => object.key), ["SoundEngine/Model 1/MuseScore_General.sf2", "SoundEngine/README.txt"]);
});

test("manifest normalization rejects a model outside the SoundEngine prefix", () => {
  assert.throws(() => normalizeSoundEngineManifest({
    version: 1,
    models: [{ id: "bad", objectKey: "Other/bad.sf2" }],
  }), /SOUND_ENGINE_MANIFEST_INVALID/);
});
