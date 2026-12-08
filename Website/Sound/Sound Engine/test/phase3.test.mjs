import test from "node:test";
import assert from "node:assert/strict";
import { buildPlaybackEvents } from "../dist/index.js";

const baseMeasure = (id, number, tempo, voices, extras = {}) => ({
  id,
  number,
  meter: { beats: 4, beatUnit: 4 },
  clef: { sign: "G", line: 2 },
  keySignature: { fifths: 0, mode: "major" },
  tempo,
  voices,
  ...extras,
});
const note = (id, step, octave, onset, duration = { numerator: 1, denominator: 4 }, extra = {}) => ({
  kind: "note", id, duration, onsetPosition: onset, pitch: { step, alter: 0, octave }, ...extra,
});
const scoreWithMeasures = (measures) => ({
  schemaVersion: 1,
  id: "phase3-score",
  title: "Phase 3 fixture",
  parts: [{ id: "part", name: "Piano", instrument: { name: "Piano", family: "keyboard" }, staves: [{ id: "staff", name: "Staff", measures }] }],
});

test("Phase 3 maps voices and chord tones into deterministic polyphonic events", () => {
  const score = scoreWithMeasures([baseMeasure("m1", 1, { beatsPerMinute: 120, beatUnit: 4 }, [
    { id: "v1", events: [note("c", "C", 4, { numerator: 0, denominator: 4 })] },
    { id: "v2", events: [{ kind: "chord", id: "eg", duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 1, denominator: 4 }, pitches: [{ step: "E", alter: 0, octave: 4 }, { step: "G", alter: 0, octave: 4 }] }] },
    { id: "v3", events: [{ kind: "rest", id: "r", duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 2, denominator: 4 } }] },
  ])]);
  const result = buildPlaybackEvents(score);
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.events.map(({ type, midiNote, timeSeconds }) => ({ type, midiNote, timeSeconds })), [
    { type: "note-on", midiNote: 60, timeSeconds: 0 },
    { type: "note-off", midiNote: 60, timeSeconds: 0.5 },
    { type: "note-on", midiNote: 64, timeSeconds: 0.5 },
    { type: "note-on", midiNote: 67, timeSeconds: 0.5 },
    { type: "note-off", midiNote: 64, timeSeconds: 1 },
    { type: "note-off", midiNote: 67, timeSeconds: 1 },
  ]);
});

test("Phase 3 accumulates elapsed time across a tempo change and preserves ties/tuplets", () => {
  const score = scoreWithMeasures([
    baseMeasure("m1", 1, { beatsPerMinute: 120, beatUnit: 4 }, [{ id: "v1", events: [note("tie-start", "A", 4, { numerator: 0, denominator: 4 }, undefined, { tieStart: true })] }]),
    baseMeasure("m2", 2, { beatsPerMinute: 60, beatUnit: 4 }, [{ id: "v1", events: [
      note("tie-stop", "A", 4, { numerator: 0, denominator: 4 }, { numerator: 1, denominator: 2 }, { tieStop: true }),
      note("triplet", "C", 5, { numerator: 1, denominator: 4 }, { numerator: 1, denominator: 8, }, { tuplet: { actual: 3, normal: 2 } }),
    ] }]),
  ]);
  const result = buildPlaybackEvents(score);
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.events.map(({ type, midiNote, timeSeconds }) => ({ type, midiNote, timeSeconds })), [
    { type: "note-on", midiNote: 69, timeSeconds: 0 },
    { type: "note-on", midiNote: 72, timeSeconds: 3 },
    { type: "note-off", midiNote: 72, timeSeconds: 3 + (1 / 3) },
    { type: "note-off", midiNote: 69, timeSeconds: 4 },
  ]);
});

test("Phase 3 maps unpitched events and reports unsupported navigation without mutating the score", () => {
  const score = scoreWithMeasures([baseMeasure("m1", 1, { beatsPerMinute: 120, beatUnit: 4 }, [{ id: "v1", events: [{ kind: "unpitched", id: "drum", duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 0, denominator: 4 }, displayStep: "C", displayOctave: 5 }] }], {
    directions: [{ id: "segno", kind: "navigation", value: "segno" }],
    barlines: [{ location: "right", repeat: { direction: "backward", times: 2 } }],
  })]);
  const original = structuredClone(score);
  const result = buildPlaybackEvents(score);
  assert.deepEqual(result.events.map(({ type, channel, midiNote }) => ({ type, channel, midiNote })), [
    { type: "note-on", channel: 0, midiNote: 38 },
    { type: "note-off", channel: 0, midiNote: 38 },
    { type: "note-on", channel: 0, midiNote: 38 },
    { type: "note-off", channel: 0, midiNote: 38 },
  ]);
  assert.deepEqual([...new Set(result.diagnostics.map(({ code }) => code))].sort(), ["UNSUPPORTED_NAVIGATION"]);
  assert.deepEqual(score, original);
});

