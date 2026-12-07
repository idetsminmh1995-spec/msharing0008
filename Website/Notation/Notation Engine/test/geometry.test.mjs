import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  BRAVURA_VERSION,
  accidentalGeometry,
  articulationGeometry,
  beamGeometry,
  buildNotationGeometry,
  dotGeometry,
  dynamicGeometry,
  fermataGeometry,
  flagGeometry,
  fraction,
  glyph,
  glyphAnchors,
  glyphNameForCodepoint,
  ledgerLineGeometry,
  ledgerLineYs,
  lyricPlacement,
  makeAttributes,
  makeChord,
  makeClef,
  makeDirection,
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
  noteheadGeometry,
  ornamentGeometry,
  requireGlyph,
  restGeometry,
  slurGeometry,
  staffLineY,
  staffLineYs,
  staffPositionForPitch,
  stemGeometry,
  tieGeometry,
} from "../dist/index.js";

const quarter = makeWrittenDuration(4);
const eighth = makeWrittenDuration(8);
const half = makeWrittenDuration(2);
const whole = makeWrittenDuration(1);

function clefAttributes(clef) {
  return makeAttributes({ clef, key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(120, 4) });
}

function measure(id, number, events, extra = {}) {
  return makeMeasure({
    id,
    number,
    ...(extra.attributes === undefined ? {} : { attributes: extra.attributes }),
    voices: [makeVoice({ id: `v-${id}`, number: 1, events })],
    ...(extra.directions === undefined ? {} : { directions: extra.directions }),
  });
}

test("Bravura data is pinned, addressable by SMuFL name and codepoint", () => {
  assert.equal(BRAVURA_VERSION, "1.482");
  const clef = glyph("gClef");
  assert.ok(clef);
  assert.equal(clef.codepoint, 0xe050);
  assert.equal(clef.advanceWidth, 2.684);
  assert.ok(clef.path.startsWith("M"));
  assert.ok(clef.bBox.yMax > clef.bBox.yMin);
  assert.deepEqual(glyphAnchors("noteheadBlack").stemUpSE, [1.18, 0.168]);
  assert.equal(glyphNameForCodepoint(0xe050), "gClef");
  assert.equal(requireGlyph("notARealGlyph").diagnostics[0].code, "MISSING_GLYPH");
});

test("staff coordinates use one staff space and place clefs and pitches", () => {
  assert.deepEqual(staffLineYs(), [2, 1, 0, -1, -2]);
  assert.equal(staffLineY(1), -2);
  assert.equal(staffLineY(5), 2);
  assert.equal(staffPositionForPitch(makePitch("G", 0, 4), makeClef("G", 2)), -1);
  assert.equal(staffPositionForPitch(makePitch("C", 0, 4), makeClef("G", 2)), -3);
  assert.equal(staffPositionForPitch(makePitch("F", 0, 3), makeClef("F", 4)), 1);
  assert.equal(staffPositionForPitch(makePitch("C", 0, 4), makeClef("C", 3)), 0);
  assert.deepEqual(ledgerLineYs(-3), [-3]);
});

test("noteheads, stems, flags, dots, accidentals, rests, and ledgers use Bravura", () => {
  const notehead = noteheadGeometry({ centerX: 10, staffPosition: 0, writtenDuration: quarter }).notehead;
  assert.ok(notehead);
  assert.equal(notehead.glyphName, "noteheadBlack");
  const stem = stemGeometry(notehead, "up").stem;
  assert.ok(stem);
  assert.equal(stem.x, notehead.x + 1.18);
  assert.equal(stem.y1, 0.168);
  assert.equal(stem.y2, 3.668);
  assert.equal(stem.thickness, 0.12);
  const flag = flagGeometry(stem, eighth).flag;
  assert.ok(flag);
  assert.equal(flag.glyphName, "flag8thUp");
  assert.equal(flag.x, stem.x);
  assert.equal(flag.y, stem.y2);
  const dotList = noteheadGeometry({ centerX: 10, staffPosition: 0, writtenDuration: half }).notehead;
  assert.ok(dotList);
  assert.equal(dotGeometry(dotList, 2).dots.length, 2);
  assert.equal(accidentalGeometry(1, 5, 0).accidental?.glyphName, "accidentalSharp");
  assert.equal(restGeometry({ x: 1, writtenDuration: quarter }).rest?.glyphName, "restQuarter");
  assert.deepEqual(ledgerLineGeometry({ staffPosition: -3, x: 1 }).map((line) => line.y), [-3]);
});

