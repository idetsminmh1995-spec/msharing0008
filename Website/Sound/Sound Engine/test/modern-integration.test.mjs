import test from "node:test";
import assert from "node:assert/strict";
import { buildPlaybackEvents, SoundEngine } from "../dist/index.js";

const modernScore = (event, options = {}) => ({
  schemaVersion: 1, id: "modern", title: "Modern",
  instruments: [{ id: "i1", name: "Violin", midiProgram: 40, ...(options.bank === undefined ? {} : { midiBank: options.bank }), ...(options.percussion ? { percussion: true } : {}) }],
  parts: [{ id: "p1", name: "Violin", instrumentId: "i1", staves: [{ id: "s1", number: 1, measures: [{
    id: "m1", number: "1", length: { numerator: 4, denominator: 4 },
    attributes: { time: { beats: 4, beatUnit: 4 }, key: { fifths: 0 }, clef: { sign: "G", line: 2 } },
    directions: [{ id: "d1", position: { numerator: 0, denominator: 1 }, kind: "dynamic", value: "mf" }],
    voices: [{ id: "v1", number: 1, events: [event] }],
  }] }] }],
});

const note = (extra = {}) => ({
  kind: "note", id: "n1", position: { numerator: 0, denominator: 1 },
  duration: { numerator: 1, denominator: 4 }, writtenDuration: { base: 4 },
  pitch: { step: "C", alter: 0, octave: 4 }, soundingPitch: { step: "C", alter: 0, octave: 4 }, ...extra,
});

test("modern scores use the Notation playback timeline and instrument program", () => {
  const result = buildPlaybackEvents(modernScore(note({ articulations: ["staccato"] })));
  assert.equal(result.events[0].program, 40);
  assert.equal(result.events[0].channel, 0);
  assert.equal(result.events[0].velocity, 0.68);
  assert.equal(result.events[1].timeSeconds, 0.25);
});

test("modern scores schedule grace notes before the main onset", () => {
  const result = buildPlaybackEvents(modernScore(note({ grace: true, id: "g1", position: { numerator: 1, denominator: 4 } })));
  assert.equal(result.events[0].timeSeconds, 0.46875);
  assert.equal(result.events[1].timeSeconds, 0.5);
});

test("modern percussion uses channel 10 even without a family field", () => {
  const result = buildPlaybackEvents(modernScore(note(), { percussion: true }));
  assert.equal(result.events[0].channel, 9);
});

test("modern scores follow Notation navigation targets", () => {
  const measure = (id, number, midi, navigation) => ({
    id, number, length: { numerator: 4, denominator: 4 },
    attributes: { time: { beats: 4, beatUnit: 4 }, key: { fifths: 0 }, clef: { sign: "G", line: 2 } },
    ...(navigation === undefined ? {} : { navigation: [navigation] }),
    voices: [{ id: `${id}-v`, number: 1, events: [{
      kind: "note", id: `${id}-n`, position: { numerator: 0, denominator: 1 }, duration: { numerator: 1, denominator: 4 },
      writtenDuration: { base: 4 }, pitch: { step: "C", alter: 0, octave: 4 }, soundingPitch: { step: "C", alter: 0, octave: 4 },
    }] }],
  });
  const score = {
    schemaVersion: 1, id: "nav", title: "Nav", instruments: [{ id: "i1", name: "Violin", midiProgram: 40 }],
    parts: [{ id: "p1", name: "Violin", instrumentId: "i1", staves: [{ id: "s1", number: 1, measures: [
      measure("m1", "1", 60),
      measure("m2", "2", 62, { kind: "fine" }),
      measure("m3", "3", 64),
    ] }] }],
  };
  const result = buildPlaybackEvents(score);
  assert.deepEqual(result.events.filter(({ type }) => type === "note-on").map(({ midiNote }) => midiNote), [60, 60]);
});

test("modern scores interpolate crescendo hairpins", () => {
  const measure = (id, number, extra = {}) => ({
    id, number, length: { numerator: 4, denominator: 4 },
    attributes: { time: { beats: 4, beatUnit: 4 }, key: { fifths: 0 }, clef: { sign: "G", line: 2 } },
    voices: [{ id: `${id}-v`, number: 1, events: [{
      kind: "note", id: `${id}-n`, position: { numerator: 1, denominator: 4 }, duration: { numerator: 1, denominator: 4 },
      writtenDuration: { base: 4 }, pitch: { step: "C", alter: 0, octave: 4 }, soundingPitch: { step: "C", alter: 0, octave: 4 },
    }] }],
    ...extra,
  });
  const score = {
    schemaVersion: 1, id: "hairpin", title: "Hairpin", instruments: [{ id: "i1", name: "Violin", midiProgram: 40 }],
    parts: [{ id: "p1", name: "Violin", instrumentId: "i1", staves: [{ id: "s1", number: 1, measures: [
      measure("m1", "1", { directions: [
        { id: "p", position: { numerator: 0, denominator: 1 }, kind: "dynamic", value: "p" },
        { id: "cresc", position: { numerator: 0, denominator: 1 }, kind: "hairpin", value: "crescendo" },
      ] }),
      measure("m2", "2", { directions: [
        { id: "stop", position: { numerator: 0, denominator: 1 }, kind: "hairpin", value: "stop" },
        { id: "f", position: { numerator: 0, denominator: 1 }, kind: "dynamic", value: "f" },
      ] }),
    ] }] }],
  };
  const result = buildPlaybackEvents(score);
  const first = result.events.find(({ type, partId }) => type === "note-on" && partId === "p1");
  assert.equal(first.velocity, 0.515);
});

test("modern scores carry the declared MIDI bank", () => {
  const result = buildPlaybackEvents(modernScore(note(), { bank: 1 }));
  assert.equal(result.events[0].bank, 1);
});

test("SoundEngine reaches an explicit ended state at the timeline end", async () => {
  let now = 0;
  let ended = 0;
  const backend = { loadSoundFont: async () => {}, schedule() {}, stop() {}, unload() {} };
  const engine = new SoundEngine({ load: async () => new ArrayBuffer(4) }, backend, { nowSeconds: () => now, onEnded: () => { ended += 1; } });
  await engine.load("fluid-r3-gm");
  engine.play(modernScore(note()));
  now = 10;
  assert.equal(engine.status, "ended");
  assert.equal(engine.positionSeconds, 0.5);
  assert.equal(ended, 1);
});

test("SoundEngine falls back to the full General MIDI name catalog", () => {
  const score = modernScore(note());
  score.instruments = [{ id: "i1", name: "Flute" }];
  const result = buildPlaybackEvents(score);
  assert.equal(result.events[0].program, 73);
});

test("SoundEngine load honours an abort signal without marking a model loaded", async () => {
  const controller = new AbortController();
  controller.abort();
  const loader = { load: async () => { throw new DOMException("Aborted", "AbortError"); } };
  const backend = { loadSoundFont: async () => {}, schedule() {}, stop() {}, unload() {} };
  const engine = new SoundEngine(loader, backend);
  await assert.rejects(engine.load("fluid-r3-gm", { signal: controller.signal }));
  assert.equal(engine.status, "idle");
  assert.equal(engine.model, null);
});
