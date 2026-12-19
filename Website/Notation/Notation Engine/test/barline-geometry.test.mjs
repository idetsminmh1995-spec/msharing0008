import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  createGlyphLibrary,
  fraction,
  makeAttributes,
  makeBarline,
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
const quarter = makeWrittenDuration(4);

function measure(id, barlines) {
  return makeMeasure({
    id, number: "1", length: fraction(4, 4), attributes,
    ...(barlines === undefined ? {} : { barlines }),
    voices: [makeVoice({ id: `${id}-v`, number: 1, events: [makeNote({ id: `${id}-n`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) })] })],
  });
}

function verticalLines(svg) {
  return [...svg.matchAll(/<line [^>]*x1="([-0-9.]+)" y1="([-0-9.]+)" x2="([-0-9.]+)" y2="([-0-9.]+)"[^>]*stroke-width="([-0-9.]+)"/g)]
    .filter((match) => Math.abs(Number(match[1]) - Number(match[3])) < 1e-6)
    .map((match) => ({ x: Number(match[1]), y1: Number(match[2]), y2: Number(match[4]), width: Number(match[5]), system: match[0].includes("data-system-edge-barline") }));
}

test("a plain barline is drawn once at a system edge", () => {
  const score = makeScore({ id: "bar", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure("m1")] })] })] });
  const lines = verticalLines(renderScore(score, { glyphs }).svg).filter((line) => Math.abs(line.width - 0.1) <= 1e-6);
  const counts = new Map();
  for (const line of lines) counts.set(line.x, (counts.get(line.x) ?? 0) + 1);
  for (const [x, count] of counts) assert.equal(count, 1, `${count} barline strokes at x=${x}`);
});

test("a final barline is a thin stroke plus a thick stroke", () => {
  const score = makeScore({ id: "final", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure("m1", [makeBarline({ location: "right", style: "final" })])] })] })] });
  const layout = renderScore(score, { glyphs }).layout;
  const lines = verticalLines(renderScore(score, { glyphs }).svg);
  const x = layout.measures[0].x + layout.measures[0].width;
  const thin = lines.find((line) => Math.abs(line.x - (x - 0.3)) <= 1e-6);
  const thick = lines.find((line) => Math.abs(line.x - x) <= 1e-6 && line.width > 0.3);
  assert.ok(thin && thick, "final barline must draw a thin and a thick stroke");
  assert.ok(thick.width > thin.width);
  assert.equal(lines.filter((line) => Math.abs(line.x - x) <= 1e-6 && Math.abs(line.width - 0.1) <= 1e-6 && !line.system).length, 0, "no generic measure stroke on top of the final barline");
});

test("a backward repeat draws two dots on the staff side of the thick stroke", () => {
  const score = makeScore({ id: "repeat", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure("m1", [makeBarline({ location: "right", style: "heavy-light", repeat: { direction: "backward" } })])] })] })] });
  const layout = renderScore(score, { glyphs }).layout;
  const svg = renderScore(score, { glyphs }).svg;
  const x = layout.measures[0].x + layout.measures[0].width;
  const dots = [...svg.matchAll(/<circle cx="([-0-9.]+)" cy="([-0-9.]+)" r="0.09"/g)].map((match) => ({ x: Number(match[1]), y: Number(match[2]) }));
  assert.equal(dots.length, 2);
  for (const dot of dots) assert.ok(dot.x < x, "repeat dots must sit left of the barline");
  assert.ok(dots[0].y !== dots[1].y);
});

test("a group barline spans the grouped staves once and replaces their per-staff strokes", () => {
  const score = makeScore({
    id: "group-barline",
    parts: [
      makePart({ id: "p1", name: "Violin", staves: [makeStaff({ id: "s1", number: 1, measures: [measure("m1")] })] }),
      makePart({ id: "p2", name: "Viola", staves: [makeStaff({ id: "s2", number: 1, measures: [measure("m2")] })] }),
    ],
    partGroups: [{ id: "g1", symbol: "bracket", barline: true, partIds: ["p1", "p2"] }],
  });
  const result = renderScore(score, { glyphs });
  const group = result.layout.partGroups[0];
  const x = result.layout.measures[0].x + result.layout.measures[0].width;
  const lines = verticalLines(result.svg).filter((line) => Math.abs(line.x - x) <= 1e-6 && !line.system);
  assert.equal(lines.length, 1, `${lines.length} strokes at the group barline`);
  assert.ok(Math.abs(lines[0].y1 - group.top) <= 1e-6 && Math.abs(lines[0].y2 - group.bottom) <= 1e-6);
});
