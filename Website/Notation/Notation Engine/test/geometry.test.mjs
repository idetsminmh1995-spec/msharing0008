import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  engraveMeasure,
  engraveScore,
  eventX,
  notehead,
  pitchY,
  renderScoreSvg,
  staffPositionForPitch,
  validateScore,
} from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-4-geometry.json", import.meta.url);

async function fixture() {
  return JSON.parse(await readFile(fixturePath, "utf8"));
}

function codes(result) {
  return result.diagnostics.map(({ code }) => code);
}

test("maps pitches to deterministic staff coordinates and source anchors", () => {
  const context = { originX: 0, originY: 0, width: 180, staffSpace: 10, clef: { sign: "G", line: 2 } };
  const event = { kind: "note", id: "n1", duration: { numerator: 1, denominator: 4 }, pitch: { step: "G", alter: 0, octave: 4 } };
  const head = notehead(event, event.pitch, 0, context);
  assert.equal(staffPositionForPitch(event.pitch, context.clef), 2);
  assert.equal(pitchY(event.pitch, context.clef, 0, 10), 30);
  assert.equal(head.center.y, 30);
  assert.equal(head.sourceId, "n1");
  assert.ok(head.bounds.width > 0);
});

test("engraves the owned fixture with noteheads, accidental, rest, dot, tie, lyric, and direction geometry", async () => {
  const document = await fixture();
  assert.deepEqual(validateScore(document), []);
  const result = engraveScore(document);
  assert.deepEqual(codes(result), []);
  const measure = result.geometry.staves[0].measures[0];
  assert.equal(measure.slurs.length, 1);
  assert.equal(measure.voices.length, 2);
  assert.equal(measure.voices[0].noteheads.length, 2);
  assert.equal(measure.voices[0].accidentals.length, 2);
  assert.equal(measure.voices[0].dots.length, 1);
  assert.equal(measure.voices[1].rests.length, 1);
  assert.equal(measure.ties.length, 1);
  assert.equal(measure.marks.some(({ kind, value }) => kind === "direction" && value === "dolce"), true);
  assert.equal(measure.marks.some(({ kind, value }) => kind === "lyric" && value === "la"), true);
  assert.equal(measure.marks.some(({ kind, value, eventId }) => kind === "articulation" && value === "staccato" && eventId === "note-2"), true);
  assert.equal(measure.ties[0].sourceId, "note-1-tie-note-2");
  assert.equal(measure.slurs[0].fromEventId, "note-1");
  assert.equal(measure.slurs[0].toEventId, "note-2");
});

test("groups short notes into a beam and emits flags for an isolated short note", () => {
  const document = {
    schemaVersion: 1,
    id: "beam-score",
    title: "Beams",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{ id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" }, voices: [{ id: "v", events: [
      { kind: "note", id: "a", onset: 0, duration: { numerator: 1, denominator: 8 }, pitch: { step: "C", alter: 0, octave: 4 } },
      { kind: "note", id: "b", onset: 0.125, duration: { numerator: 1, denominator: 8 }, pitch: { step: "D", alter: 0, octave: 4 } },
      { kind: "note", id: "c", onset: 0.75, duration: { numerator: 1, denominator: 16 }, pitch: { step: "E", alter: 0, octave: 4 } }
    ] }] }] }] }],
  };
  const measure = engraveScore(document).geometry.staves[0].measures[0];
  assert.equal(measure.voices[0].beams.length, 1);
  assert.equal(measure.voices[0].flags.length, 1);
  assert.equal(measure.voices[0].flags[0].count, 2);
  assert.deepEqual(measure.voices[0].beams[0].eventIds, ["a", "b"]);
});

