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
const quarter = makeWrittenDuration(4);
const measure = (id) => makeMeasure({ id, number: "1", length: fraction(4, 4), attributes, voices: [makeVoice({ id: `${id}-v`, number: 1, events: [makeNote({ id: `${id}-n`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) })] })] });

test("a part name is centred on its own staves and a group bracket spans only its parts", () => {
  const score = makeScore({
    id: "parts",
    parts: [
      makePart({ id: "p1", name: "Flute", staves: [makeStaff({ id: "s1", number: 1, measures: [measure("m1")] })] }),
      makePart({ id: "p2", name: "Piano", staves: [
        makeStaff({ id: "s2", number: 1, measures: [measure("m2")] }),
        makeStaff({ id: "s3", number: 2, measures: [measure("m3")] }),
      ] }),
    ],
    partGroups: [{ id: "g1", symbol: "bracket", partIds: ["p2"] }],
  });
  const layout = layoutScore(score);
  const flute = layout.symbols.find((symbol) => symbol.kind === "part" && symbol.partId === "p1");
  const piano = layout.symbols.find((symbol) => symbol.kind === "part" && symbol.partId === "p2");
  const fluteStaff = layout.staves.find((staff) => staff.partId === "p1");
  const pianoStaves = layout.staves.filter((staff) => staff.partId === "p2");
  assert.equal(flute.y, fluteStaff.y + fluteStaff.height / 2 + 0.5);
  assert.equal(piano.y, (Math.min(...pianoStaves.map((staff) => staff.y)) + Math.max(...pianoStaves.map((staff) => staff.y + staff.height))) / 2 + 0.5);
  const group = layout.partGroups[0];
  assert.equal(group.top, Math.min(...pianoStaves.map((staff) => staff.y)));
  assert.equal(group.bottom, Math.max(...pianoStaves.map((staff) => staff.y + staff.height)));
  assert.ok(group.x < Math.min(...pianoStaves.map((staff) => staff.x)));
  assert.ok(flute.x < group.x, "the part name sits left of the group bracket");
});
