import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction,
  layoutScore,
  makeAttributes,
  makeChord,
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
} from "../dist/index.js";

const quarter = makeWrittenDuration(4);
const eighth = makeWrittenDuration(8);
const half = makeWrittenDuration(2);

function staff(id, number, measures, clef = makeClef("G", 2)) {
  return makeStaff({ id, number, measures });
}

function scoreWith(parts) {
  return makeScore({ id: "layout-score", title: "Layout", parts });
}

const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(120, 4) });

test("single staff layout places clef, time, notes, rests, stems, flags, and dots", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
      makeNote({ id: "n2", position: fraction(1, 4), writtenDuration: makeWrittenDuration(2, { dots: 1 }), pitch: makePitch("E", 0, 5) }),
      makeRest({ id: "r1", position: fraction(3, 4), writtenDuration: quarter }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.pages.length, 1);
  assert.equal(result.systems.length, 1);
  assert.equal(result.staves.length, 1);
  assert.equal(result.measures.length, 1);
  assert.equal(result.events.length, 3);
  assert.ok(result.symbols.some((symbol) => symbol.kind === "clef" && symbol.glyphName === "gClef"));
  assert.ok(result.symbols.some((symbol) => symbol.kind === "time" && symbol.glyphName === "timeSig4"));
  const first = result.events.find((event) => event.sourceId === "n1");
  assert.equal(first.noteheads[0].glyphName, "noteheadBlack");
  assert.ok(first.stem);
  const dotted = result.events.find((event) => event.sourceId === "n2");
  assert.equal(dotted.dots.length, 1);
  assert.equal(dotted.flags.length, 0);
  const rest = result.events.find((event) => event.sourceId === "r1");
  assert.equal(rest.restGlyph, "restQuarter");
  assert.deepEqual(result.diagnostics, []);
});

test("grand staff keeps both staves in one system and aligns measures", () => {
  const treble = makeMeasure({ id: "tm", number: "1", attributes, voices: [makeVoice({ id: "tv", number: 1, events: [makeNote({ id: "tn", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5) })] })] });
  const bass = makeMeasure({ id: "bm", number: "1", attributes: makeAttributes({ clef: makeClef("F", 4), key: makeKey(0), time: makeTime(4, 4) }), voices: [makeVoice({ id: "bv", number: 1, events: [makeNote({ id: "bn", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 3) })] })] });
  const part = makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [treble]), staff("s2", 2, [bass], makeClef("F", 4))] });
  const result = layoutScore(scoreWith([part]));
  assert.equal(result.staves.length, 2);
  assert.equal(result.systems.length, 1);
  assert.equal(result.measures[0].x, result.measures[1].x);
  assert.notEqual(result.staves[0].y, result.staves[1].y);
  assert.ok(result.events.find((event) => event.sourceId === "bn").noteheads[0].glyphName === "noteheadBlack");
});

test("beams, ties, slurs, articulations, dynamics, and lyrics are laid out", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "a", position: fraction(0, 8), writtenDuration: eighth, pitch: makePitch("C", 0, 5), beam: "1:begin", tie: { start: true }, slur: { start: true }, articulations: ["accent"], dynamics: [{ value: "mf" }], lyrics: [{ verse: "1", text: "la" }] }),
      makeNote({ id: "b", position: fraction(1, 8), writtenDuration: eighth, pitch: makePitch("C", 0, 5), beam: "1:end", tie: { stop: true }, slur: { stop: true } }),
      makeNote({ id: "c", position: fraction(2, 8), writtenDuration: half, pitch: makePitch("D", 0, 5) }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.beams.length, 1);
  assert.equal(result.spans.filter((span) => span.kind === "tie").length, 1);
  assert.equal(result.spans.filter((span) => span.kind === "slur").length, 1);
  assert.ok(result.marks.some((mark) => mark.kind === "articulation" && mark.value === "accent"));
  assert.ok(result.marks.some((mark) => mark.kind === "dynamic" && mark.value === "mf"));
  assert.ok(result.lyrics.some((lyric) => lyric.text === "la"));
});

test("layout JSON is deterministic and serializable", () => {
  const measure = makeMeasure({ id: "m1", number: "1", attributes, voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })] });
  const score = scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]);
  const first = layoutScore(score);
  const second = layoutScore(score);
  assert.deepEqual(first, second);
  assert.deepEqual(JSON.parse(JSON.stringify(first)), first);
});

test("systems justify to the page width and keep measure alignment", () => {
  const measures = [0, 1].map((index) => makeMeasure({
    id: `m${index}`, number: String(index + 1), attributes,
    voices: [makeVoice({ id: `v${index}`, number: 1, events: [makeNote({ id: `n${index}`, position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  }));
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, measures)] })]));
  assert.equal(result.systems[0].width, 72);
  assert.equal(result.staves[0].width, 72);
  assert.equal(result.measures[0].x, 4);
  assert.equal(result.measures[1].x, 40);
  assert.equal(result.measures[0].width + result.measures[1].width, 72);
});

test("tempo and text directions become score symbols", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    directions: [{ id: "d1", position: fraction(0, 4), kind: "tempo", value: "96" }, { id: "d2", position: fraction(0, 4), kind: "text", value: "dolce" }],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.ok(result.symbols.some((symbol) => symbol.kind === "tempo" && symbol.text === "96 BPM"));
  assert.ok(result.symbols.some((symbol) => symbol.kind === "text" && symbol.text === "dolce"));
  assert.ok(result.symbols.some((symbol) => symbol.kind === "part" && symbol.text === "Piano"));
  assert.ok(result.symbols.some((symbol) => symbol.kind === "measureNumber" && symbol.text === "1"));
});

test("chord ties and slurs produce spans", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeChord({ id: "c1", position: fraction(0, 4), writtenDuration: quarter, pitches: [makePitch("C", 0, 4), makePitch("E", 0, 4)], toneTies: [{ start: true }, undefined], slur: { start: true } }),
      makeChord({ id: "c2", position: fraction(1, 4), writtenDuration: quarter, pitches: [makePitch("C", 0, 4), makePitch("E", 0, 4)], toneTies: [{ stop: true }, undefined], slur: { stop: true } }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  assert.equal(result.spans.filter((span) => span.kind === "tie").length, 1);
  assert.equal(result.spans.filter((span) => span.kind === "slur").length, 1);
});

test("voices at the same onset share one x and custom staff lines are carried into layout", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [
      makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] }),
      makeVoice({ id: "v2", number: 2, events: [makeNote({ id: "n2", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] }),
    ],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, lines: 4, measures: [measure] })] })]));
  assert.equal(result.staves[0].lines, 4);
  const first = result.events.find((event) => event.sourceId === "n1");
  const second = result.events.find((event) => event.sourceId === "n2");
  assert.ok(first && second && second.x === first.x);
});

test("notehead and stem overrides win over automatic engraving", () => {
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4), notehead: "x", stem: "down" }),
    ] })],
  });
  const result = layoutScore(scoreWith([makePart({ id: "p1", name: "Piano", staves: [staff("s1", 1, [measure])] })]));
  const event = result.events.find((candidate) => candidate.sourceId === "n1");
  assert.equal(event?.noteheads[0]?.glyphName, "noteheadXBlack");
  assert.equal(event?.stem?.direction, "down");
});