test("resolves bounded same-staff beam/notehead collisions deterministically", () => {
  const document = {
    schemaVersion: 1,
    id: "beam-collision-score",
    title: "Beam collision",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      voices: [
        { id: "beam-voice", events: [
          { kind: "note", id: "beam-a", onset: 0, duration: { numerator: 1, denominator: 8 }, pitch: { step: "C", alter: 0, octave: 4 } },
          { kind: "note", id: "beam-b", onset: 0.125, duration: { numerator: 1, denominator: 8 }, pitch: { step: "D", alter: 0, octave: 4 } },
        ] },
        { id: "obstacle-voice", events: [
          { kind: "note", id: "obstacle", onset: 0.0625, duration: { numerator: 1, denominator: 8 }, pitch: { step: "C", alter: 0, octave: 5 } },
        ] },
      ],
    }] }] }],
  };
  const first = engraveScore(document);
  const second = engraveScore(document);
  assert.deepEqual(first, second);
  assert.equal(first.diagnostics.some(({ code }) => code === "GEOMETRY_BEAM_COLLISION_UNRESOLVED"), false);
  const measure = first.geometry.staves[0].measures[0];
  const beamVoice = measure.voices[0];
  const beam = beamVoice.beams[0];
  const obstacle = measure.voices[1].noteheads[0].bounds;
  const overlaps = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  assert.equal(overlaps(beam.bounds, obstacle), false);
  for (const stem of beamVoice.stems) {
    assert.ok(beam.eventIds.includes(stem.eventId));
    assert.ok(stem.end.x >= beam.bounds.x - 1e-9 && stem.end.x <= beam.bounds.x + beam.bounds.width + 1e-9);
    assert.ok(stem.end.y >= beam.bounds.y - 1e-9 && stem.end.y <= beam.bounds.y + beam.bounds.height + 1e-9);
  }
  const firstSvg = renderScoreSvg(first.geometry, { title: document.title, description: "bounded beam collision" });
  const secondSvg = renderScoreSvg(second.geometry, { title: document.title, description: "bounded beam collision" });
  assert.deepEqual(firstSvg, secondSvg);
  assert.match(firstSvg.svg, /data-primitive="beam"/);
});

test("reports voice collisions and unmatched ties without throwing", () => {
  const document = {
    schemaVersion: 1,
    id: "collision-score",
    title: "Collision",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{ id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" }, voices: [
      { id: "v1", events: [{ kind: "note", id: "n1", onset: 0, duration: { numerator: 1, denominator: 4 }, pitch: { step: "C", alter: 0, octave: 4 }, tieStart: true }] },
      { id: "v2", events: [{ kind: "note", id: "n2", onset: 0, duration: { numerator: 1, denominator: 4 }, pitch: { step: "C", alter: 0, octave: 4 } }] }
    ] }] }] }],
  };
  const result = engraveScore(document);
  assert.ok(codes(result).includes("GEOMETRY_COLLISION"));
  assert.ok(codes(result).includes("GEOMETRY_UNMATCHED_TIE"));
});

test("composes multiple staves with deterministic non-zero bounds", async () => {
  const document = await fixture();
  const secondStaff = { ...document.parts[0].staves[0], id: "staff-2", name: "Second", measures: document.parts[0].staves[0].measures.map((measure) => ({ ...measure, id: "measure-2" })) };
  const multiStaff = { ...document, parts: [{ ...document.parts[0], staves: [document.parts[0].staves[0], secondStaff] }] };
  const first = engraveScore(multiStaff);
  const second = engraveScore(multiStaff);
  assert.deepEqual(first, second);
  assert.equal(first.geometry.staves.length, 2);
  assert.ok(first.geometry.bounds.width > 0);
  assert.ok(first.geometry.bounds.height > 0);
});

test("engraves a measure directly with explicit origin and width", async () => {
  const document = await fixture();
  const measure = document.parts[0].staves[0].measures[0];
  const result = engraveMeasure(measure, { originX: 40, originY: 20, measureWidth: 200, staffSpace: 8 });
  assert.equal(result.sourceId, "measure-1");
  assert.equal(result.staff.bounds.x, 40);
  assert.ok(result.bounds.width > 0);
});

