import assert from "node:assert/strict";
import test from "node:test";
import {
  checkDisplaySoundConsistency,
  fraction,
  layoutScore,
  makeAttributes,
  makeClef,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeRest,
  makeScore,
  makeStaff,
  makeTempo,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  renderSvg,
} from "../dist/index.js";

const quarter = makeWrittenDuration(4);
const layoutOptions = {
  pageWidth: 30,
  pageHeight: 24,
  margin: 2,
  staffHeight: 4,
  staffGap: 3,
  systemGap: 2,
  measureGap: 1,
  minMeasureWidth: 5,
  justify: true,
};

function attributes(clef) {
  return makeAttributes({ clef, key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(120, 4) });
}

function measure(index, clef, pitch, options = {}, prefix = "") {
  const events = options.rest
    ? [makeRest({ id: `${prefix}r${index}`, position: fraction(0, 1), writtenDuration: quarter })]
    : [
      makeNote({
        id: `${prefix}n${index}`,
        position: fraction(0, 1),
        writtenDuration: quarter,
        pitch,
        ...(options.tieStart ? { tie: { start: true } } : {}),
        ...(options.lyric ? { lyrics: [{ verse: "1", text: options.lyric }] } : {}),
      }),
      ...(options.second ? [makeNote({ id: `${prefix}n${index}b`, position: fraction(1, 4), writtenDuration: quarter, pitch: options.second, ...(options.tieStop ? { tie: { stop: true } } : {}) })] : []),
    ];
  return makeMeasure({
    id: `${prefix}m${index}`,
    number: String(index + 1),
    ...(index === 0 ? { attributes: attributes(clef) } : {}),
    voices: [makeVoice({ id: `${prefix}v${index}`, number: 1, events })],
  });
}

function scoreWithSystems() {
  const treble = makeStaff({
    id: "treble",
    number: 1,
    measures: Array.from({ length: 12 }, (_, index) => measure(index, makeClef("G", 2), makePitch("C", 0, 5), index === 0 ? { tieStart: true, second: makePitch("C", 0, 5), tieStop: true, lyric: "la" } : index === 2 ? { rest: true } : {})),
  });
  const bass = makeStaff({
    id: "bass",
    number: 2,
    measures: Array.from({ length: 12 }, (_, index) => measure(index, makeClef("F", 4), makePitch("C", 0, 3), {}, "b-")),
  });
  const violin = makeStaff({
    id: "violin-staff",
    number: 1,
    measures: Array.from({ length: 12 }, (_, index) => measure(index, makeClef("G", 2), makePitch("G", 0, 4), {}, "v-")),
  });
  return makeScore({
    id: "layout-score",
    title: "Layout fixture",
    instruments: [{ id: "piano", name: "Piano" }, { id: "violin", name: "Violin" }],
    parts: [
      makePart({ id: "part-piano", name: "Piano", instrumentId: "piano", staves: [treble, bass] }),
      makePart({ id: "part-violin", name: "Violin", instrumentId: "violin", staves: [violin] }),
    ],
  });
}

test("layout creates multiple systems and pages with ordered measures and staff groups", () => {
  const score = scoreWithSystems();
  const layout = layoutScore(score, layoutOptions);
  assert.equal(layout.measures.length, 12);
  assert.deepEqual(layout.measures.map((entry) => entry.measureIndex), Array.from({ length: 12 }, (_, index) => index));
  assert.ok(layout.systems.length >= 2);
  assert.ok(layout.pages.length >= 2);
  assert.equal(layout.systems[0].staffPlacements.length, 3);
  const seen = layout.systems.flatMap((system) => [...system.measureIndexes]);
  assert.deepEqual(seen, Array.from({ length: 12 }, (_, index) => index));
  for (const system of layout.systems) {
    assert.ok(system.x >= layoutOptions.margin);
    assert.ok(system.x + system.width <= layoutOptions.pageWidth - layoutOptions.margin + 1e-9);
    assert.ok(system.y >= layoutOptions.margin);
    assert.ok(system.y + system.height <= layoutOptions.pageHeight - layoutOptions.margin + 1e-9);
  }
  assert.equal(layout.diagnostics.filter((entry) => entry.severity === "error").length, 0);
});

test("SVG is deterministic, structural, source-referenced, and text-fallback aware", () => {
  const score = scoreWithSystems();
  const first = renderSvg(score, layoutOptions);
  const second = renderSvg(score, layoutOptions);
  assert.equal(first.svg, second.svg);
  assert.match(first.svg, /^<svg /);
  assert.match(first.svg, /xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(first.svg, /data-page="1"/);
  assert.match(first.svg, /data-system="1"/);
  assert.match(first.svg, /data-source-id="n0"/);
  assert.match(first.svg, /data-glyph="noteheadBlack"/);
  assert.match(first.svg, /data-text-fallback="true"/);
  assert.match(first.svg, /<title>Layout fixture<\/title>/);
  assert.doesNotMatch(first.svg, /NaN|undefined/);
  assert.equal(first.layout.measures.length, 12);
  assert.equal(first.diagnostics.filter((entry) => entry.severity === "error").length, 0);
});

test("display and sound agree by source ID for the supported fixture", () => {
  const score = scoreWithSystems();
  const result = checkDisplaySoundConsistency(score);
  assert.equal(result.ok, true);
  assert.deepEqual(result.missingInTimeline, []);
  assert.deepEqual(result.missingInNotation, []);
  assert.deepEqual(result.diagnostics, []);
});

test("measure and system overflow are reported, never silently clipped", () => {
  const score = scoreWithSystems();
  const layout = layoutScore(score, { pageWidth: 8, pageHeight: 5, margin: 2, staffHeight: 4, staffGap: 3 });
  assert.ok(layout.diagnostics.some((entry) => entry.code === "MEASURE_OVERFLOW"));
  assert.ok(layout.diagnostics.some((entry) => entry.code === "SYSTEM_OVERFLOW"));
});

test("non-justified layout keeps measure widths and left alignment", () => {
  const score = scoreWithSystems();
  const layout = layoutScore(score, { ...layoutOptions, justify: false });
  assert.ok(layout.systems.length >= 2);
  for (const system of layout.systems) {
    assert.equal(system.x, layoutOptions.margin);
    const measures = layout.measures.filter((entry) => entry.systemIndex === system.index);
    assert.ok(measures[0].x >= system.x);
    assert.ok(measures.every((entry, index) => index === 0 || entry.x >= measures[index - 1].x + measures[index - 1].width));
  }
});
