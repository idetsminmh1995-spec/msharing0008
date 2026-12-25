import assert from "node:assert/strict";
import test from "node:test";
import {
  fraction,
  layoutScore,
  makeAttributes,
  makeBarline,
  makeChord,
  makeClef,
  makeInstrument,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeRest,
  makeScore,
  makeStaff,
  makeTime,
  makeVoice,
  makeWrittenDuration,
} from "../dist/index.js";

const p = (step, alter = 0, octave = 4) => makePitch(step, alter, octave);
const d = (base, dots = 0) => makeWrittenDuration(base, dots === 0 ? {} : { dots });
const at = (numerator, denominator = 4) => fraction(numerator, denominator);
const attrs = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });

function measure(id, voices, extra = {}) {
  return makeMeasure({
    id, number: id.replace(/.*-m/, ""), length: fraction(4, 4), attributes: attrs,
    voices: voices.map((events, index) => makeVoice({ id: `${id}-v${index + 1}`, number: index + 1, events })),
    ...extra,
  });
}
const note = (id, position, pitch, base = 4, extra = {}) => makeNote({ id, position, writtenDuration: d(base), pitch, ...extra });
const scoreOf = (staves) => makeScore({
  id: "p0-score", title: "P0 benchmark",
  instruments: [makeInstrument({ id: "instrument-1", name: "Piano" })],
  parts: [makePart({ id: "part-1", name: "Piano", instrumentId: "instrument-1", staves })],
});
const single = (measures) => scoreOf([makeStaff({ id: "staff-1", number: 1, measures })]);

test("P0 pitch/staff placement: treble C4 sits one ledger line below the staff", () => {
  const layout = layoutScore(single([measure("m1", [[note("c4", at(0), p("C", 0, 4))]])]));
  const staff = layout.staves[0];
  const event = layout.events[0];
  assert.equal(staff?.lines, 5);
  assert.equal(event?.noteheads[0]?.pitch, "C4");
  assert.equal(event?.noteheads[0]?.y, staff.y + 5 * staff.lineSpacing);
  assert.deepEqual(event?.ledgerLines.map((line) => line.y), [staff.y + 5 * staff.lineSpacing]);
});

test("P0 rhythmic values: quarter, eighth and dotted quarter keep their exact fractions", () => {
  const score = single([measure("m1", [[
    note("q", at(0), p("C", 0, 5), 4),
    note("e", at(1), p("D", 0, 5), 8),
    note("dq", at(3, 2), p("E", 0, 5), 4, { writtenDuration: d(4, 1) }),
  ]])]);
  const model = new Map(score.parts[0].staves[0].measures[0].voices[0].events.map((event) => [event.id, event.duration]));
  assert.deepEqual(model.get("q"), fraction(1, 4));
  assert.deepEqual(model.get("e"), fraction(1, 8));
  assert.deepEqual(model.get("dq"), fraction(3, 8));
  const layout = layoutScore(score);
  assert.deepEqual(layout.events.map((event) => event.sourceId), ["q", "e", "dq"]);
});

test("P0 accidentals: a sharp is drawn and a following natural cancels it", () => {
  const layout = layoutScore(single([measure("m1", [[
    note("fsharp", at(0), p("F", 1, 4)),
    note("fnatural", at(1), p("F", 0, 4)),
    note("g", at(2), p("G", 0, 4)),
    note("a", at(3), p("A", 0, 4)),
  ]])]));
  assert.equal(layout.events[0]?.accidentals?.[0]?.glyphName, "accidentalSharp");
  assert.equal(layout.events[1]?.accidentals?.[0]?.glyphName, "accidentalNatural");
  assert.equal(layout.events[2]?.accidentals, undefined);
});

test("P0 rests: a whole-measure rest uses the whole rest glyph on the staff", () => {
  const layout = layoutScore(single([measure("m1", [[makeRest({ id: "r1", position: at(0), writtenDuration: d(1) })]])]));
  assert.equal(layout.events[0]?.kind, "rest");
  assert.equal(layout.events[0]?.restGlyph, "restWhole");
  assert.ok(layout.events[0]?.y >= layout.staves[0].y);
  assert.ok(layout.events[0]?.y <= layout.staves[0].y + 4 * layout.staves[0].lineSpacing);
});