test("uses meter-aware onset placement with a glyph-aware spacing table", () => {
  const document = {
    schemaVersion: 1,
    id: "meter-score",
    title: "Meter",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{ id: "m", number: 1, meter: { beats: 3, beatUnit: 8 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" }, voices: [{ id: "v", events: [{ kind: "note", id: "n", onsetPosition: { numerator: 1, denominator: 3 }, duration: { numerator: 1, denominator: 8 }, pitch: { step: "C", alter: 0, octave: 4 } }] }] }] }] }],
  };
  const measure = engraveScore(document, { measureWidth: 240 }).geometry.staves[0].measures[0];
  const head = measure.voices[0].noteheads[0];
  // The spacing table reserves the black notehead's 1.18 staff spaces plus
  // the 0.35 gap before distributing the rest of the measure width.
  const minimum = (1.18 + 0.35) * 10;
  assert.ok(Math.abs(head.center.x - (20 + (240 - 40 - minimum) * (8 / 9) ** 0.6)) < 1e-9);
  const context = { originX: 0, originY: 0, width: 240, staffSpace: 10, clef: { sign: "G", line: 2 }, meter: { beats: 3, beatUnit: 8 } };
  assert.ok(Math.abs(eventX(1 / 8, { numerator: 1, denominator: 8 }, context) - (20 + (240 - 40) / 3)) < 1e-9);
  assert.ok(Math.abs(eventX(1 / 8, { numerator: 1, denominator: 2 }, context) - (20 + (240 - 40) / 3)) < 1e-9);
});

test("does not beam short notes across a rest", () => {
  const document = {
    schemaVersion: 1,
    id: "rest-beam-score",
    title: "Rest beam",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{ id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" }, voices: [{ id: "v", events: [
      { kind: "note", id: "a", onset: 0, duration: { numerator: 1, denominator: 8 }, pitch: { step: "C", alter: 0, octave: 4 } },
      { kind: "rest", id: "r", onset: 0.125, duration: { numerator: 1, denominator: 8 } },
      { kind: "note", id: "b", onset: 0.25, duration: { numerator: 1, denominator: 8 }, pitch: { step: "D", alter: 0, octave: 4 } },
    ] }] }] }] }],
  };
  const voice = engraveScore(document).geometry.staves[0].measures[0].voices[0];
  assert.equal(voice.beams.length, 0);
  assert.equal(voice.flags.length, 2);
});

test("does not beam eighth notes across a quarter-note beat boundary", () => {
  const document = {
    schemaVersion: 1, id: "beat-boundary-score", title: "Beat boundary",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{ id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" }, voices: [{ id: "v", events: [
      { kind: "note", id: "before", onset: 0.125, duration: { numerator: 1, denominator: 8 }, pitch: { step: "C", alter: 0, octave: 4 } },
      { kind: "note", id: "after", onset: 0.25, duration: { numerator: 1, denominator: 8 }, pitch: { step: "D", alter: 0, octave: 4 } },
    ] }] }] }] }],
  };
  const voice = engraveScore(document).geometry.staves[0].measures[0].voices[0];
  assert.equal(voice.beams.length, 0);
  assert.equal(voice.flags.length, 2);
  assert.deepEqual(voice.flags.map(({ count }) => count), [1, 1]);
});


test("aligns G, F, and C clef reference pitches to their declared staff lines", () => {
  const cases = [
    { clef: { sign: "G", line: 2 }, pitch: { step: "G", alter: 0, octave: 4 }, line: 2, position: 2 },
    { clef: { sign: "F", line: 4 }, pitch: { step: "F", alter: 0, octave: 3 }, line: 4, position: 6 },
    { clef: { sign: "C", line: 3 }, pitch: { step: "C", alter: 0, octave: 4 }, line: 3, position: 4 },
  ];
  for (const { clef, pitch, line, position } of cases) {
    assert.equal(staffPositionForPitch(pitch, clef), position);
    assert.equal(pitchY(pitch, clef, 0, 10), (5 - line) * 10);
  }
});

test("uses a treble/bass grand staff and keeps parent bounds around child geometry", async () => {
  const document = await fixture();
  const sourceStaff = document.parts[0].staves[0];
  const bassStaff = {
    ...sourceStaff,
    id: "bass-staff",
    name: "Bass Staff",
    measures: sourceStaff.measures.map((measure) => ({ ...measure, id: "bass-measure", clef: { sign: "F", line: 4 } })),
  };
  const grandStaff = { ...document, parts: [{ ...document.parts[0], staves: [sourceStaff, bassStaff] }] };
  const { geometry } = engraveScore(grandStaff);
  assert.equal(geometry.staves.length, 2);
  const trebleHead = geometry.staves[0].measures[0].voices[0].noteheads[0];
  const bassMeasure = geometry.staves[1].measures[0];
  const bassHead = bassMeasure.voices[0].noteheads[0];
  assert.equal(trebleHead.pitch.step, "C");
  assert.equal(trebleHead.center.y, 50);
  assert.equal(bassMeasure.staff.lineY.length, 5);
  assert.equal(bassHead.center.y, 80);

  const contains = (parent, child) => child.x >= parent.x - 1e-9
    && child.y >= parent.y - 1e-9
    && child.x + child.width <= parent.x + parent.width + 1e-9
    && child.y + child.height <= parent.y + parent.height + 1e-9;
  for (const staff of geometry.staves) {
    assert.ok(contains(geometry.bounds, staff.bounds));
    for (const measure of staff.measures) {
      assert.ok(contains(staff.bounds, measure.bounds));
      assert.ok(contains(measure.bounds, measure.staff.bounds));
      const children = [
        ...measure.voices.flatMap((voice) => [
          ...voice.noteheads,
          ...voice.stems,
          ...voice.rests,
          ...voice.accidentals,
          ...voice.dots,
          ...voice.flags,
          ...voice.beams,
        ]),
        ...measure.marks,
        ...measure.ties,
        ...measure.slurs,
      ];
      for (const child of children) assert.ok(contains(measure.bounds, child.bounds), `${child.sourceId} is outside its measure bounds`);
    }
  }
});

