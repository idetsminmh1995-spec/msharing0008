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

const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });

function layoutFor(base, pitch) {
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(4, 4), attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(base), pitch })] })],
  });
  return layoutScore(makeScore({ id: "stem", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] }));
}

test("a whole note has no stem", () => {
  const event = layoutFor(1, makePitch("C", 0, 5)).events[0];
  assert.equal(event.stem, undefined);
  assert.deepEqual(event.flags, []);
});

test("a half note and shorter values have a stem", () => {
  for (const base of [2, 4, 8, 16]) {
    const event = layoutFor(base, makePitch("C", 0, 5)).events[0];
    assert.ok(event.stem, `${base} note has no stem`);
  }
});

test("a stem-up note puts its stem on the right edge and a stem-down note on the left", () => {
  const up = layoutFor(4, makePitch("C", 0, 4)).events[0];
  assert.equal(up.stem?.direction, "up");
  assert.ok(Math.abs((up.stem.x + up.stem.thickness / 2) - (up.noteheads[0].x + up.noteheads[0].bBox.bBoxNE[0])) <= 1e-6);
  const down = layoutFor(4, makePitch("C", 0, 5)).events[0];
  assert.equal(down.stem?.direction, "down");
  assert.ok(Math.abs((down.stem.x - down.stem.thickness / 2) - (down.noteheads[0].x + down.noteheads[0].bBox.bBoxSW[0])) <= 1e-6);
});

test("an unbeamed stem is 3.5 staff spaces long", () => {
  for (const pitch of [makePitch("C", 0, 4), makePitch("C", 0, 5)]) {
    const layout = layoutFor(4, pitch);
    const event = layout.events[0];
    assert.ok(Math.abs(Math.abs(event.stem.y2 - event.stem.y1) - 3.5 * layout.staves[0].lineSpacing) <= 1e-6);
  }
});
