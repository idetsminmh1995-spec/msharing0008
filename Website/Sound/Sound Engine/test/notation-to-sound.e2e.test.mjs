import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { RepoSoundFontLoader, SoundEngine } from "../dist/index.js";

const fixtureBytes = new Uint8Array([83, 70, 50, 0]);
const fixtureModel = {
  id: "fixture",
  displayName: "Generated fixture SoundFont",
  format: "sf2",
  path: "fixtures/generated.sf2",
  bytes: fixtureBytes.byteLength,
  sha256: createHash("sha256").update(fixtureBytes).digest("hex"),
  licenseId: "MIT",
  sourceUrl: "https://example.test/generated.sf2",
};

const score = {
  schemaVersion: 1,
  id: "notation-to-sound",
  title: "Notation to Sound",
  instruments: [{ id: "i1", name: "Piano", midiProgram: 0 }],
  parts: [{
    id: "p1",
    name: "Piano",
    instrumentId: "i1",
    staves: [{
      id: "s1",
      number: 1,
      measures: [{
        id: "m1",
        number: "1",
        length: { numerator: 4, denominator: 4 },
        attributes: { time: { beats: 4, beatUnit: 4 }, key: { fifths: 0 }, clef: { sign: "G", line: 2 } },
        voices: [{
          id: "v1",
          number: 1,
          events: [{
            kind: "chord",
            id: "c1",
            position: { numerator: 0, denominator: 1 },
            duration: { numerator: 1, denominator: 4 },
            writtenDuration: { base: 4 },
            tones: [
              { id: "t1", pitch: { step: "C", alter: 0, octave: 4 }, soundingPitch: { step: "C", alter: 0, octave: 4 } },
              { id: "t2", pitch: { step: "E", alter: 0, octave: 4 }, soundingPitch: { step: "E", alter: 0, octave: 4 } },
              { id: "t3", pitch: { step: "G", alter: 0, octave: 4 }, soundingPitch: { step: "G", alter: 0, octave: 4 } },
            ],
          }],
        }],
      }],
    }],
  }],
};

test("Notation Engine timeline reaches Sound Engine backend after repository SoundFont load", async () => {
  const loadedBytes = [];
  const scheduled = [];
  const loader = new RepoSoundFontLoader(async () => new Response(fixtureBytes, {
    status: 200,
    headers: { "content-length": String(fixtureBytes.byteLength) },
  }), { fixture: fixtureModel }, () => "https://example.test/fixtures/generated.sf2");
  const backend = {
    async loadSoundFont(bytes) { loadedBytes.push(new Uint8Array(bytes)); },
    schedule(event) { scheduled.push(event); },
    stop() {},
    unload() {},
  };
  const engine = new SoundEngine(loader, backend);

  await engine.load("fixture");
  assert.equal(engine.status, "ready");
  assert.deepEqual([...loadedBytes[0]], [...fixtureBytes]);

  const result = engine.play(score);
  assert.deepEqual(result.diagnostics, []);
  assert.equal(engine.status, "playing");
  assert.deepEqual(scheduled.filter(({ type }) => type === "note-on").map(({ midiNote, timeSeconds }) => ({ midiNote, timeSeconds })), [
    { midiNote: 60, timeSeconds: 0 },
    { midiNote: 64, timeSeconds: 0 },
    { midiNote: 67, timeSeconds: 0 },
  ]);
  assert.equal(scheduled.filter(({ type }) => type === "note-off").length, 3);
});
