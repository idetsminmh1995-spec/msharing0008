import test from "node:test";
import assert from "node:assert/strict";
import { R2SoundFontLoader, SoundEngine, soundFontUrl } from "../dist/index.js";

const response = ({ ok = true, status = 200, statusText = "OK", bytes = new ArrayBuffer(0) } = {}) => ({
  ok,
  status,
  statusText,
  arrayBuffer: async () => bytes,
});

test("Phase 5 keeps R2 fetch failures and size mismatches deterministic", async () => {
  const failed = new R2SoundFontLoader(async () => response({ ok: false, status: 503, statusText: "Unavailable" }));
  await assert.rejects(failed.load("muse-score-general"), /SOUNDFONT_FETCH_FAILED: 503 Unavailable/);

  const mismatched = new R2SoundFontLoader(async () => response({ bytes: new ArrayBuffer(1) }));
  await assert.rejects(mismatched.load("fluid-r3-gm"), /SOUNDFONT_SIZE_MISMATCH: expected 148398306, received 1/);
});

test("Phase 5 forwards cancellation to the R2 loader without exposing credentials", async () => {
  const controller = new AbortController();
  let requestedUrl;
  let requestedSignal;
  const loader = new R2SoundFontLoader(async (input, init) => {
    requestedUrl = String(input);
    requestedSignal = init?.signal;
    return response({ ok: false, status: 499, statusText: "Cancelled" });
  });
  await assert.rejects(loader.load("ms-basic", controller.signal), /SOUNDFONT_FETCH_FAILED: 499 Cancelled/);
  assert.equal(requestedUrl, soundFontUrl("ms-basic"));
  assert.equal(requestedSignal, controller.signal);
  assert.doesNotMatch(requestedUrl, /access[_-]?key|secret|token/i);
});

test("Phase 5 does not report a model as loaded when backend loading fails", async () => {
  const backend = {
    loadSoundFont: async () => { throw new Error("BACKEND_FIXTURE_FAILED"); },
    schedule() {},
    stop() {},
    unload() {},
  };
  const engine = new SoundEngine({ load: async () => new ArrayBuffer(8) }, backend);
  await assert.rejects(engine.load("muse-score-general"), /BACKEND_FIXTURE_FAILED/);
  assert.equal(engine.model, null);
});
