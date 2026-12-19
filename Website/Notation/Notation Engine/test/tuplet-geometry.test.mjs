import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  createGlyphLibrary,
  fraction,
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
  renderScore,
} from "../dist/index.js";

const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });
const triplet = makeWrittenDuration(8, { tuplet: { actual: 3, normal: 2 } });

function layoutFor(pitches, beamed) {
  const events = pitches.map((pitch, index) => makeNote({
    id: `n${index}`, position: fraction(index, 12), writtenDuration: triplet, pitch,
    ...(beamed ? { beam: index === 0 ? "1:begin" : index === pitches.length - 1 ? "1:end" : "1:continue" } : {}),
  }));
  const measure = makeMeasure({ id: "m1", number: "1", length: fraction(4, 4), attributes, voices: [makeVoice({ id: "v1", number: 1, events })] });
  return renderScore(makeScore({ id: "tuplet", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] }), { glyphs });
}

test("a tuplet bracket spans its first and last note", () => {
  const { layout } = layoutFor([makePitch("C", 0, 5), makePitch("D", 0, 5), makePitch("E", 0, 5)], false);
  assert.equal(layout.tuplets.length, 1);
  const tuplet = layout.tuplets[0];
  const first = layout.events.find((event) => event.eventId === tuplet.eventIds[0]);
  const last = layout.events.find((event) => event.eventId === tuplet.eventIds.at(-1));
  assert.equal(tuplet.x1, first.x);
  assert.equal(tuplet.x2, last.x);
});

test("a beamed tuplet bracket clears the beam and its number sits above the bracket", () => {
  const { layout, svg } = layoutFor([makePitch("C", 0, 4), makePitch("D", 0, 4), makePitch("E", 0, 4)], true);
  const tuplet = layout.tuplets[0];
  const beam = layout.beams[0];
  const beamTop = Math.min(beam.y1, beam.y2) - beam.thickness / 2;
  assert.ok(tuplet.y <= beamTop - 1, `tuplet bracket at ${tuplet.y} crosses the beam top ${beamTop}`);
  const block = /<g data-tuplet="3">([\s\S]*?)<\/g>/.exec(svg)?.[1];
  assert.ok(block !== undefined, "the tuplet number must reach the SVG");
  const translate = /translate\(([-0-9.]+) ([-0-9.]+)\)/.exec(block);
  assert.ok(translate !== null);
  assert.ok(Number(translate[2]) < tuplet.y, "the number sits above an up-stem tuplet bracket");
});
