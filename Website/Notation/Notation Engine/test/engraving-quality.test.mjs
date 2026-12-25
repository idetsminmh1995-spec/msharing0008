import assert from "node:assert/strict";
import test from "node:test";
import {
  BRAVURA_METADATA,
  fraction, layoutScore, makeAttributes, makeChord, makeClef, makeInstrument, makeKey, makeMeasure,
  makeNote, makePart, makePitch, makeRest, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration,
} from "../dist/index.js";
import { STEM_THICKNESS, stemAttachmentFor, stemHeadFor } from "../dist/layout/stem-anchor.js";

const p = (step, alter = 0, octave = 4) => makePitch(step, alter, octave);
const d = (base, dots = 0) => makeWrittenDuration(base, dots === 0 ? {} : { dots });
const at = (numerator, denominator = 4) => fraction(numerator, denominator);
const time = makeTime(4, 4);
const attrs = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time });

function stemEndFor(event, direction, layout) {
  const staff = layout.staves.find((candidate) => candidate.partId === event.partId && candidate.staffNumber === event.staffNumber && candidate.systemIndex === event.systemIndex);
  const lineSpacing = staff?.lineSpacing ?? 1;
  const head = stemHeadFor(event.noteheads, direction);
  if (head === undefined) return undefined;
  return stemAttachmentFor(head, BRAVURA_METADATA.glyphsWithAnchors[head.glyphName] ?? {}, direction, STEM_THICKNESS * lineSpacing, lineSpacing).y;
}

function measure(id, events, extra = {}) {
  return makeMeasure({
    id, number: id.replace(/.*-m/, ""), length: fraction(4, 4), attributes: attrs,
    voices: [makeVoice({ id: `${id}-v1`, number: 1, events })],
    ...extra,
  });
}

function n(id, position, pitch, base = 4, extra = {}) {
  return makeNote({ id, position, writtenDuration: d(base), pitch, ...extra });
}

function scoreOf(staves, title = "Engraving fixture") {
  const part = makePart({ id: "part-1", name: "Piano", instrumentId: "instrument-1", staves });
  return makeScore({
    id: "score-1", title,
    instruments: [makeInstrument({ id: "instrument-1", name: "Piano" })],
    parts: [part],
  });
}

function single(measures) {
  return scoreOf([makeStaff({ id: "staff-1", number: 1, measures })]);
}

function grand(measures1, measures2) {
  return scoreOf([
    makeStaff({ id: "staff-1", number: 1, measures: measures1 }),
    makeStaff({ id: "staff-2", number: 2, measures: measures2 }),
  ]);
}

function textBox(x, y, text, scale = 1) {
  const half = Math.max(0.35, String(text).length * 0.31 * scale);
  return { left: x - half, right: x + half, top: y - 1.15 * scale, bottom: y + 0.25 * scale };
}

function overlaps(left, right) {
  return left.left < right.right - 0.01 && right.left < left.right - 0.01 && left.top < right.bottom - 0.01 && right.top < left.bottom - 0.01;
}

function lyricBoxes(layout) {
  return layout.lyrics.map((lyric) => textBox(lyric.x, lyric.y, lyric.text));
}

function dynamicBoxes(layout) {
  return layout.marks.filter((mark) => mark.kind === "dynamic").map((mark) => textBox(mark.x, mark.y, mark.value, 1.15));
}

function assertNoTextCollisions(layout) {
  const boxes = [...lyricBoxes(layout), ...dynamicBoxes(layout)];
  for (let left = 0; left < boxes.length; left += 1) {
    for (let right = left + 1; right < boxes.length; right += 1) {
      assert.equal(overlaps(boxes[left], boxes[right]), false, `text boxes ${left} and ${right} collide`);
    }
  }
}

