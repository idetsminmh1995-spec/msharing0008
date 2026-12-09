import assert from "node:assert/strict";
import test from "node:test";
import { DRUM_PADS, activeDrumPads, drumHitsFromEvents, drumPadFor } from "./Web/drum-visuals.js";

test("General MIDI drum notes map to the six kit pads and Perc", () => {
  assert.equal(drumPadFor(36), 0);
  assert.equal(drumPadFor(38), 1);
  assert.equal(drumPadFor(46), 2);
  assert.equal(drumPadFor(48), 3);
  assert.equal(drumPadFor(57), 4);
  assert.equal(drumPadFor(59), 5);
  assert.equal(drumPadFor(56), 6);
  assert.equal(DRUM_PADS.length, 7);
});

test("only drum note-on events become timed pad hits", () => {
  const hits = drumHitsFromEvents([
    { type: "note-on", midiNote: 36, timeSeconds: 0.5, velocity: 0.9 },
    { type: "note-off", midiNote: 36, timeSeconds: 1 },
    { type: "note-on", midiNote: 60, timeSeconds: 0.25 },
    { type: "note-on", midiNote: 38, timeSeconds: 0.75 },
  ]);
  assert.deepEqual(hits, [
    { timeSeconds: 0.25, padIndex: 6, velocity: 0.8 },
    { timeSeconds: 0.5, padIndex: 0, velocity: 0.9 },
    { timeSeconds: 0.75, padIndex: 1, velocity: 0.8 },
  ]);
});

test("a pad fades over the hit window and keeps the strongest overlap", () => {
  const hits = [{ timeSeconds: 0.5, padIndex: 0, velocity: 0.9 }, { timeSeconds: 0.6, padIndex: 0, velocity: 0.4 }];
  const atStart = activeDrumPads(hits, 0.5);
  assert.equal(atStart[0], 0.9);
  assert.equal(activeDrumPads(hits, 0.9)[0], 0);
  assert.ok(Math.abs(activeDrumPads(hits, 0.61)[0] - 0.5464285714285715) < 1e-12);
});
