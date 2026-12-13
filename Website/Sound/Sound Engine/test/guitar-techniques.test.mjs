import test from "node:test";
import assert from "node:assert/strict";
import { buildPlaybackEvents } from "../dist/index.js";

function scoreWith(event) {
  return {
    schemaVersion: 1, id: "guitar-techniques", title: "Guitar techniques",
    instruments: [{ id: "i1", name: "Electric Guitar", midiProgram: 27 }],
    parts: [{ id: "p1", name: "Electric Guitar", instrumentId: "i1", staves: [{ id: "s1", number: 1, measures: [{
      id: "m1", number: "1", length: { numerator: 4, denominator: 4 },
      attributes: { time: { beats: 4, beatUnit: 4 }, key: { fifths: 0 }, clef: { sign: "G", line: 2 } },
      voices: [{ id: "v1", number: 1, events: [event] }],
    }] }] }],
  };
}

function note(extra = {}) {
  return {
    kind: "note", id: "n1", position: { numerator: 0, denominator: 1 },
    duration: { numerator: 1, denominator: 4 }, writtenDuration: { base: 4 },
    pitch: { step: "E", alter: 0, octave: 4 }, soundingPitch: { step: "E", alter: 0, octave: 4 }, ...extra,
  };
}

test("a bend becomes a pitch-bend ramp and a vibrato becomes CC1", () => {
  const bend = buildPlaybackEvents(scoreWith(note({ guitarTechniques: [{ kind: "bend", alter: 2 }] }))).events;
  assert.deepEqual(bend.filter(({ type }) => type === "pitch-bend").map(({ value }) => value), [0, 1, 0]);
  const vibrato = buildPlaybackEvents(scoreWith(note({ guitarTechniques: [{ kind: "vibrato", type: "start" }] }))).events;
  assert.deepEqual(vibrato.filter(({ type, controller }) => type === "controller-change" && controller === 1).map(({ value }) => value), [64, 0]);
});

test("dead, ghost and palm-muted notes change the scheduled note", () => {
  const plain = buildPlaybackEvents(scoreWith(note())).events.find(({ type }) => type === "note-on");
  const palm = buildPlaybackEvents(scoreWith(note({ guitarTechniques: [{ kind: "palm-mute" }] }))).events.find(({ type }) => type === "note-on");
  const ghost = buildPlaybackEvents(scoreWith(note({ guitarTechniques: [{ kind: "ghost-note" }] }))).events.find(({ type }) => type === "note-on");
  const dead = buildPlaybackEvents(scoreWith(note({ guitarTechniques: [{ kind: "dead-note" }] }))).events.find(({ type }) => type === "note-on");
  assert.ok(palm.velocity < plain.velocity);
  assert.ok(ghost.velocity < plain.velocity);
  assert.ok(dead.velocity < ghost.velocity);
  assert.ok(dead.durationSeconds <= 0.08);
});

test("a hammer-on stop is softer than the start", () => {
  const start = buildPlaybackEvents(scoreWith(note({ guitarTechniques: [{ kind: "hammer-on", type: "start", number: 1 }] }))).events.find(({ type }) => type === "note-on");
  const stop = buildPlaybackEvents(scoreWith(note({ guitarTechniques: [{ kind: "hammer-on", type: "stop", number: 1 }] }))).events.find(({ type }) => type === "note-on");
  assert.ok(stop.velocity < start.velocity);
});