test("beams, ties, and slurs are deterministic geometry", () => {
  const beams = beamGeometry([{ x: 0, y: 3 }, { x: 2, y: 3 }], "up");
  assert.deepEqual(beams.diagnostics, []);
  assert.equal(beams.segments.length, 1);
  assert.deepEqual(beams.segments[0], { beamIndex: 0, x1: 0, x2: 2, y1: 3, y2: 3, thickness: 0.5 });
  const two = beamGeometry([{ x: 0, y: 3 }, { x: 2, y: 3 }], "up", 2);
  assert.equal(two.segments.length, 2);
  assert.equal(two.segments[1].y1, 2.75);
  assert.equal(beamGeometry([{ x: 0, y: 3 }], "up").diagnostics[0].code, "BEAM_INSUFFICIENT_STEMS");
  const tie = tieGeometry({ x: 0, y: 0 }, { x: 2, y: 0 }, "up").curve;
  assert.ok(tie);
  assert.deepEqual([tie.controlX, tie.controlY, tie.thickness], [1, 0.5, 0.22]);
  const slur = slurGeometry({ x: 0, y: 0 }, { x: 2, y: 0 }, "down").curve;
  assert.ok(slur);
  assert.equal(slur.controlY, -1);
  assert.equal(tieGeometry({ x: 1, y: 0 }, { x: 1, y: 0 }, "up").diagnostics[0].code, "CURVE_ZERO_WIDTH");
});

test("articulations, dynamics, ornaments, fermatas, and lyrics use bounded names", () => {
  const notehead = noteheadGeometry({ centerX: 1, staffPosition: 0, writtenDuration: quarter }).notehead;
  assert.ok(notehead);
  assert.equal(articulationGeometry("staccato", notehead, "above").articulation?.glyphName, "articStaccatoAbove");
  assert.equal(articulationGeometry("accent", notehead, "below").articulation?.glyphName, "articAccentBelow");
  assert.equal(dynamicGeometry("p", 0, -4).dynamic?.glyphName, "dynamicPiano");
  assert.equal(dynamicGeometry("sfz", 0, -4).dynamic?.glyphName, "dynamicSforzando");
  assert.equal(ornamentGeometry("trill-mark", notehead).ornament?.glyphName, "ornamentTrill");
  assert.equal(fermataGeometry("above", 0, 3).fermata?.glyphName, "fermataAbove");
  assert.equal(articulationGeometry("unknown", notehead, "above").diagnostics[0].code, "UNSUPPORTED_ARTICULATION");
  assert.equal(dynamicGeometry("unknown", 0, -4).diagnostics[0].code, "UNSUPPORTED_DYNAMIC");
  assert.deepEqual(lyricPlacement({ text: "la", x: 1, staffBottomY: -2 }), { verse: 1, text: "la", x: 1, baselineY: -3.5 });
});

