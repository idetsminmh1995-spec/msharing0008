import assert from "node:assert/strict";
import test from "node:test";
import {
  applyCommand, applyTransaction, fraction, makeAttributes, makeChord, makeClef, makeInstrument, makeMeasure,
  makeNote, makePart, makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration,
} from "../dist/index.js";

const at = (n, d = 4) => fraction(n, d);
const wd = (base, options = {}) => makeWrittenDuration(base, options);
const pitch = (step, alter = 0, octave = 4) => makePitch(step, alter, octave);

function scoreWithFourNotes() {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4),
    attributes: makeAttributes({ clef: makeClef("G", 2), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: at(0), writtenDuration: wd(4), pitch: pitch("C") }),
      makeNote({ id: "n2", position: at(1), writtenDuration: wd(4), pitch: pitch("E") }),
      makeNote({ id: "n3", position: at(2), writtenDuration: wd(4), pitch: pitch("G") }),
      makeNote({ id: "n4", position: at(3), writtenDuration: wd(4), pitch: pitch("C", 0, 5) }),
    ] })],
  });
  return makeScore({ id: "s1", instruments: [makeInstrument({ id: "i1", name: "Piano" })], parts: [makePart({ id: "p1", name: "Piano", instrumentId: "i1", staves: [makeStaff({ id: "st1", number: 1, measures: [measure] })] })] });
}

function event(score, id) {
  return score.parts[0].staves[0].measures[0].voices[0].events.find((item) => item.id === id);
}

test("Stage 2 delete-event replaces a note with an equal-duration rest", () => {
  const score = scoreWithFourNotes();
  const result = applyCommand(score, { type: "delete-event", eventId: "n2", mode: "to-rest" });
  assert.equal(result.applied, true);
  assert.equal(event(result.score, "n2").kind, "rest");
  assert.deepEqual(event(result.score, "n2").writtenDuration, wd(4));
  assert.equal(event(result.score, "n1").id, "n1");
});

test("Stage 2 set-pitch and set-accidental preserve the event ID", () => {
  const score = scoreWithFourNotes();
  const pitched = applyCommand(score, { type: "set-pitch", eventId: "n1", pitch: pitch("D", 1), soundingPitch: pitch("D", 1) });
  assert.equal(pitched.applied, true);
  assert.deepEqual([event(pitched.score, "n1").id, event(pitched.score, "n1").pitch.step, event(pitched.score, "n1").pitch.alter], ["n1", "D", 1]);
  const accidental = applyCommand(pitched.score, { type: "set-accidental", eventId: "n1", alter: -1, display: "cautionary" });
  assert.equal(accidental.applied, true);
  assert.deepEqual([event(accidental.score, "n1").pitch.alter, event(accidental.score, "n1").accidentalDisplay], [-1, "cautionary"]);
});

test("Stage 2 typed marks update tie, slur, beam, tuplet and articulation", () => {
  const score = scoreWithFourNotes();
  for (const command of [
    { type: "set-tie", eventId: "n1", start: true },
    { type: "set-slur", eventId: "n1", start: true, number: 1, placement: "above" },
    { type: "set-beam-group", eventIds: ["n1", "n2"], beam: "begin" },
    { type: "set-articulation", eventId: "n1", kind: "accent", enabled: true, placement: "above" },
  ]) assert.equal(applyCommand(score, command).applied, true, command.type);
  const tuplet = applyCommand(score, { type: "set-tuplet", eventIds: ["n1"], tuplet: { actual: 3, normal: 2 } });
  assert.equal(tuplet.applied, true);
  assert.deepEqual(event(tuplet.score, "n1").writtenDuration.tuplet, { actual: 3, normal: 2 });
  const chord = makeChord({ id: "n1", position: at(0), writtenDuration: wd(4), pitches: [pitch("C"), pitch("E")] });
  const chordScore = applyCommand(score, { type: "replace-event", eventId: "n1", event: chord }).score;
  const toneRemoved = applyCommand(chordScore, { type: "delete-event", eventId: "n1", toneId: "n1-1", mode: "remove-tone" });
  assert.equal(toneRemoved.applied, true);
  assert.deepEqual(toneRemoved.score.parts[0].staves[0].measures[0].voices[0].events[0].tones.map((tone) => tone.id), ["n1-2"]);
});

test("Stage 2 set-duration rejects measure overflow without changing the score", () => {
  const score = scoreWithFourNotes();
  const result = applyCommand(score, { type: "set-duration", eventId: "n1", writtenDuration: wd(2) });
  assert.equal(result.applied, false);
  assert.equal(result.score, score);
  assert.equal(result.diagnostics.some((item) => item.code === "EDIT_MEASURE_OVERFLOW"), true);
});

test("Stage 2 set-dynamic, set-voice, remove-voice and remove-measure are typed", () => {
  const score = scoreWithFourNotes();
  const dynamic = applyCommand(score, { type: "set-dynamic", measureId: "m1", position: at(0), value: "mf", id: "dyn1" });
  assert.equal(dynamic.applied, true);
  const added = applyCommand(dynamic.score, { type: "add-voice", measureId: "m1", index: 1, voice: makeVoice({ id: "v2", number: 2, events: [] }) });
  const moved = applyCommand(added.score, { type: "set-voice", eventId: "n1", voiceId: "v2" });
  assert.equal(moved.applied, true);
  const removedVoice = applyCommand(moved.score, { type: "remove-voice", measureId: "m1", voiceId: "v2" });
  assert.equal(removedVoice.applied, false);
  const measure = makeMeasure({ id: "m2", number: "2", length: fraction(4, 4), voices: [makeVoice({ id: "v3", number: 1, events: [] })] });
  const withMeasure = applyCommand(score, { type: "add-measure", staffId: "st1", index: 1, measure });
  const removedMeasure = applyCommand(withMeasure.score, { type: "remove-measure", staffId: "st1", measureId: "m2" });
  assert.equal(removedMeasure.applied, true);
});

test("Stage 2 transpose is composable and transactions remain atomic", () => {
  const score = scoreWithFourNotes();
  const transposed = applyCommand(score, { type: "transpose", semitones: 2, diatonicSteps: 1 });
  assert.equal(transposed.applied, true);
  assert.equal(event(transposed.score, "n1").pitch.step, "D");
  const transaction = applyTransaction(score, [
    { type: "set-pitch", eventId: "n1", pitch: pitch("D"), soundingPitch: pitch("D") },
    { type: "set-duration", eventId: "missing", writtenDuration: wd(2) },
  ]);
  assert.equal(transaction.applied, false);
  assert.equal(transaction.score, score);
});