test("groups chord events as single beam events and never beams quarter notes", () => {
  const document = {
    schemaVersion: 1,
    id: "chord-beam-score",
    title: "Chord beam",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{ id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" }, voices: [{ id: "v", events: [
      { kind: "chord", id: "ch", onset: 0, duration: { numerator: 1, denominator: 8 }, pitches: [
        { step: "C", alter: 0, octave: 4 }, { step: "E", alter: 0, octave: 4 },
      ] },
      { kind: "note", id: "n8", onset: 0.125, duration: { numerator: 1, denominator: 8 }, pitch: { step: "D", alter: 0, octave: 4 } },
      { kind: "note", id: "q1", onset: 0.25, duration: { numerator: 1, denominator: 4 }, pitch: { step: "E", alter: 0, octave: 4 } },
      { kind: "note", id: "q2", onset: 0.5, duration: { numerator: 1, denominator: 4 }, pitch: { step: "F", alter: 0, octave: 4 } },
    ] }] }] }] }],
  };
  const voice = engraveScore(document).geometry.staves[0].measures[0].voices[0];
  assert.equal(voice.noteheads.length, 5);
  assert.equal(voice.stems.length, 4);
  assert.equal(voice.beams.length, 1);
  assert.deepEqual(voice.beams[0].eventIds, ["ch", "n8"]);
  assert.equal(voice.flags.length, 0);
  assert.equal(voice.noteheads.filter((head) => head.eventId === "ch").every((head) => head.filled), true);
});

test("matches chord-tone ties by exact pitch across adjacent measures", () => {
  const first = {
    id: "m1", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
    voices: [{ id: "v", events: [{ kind: "chord", id: "from", onset: 0, duration: { numerator: 1, denominator: 4 }, pitches: [
      { step: "C", alter: 1, octave: 4 }, { step: "E", alter: 0, octave: 4 },
    ], pitchTies: [{ tieStart: true }, { tieStart: true }] }] }],
  };
  const second = {
    ...first, id: "m2", number: 2,
    voices: [{ id: "v", events: [{ kind: "chord", id: "to", onset: 0, duration: { numerator: 1, denominator: 4 }, pitches: [
      { step: "E", alter: 0, octave: 4 }, { step: "C", alter: 1, octave: 4 },
    ], pitchTies: [{ tieStop: true }, { tieStop: true }] }] }],
  };
  const document = { schemaVersion: 1, id: "tie-score", title: "Ties", parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [first, second] }] }] };
  const { geometry, diagnostics } = engraveScore(document);
  assert.deepEqual(codes({ diagnostics }), []);
  const ties = geometry.staves[0].measures[0].ties;
  assert.equal(ties.length, 2);
  assert.deepEqual(ties.map(({ fromEventId, toEventId }) => [fromEventId, toEventId]), [["from", "to"], ["from", "to"]]);
  assert.ok(ties.some(({ sourceId }) => sourceId.includes("pitch-0-tie-to-pitch-1")));
  assert.ok(ties.some(({ sourceId }) => sourceId.includes("pitch-1-tie-to-pitch-0")));
});

test("does not tie altered pitches that are not exactly equal and diagnoses unmatched endpoints", () => {
  const document = {
    schemaVersion: 1, id: "altered-tie-score", title: "Altered tie",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [
      { id: "m1", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" }, voices: [{ id: "v", events: [{ kind: "note", id: "sharp", onset: 0, duration: { numerator: 1, denominator: 4 }, pitch: { step: "C", alter: 1, octave: 4 }, tieStart: true }] }] },
      { id: "m2", number: 2, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" }, voices: [{ id: "v", events: [{ kind: "note", id: "natural", onset: 0, duration: { numerator: 1, denominator: 4 }, pitch: { step: "C", alter: 0, octave: 4 }, tieStop: true }] }] },
    ] }] }],
  };
  const result = engraveScore(document);
  assert.equal(result.geometry.staves[0].measures[0].ties.length, 0);
  assert.ok(codes(result).includes("GEOMETRY_UNMATCHED_TIE"));
  assert.ok(codes(result).includes("GEOMETRY_UNMATCHED_TIE_STOP"));
});

