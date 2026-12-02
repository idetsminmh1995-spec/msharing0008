import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  engraveMeasure,
  engraveScore,
  notehead,
  pitchY,
  staffPositionForPitch,
  validateScore,
} from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-4-geometry.json", import.meta.url);

async function fixture() {
  return JSON.parse(await readFile(fixturePath, "utf8"));
}

function codes(result) {
  return result.diagnostics.map(({ code }) => code);
}

test("maps pitches to deterministic staff coordinates and source anchors", () => {
  const context = { originX: 0, originY: 0, width: 180, staffSpace: 10, clef: { sign: "G", line: 2 } };
  const event = { kind: "note", id: "n1", duration: { numerator: 1, denominator: 4 }, pitch: { step: "G", alter: 0, octave: 4 } };
  const head = notehead(event, event.pitch, 0, context);
  assert.equal(staffPositionForPitch(event.pitch, context.clef), 2);
  assert.equal(pitchY(event.pitch, context.clef, 0, 10), 10);
  assert.equal(head.sourceId, "n1");
  assert.ok(head.bounds.width > 0);
});

test("engraves the owned fixture with noteheads, accidental, rest, dot, tie, lyric, and direction geometry", async () => {
  const document = await fixture();
  assert.deepEqual(validateScore(document), []);
  const result = engraveScore(document);
  assert.deepEqual(codes(result), []);
  const measure = result.geometry.staves[0].measures[0];
  assert.equal(measure.voices.length, 2);
  assert.equal(measure.voices[0].noteheads.length, 2);
  assert.equal(measure.voices[0].accidentals.length, 2);
  assert.equal(measure.voices[0].dots.length, 1);
  assert.equal(measure.voices[1].rests.length, 1);
  assert.equal(measure.ties.length, 1);
  assert.equal(measure.marks.some(({ kind, value }) => kind === "direction" && value === "dolce"), true);
  assert.equal(measure.marks.some(({ kind, value }) => kind === "lyric" && value === "la"), true);
  assert.equal(measure.ties[0].sourceId, "note-1-tie-note-2");
});

test("groups short notes into a beam and emits flags for an isolated short note", () => {
  const document = {
    schemaVersion: 1,
    id: "beam-score",
    title: "Beams",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{ id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" }, voices: [{ id: "v", events: [
      { kind: "note", id: "a", onset: 0, duration: { numerator: 1, denominator: 8 }, pitch: { step: "C", alter: 0, octave: 4 } },
      { kind: "note", id: "b", onset: 0.125, duration: { numerator: 1, denominator: 8 }, pitch: { step: "D", alter: 0, octave: 4 } },
      { kind: "note", id: "c", onset: 0.75, duration: { numerator: 1, denominator: 16 }, pitch: { step: "E", alter: 0, octave: 4 } }
    ] }] }] }] }],
  };
  const measure = engraveScore(document).geometry.staves[0].measures[0];
  assert.equal(measure.voices[0].beams.length, 1);
  assert.equal(measure.voices[0].flags.length, 1);
  assert.deepEqual(measure.voices[0].beams[0].eventIds, ["a", "b"]);
});

test("reports voice collisions and unmatched ties without throwing", () => {
  const document = {
    schemaVersion: 1,
    id: "collision-score",
    title: "Collision",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{ id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" }, voices: [
      { id: "v1", events: [{ kind: "note", id: "n1", onset: 0, duration: { numerator: 1, denominator: 4 }, pitch: { step: "C", alter: 0, octave: 4 }, tieStart: true }] },
      { id: "v2", events: [{ kind: "note", id: "n2", onset: 0, duration: { numerator: 1, denominator: 4 }, pitch: { step: "C", alter: 0, octave: 4 } }] }
    ] }] }] }],
  };
  const result = engraveScore(document);
  assert.ok(codes(result).includes("GEOMETRY_COLLISION"));
  assert.ok(codes(result).includes("GEOMETRY_UNMATCHED_TIE"));
});

test("composes multiple staves with deterministic non-zero bounds", async () => {
  const document = await fixture();
  const secondStaff = { ...document.parts[0].staves[0], id: "staff-2", name: "Second", measures: document.parts[0].staves[0].measures.map((measure) => ({ ...measure, id: "measure-2" })) };
  const multiStaff = { ...document, parts: [{ ...document.parts[0], staves: [document.parts[0].staves[0], secondStaff] }] };
  const first = engraveScore(multiStaff);
  const second = engraveScore(multiStaff);
  assert.deepEqual(first, second);
  assert.equal(first.geometry.staves.length, 2);
  assert.ok(first.geometry.bounds.width > 0);
  assert.ok(first.geometry.bounds.height > 0);
});

test("engraves a measure directly with explicit origin and width", async () => {
  const document = await fixture();
  const measure = document.parts[0].staves[0].measures[0];
  const result = engraveMeasure(measure, { originX: 40, originY: 20, measureWidth: 200, staffSpace: 8 });
  assert.equal(result.sourceId, "measure-1");
  assert.equal(result.staff.bounds.x, 40);
  assert.ok(result.bounds.width > 0);
});

test("uses the measure meter and exact onset position for event placement", () => {
  const document = {
    schemaVersion: 1,
    id: "meter-score",
    title: "Meter",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{ id: "m", number: 1, meter: { beats: 3, beatUnit: 8 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" }, voices: [{ id: "v", events: [{ kind: "note", id: "n", onsetPosition: { numerator: 1, denominator: 3 }, duration: { numerator: 1, denominator: 8 }, pitch: { step: "C", alter: 0, octave: 4 } }] }] }] }] }],
  };
  const measure = engraveScore(document, { measureWidth: 240 }).geometry.staves[0].measures[0];
  const head = measure.voices[0].noteheads[0];
  assert.ok(head.center.x > 240 / 3);
  assert.ok(head.center.x < 240);
});

test("does not beam short notes across a rest", () => {
  const document = {
    schemaVersion: 1,
    id: "rest-beam-score",
    title: "Rest beam",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{ id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" }, voices: [{ id: "v", events: [
      { kind: "note", id: "a", onset: 0, duration: { numerator: 1, denominator: 8 }, pitch: { step: "C", alter: 0, octave: 4 } },
      { kind: "rest", id: "r", onset: 0.125, duration: { numerator: 1, denominator: 8 } },
      { kind: "note", id: "b", onset: 0.25, duration: { numerator: 1, denominator: 8 }, pitch: { step: "D", alter: 0, octave: 4 } },
    ] }] }] }] }],
  };
  const voice = engraveScore(document).geometry.staves[0].measures[0].voices[0];
  assert.equal(voice.beams.length, 0);
  assert.equal(voice.flags.length, 2);
});
