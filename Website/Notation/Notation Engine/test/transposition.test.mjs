import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction,
  makeChord,
  makeNote,
  makePitch,
  makeWrittenDuration,
  pitchName,
  transposePitch,
} from "../dist/index.js";

test("Bb clarinet written C4 sounds Bb3", () => {
  const note = makeNote({
    id: "clarinet-c4",
    position: fraction(0, 1),
    writtenDuration: makeWrittenDuration(4),
    pitch: makePitch("C", 0, 4),
    transposition: { chromatic: -2, diatonic: -1 },
  });
  assert.equal(pitchName(note.pitch), "C4");
  assert.equal(pitchName(note.soundingPitch), "Bb3");
});

test("Eb alto sax written C4 sounds Eb3", () => {
  const note = makeNote({
    id: "alto-c4",
    position: fraction(0, 1),
    writtenDuration: makeWrittenDuration(4),
    pitch: makePitch("C", 0, 4),
    transposition: { chromatic: -9, diatonic: -5 },
  });
  assert.equal(pitchName(note.soundingPitch), "Eb3");
});

test("chord tones carry both written and sounding pitches", () => {
  const chord = makeChord({
    id: "clarinet-chord",
    position: fraction(0, 1),
    writtenDuration: makeWrittenDuration(2),
    pitches: [makePitch("C", 0, 4), makePitch("E", 0, 4), makePitch("G", 0, 4)],
    transposition: { chromatic: -2, diatonic: -1 },
  });
  assert.deepEqual(chord.tones.map((tone) => pitchName(tone.pitch)), ["C4", "E4", "G4"]);
  assert.deepEqual(chord.tones.map((tone) => pitchName(tone.soundingPitch)), ["Bb3", "D4", "F4"]);
});

test("no transposition keeps the written pitch as the sounding pitch", () => {
  const note = makeNote({
    id: "piano-c4",
    position: fraction(0, 1),
    writtenDuration: makeWrittenDuration(4),
    pitch: makePitch("C", 0, 4),
  });
  assert.equal(pitchName(note.soundingPitch), "C4");
});

test("chromatic-only transposition picks a deterministic spelling", () => {
  const sounding = transposePitch(makePitch("C", 0, 4), { chromatic: -2 });
  assert.equal(pitchName(sounding), "Bb3");
});