test("reports unmatched slur endpoints and measure-width overflow with stable diagnostics", () => {
  const document = {
    schemaVersion: 1, id: "span-overflow-score", title: "Span diagnostics",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      directions: [{ id: "long-mark", kind: "text", value: "a deliberately very long direction mark", placement: "above" }],
      voices: [{ id: "v", events: [{ kind: "note", id: "n", onset: 0, duration: { numerator: 1, denominator: 4 }, pitch: { step: "C", alter: 0, octave: 4 }, slurStart: true }] }],
    }] }] }],
  };
  const result = engraveScore(document, { measureWidth: 80 });
  assert.ok(codes(result).includes("GEOMETRY_UNMATCHED_SLUR"));
  assert.ok(codes(result).includes("GEOMETRY_MEASURE_OVERFLOW"));
  assert.equal(result.geometry.staves[0].measures[0].slurs.length, 0);
});

test("anchors lyrics and articulations to their owning event geometry", async () => {
  const document = await fixture();
  const measure = engraveScore(document).geometry.staves[0].measures[0];
  const head = measure.voices[0].noteheads.find(({ eventId }) => eventId === "note-2");
  const lyric = measure.marks.find(({ kind, eventId }) => kind === "lyric" && eventId === "note-2");
  const articulation = measure.marks.find(({ kind, eventId }) => kind === "articulation" && eventId === "note-2");
  assert.equal(lyric.anchor.x, head.center.x);
  assert.equal(articulation.anchor.x, head.center.x);
  assert.equal(articulation.sourceId, "note-2-articulation-1");
});

test("engraves dynamic directions as renderer-neutral marks", () => {
  const document = {
    schemaVersion: 1, id: "dynamic-score", title: "Dynamics",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      directions: [{ id: "mf", kind: "dynamic", value: "mf", placement: "below" }],
      voices: [{ id: "v", events: [] }],
    }] }] }],
  };
  const result = engraveScore(document);
  assert.deepEqual(codes(result), []);
  const mark = result.geometry.staves[0].measures[0].marks[0];
  assert.equal(mark.kind, "direction");
  assert.equal(mark.sourceId, "mf");
  assert.equal(mark.value, "mf");
  assert.ok(mark.anchor.y > 0);
});

test("classifies filled noteheads for quarter-or-shorter values including dotted quarters", () => {
  const pitch = { step: "C", alter: 0, octave: 4 };
  const context = { originX: 0, originY: 0, width: 180, staffSpace: 10, clef: { sign: "G", line: 2 } };
  const filled = [
    { numerator: 1, denominator: 4 },
    { numerator: 3, denominator: 8 },
    { numerator: 1, denominator: 8 },
  ];
  const open = [
    { numerator: 1, denominator: 2 },
    { numerator: 3, denominator: 4 },
    { numerator: 1, denominator: 1 },
  ];
  for (const duration of filled) assert.equal(notehead({ kind: "note", id: `filled-${duration.numerator}-${duration.denominator}`, duration, pitch }, pitch, 0, context).filled, true);
  for (const duration of open) assert.equal(notehead({ kind: "note", id: `open-${duration.numerator}-${duration.denominator}`, duration, pitch }, pitch, 0, context).filled, false);
});

test("the spacing law gives a short onset a super-linear share", () => {
  const document = {
    schemaVersion: 1,
    id: "spacing-power",
    title: "Spacing power",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      voices: [{ id: "v", events: [
        { kind: "note", id: "a", onset: 0, duration: { numerator: 1, denominator: 32 }, pitch: { step: "C", alter: 0, octave: 4 } },
        { kind: "note", id: "b", onset: 1 / 32, duration: { numerator: 1, denominator: 32 }, pitch: { step: "D", alter: 0, octave: 4 } },
      ] }],
    }] }] }],
  };
  const heads = engraveScore(document, { measureWidth: 360 }).geometry.staves[0].measures[0].voices[0].noteheads;
  const minimum = (1.18 + 0.35) * 10;
  const remaining = 360 - 40 - minimum * 2;
  const expected = 20 + minimum + remaining * (1 / 32) ** 0.6;
  assert.ok(Math.abs(heads[1].center.x - expected) < 1e-9);
  assert.ok(heads[1].center.x > 20 + minimum + remaining / 32, "the power law is wider than a linear share");
});