test("a grand staff with two voices builds notes, rests, beams, ties, marks, and lyrics", () => {
  const treble = makeStaff({
    id: "treble",
    number: 1,
    measures: [
      makeMeasure({
        id: "m1",
        number: "1",
        attributes: clefAttributes(makeClef("G", 2)),
        voices: [
          makeVoice({
            id: "v1",
            number: 1,
            events: [
              makeNote({
                id: "n1",
                position: fraction(0, 1),
                writtenDuration: quarter,
                pitch: makePitch("C", 0, 5),
                tie: { start: true },
                beam: "1:begin",
                articulations: ["staccato"],
                dynamics: [{ value: "p", placement: "below" }],
                lyrics: [{ verse: "1", text: "la" }],
              }),
              makeNote({ id: "n2", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 5), tie: { stop: true }, beam: "1:end" }),
              makeRest({ id: "r1", position: fraction(1, 2), writtenDuration: half }),
            ],
          }),
          makeVoice({ id: "v2", number: 2, events: [makeNote({ id: "n3", position: fraction(0, 1), writtenDuration: whole, pitch: makePitch("E", 0, 4) })] }),
        ],
        directions: [makeDirection({ id: "dyn", position: fraction(0, 1), kind: "dynamic", value: "p" })],
      }),
      makeMeasure({
        id: "m2",
        number: "2",
        voices: [makeVoice({ id: "v1m2", number: 1, events: [makeNote({ id: "n4", position: fraction(0, 1), writtenDuration: half, pitch: makePitch("F", 1, 5) })] })],
      }),
    ],
  });
  const bass = makeStaff({
    id: "bass",
    number: 2,
    measures: [
      makeMeasure({ id: "b1", number: "1", attributes: clefAttributes(makeClef("F", 4)), voices: [makeVoice({ id: "bv", number: 1, events: [makeNote({ id: "bnote", position: fraction(0, 1), writtenDuration: whole, pitch: makePitch("C", 0, 3) })] })] }),
      makeMeasure({ id: "b2", number: "2", voices: [makeVoice({ id: "bv2", number: 1, events: [makeRest({ id: "brest", position: fraction(0, 1), writtenDuration: whole })] })] }),
    ],
  });
  const score = makeScore({
    id: "geometry-score",
    instruments: [{ id: "piano", name: "Piano" }],
    parts: [makePart({ id: "piano-part", name: "Piano", instrumentId: "piano", staves: [treble, bass] })],
  });
  const geometry = buildNotationGeometry(score, { measureWidth: 8 });
  assert.equal(geometry.clefs.length, 2);
  assert.ok(geometry.notes.length >= 5);
  assert.equal(geometry.rests.length, 2);
  assert.equal(geometry.beams.length, 1);
  assert.equal(geometry.ties.length, 1);
  assert.ok(geometry.marks.some((mark) => mark.glyphName === "articStaccatoAbove"));
  assert.ok(geometry.marks.some((mark) => mark.glyphName === "dynamicPiano"));
  assert.equal(geometry.lyrics.length, 1);
  assert.deepEqual(geometry.diagnostics, []);
  assert.deepEqual(buildNotationGeometry(score, { measureWidth: 8 }), geometry);
});

test("unsupported noteheads, accidental collisions, and ledger overflow are reported", () => {
  const notes = makeMeasure({
    id: "m1",
    number: "1",
    attributes: clefAttributes(makeClef("G", 2)),
    voices: [makeVoice({
      id: "v1",
      number: 1,
      events: [
        makeChord({ id: "c1", position: fraction(0, 1), writtenDuration: quarter, pitches: [makePitch("C", 1, 4), makePitch("C", 1, 4)] }),
        makeNote({ id: "high", position: fraction(1, 2), writtenDuration: half, pitch: makePitch("C", 0, 8) }),
        makeNote({ id: "weird", position: fraction(3, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4), notehead: "not-a-notehead" }),
      ],
    })],
  });
  const score = makeScore({
    id: "diagnostics",
    instruments: [{ id: "piano", name: "Piano" }],
    parts: [makePart({ id: "p", name: "Piano", instrumentId: "piano", staves: [makeStaff({ id: "s", number: 1, measures: [notes] })] })],
  });
  const geometry = buildNotationGeometry(score);
  assert.ok(geometry.diagnostics.some((entry) => entry.code === "ACCIDENTAL_COLLISION"));
  assert.ok(geometry.diagnostics.some((entry) => entry.code === "LEDGER_LINE_OVERFLOW"));
  assert.ok(geometry.diagnostics.some((entry) => entry.code === "UNSUPPORTED_NOTEHEAD"));
});

test("geometry has no DOM, network, or Sound Engine dependency", () => {
  const source = readFileSync(new URL("../src/geometry/build.ts", import.meta.url), "utf8");
  assert.equal(/\b(document|window)\b/.test(source), false);
  assert.equal(/https?:\/\//.test(source), false);
  assert.equal(/from\s+["'][^"']*(sound|audio|webaudio)/i.test(source), false);
});

test("a single staff score builds clef and note geometry", () => {
  const staff = makeStaff({
    id: "s",
    number: 1,
    measures: [makeMeasure({
      id: "m1",
      number: "1",
      attributes: clefAttributes(makeClef("G", 2)),
      voices: [makeVoice({ id: "v", number: 1, events: [makeNote({ id: "n", position: fraction(0, 1), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })],
    })],
  });
  const score = makeScore({
    id: "single",
    instruments: [{ id: "piano", name: "Piano" }],
    parts: [makePart({ id: "p", name: "Piano", instrumentId: "piano", staves: [staff] })],
  });
  const geometry = buildNotationGeometry(score);
  assert.equal(geometry.clefs.length, 1);
  assert.equal(geometry.clefs[0].glyphName, "gClef");
  assert.equal(geometry.notes.length, 1);
  assert.equal(geometry.notes[0].notehead.glyphName, "noteheadBlack");
  assert.deepEqual(geometry.diagnostics, []);
});