test("Phase 4 traverses a forward/backward repeat the requested number of times", () => {
  const score = scoreWithMeasures([
    baseMeasure("m1", 1, { beatsPerMinute: 120, beatUnit: 4 }, [{ id: "v1", events: [note("a", "C", 4, { numerator: 0, denominator: 4 })] }], {
      barlines: [{ location: "left", repeat: { direction: "forward" } }],
    }),
    baseMeasure("m2", 2, { beatsPerMinute: 120, beatUnit: 4 }, [{ id: "v1", events: [note("b", "D", 4, { numerator: 0, denominator: 4 })] }], {
      barlines: [{ location: "right", repeat: { direction: "backward", times: 2 } }],
    }),
  ]);
  const result = buildPlaybackEvents(score);
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.events.filter(({ type }) => type === "note-on").map(({ midiNote, timeSeconds }) => ({ midiNote, timeSeconds })), [
    { midiNote: 60, timeSeconds: 0 },
    { midiNote: 62, timeSeconds: 2 },
    { midiNote: 60, timeSeconds: 4 },
    { midiNote: 62, timeSeconds: 6 },
  ]);
});

test("Phase 4 renders standard dynamic marks as deterministic note velocities", () => {
  const score = scoreWithMeasures([
    baseMeasure("m1", 1, { beatsPerMinute: 120, beatUnit: 4 }, [{ id: "v1", events: [note("a", "C", 4, { numerator: 0, denominator: 4 })] }], {
      directions: [{ id: "mf", kind: "dynamic", value: "mf" }],
    }),
    baseMeasure("m2", 2, { beatsPerMinute: 120, beatUnit: 4 }, [{ id: "v1", events: [note("b", "D", 4, { numerator: 0, denominator: 4 })] }], {
      directions: [{ id: "ff", kind: "dynamic", value: "ff" }],
    }),
  ]);
  const result = buildPlaybackEvents(score);
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.events.filter(({ type }) => type === "note-on").map(({ velocity }) => velocity), [0.68, 0.9]);
});

test("nested forward/backward repeats return to the inner start before the outer one", () => {
  const score = scoreWithMeasures([
    baseMeasure("m1", 1, { beatsPerMinute: 120, beatUnit: 4 }, [{ id: "v1", events: [note("a", "C", 4, { numerator: 0, denominator: 4 })] }], {
      barlines: [{ location: "left", repeat: { direction: "forward" } }],
    }),
    baseMeasure("m2", 2, { beatsPerMinute: 120, beatUnit: 4 }, [{ id: "v1", events: [note("b", "D", 4, { numerator: 0, denominator: 4 })] }], {
      barlines: [{ location: "left", repeat: { direction: "forward" } }],
    }),
    baseMeasure("m3", 3, { beatsPerMinute: 120, beatUnit: 4 }, [{ id: "v1", events: [note("c", "E", 4, { numerator: 0, denominator: 4 })] }], {
      barlines: [{ location: "right", repeat: { direction: "backward", times: 2 } }],
    }),
    baseMeasure("m4", 4, { beatsPerMinute: 120, beatUnit: 4 }, [{ id: "v1", events: [note("d", "F", 4, { numerator: 0, denominator: 4 })] }], {
      barlines: [{ location: "right", repeat: { direction: "backward", times: 2 } }],
    }),
  ]);
  assert.deepEqual(buildPlaybackEvents(score).events.filter(({ type }) => type === "note-on").map(({ midiNote }) => midiNote), [60, 62, 64, 62, 64, 65, 60, 62, 64, 62, 64, 65]);
});

test("legacy traversal follows more than one dal-segno return once per mark", () => {
  const navigationMeasure = (id, number, midi, navigation) => baseMeasure(
    id, number, { beatsPerMinute: 120, beatUnit: 4 },
    [{ id: `${id}-v`, events: [note(`${id}-n`, ({ 60: "C", 62: "D", 64: "E", 65: "F", 67: "G", 69: "A", 71: "B" })[midi], 4, { numerator: 0, denominator: 4 })] }],
    navigation === undefined ? {} : { navigation: [navigation] },
  );
  const score = scoreWithMeasures([
    navigationMeasure("a1", 1, 60, { kind: "segno" }),
    navigationMeasure("a2", 2, 62),
    navigationMeasure("a3", 3, 64, { kind: "dal-segno", targetId: "a1" }),
    navigationMeasure("b1", 4, 65, { kind: "segno" }),
    navigationMeasure("b2", 5, 67),
    navigationMeasure("b3", 6, 69, { kind: "dal-segno", targetId: "b1" }),
    navigationMeasure("c1", 7, 71),
  ]);
  const result = buildPlaybackEvents(score);
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.events.filter(({ type }) => type === "note-on").map(({ midiNote }) => midiNote), [60, 62, 64, 60, 62, 64, 65, 67, 69, 65, 67, 69, 71]);
});