test("P0 chords: chord tones share an x and stack by written pitch", () => {
  const layout = layoutScore(single([measure("m1", [[
    makeChord({ id: "c", position: at(0), writtenDuration: d(4), pitches: [p("C", 0, 4), p("E", 0, 4), p("G", 0, 4)] }),
  ]])]));
  const chord = layout.events[0];
  assert.equal(chord?.kind, "chord");
  assert.deepEqual(chord?.noteheads.map((head) => head.pitch), ["C4", "E4", "G4"]);
  assert.equal(new Set(chord?.noteheads.map((head) => head.x)).size, 1);
  assert.ok(chord.noteheads[0].y > chord.noteheads[1].y && chord.noteheads[1].y > chord.noteheads[2].y);
});

test("P0 beams: four eighths form one beam that spans the group", () => {
  const layout = layoutScore(single([measure("m1", [[
    note("e1", at(0), p("C", 0, 5), 8, { beam: "1:begin" }),
    note("e2", at(1, 8), p("D", 0, 5), 8, { beam: "1:continue" }),
    note("e3", at(1, 4), p("E", 0, 5), 8, { beam: "1:continue" }),
    note("e4", at(3, 8), p("F", 0, 5), 8, { beam: "1:end" }),
  ]])]));
  assert.equal(layout.beams.length, 1);
  const beam = layout.beams[0];
  assert.deepEqual(beam.eventIds, ["e1", "e2", "e3", "e4"]);
  const first = layout.events.find((event) => event.eventId === "e1");
  const last = layout.events.find((event) => event.eventId === "e4");
  assert.ok(first?.stem !== undefined && last?.stem !== undefined);
  assert.ok(beam.x1 >= first.stem.x - first.stem.thickness / 2 - 1e-9 && beam.x1 <= first.stem.x + first.stem.thickness / 2 + 1e-9, "beam starts on the first stem");
  assert.ok(beam.x2 >= last.stem.x - last.stem.thickness / 2 - 1e-9 && beam.x2 <= last.stem.x + last.stem.thickness / 2 + 1e-9, "beam ends on the last stem");
});

test("P0 ties and slurs: each span starts and ends on its own noteheads", () => {
  const layout = layoutScore(single([measure("m1", [[
    note("a", at(0), p("C", 0, 5), 4, { tie: { start: true }, slur: { start: true } }),
    note("b", at(1), p("C", 0, 5), 4, { tie: { stop: true }, slur: { stop: true } }),
    note("c", at(2), p("E", 0, 5), 4),
    note("d", at(3), p("F", 0, 5), 4),
  ]])]));
  const tie = layout.spans.find((span) => span.kind === "tie");
  const slur = layout.spans.find((span) => span.kind === "slur");
  assert.deepEqual([tie?.fromSourceId, tie?.toSourceId], ["a", "b"]);
  assert.deepEqual([slur?.fromSourceId, slur?.toSourceId], ["a", "b"]);
  assert.ok(tie.x1 < tie.x2 && slur.x1 < slur.x2);
});

test("P0 tuplets: three eighths occupy a quarter and draw one 3:2 bracket", () => {
  const tuplet = { actual: 3, normal: 2 };
  const score = single([measure("m1", [[
    makeNote({ id: "t1", position: at(0), writtenDuration: makeWrittenDuration(8, { tuplet }), pitch: p("C", 0, 5) }),
    makeNote({ id: "t2", position: at(1, 12), writtenDuration: makeWrittenDuration(8, { tuplet }), pitch: p("D", 0, 5) }),
    makeNote({ id: "t3", position: at(1, 6), writtenDuration: makeWrittenDuration(8, { tuplet }), pitch: p("E", 0, 5) }),
    note("rest", at(1, 4), p("G", 0, 4), 4),
  ]])]);
  assert.deepEqual(score.parts[0].staves[0].measures[0].voices[0].events.slice(0, 3).map((event) => event.duration), [fraction(1, 12), fraction(1, 12), fraction(1, 12)]);
  const layout = layoutScore(score);
  assert.equal(layout.tuplets.length, 1);
  assert.equal(layout.tuplets[0].actual, 3);
  assert.equal(layout.tuplets[0].normal, 2);
  assert.ok(layout.tuplets[0].x1 < layout.tuplets[0].x2);
});

test("P0 dynamics: a below dynamic is a mark below the staff", () => {
  const layout = layoutScore(single([measure("m1", [[
    note("n", at(0), p("C", 0, 5), 4, { dynamics: [{ value: "p", placement: "below" }] }),
    note("n2", at(1), p("D", 0, 5), 4),
    note("n3", at(2), p("E", 0, 5), 4),
    note("n4", at(3), p("F", 0, 5), 4),
  ]])]));
  const dynamic = layout.marks.find((mark) => mark.kind === "dynamic");
  assert.equal(dynamic?.value, "p");
  assert.equal(dynamic?.placement, "below");
  assert.ok(dynamic.y > layout.staves[0].y + 4 * layout.staves[0].lineSpacing);
});

