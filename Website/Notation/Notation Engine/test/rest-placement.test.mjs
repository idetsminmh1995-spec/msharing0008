import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction,
  layoutScore,
  makeAttributes,
  makeClef,
  makeKey,
  makeMeasure,
  makePart,
  makeRest,
  makeScore,
  makeStaff,
  makeTime,
  makeVoice,
  makeWrittenDuration,
} from "../dist/index.js";

function scoreWithRests(lines) {
  const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });
  const measures = [1, 2, 4].map((base, index) => makeMeasure({
    id: `m${index + 1}`,
    number: String(index + 1),
    attributes,
    voices: [makeVoice({
      id: `v${index + 1}`,
      number: 1,
      events: [makeRest({
        id: `r${index + 1}`,
        position: fraction(0, 1),
        writtenDuration: makeWrittenDuration(base),
      })],
    })],
  }));
  return makeScore({
    id: "rest-placement",
    parts: [makePart({ id: "p1", name: "Rests", staves: [makeStaff({ id: "s1", number: 1, lines, measures })] })],
  });
}

for (const lines of [4, 5, 6]) {
  test(`whole rests hang from line 4 on a ${lines}-line staff, half and shorter rests sit on line 3`, () => {
    const layout = layoutScore(scoreWithRests(lines));
    const staff = layout.staves.find((candidate) => candidate.staffNumber === 1);
    assert.ok(staff);
    const bySource = new Map(layout.events.map((event) => [event.sourceId, event]));
    const whole = bySource.get("r1");
    const half = bySource.get("r2");
    const quarter = bySource.get("r3");
    assert.ok(whole && half && quarter);
    assert.equal(whole.restGlyph, "restWhole");
    assert.equal(half.restGlyph, "restHalf");
    assert.equal(quarter.restGlyph, "restQuarter");
    assert.equal(whole.y, staff.y + Math.max(0, lines - 4) * staff.lineSpacing, "whole rest must hang from line 4");
    const staffMiddle = staff.y + ((lines - 1) / 2) * staff.lineSpacing;
    assert.equal(half.y, staffMiddle, "half rest must sit on the staff middle");
    assert.equal(quarter.y, staffMiddle, "quarter rest must be centred on the staff middle");
  });
}
