import assert from "node:assert/strict";
import test from "node:test";
import {
  countInSecondsFor,
  countVoiceFileCandidates,
  loadCountVoiceBuffers,
  scheduleCountVoice,
} from "./Web/count-voice.js";

function fakeAudioContext() {
  const starts = [];
  const context = {
    decodeAudioData: async (bytes) => ({ bytes }),
    createBufferSource: () => ({
      buffer: null,
      connect() { return this; },
      start(time) { starts.push(time); },
      stop() {},
    }),
    createOscillator: () => ({ frequency: { value: 0 }, connect() { return this; }, start() {}, stop() {} }),
    createGain: () => ({ gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() { return this; } }),
  };
  return { context, starts };
}

test("count voice candidates prefer the M-prefixed recording in the documented folder", () => {
  const urls = countVoiceFileCandidates("Count Voice 1", 1, "https://r2.example/");
  assert.equal(urls[0], "https://r2.example/Counts%20%20vocal/M1.wav");
  assert.equal(urls[1], "https://r2.example/Counts%20%20vocal/1.wav");
  assert.ok(urls.includes("https://r2.example/Voices/M1.wav"));
});

test("count voice loads one recording per beat and keeps the folder that answered", async () => {
  const requested = [];
  const fetchImpl = async (url) => {
    requested.push(url);
    if (url.includes("Counts%20%20vocal/M1.wav")) return { ok: false };
    if (url.includes("Counts%20%20vocal/1.wav")) return { ok: true, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer };
    if (/Counts%20%20vocal\/M[2-4]\.wav$/.test(url)) return { ok: true, arrayBuffer: async () => new Uint8Array([4, 5, 6]).buffer };
    return { ok: false };
  };
  const { context } = fakeAudioContext();
  const result = await loadCountVoiceBuffers(context, { voice: "Count Voice 1", beats: 4, fetchImpl, baseUrl: "https://r2.example" });
  assert.equal(result.source, "Counts  vocal");
  assert.equal(result.buffers.size, 4);
  assert.ok(requested.some((url) => url.endsWith("/Counts%20%20vocal/M4.wav")));
  assert.equal(result.diagnostics.length, 0);
});

test("count voice reports a missing folder and scheduling falls back to clicks", async () => {
  const fetchImpl = async () => ({ ok: false });
  const { context, starts } = fakeAudioContext();
  const result = await loadCountVoiceBuffers(context, { voice: "Count Voice 1", beats: 4, fetchImpl, baseUrl: "https://r2.example" });
  assert.equal(result.buffers.size, 0);
  assert.equal(result.diagnostics[0].code, "COUNT_VOICE_R2_MISSING");
  const scheduled = scheduleCountVoice(context, {}, result.buffers, { beats: 4, startTime: 10, beatDuration: 0.5 });
  assert.deepEqual(scheduled.missing, [1, 2, 3, 4]);
  assert.equal(scheduled.sources.length, 0);
  assert.equal(starts.length, 0);
});

test("count-in lasts exactly one bar at the score's tempo", () => {
  assert.equal(countInSecondsFor({ beatCount: 4, beatUnit: 4 }, 120), 2);
  assert.equal(countInSecondsFor({ beatCount: 6, beatUnit: 8 }, 120), 3);
  assert.equal(countInSecondsFor({ beatCount: 4, beatUnit: 4 }, 0), 0);
});
