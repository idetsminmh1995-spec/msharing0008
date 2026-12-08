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
  assert.equal(engine.status, "error");
});

test("Phase 5 provides deterministic repeated-play, pause/resume, seek, and stop lifecycle", async () => {
  let now = 100;
  const scheduled = [];
  const backend = {
    loadSoundFont: async () => {},
    schedule: (event) => scheduled.push(event),
    stop: () => { scheduled.length = 0; },
    unload: () => { scheduled.length = 0; },
  };
  const engine = new SoundEngine(
    { load: async () => new ArrayBuffer(8) },
    backend,
    { nowSeconds: () => now },
  );
  const score = {
    schemaVersion: 1,
    id: "lifecycle-score",
    title: "Lifecycle",
    parts: [{
      id: "part", name: "Part", instrument: { name: "Piano", family: "keyboard" }, staves: [{
        id: "staff", name: "Staff", measures: [{
          id: "m1", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
          tempo: { beatsPerMinute: 120, beatUnit: 4 }, voices: [{ id: "voice", events: [{
            kind: "note", id: "n1", duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 0, denominator: 4 }, pitch: { step: "C", alter: 0, octave: 4 },
          }] }],
        }],
      }],
    }],
  };
  await engine.load("muse-score-general");
  assert.equal(engine.status, "ready");
  const result = engine.play(score);
  assert.equal(engine.status, "playing");
  assert.equal(engine.durationSeconds, 0.5);
  assert.equal(scheduled.length, result.events.length);

  now = 100.25;
  engine.pause();
  assert.equal(engine.status, "paused");
  assert.equal(engine.positionSeconds, 0.25);
  assert.equal(scheduled.length, 0);

  engine.resume();
  assert.equal(engine.status, "playing");
  assert.deepEqual(scheduled.map(({ type, timeSeconds }) => ({ type, timeSeconds })), [{ type: "note-off", timeSeconds: 0.25 }]);

  engine.seek(0);
  assert.equal(engine.positionSeconds, 0);
  assert.deepEqual(scheduled.map(({ type, timeSeconds }) => ({ type, timeSeconds })), [
    { type: "note-on", timeSeconds: 0 },
    { type: "note-off", timeSeconds: 0.5 },
  ]);
  engine.stop();
  assert.equal(engine.status, "stopped");
  assert.equal(scheduled.length, 0);
  assert.throws(() => engine.seek(-1), /INVALID_SEEK_POSITION/);
});

test("SoundEngine forwards an output node to the backend", async () => {
  let connected = null;
  const backend = {
    loadSoundFont: async () => {},
    schedule: () => {},
    stop: () => {},
    unload: () => {},
    connectOutput: (node) => { connected = node; },
  };
  const engine = new SoundEngine({ load: async () => new ArrayBuffer(8) }, backend);
  const node = { channelCount: 2 };
  engine.connectOutput(node);
  assert.equal(connected, node);
});