function assertAccidentalColumns(layout) {
  for (const event of layout.events) {
    for (const accidental of event.accidentals ?? []) {
      assert.ok(Number.isFinite(accidental.x) && Number.isFinite(accidental.y), "accidental has finite geometry");
    }
    const accidentals = [...(event.accidentals ?? [])].sort((left, right) => left.y - right.y);
    for (let index = 1; index < accidentals.length; index += 1) {
      const previous = accidentals[index - 1];
      const current = accidentals[index];
      const verticalGap = Math.abs(current.y - previous.y);
      const horizontalGap = Math.abs(current.x - previous.x);
      assert.ok(verticalGap >= 1.6 || horizontalGap >= 0.9, "accidental boxes do not overlap");
    }
  }
}

function firstBeam(layout) {
  const beam = layout.beams[0];
  assert.ok(beam, "beam exists");
  return beam;
}

const FIXTURES = [
  {
    name: "01 accidentals: single chromatic notes keep separate columns",
    build: () => single([measure("m1", [n("a", at(0), p("C", 1)), n("b", at(1), p("D", 1)), n("c", at(2), p("E", 0)), n("d", at(3), p("F", 1))])]),
    check: (layout) => assertAccidentalColumns(layout),
  },
  {
    name: "02 accidentals: a three-accidental chord reserves its columns",
    build: () => single([measure("m1", [makeChord({ id: "c", position: at(0), writtenDuration: d(4), pitches: [p("C", 1), p("E", 1), p("G", 1)] }), n("d", at(1), p("A", 0)), n("e", at(2), p("B", 0)), n("f", at(3), p("C", 0, 5))])]),
    check: (layout) => {
      const chord = layout.events.find((event) => event.kind === "chord");
      assert.equal(chord?.accidentals?.length, 3);
      assertAccidentalColumns(layout);
    },
  },
  {
    name: "03 accidentals: a natural cancels a previous sharp",
    build: () => single([measure("m1", [n("a", at(0), p("F", 1)), n("b", at(1), p("F", 0)), n("c", at(2), p("G", 0)), n("d", at(3), p("A", 0))])]),
    check: (layout) => {
      const second = layout.events[1];
      assert.equal(second?.accidentals?.length, 1);
      assertAccidentalColumns(layout);
    },
  },
  {
    name: "04 lyrics: long syllables do not overlap",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { lyrics: [{ verse: "1", text: "extraordinary" }] }), n("b", at(1), p("D"), 4, { lyrics: [{ verse: "1", text: "extraordinary" }] }), n("c", at(2), p("E"), 4, { lyrics: [{ verse: "1", text: "extraordinary" }] }), n("d", at(3), p("F"), 4, { lyrics: [{ verse: "1", text: "extraordinary" }] })])]),
    check: (layout) => assertNoTextCollisions(layout),
  },
  {
    name: "05 lyrics: two verses occupy separate lines",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { lyrics: [{ verse: "1", text: "one" }, { verse: "2", text: "two" }] }), n("b", at(1), p("D"), 4, { lyrics: [{ verse: "1", text: "three" }, { verse: "2", text: "four" }] }), n("c", at(2), p("E"), 4), n("d", at(3), p("F"), 4)])]),
    check: (layout) => {
      assert.equal(layout.lyrics.length, 4);
      assertNoTextCollisions(layout);
    },
  },
  {
    name: "06 lyrics and a below dynamic use different bands",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { lyrics: [{ verse: "1", text: "syllable" }], dynamics: [{ value: "pp", placement: "below" }] }), n("b", at(1), p("D"), 4), n("c", at(2), p("E"), 4), n("d", at(3), p("F"), 4)])]),
    check: (layout) => assertNoTextCollisions(layout),
  },
  {
    name: "07 lyrics and an above dynamic use different bands",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { lyrics: [{ verse: "1", text: "syllable", placement: "above" }], dynamics: [{ value: "ff", placement: "above" }] }), n("b", at(1), p("D"), 4), n("c", at(2), p("E"), 4), n("d", at(3), p("F"), 4)])]),
    check: (layout) => assertNoTextCollisions(layout),
  },
  {
    name: "08 articulation and above dynamic do not collide",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { articulations: ["staccato"], dynamics: [{ value: "sfz", placement: "above" }] }), n("b", at(1), p("D"), 4), n("c", at(2), p("E"), 4), n("d", at(3), p("F"), 4)])]),
    check: (layout) => assertNoTextCollisions(layout),
  },
  {
    name: "09 ornament and above lyric do not collide",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { ornaments: ["trill"], lyrics: [{ verse: "1", text: "long", placement: "above" }] }), n("b", at(1), p("D"), 4), n("c", at(2), p("E"), 4), n("d", at(3), p("F"), 4)])]),
    check: (layout) => assertNoTextCollisions(layout),
  },
  {
    name: "10 chord symbol and below lyric do not collide",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { lyrics: [{ verse: "1", text: "word" }] }), n("b", at(1), p("D"), 4), n("c", at(2), p("E"), 4), n("d", at(3), p("F"), 4)], { chordSymbols: [{ id: "h1", position: at(0), value: "Cmaj7" }] })]),
    check: (layout) => assertNoTextCollisions(layout),
  },
  {
    name: "11 figured bass and below lyric do not collide",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { lyrics: [{ verse: "1", text: "word" }] }), n("b", at(1), p("D"), 4), n("c", at(2), p("E"), 4), n("d", at(3), p("F"), 4)], { figuredBass: [{ id: "fb1", position: at(0), value: "6 4#" }] })]),
    check: (layout) => assertNoTextCollisions(layout),
  },
  {
    name: "12 text direction and below dynamic stay in their bands",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { dynamics: [{ value: "mf", placement: "below" }] }), n("b", at(1), p("D"), 4), n("c", at(2), p("E"), 4), n("d", at(3), p("F"), 4)], { directions: [{ id: "t1", position: at(0), kind: "text", value: "rit.", placement: "below" }] })]),
    check: (layout) => assertNoTextCollisions(layout),
  },
  {
    name: "13 slur: short slur has a positive arc",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { slur: { start: true } }), n("b", at(1), p("D"), 4, { slur: { stop: true } }), n("c", at(2), p("E"), 4), n("d", at(3), p("F"), 4)])]),
    check: (layout) => {
      const slur = layout.spans.find((span) => span.kind === "slur");
      assert.ok(slur);
      assert.ok(slur.height > 1.4 && slur.height <= 3.6);
    },
  },
  {
    name: "14 slur: long slur grows its arc",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { slur: { start: true } }), n("b", at(1), p("D"), 4), n("c", at(2), p("E"), 4), n("d", at(3), p("F"), 4, { slur: { stop: true } })])]),
    check: (layout) => {
      const slur = layout.spans.find((span) => span.kind === "slur");
      assert.ok(slur);
      assert.ok(slur.height > 1.5 && slur.height <= 3.6);
    },
  },
  {
    name: "15 slur: below placement has a negative arc",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { slur: { start: true, placement: "below" } }), n("b", at(1), p("D"), 4, { slur: { stop: true, placement: "below" } }), n("c", at(2), p("E"), 4), n("d", at(3), p("F"), 4)])]),
    check: (layout) => {
      const slur = layout.spans.find((span) => span.kind === "slur");
      assert.ok(slur);
      assert.ok(slur.height < -1.4);
    },
  },
  {
    name: "16 tie: a tie has a non-zero arc",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { tie: { start: true } }), n("b", at(1), p("C"), 4, { tie: { stop: true } }), n("c", at(2), p("E"), 4), n("d", at(3), p("F"), 4)])]),
    check: (layout) => {
      const tie = layout.spans.find((span) => span.kind === "tie");
      assert.ok(tie);
      assert.ok(tie.height > 0.8);
    },
  },
  {
    name: "17 tie: a longer tie has a wider arc",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { tie: { start: true } }), n("b", at(1), p("D"), 4), n("c", at(2), p("E"), 4), n("d", at(3), p("C"), 4, { tie: { stop: true } })])]),
    check: (layout) => {
      const tie = layout.spans.find((span) => span.kind === "tie");
      assert.ok(tie);
      assert.ok(tie.height > 0.9);
    },
  },
  {
    name: "18 beams: ascending eighths slope upward, within the limit",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 8), n("b", at(1, 8), p("D"), 8), n("c", at(2, 8), p("E"), 8), n("d", at(3, 8), p("F"), 8)])]),
    check: (layout) => {
      const beam = firstBeam(layout);
      assert.ok(beam.y2 < beam.y1);
      assert.ok(Math.abs(beam.y2 - beam.y1) <= Math.abs(beam.x2 - beam.x1) / 3 + 1e-9);
    },
  },
  {
    name: "19 beams: descending eighths slope downward",
    build: () => single([measure("m1", [n("a", at(0), p("F"), 8), n("b", at(1, 8), p("E"), 8), n("c", at(2, 8), p("D"), 8), n("d", at(3, 8), p("C"), 8)])]),
    check: (layout) => {
      const beam = firstBeam(layout);
      assert.ok(beam.y2 > beam.y1);
      assert.ok(Math.abs(beam.y2 - beam.y1) <= Math.abs(beam.x2 - beam.x1) / 3 + 1e-9);
    },
  },
  {
    name: "20 beams: equal pitches keep a level beam",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 8), n("b", at(1, 8), p("C"), 8), n("c", at(2, 8), p("C"), 8), n("d", at(3, 8), p("C"), 8)])]),
    check: (layout) => {
      const beam = firstBeam(layout);
      assert.ok(Math.abs(beam.y2 - beam.y1) < 1e-9);
    },
  },
  {
    name: "21 beams: sixteenth beams keep secondary segments sloped",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 16), n("b", at(1, 16), p("D"), 16), n("c", at(2, 16), p("E"), 16), n("d", at(3, 16), p("F"), 16), n("e", at(4, 16), p("G"), 16), n("f", at(5, 16), p("A"), 16), n("g", at(6, 16), p("B"), 16), n("h", at(7, 16), p("C", 0, 5), 16)])]),
    check: (layout) => {
      const beam = firstBeam(layout);
      assert.equal(beam.beamCount, 2);
      assert.ok(beam.segments?.every((segment) => segment.y1 !== undefined && segment.y2 !== undefined));
    },
  },
  {
    name: "22 beams: a cross-staff beam is one beam across both staves",
    build: () => grand(
      [measure("m1", [n("a", at(0), p("C"), 8, { beam: "1:begin" }), n("b", at(1, 8), p("D"), 8, { beam: "1:continue" })])],
      [measure("m2", [n("c", at(2, 8), p("E"), 8, { beam: "1:continue" }), n("d", at(3, 8), p("F"), 8, { beam: "1:end" })])],
    ),
    check: (layout) => {
      const beam = firstBeam(layout);
      const staffNumbers = new Set(beam.eventIds.map((id) => layout.events.find((event) => event.eventId === id)?.staffNumber));
      assert.deepEqual([...staffNumbers].sort(), [1, 2]);
      for (const eventId of beam.eventIds) {
        const event = layout.events.find((candidate) => candidate.eventId === eventId);
        assert.equal(event?.stem?.y2, event === undefined ? undefined : stemEndFor(event, "up", layout), "a cross-staff stem ends on its own notehead anchor");
      }
    },
  },
  {
    name: "23 beams: a cross-staff sixteenth beam keeps two levels",
    build: () => grand(
      [measure("m1", [n("a", at(0), p("C"), 16, { beam: "1:begin" }), n("b", at(1, 16), p("D"), 16, { beam: "1:continue" })])],
      [measure("m2", [n("c", at(2, 16), p("E"), 16, { beam: "1:continue" }), n("d", at(3, 16), p("F"), 16, { beam: "1:end" })])],
    ),
    check: (layout) => {
      const beam = firstBeam(layout);
      assert.equal(beam.beamCount, 2);
      assert.ok(beam.segments?.some((segment) => segment.level === 1));
    },
  },
  {
    name: "24 spacing: dense sixteenths keep a readable gap",
    build: () => single([measure("m1", Array.from({ length: 16 }, (_, index) => n(`n${index}`, at(index, 16), p(index % 2 === 0 ? "C" : "D"), 16)))]),
    check: (layout) => {
      const xs = layout.events.map((event) => event.x).sort((left, right) => left - right);
      for (let index = 1; index < xs.length; index += 1) assert.ok(xs[index] - xs[index - 1] >= 2, "sixteenth-note gap is at least two staff spaces");
    },
  },
  {
    name: "25 spacing: a long lyric widens its measure",
    build: () => {
      const short = single([measure("m1", [n("a", at(0), p("C"), 4, { lyrics: [{ verse: "1", text: "do" }] }), n("b", at(1), p("D"), 4), n("c", at(2), p("E"), 4), n("d", at(3), p("F"), 4)])]);
      const long = single([measure("m1", [n("a", at(0), p("C"), 4, { lyrics: [{ verse: "1", text: "extraordinarily" }] }), n("b", at(1), p("D"), 4), n("c", at(2), p("E"), 4), n("d", at(3), p("F"), 4)])]);
      return { short, long };
    },
    check: (built) => {
      const firstGap = (layout) => {
        const events = [...layout.events].sort((left, right) => left.x - right.x);
        return events[1].x - events[0].x;
      };
      assert.ok(firstGap(built.long) > firstGap(built.short));
    },
  },
  {
    name: "26 spacing: many accidentals widen a measure",
    build: () => {
      const plain = single([measure("m1", [n("a", at(0), p("C")), n("b", at(1), p("D")), n("c", at(2), p("E")), n("d", at(3), p("F"))])]);
      const altered = single([measure("m1", [makeChord({ id: "c", position: at(0), writtenDuration: d(4), pitches: [p("C", 1), p("E", 1), p("G", 1)] }), n("d", at(1), p("A", 1)), n("e", at(2), p("B", 1)), n("f", at(3), p("C", 1, 5))])]);
      return { plain, altered };
    },
    check: (built) => {
      const firstGap = (layout) => {
        const events = [...layout.events].sort((left, right) => left.x - right.x);
        return events[1].x - events[0].x;
      };
      assert.ok(firstGap(built.altered) > firstGap(built.plain));
    },
  },
  {
    name: "27 spacing: two voices at one onset are horizontally offset",
    build: () => single([makeMeasure({
      id: "m1", number: "1", length: fraction(4, 4), attributes: attrs,
      voices: [
        makeVoice({ id: "v1", number: 1, events: [n("a", at(0), p("C")), n("b", at(1), p("D")), n("c", at(2), p("E")), n("d", at(3), p("F"))] }),
        makeVoice({ id: "v2", number: 2, events: [n("e", at(0), p("C", 0, 4)), n("f", at(1), p("C", 0, 4)), n("g", at(2), p("C", 0, 4)), n("h", at(3), p("C", 0, 4))] }),
      ],
    })]),
    check: (layout) => {
      const atZero = layout.events.filter((event) => event.measureIndex === 0 && event.systemIndex === 0);
      const first = atZero.filter((event) => event.voiceNumber === 1).map((event) => event.x)[0];
      const second = atZero.filter((event) => event.voiceNumber === 2).map((event) => event.x)[0];
      assert.ok(Math.abs(second - first) >= 1.2, "two voices at one onset clear the notehead width");
    },
  },
  {
    name: "28 grand staff: both staves share one system and one measure grid",
    build: () => grand(
      [measure("m1", [n("a", at(0), p("C")), n("b", at(1), p("D")), n("c", at(2), p("E")), n("d", at(3), p("F"))])],
      [measure("m2", [n("e", at(0), p("C", 0, 3)), n("f", at(1), p("D", 0, 3)), n("g", at(2), p("E", 0, 3)), n("h", at(3), p("F", 0, 3))])],
    ),
    check: (layout) => {
      assert.equal(layout.staves.length, 2);
      assert.equal(layout.staves[0].systemIndex, layout.staves[1].systemIndex);
      assert.equal(layout.measures[0].x, layout.measures[1].x);
    },
  },
  {
    name: "29 mixed: lyrics, dynamics, accidentals and beams together",
    build: () => single([measure("m1", [n("a", at(0), p("C", 1), 8, { beam: "1:begin", lyrics: [{ verse: "1", text: "long" }], dynamics: [{ value: "pp", placement: "below" }] }), n("b", at(1, 8), p("D", 1), 8, { beam: "1:continue", lyrics: [{ verse: "1", text: "syllable" }] }), n("c", at(2, 8), p("E"), 8, { beam: "1:continue" }), n("d", at(3, 8), p("F", 1), 8, { beam: "1:end" })])]),
    check: (layout) => {
      assertAccidentalColumns(layout);
      assertNoTextCollisions(layout);
      const beam = firstBeam(layout);
      assert.ok(Math.abs(beam.y2 - beam.y1) <= Math.abs(beam.x2 - beam.x1) / 3 + 1e-9);
    },
  },
  {
    name: "30 mixed: a grand-staff chord with lyrics and a slur remains stable",
    build: () => grand(
      [measure("m1", [makeChord({ id: "c", position: at(0), writtenDuration: d(4), pitches: [p("C", 1), p("E"), p("G")], slur: { start: true }, lyrics: [{ verse: "1", text: "chord" }] }), n("b", at(1), p("D"), 4), n("c2", at(2), p("E"), 4), n("d", at(3), p("F"), 4, { slur: { stop: true } })])],
      [measure("m2", [n("e", at(0), p("C", 0, 3)), n("f", at(1), p("C", 0, 3)), n("g", at(2), p("E", 0, 3)), n("h", at(3), p("G", 0, 3))])],
    ),
    check: (layout) => {
      assert.equal(layout.staves.length, 2);
      assertNoTextCollisions(layout);
      assert.equal(layout.spans.some((span) => span.kind === "slur"), true);
    },
  },

  {
    name: "36 geometry: a wide chord keeps a clean vertical stack",
    build: () => single([measure("m1", [makeChord({ id: "c", position: at(0), writtenDuration: d(4), pitches: [p("C", 0, 4), p("C", 0, 6)] }), n("a", at(1), p("D")), n("b", at(2), p("E")), n("c2", at(3), p("F"))])]),
    check: (layout) => {
      const heads = layout.events[0].noteheads;
      assert.equal(heads.length, 2);
      assert.equal(heads[0].x, heads[1].x);
      assert.ok(Math.abs(heads[0].y - heads[1].y) >= 6 * layout.staves[0].lineSpacing);
      assert.ok(heads.every((head) => Number.isFinite(head.y)));
    },
  },
  {
    name: "37 geometry: close chromatic notes keep separate columns and readable gaps",
    build: () => single([measure("m1", [n("a", at(0), p("C", 0)), n("b", at(1), p("C", 1)), n("c", at(2), p("D", 0)), n("d", at(3), p("D", 1))])]),
    check: (layout) => {
      const xs = layout.events.map((event) => event.x).sort((left, right) => left - right);
      for (let index = 1; index < xs.length; index += 1) assert.ok(xs[index] - xs[index - 1] >= 3, "chromatic neighbours keep at least three staff spaces");
      assertAccidentalColumns(layout);
    },
  },
  {
    name: "38 geometry: ledger-heavy extremes keep finite positions and the right line counts",
    build: () => single([measure("m1", [n("low", at(0), p("C", 0, 3)), n("high", at(1), p("C", 0, 6)), n("a", at(2), p("E")), n("b", at(3), p("F"))])]),
    check: (layout) => {
      const low = layout.events.find((event) => event.sourceId === "low");
      const high = layout.events.find((event) => event.sourceId === "high");
      assert.ok(low && high);
      assert.equal(low.ledgerLines.length, 4);
      assert.equal(high.ledgerLines.length, 2);
      assert.ok(low.y > high.y);
      assert.ok(low.ledgerLines.every((line) => Number.isFinite(line.y)) && high.ledgerLines.every((line) => Number.isFinite(line.y)));
    },
  },
  {
    name: "39 geometry: dotted notes and dotted rests draw one augmentation dot each",
    build: () => single([measure("m1", [n("dq", at(0), p("C", 0, 5), 4, { writtenDuration: d(4, 1) }), makeRest({ id: "r", position: at(3, 2), writtenDuration: d(4, 1) }), n("a", at(3), p("D", 0, 5))])]),
    check: (layout) => {
      const dotted = layout.events.find((event) => event.sourceId === "dq");
      const rest = layout.events.find((event) => event.sourceId === "r");
      assert.equal(dotted?.dots.length, 1);
      assert.equal(rest?.dots.length, 1);
      assert.ok((rest?.dots[0]?.x ?? 0) > rest.x);
      assert.ok(Number.isFinite(rest?.dots[0]?.y));
    },
  },
  {
    name: "40 geometry: a grace note sits before its main note without colliding",
    build: () => single([measure("m1", [n("g", at(0), p("B", 0, 4), 8, { grace: true }), n("m", at(0), p("C", 0, 5), 4), n("a", at(1), p("D")), n("b", at(2), p("E")), n("c", at(3), p("F"))])]),
    check: (layout) => {
      const grace = layout.events.find((event) => event.sourceId === "g");
      const main = layout.events.find((event) => event.sourceId === "m");
      assert.ok(grace && main);
      assert.ok(main.x - grace.x >= 0.8, "the grace note clears the main notehead");
      assert.equal(grace.graceSlash, undefined);
    },
  },
  {
    name: "41 geometry: a tuplet keeps equal event gaps and one bracket",
    build: () => {
      const tuplet = { actual: 3, normal: 2 };
      return single([measure("m1", [
        makeNote({ id: "t1", position: at(0), writtenDuration: makeWrittenDuration(8, { tuplet }), pitch: p("C", 0, 5) }),
        makeNote({ id: "t2", position: at(1, 12), writtenDuration: makeWrittenDuration(8, { tuplet }), pitch: p("D", 0, 5) }),
        makeNote({ id: "t3", position: at(1, 6), writtenDuration: makeWrittenDuration(8, { tuplet }), pitch: p("E", 0, 5) }),
        n("r", at(1, 4), p("G", 0, 4), 4),
      ])]);
    },
    check: (layout) => {
      assert.equal(layout.tuplets.length, 1);
      const tuplet = layout.tuplets[0];
      assert.equal(tuplet.eventIds.length, 3);
      const xs = tuplet.eventIds.map((id) => layout.events.find((event) => event.eventId === id)?.x ?? NaN);
      assert.ok(Number.isFinite(tuplet.x1) && Number.isFinite(tuplet.x2) && Number.isFinite(tuplet.y));
      assert.ok(Math.abs((xs[1] - xs[0]) - (xs[2] - xs[1])) < 0.5, "tuplet events keep equal gaps");
    },
  },
  {
    name: "31 beams: each stem ends on its own notehead",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 8), n("b", at(1, 8), p("D"), 8), n("c", at(2, 8), p("E"), 8), n("d", at(3, 8), p("F"), 8)])]),
    check: (layout) => {
      firstBeam(layout);
      for (const event of layout.events) {
        assert.equal(event.stem?.direction, "up");
        assert.equal(event.stem?.y2, stemEndFor(event, "up", layout), `${event.sourceId} stem must stop at its own notehead anchor`);
      }
    },
  },
  {
    name: "32 tie: a stem-up tie is below and a stem-down tie is above",
    build: () => single([measure("m1", [
      n("a", at(0), p("C"), 4, { tie: { start: true } }),
      n("b", at(1), p("C"), 4, { tie: { stop: true } }),
      n("c", at(2), p("F", 0, 5), 4, { stem: "down", tie: { start: true } }),
      n("d", at(3), p("F", 0, 5), 4, { stem: "down", tie: { stop: true } }),
    ])]),
    check: (layout) => {
      const ties = layout.spans.filter((span) => span.kind === "tie");
      assert.equal(ties.length, 2);
      assert.equal(ties[0]?.placement, "below");
      assert.ok((ties[0]?.height ?? 0) > 0.8);
      const source = layout.events.find((event) => event.sourceId === "a")?.noteheads[0];
      const target = layout.events.find((event) => event.sourceId === "b")?.noteheads[0];
      assert.ok(source && target && ties[0]);
      assert.ok(ties[0].x1 > source.x + source.bBox.bBoxNE[0] && ties[0].x1 - (source.x + source.bBox.bBoxNE[0]) < 0.2);
      assert.ok(ties[0].x2 < target.x + target.bBox.bBoxSW[0] && (target.x + target.bBox.bBoxSW[0]) - ties[0].x2 < 0.2);
      assert.equal(ties[1]?.placement, undefined);
      assert.ok((ties[1]?.height ?? 0) > 0.8);
    },
  },
  {
    name: "33 slur: endpoints attach outside the noteheads",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { slur: { start: true } }), n("b", at(1), p("D"), 4, { slur: { stop: true } }), n("c", at(2), p("E")), n("d", at(3), p("F"))])]),
    check: (layout) => {
      const slur = layout.spans.find((span) => span.kind === "slur");
      const first = layout.events.find((event) => event.sourceId === "a");
      const last = layout.events.find((event) => event.sourceId === "b");
      assert.ok(slur && first && last);
      const startHead = first.noteheads[0];
      const endHead = last.noteheads[0];
      const startEdge = startHead.x + startHead.bBox.bBoxNE[0];
      const endEdge = endHead.x + endHead.bBox.bBoxSW[0];
      assert.ok(slur.x1 > startEdge && slur.x1 - startEdge < 0.2, "slur starts just outside the first head");
      assert.ok(slur.x2 < endEdge && endEdge - slur.x2 < 0.2, "slur ends just outside the last head, not a notehead away");
    },
  },
  {
    name: "34 collision: multiple articulations stack without overlapping",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { articulations: ["staccato", "accent"] }), n("b", at(1), p("D")), n("c", at(2), p("E")), n("d", at(3), p("F"))])]),
    check: (layout) => {
      const marks = layout.marks.filter((mark) => mark.kind === "articulation").sort((left, right) => left.y - right.y);
      assert.equal(marks.length, 2);
      assert.ok(marks[1].y - marks[0].y >= 1.1, "stacked articulation marks keep a full glyph band");
    },
  },
  {
    name: "35 collision: an above lyric clears an above ornament",
    build: () => single([measure("m1", [n("a", at(0), p("C"), 4, { ornaments: ["trill"], lyrics: [{ verse: "1", text: "long", placement: "above" }] }), n("b", at(1), p("D")), n("c", at(2), p("E")), n("d", at(3), p("F"))])]),
    check: (layout) => {
      const ornament = layout.marks.find((mark) => mark.kind === "ornament");
      const lyric = layout.lyrics[0];
      assert.ok(ornament && lyric);
      assert.ok(lyric.y + 0.25 < ornament.y - 1.0, "the lyric sits above the ornament's glyph band");
    },
  },
];

for (const fixture of FIXTURES) {
  test(fixture.name, () => {
    const built = fixture.build();
    if (built.short !== undefined && built.long !== undefined) {
      fixture.check({
        short: layoutScore(built.short, { pageWidth: 80, pageHeight: 110 }),
        long: layoutScore(built.long, { pageWidth: 80, pageHeight: 110 }),
      });
      return;
    }
    const score = built.plain !== undefined && built.altered !== undefined ? null : built;
    if (score === null) {
      fixture.check({
        plain: layoutScore(built.plain, { pageWidth: 80, pageHeight: 110 }),
        altered: layoutScore(built.altered, { pageWidth: 80, pageHeight: 110 }),
      });
      return;
    }
    const layout = layoutScore(score, { pageWidth: 80, pageHeight: 110 });
    assert.equal(layout.events.every((event) => Number.isFinite(event.x) && Number.isFinite(event.y)), true);
    assert.equal(layout.pages.length > 0, true);
    fixture.check(layout);
  });
}
