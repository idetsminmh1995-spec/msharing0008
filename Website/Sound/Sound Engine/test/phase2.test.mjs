import test from "node:test";
import assert from "node:assert/strict";
import { DeterministicToneBackend } from "../dist/index.js";

const event = (type, channel, midiNote, program = 0, timeSeconds = 0) => ({
  type,
  partId: "part",
  eventId: `${type}-${midiNote}`,
  channel,
  program,
  midiNote,
  timeSeconds,
  durationSeconds: 0.25,
  velocity: 0.8,
});

test("Phase 2 fixture renders a reproducible test tone", async () => {
  const first = new DeterministicToneBackend();
  const second = new DeterministicToneBackend();
  await first.loadSoundFont(new ArrayBuffer(8));
  await second.loadSoundFont(new ArrayBuffer(8));
  assert.deepEqual(first.renderTone({ program: 0 }), second.renderTone({ program: 0 }));
  assert.equal(first.renderTone({ sampleRate: 8000, durationSeconds: 0.25 }).samples.length, 2000);
});

test("Phase 2 fixture keeps preset/program selection deterministic", async () => {
  const backend = new DeterministicToneBackend();
  await backend.loadSoundFont(new ArrayBuffer(8));
  const piano = backend.renderTone({ program: 0 });
  const strings = backend.renderTone({ program: 48 });
  assert.equal(piano.presetProgram, 0);
  assert.equal(strings.presetProgram, 48);
  assert.notDeepEqual(piano.samples, strings.samples);
});

test("Phase 2 fixture rejects empty or unloaded SoundFont use", async () => {
  const backend = new DeterministicToneBackend();
  await assert.rejects(backend.loadSoundFont(new ArrayBuffer(0)), /SOUNDFONT_EMPTY/);
  assert.throws(() => backend.schedule(event("note-on", 0, 60)), /SOUNDFONT_BACKEND_NOT_LOADED/);
});

test("Phase 2 fixture preserves scheduled program and audio-clock timing", async () => {
  const backend = new DeterministicToneBackend();
  await backend.loadSoundFont(new ArrayBuffer(8));
  backend.schedule(event("note-on", 0, 60, 48, 1.25));
  backend.schedule(event("note-off", 0, 60, 48, 1.75));
  assert.deepEqual(backend.scheduledEvents.map(({ type, program, timeSeconds }) => ({ type, program, timeSeconds })), [
    { type: "note-on", program: 48, timeSeconds: 1.25 },
    { type: "note-off", program: 48, timeSeconds: 1.75 },
  ]);
});

test("Phase 2 fixture enforces a measurable polyphony limit and cleanup", async () => {
  const backend = new DeterministicToneBackend(2);
  await backend.loadSoundFont(new ArrayBuffer(8));
  backend.schedule(event("note-on", 0, 60));
  backend.schedule(event("note-on", 0, 62));
  assert.throws(() => backend.schedule(event("note-on", 0, 64)), /SYNTH_POLYPHONY_LIMIT/);
  backend.stop();
  backend.schedule(event("note-on", 0, 64));
  backend.unload();
  assert.equal(backend.isLoaded, false);
  assert.equal(backend.scheduledEvents.length, 0);
});

test("Phase 2 fixture accepts controller changes without touching active notes", async () => {
  const backend = new DeterministicToneBackend();
  await backend.loadSoundFont(new ArrayBuffer(8));
  backend.schedule(event("note-on", 0, 60));
  backend.schedule({ ...event("controller-change", 0, 0), controller: 64, value: 127, durationSeconds: 0, velocity: 0 });
  backend.schedule({ ...event("pitch-bend", 0, 0), value: 0.5, durationSeconds: 0, velocity: 0 });
  backend.schedule(event("note-on", 0, 62));
  assert.deepEqual(backend.scheduledEvents.map(({ type }) => type), ["note-on", "controller-change", "pitch-bend", "note-on"]);
});
