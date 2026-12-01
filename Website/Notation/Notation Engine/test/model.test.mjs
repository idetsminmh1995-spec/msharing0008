import assert from "node:assert/strict";
import test from "node:test";
import {
  createScore,
  duration,
  serializeScore,
  validateScore,
} from "../dist/index.js";

test("creates a stable semantic score document", () => {
  const first = createScore({ id: "fixture-score", title: "Foundation" });
  const second = createScore({ id: "fixture-score", title: "Foundation" });

  assert.equal(first.schemaVersion, 1);
  assert.equal(first.parts[0].staves[0].measures[0].voices[0].events.length, 0);
  assert.equal(serializeScore(first), serializeScore(second));
  assert.deepEqual(validateScore(first), []);
});

test("normalizes written durations", () => {
  assert.deepEqual(duration(2, 4), { numerator: 1, denominator: 2 });
});

test("reports an overfull measure without mutating the document", () => {
  const original = createScore({ id: "invalid-score" });
  const note = {
    kind: "note",
    id: "note-1",
    duration: { numerator: 5, denominator: 4 },
    pitch: { step: "C", alter: 0, octave: 4 },
  };
  const measure = original.parts[0].staves[0].measures[0];
  const document = {
    ...original,
    parts: [{
      ...original.parts[0],
      staves: [{
        ...original.parts[0].staves[0],
        measures: [{
          ...measure,
          voices: [{ ...measure.voices[0], events: [note] }],
        }],
      }],
    }],
  };

  const diagnostics = validateScore(document);
  assert.equal(diagnostics.some(({ code }) => code === "MEASURE_OVERFULL"), true);
  assert.equal(original.parts[0].staves[0].measures[0].voices[0].events.length, 0);
});
