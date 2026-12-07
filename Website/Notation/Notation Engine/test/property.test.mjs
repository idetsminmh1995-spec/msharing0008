import assert from "node:assert/strict";
import test from "node:test";
import {
  addFractions,
  buildNotationGeometry,
  buildPlaybackTimeline,
  deserializeScore,
  fraction,
  fractionEquals,
  fractionToNumber,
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
  serializeScore,
  validateScore,
} from "../dist/index.js";

const quarter = makeWrittenDuration(4);

function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x1_0000_0000;
  };
}

function randomScore(seed, iteration) {
  const next = random(seed);
  const measures = [];
  for (let measureIndex = 0; measureIndex < 3; measureIndex += 1) {
    const measureId = `p${iteration}-m${measureIndex + 1}`;
    const events = [];
    for (let beat = 0; beat < 4; beat += 1) {
      const eventId = `${measureId}-e${beat + 1}`;
      const position = fraction(beat, 4);
      if (next() < 0.2) events.push(makeRest({ id: eventId, position, writtenDuration: quarter }));
      else {
        const steps = ["C", "D", "E", "F", "G", "A", "B"];
        const step = steps[Math.floor(next() * steps.length)];
        const octave = 3 + Math.floor(next() * 4);
        events.push(makeNote({ id: eventId, position, writtenDuration: quarter, pitch: makePitch(step, 0, octave) }));
      }
    }
    measures.push(makeMeasure({
      id: measureId,
      number: String(measureIndex + 1),
      ...(measureIndex === 0 ? { attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(120, 4) }) } : {}),
      voices: [makeVoice({ id: `${measureId}-v1`, number: 1, events })],
    }));
  }
  return makeScore({
    id: `property-${iteration}`,
    title: `Property ${iteration}`,
    instruments: [{ id: `p${iteration}-i1`, name: "Piano" }],
    parts: [makePart({ id: `p${iteration}`, name: "Piano", instrumentId: `p${iteration}-i1`, staves: [makeStaff({ id: `p${iteration}-s1`, number: 1, measures })] })],
  });
}

test("fraction arithmetic is exact and deterministic over generated values", () => {
  const next = random(12345);
  for (let index = 0; index < 100; index += 1) {
    const a = fraction(1 + Math.floor(next() * 31), 1 + Math.floor(next() * 31));
    const b = fraction(1 + Math.floor(next() * 31), 1 + Math.floor(next() * 31));
    const sum = addFractions(a, b);
    assert.equal(fractionEquals(sum, fraction(a.numerator * b.denominator + b.numerator * a.denominator, a.denominator * b.denominator)), true);
    assert.deepEqual(addFractions(a, b), sum);
    assert.equal(fractionToNumber(a), a.numerator / a.denominator);
  }
});

test("generated scores are valid, serialize deterministically, and round-trip", () => {
  for (let iteration = 0; iteration < 15; iteration += 1) {
    const score = randomScore(9000 + iteration, iteration);
    assert.deepEqual(validateScore(score), []);
    const first = serializeScore(score);
    const second = serializeScore(score);
    assert.equal(first, second);
    const restored = deserializeScore(first);
    assert.deepEqual(restored.diagnostics, []);
    assert.deepEqual(restored.score, score);
  }
});

test("timeline, geometry, layout, and SVG are deterministic for generated scores", () => {
  for (let iteration = 0; iteration < 10; iteration += 1) {
    const score = randomScore(12000 + iteration, iteration);
    assert.deepEqual(buildPlaybackTimeline(score), buildPlaybackTimeline(score));
    assert.deepEqual(buildNotationGeometry(score), buildNotationGeometry(score));
    assert.deepEqual(layoutScore(score), layoutScore(score));
    assert.equal(renderSvg(score).svg, renderSvg(score).svg);
  }
});
