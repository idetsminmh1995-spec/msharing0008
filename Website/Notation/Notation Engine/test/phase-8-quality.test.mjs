import assert from "node:assert/strict";
import test from "node:test";
import {
  compareTimingPositions,
  duration,
  layoutScore,
  parseMusicXml,
  serializeScore,
  timingPosition,
  createScore,
  engraveScore,
} from "../dist/index.js";

function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state;
  };
}

test("generated rational positions normalize and compare exactly", () => {
  const random = seeded(0x8a2026);
  for (let index = 0; index < 1_000; index += 1) {
    const numerator = random() % 100_000;
    const denominator = (random() % 999) + 1;
    const reduced = timingPosition(numerator, denominator);
    const equivalent = timingPosition(numerator * 2, denominator * 2);
    assert.deepEqual(reduced, equivalent);
    assert.equal(compareTimingPositions(reduced, equivalent), 0);
    const eventDuration = duration((random() % 64) + 1, (random() % 64) + 1);
    assert.ok(Number.isFinite(eventDuration.numerator / eventDuration.denominator));
    assert.ok(eventDuration.denominator > 0);
  }
});

test("generated score serialization is deterministic and never mutates its source", () => {
  const base = createScore({ id: "phase-8-property", title: "Seeded property fixture" });
  const random = seeded(0x8a2027);
  const firstMeasure = base.parts[0].staves[0].measures[0];
  const populated = {
    ...base,
    parts: base.parts.map((part) => ({
      ...part,
      staves: part.staves.map((staff) => ({
        ...staff,
        measures: staff.measures.map((measure) => ({
          ...measure,
          voices: measure.voices.map((voice) => ({
            ...voice,
            events: Array.from({ length: 100 }, (_, index) => ({
              kind: "note",
              id: `generated-${index}`,
              duration: duration((random() % 8) + 1, (random() % 16) + 1),
              pitch: { step: ["A", "B", "C", "D", "E", "F", "G"][random() % 7], alter: (random() % 5) - 2, octave: (random() % 7) + 1 },
            })),
          })),
        })),
      })),
    })),
  };
  const originalBefore = serializeScore(base);
  const canonical = serializeScore(populated);
  assert.equal(serializeScore(populated), canonical);
  assert.deepEqual(JSON.parse(canonical), JSON.parse(serializeScore(populated)));
  assert.equal(serializeScore(base), originalBefore);
  assert.ok(firstMeasure.voices[0].events.length === 0);
});

test("generated layouts are deterministic and preserve ordered measure coverage", () => {
  const base = createScore({ id: "phase-8-layout-property" });
  const sourcePart = base.parts[0];
  const sourceStaff = sourcePart.staves[0];
  const sourceMeasure = sourceStaff.measures[0];
  const measures = Array.from({ length: 24 }, (_, index) => ({
    ...sourceMeasure,
    id: `measure-${index + 1}`,
    number: index + 1,
    voices: sourceMeasure.voices.map((voice) => ({ ...voice, id: `voice-${index + 1}`, events: [] })),
  }));
  const score = { ...base, parts: [{ ...sourcePart, staves: [{ ...sourceStaff, measures }] }] };
  const geometry = engraveScore(score).geometry;
  const options = { mode: "page", systemWidth: 240, pageWidth: 300, pageHeight: 500, marginX: 20, marginY: 20 };
  const a = layoutScore(geometry, options);
  const b = layoutScore(geometry, options);
  assert.deepEqual(a, b);
  const coverage = a.layout.systems.flatMap((system) => Array.from({ length: system.measureEnd - system.measureStart }, (_, index) => system.measureStart + index));
  assert.deepEqual(coverage, Array.from({ length: 24 }, (_, index) => index));
});

test("geometry collision warnings stop at a stable per-measure bound", () => {
  const base = createScore({ id: "phase-8-collision-bound" });
  const score = {
    ...base,
    parts: base.parts.map((part) => ({
      ...part,
      staves: part.staves.map((staff) => ({
        ...staff,
        measures: staff.measures.map((measure) => ({
          ...measure,
          voices: measure.voices.map((voice) => ({
            ...voice,
            events: Array.from({ length: 250 }, (_, index) => ({
              kind: "note",
              id: `overlap-${index}`,
              onset: 0,
              duration: duration(1, 4),
              pitch: { step: "C", alter: 0, octave: 4 },
            })),
          })),
        })),
      })),
    })),
  };
  const result = engraveScore(score);
  assert.ok(result.diagnostics.length <= 102);
  assert.ok(result.diagnostics.some(({ code }) => code === "GEOMETRY_COLLISIONS_TRUNCATED"));
});

test("collision broad-phase prunes thousands of x-overlapping but vertically separated notes", () => {
  const base = createScore({ id: "phase-8-collision-sweep" });
  const score = {
    ...base,
    parts: base.parts.map((part) => ({
      ...part,
      staves: part.staves.map((staff) => ({
        ...staff,
        measures: staff.measures.map((measure) => ({
          ...measure,
          voices: measure.voices.map((voice) => ({
            ...voice,
            events: Array.from({ length: 2_000 }, (_, index) => ({
              kind: "note",
              id: `separated-${index}`,
              onset: 0,
              duration: duration(1, 4),
              pitch: { step: "C", alter: 0, octave: index + 1 },
            })),
          })),
        })),
      })),
    })),
  };
  const result = engraveScore(score);
  assert.equal(result.diagnostics.some(({ code }) => code === "GEOMETRY_COLLISION"), false);
  assert.equal(result.diagnostics.some(({ code }) => code === "GEOMETRY_COLLISIONS_TRUNCATED"), false);
});

test("seeded malformed MusicXML stress corpus is bounded, deterministic and exception-free", () => {
  const random = seeded(0x8a2028);
  const mutations = ["<", ">", "</note>", "&bogus;", "\u0000", "'", "\"", "<!--x-->", "<x/>"];
  for (let sample = 0; sample < 300; sample += 1) {
    const pieces = [];
    for (let index = 0, count = random() % 80; index < count; index += 1) pieces.push(mutations[random() % mutations.length]);
    const input = `<score-partwise><part id="P1"><measure>${pieces.join("")}</measure></part></score-partwise>`;
    const first = parseMusicXml(input, { maxDiagnostics: 8 });
    const second = parseMusicXml(input, { maxDiagnostics: 8 });
    assert.deepEqual(first, second);
    assert.ok(first.diagnostics.length <= 8);
    assert.ok(first.document === null || Array.isArray(first.document.parts));
  }
  const hostile = `<!DOCTYPE score-partwise [<!ENTITY x "expanded">]><score-partwise><part id="P1"><measure><note><pitch><step>&x;</step><octave>4</octave></pitch><duration>1</duration></note></measure></part></score-partwise>`;
  assert.doesNotThrow(() => parseMusicXml(hostile));
});