test("P0 lyrics: a verse sits below the staff under its note", () => {
  const layout = layoutScore(single([measure("m1", [[
    note("n", at(0), p("C", 0, 5), 4, { lyrics: [{ verse: "1", text: "la" }] }),
    note("n2", at(1), p("D", 0, 5), 4),
    note("n3", at(2), p("E", 0, 5), 4),
    note("n4", at(3), p("F", 0, 5), 4),
  ]])]));
  assert.equal(layout.lyrics.length, 1);
  assert.equal(layout.lyrics[0].text, "la");
  assert.equal(layout.lyrics[0].verse, "1");
  assert.ok(layout.lyrics[0].y > layout.staves[0].y + 4 * layout.staves[0].lineSpacing);
});

test("P0 repeats: a backward repeat and a first ending are kept", () => {
  const layout = layoutScore(single([
    measure("m1", [[note("a", at(0), p("C", 0, 5)), note("b", at(1), p("D", 0, 5)), note("c", at(2), p("E", 0, 5)), note("d", at(3), p("F", 0, 5))]], {
      barlines: [makeBarline({ location: "right", endings: [{ number: "1", type: "start" }] })],
    }),
    measure("m2", [[note("e", at(0), p("G", 0, 5)), note("f", at(1), p("A", 0, 5)), note("g", at(2), p("B", 0, 5)), note("h", at(3), p("C", 0, 6))]], {
      barlines: [makeBarline({ location: "right", repeat: { direction: "backward" }, endings: [{ number: "1", type: "stop" }] })],
    }),
  ]));
  assert.equal(layout.measures[1].barlines[0].repeat?.direction, "backward");
  assert.equal(layout.endings.length, 1);
  assert.equal(layout.endings[0].number, "1");
});

test("P0 multi-voice/staff: two voices and two staves stay separate", () => {
  const layout = layoutScore(scoreOf([
    makeStaff({ id: "s1", number: 1, measures: [measure("m1", [
      [note("v1a", at(0), p("C", 0, 5)), note("v1b", at(2), p("E", 0, 5))],
      [note("v2a", at(0), p("G", 0, 4)), note("v2b", at(2), p("B", 0, 4))],
    ])] }),
    makeStaff({ id: "s2", number: 2, measures: [measure("m2", [[note("bass", at(0), p("C", 0, 3))]])] }),
  ]));
  assert.equal(layout.staves.length, 2);
  assert.deepEqual(layout.events.filter((event) => event.staffNumber === 1).map((event) => event.voiceNumber), [1, 1, 2, 2]);
  assert.equal(layout.events.filter((event) => event.staffNumber === 2).length, 1);
});

test("P0 page breaks: a page break starts a new page and system", () => {
  const layout = layoutScore(single([
    measure("m1", [[note("a", at(0), p("C", 0, 5))]]),
    measure("m2", [[note("b", at(0), p("D", 0, 5))]], { layoutBreak: "page" }),
  ]), { pageWidth: 420, pageHeight: 300, maxMeasuresPerSystem: 1 });
  assert.equal(layout.pages.length, 2);
  assert.equal(layout.systems.length, 2);
  assert.equal(layout.systems[0].pageIndex, 0);
  assert.equal(layout.systems[1].pageIndex, 1);
});

test("P0 TAB: a TAB staff draws fret numbers and no notehead-only lane", () => {
  const score = scoreOf([makeStaff({ id: "tab", number: 1, display: "tab", measures: [measure("m1", [[
    note("t1", at(0), p("E", 0, 4), 4, { string: 1, fret: 0 }),
    note("t2", at(1), p("G", 0, 4), 4, { string: 2, fret: 3 }),
    note("t3", at(2), p("B", 0, 4), 4, { string: 3, fret: 0 }),
    note("t4", at(3), p("E", 0, 4), 4, { string: 1, fret: 0 }),
  ]])] })]);
  const layout = layoutScore(score);
  assert.equal(layout.staves[0].display, "tab");
  assert.equal(layout.events.every((event) => event.tablature === true), true);
  assert.deepEqual(layout.events.map((event) => event.fretTexts?.[0]?.text), ["0", "3", "0", "0"]);
});
