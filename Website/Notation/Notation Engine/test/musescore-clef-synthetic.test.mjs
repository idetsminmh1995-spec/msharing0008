import assert from "node:assert/strict";
import test from "node:test";
import { readMuseScore } from "../dist/index.js";

function chord(pitch) {
  return `<Chord><durationType>quarter</durationType><Note><pitch>${pitch}</pitch></Note></Chord>`;
}

function scoreWith(measures, defaultClef) {
  const part = defaultClef === undefined
    ? ""
    : `<Part><Staff id="1"><defaultClef>${defaultClef}</defaultClef></Staff></Part>`;
  return readMuseScore(`<museScore><Score>${part}<Staff id="1">${measures.map((measure, index) => `<Measure number="${index + 1}"><voice>${measure}</voice></Measure>`).join("")}</Staff></Score></museScore>`);
}

function clefOf(score, index = 0) {
  return score.parts[0].staves[0].measures[index].attributes.clef;
}

test("a stated instrument default decides the opening clef", () => {
  const read = scoreWith([chord(40), chord(43), chord(45)], "F");
  assert.deepEqual(clefOf(read.score), { sign: "F", line: 4 });
  assert.equal(read.diagnostics.some((diagnostic) => diagnostic.code === "MSCX_CLEF_AMBIGUOUS"), false);
});

test("the first bars' pitch range decides a treble opening clef", () => {
  const read = scoreWith([chord(67), chord(72), chord(74)]);
  assert.deepEqual(clefOf(read.score), { sign: "G", line: 2 });
  assert.equal(read.diagnostics.some((diagnostic) => diagnostic.code === "MSCX_CLEF_AMBIGUOUS"), false);
});

test("the first bars' pitch range decides a bass opening clef", () => {
  const read = scoreWith([chord(36), chord(40), chord(43)]);
  assert.deepEqual(clefOf(read.score), { sign: "F", line: 4 });
  assert.equal(read.diagnostics.some((diagnostic) => diagnostic.code === "MSCX_CLEF_AMBIGUOUS"), false);
});

test("a later explicit clef does not change the inferred opening clef", () => {
  const read = scoreWith([chord(67), `<Clef><concertClefType>F</concertClefType></Clef>${chord(40)}`]);
  assert.deepEqual(clefOf(read.score, 0), { sign: "G", line: 2 });
  assert.deepEqual(clefOf(read.score, 1), { sign: "F", line: 4 });
});

test("a staff with no notes falls back to G2 and is diagnosed", () => {
  const read = scoreWith([""]);
  assert.deepEqual(clefOf(read.score), { sign: "G", line: 2 });
  assert.ok(read.diagnostics.some((diagnostic) => diagnostic.code === "MSCX_CLEF_AMBIGUOUS"));
});

test("the instrument default wins a tie with the pitch range", () => {
  const read = scoreWith([chord(60), chord(64), chord(67)], "G");
  assert.deepEqual(clefOf(read.score), { sign: "G", line: 2 });
  assert.equal(read.diagnostics.some((diagnostic) => diagnostic.code === "MSCX_CLEF_AMBIGUOUS"), false);
});

test("a declared bass clef loses to a high opening and a later treble clef", () => {
  const read = scoreWith([chord(67) + chord(72) + chord(74), `<Clef><concertClefType>G</concertClefType></Clef>${chord(72)}`], "F");
  assert.deepEqual(clefOf(read.score, 0), { sign: "G", line: 2 });
  assert.deepEqual(clefOf(read.score, 1), { sign: "G", line: 2 });
  assert.equal(read.diagnostics.some((diagnostic) => diagnostic.code === "MSCX_CLEF_AMBIGUOUS"), false);
});

test("a declared alto clef is kept for notes around middle C", () => {
  const read = scoreWith([chord(57), chord(60), chord(64)], "C3");
  assert.deepEqual(clefOf(read.score), { sign: "C", line: 3 });
});

test("a declared tenor clef is kept for notes around middle C", () => {
  const read = scoreWith([chord(48), chord(52), chord(55)], "C4");
  assert.deepEqual(clefOf(read.score), { sign: "C", line: 4 });
});

test("an octave-transposing treble clef keeps its octave change", () => {
  const read = scoreWith([chord(60), chord(64), chord(67)], "G8vb");
  assert.deepEqual(clefOf(read.score), { sign: "G", line: 2, octaveChange: -1 });
});

test("a declared percussion clef is kept on an unpitched staff", () => {
  const read = scoreWith([chord(60)], "PERC");
  assert.deepEqual(clefOf(read.score), { sign: "percussion" });
  assert.equal(read.diagnostics.some((diagnostic) => diagnostic.code === "MSCX_CLEF_AMBIGUOUS"), false);
});
