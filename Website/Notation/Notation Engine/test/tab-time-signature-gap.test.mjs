import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  fraction, layoutScore, makeAttributes, makeClef, makeMeasure, makeNote, makePart,
  makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration,
} from "../dist/index.js";

const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const quarter = makeWrittenDuration(4);

function score(lines, beats, beatUnit) {
  const event = makeNote({ id: "n", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4), string: 1, fret: 0 });
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(1, 1),
    attributes: makeAttributes({ clef: makeClef("TAB"), time: makeTime(beats, beatUnit) }),
    voices: [makeVoice({ id: "v1", number: 1, events: [event] })],
  });
  return makeScore({
    id: "tab-time-gap",
    parts: [makePart({
      id: "p1", name: "Guitar",
      stringSetup: { count: 6, tuning: ["E2", "A2", "D3", "G3", "B3", "E4"].map((value) => makePitch(value[0], 0, Number(value.slice(1)))) },
      staves: [makeStaff({ id: "s1", number: 1, lines, display: "tab", measures: [measure] })],
    })],
  });
}

function rows(layout) {
  const boxes = layout.symbols.filter((symbol) => symbol.kind === "time").map((symbol) => {
    const bBox = bravura.glyphBBoxes[symbol.glyphName];
    const scale = symbol.scale ?? 1;
    return {
      glyphName: symbol.glyphName,
      top: symbol.y - bBox.bBoxNE[1] * scale,
      bottom: symbol.y - bBox.bBoxSW[1] * scale,
      height: (bBox.bBoxNE[1] - bBox.bBoxSW[1]) * scale,
      center: symbol.y - ((bBox.bBoxNE[1] + bBox.bBoxSW[1]) / 2) * scale,
    };
  });
  const grouped = [];
  for (const box of boxes.sort((left, right) => left.center - right.center)) {
    const row = grouped.find((candidate) => Math.abs(candidate.center - box.center) < 0.01);
    if (row === undefined) grouped.push({ center: box.center, boxes: [box] });
    else row.boxes.push(box);
  }
  return grouped;
}

for (const lines of [4, 5, 6, 7]) {
  for (const [beats, beatUnit] of [[4, 4], [12, 8], [3, 4]]) {
    test(`${beats}/${beatUnit} on ${lines}-string TAB has bounded digits and a clear row gap`, () => {
      const layout = layoutScore(score(lines, beats, beatUnit));
      const grouped = rows(layout);
      assert.equal(grouped.length, 2);
      const staff = layout.staves[0];
      const expectedHeight = (staff.height - 0.15 * staff.lineSpacing) / 2;
      for (const row of grouped) {
        for (const box of row.boxes) {
          assert.ok(Math.abs(box.height - expectedHeight) <= 0.05, `${box.glyphName} height ${box.height} is not ${expectedHeight} ± 0.05`);
          assert.ok(Math.abs(box.top - row.boxes[0].top) <= 0.01, `${box.glyphName} row top is not shared`);
          assert.ok(Math.abs(box.bottom - row.boxes[0].bottom) <= 0.01, `${box.glyphName} row bottom is not shared`);
        }
      }
      const gap = grouped[1].boxes[0].top - grouped[0].boxes[0].bottom;
      assert.ok(gap >= 0.15 - 1e-6, `row gap ${gap} is not a clear gap above 0.15`);
      const staffCenter = staff.y + staff.height / 2;
      const pairCenter = (grouped[0].center + grouped[1].center) / 2;
      assert.ok(Math.abs(pairCenter - staffCenter) <= 0.05, `pair centre ${pairCenter} is not staff centre ${staffCenter}`);
    });
  }
}
