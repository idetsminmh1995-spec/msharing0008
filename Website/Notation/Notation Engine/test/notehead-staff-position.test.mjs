import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction,
  layoutScore,
  makeAttributes,
  makeClef,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeScore,
  makeStaff,
  makeTime,
  makeVoice,
  makeWrittenDuration,
} from "../dist/index.js";

const STEPS = ["C", "D", "E", "F", "G", "A", "B"];
const diatonic = (step, octave) => octave * 7 + STEPS.indexOf(step);
const topLine = { G: diatonic("F", 5), F: diatonic("A", 3) };

function layoutFor(step, octave, lines, clef) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4),
    attributes: makeAttributes({ clef, key: makeKey(0), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(4), pitch: makePitch(step, 0, octave) })] })],
  });
  const score = makeScore({ id: "position", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, lines, measures: [measure] })] })] });
  return layoutScore(score);
}

for (const [sign, line] of [["G", 2], ["F", 4]]) {
  for (const lines of [1, 2, 3, 4, 5]) {
    test(`${sign}${line} places every note on its line or space on a ${lines}-line staff`, () => {
      const clef = makeClef(sign, line);
      for (let octave = 2; octave <= 6; octave += 1) {
        for (const step of STEPS) {
          const layout = layoutFor(step, octave, lines, clef);
          const staff = layout.staves[0];
          const head = layout.events[0].noteheads[0];
          const expected = staff.y + (topLine[sign] - diatonic(step, octave)) * 0.5 * staff.lineSpacing;
          assert.ok(Math.abs(head.y - expected) <= 1e-6, `${step}${octave} sits at ${head.y}, expected ${expected}`);
          assert.equal(head.x, layout.events[0].x, "notehead x does not follow its event");
          const center = head.y - (head.bBox.bBoxNE[1] + head.bBox.bBoxSW[1]) / 2 * (head.scale ?? 1);
          assert.ok(Math.abs(center - expected) <= 1e-6, "notehead ink is not centred on its staff position");
        }
      }
    });
  }
}
