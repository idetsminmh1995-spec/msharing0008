import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { GUITAR_GLYPH_HEIGHT } from "../dist/layout/guitar-marks.js";
import {
  createGlyphLibrary,
  fraction,
  layoutScore,
  makeAttributes,
  makeClef,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeScore,
  makeStaff,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  readMusicXml,
  readMuseScore,
  renderSvg,
} from "../dist/index.js";

const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const quarter = makeWrittenDuration(4);

function scoreWith(clef, events) {
  const measure = makeMeasure({
    id: "m1", number: "1",
    attributes: makeAttributes({ clef, time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events })],
  });
  return makeScore({ id: "guitar-gallery", parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] });
}

function note(id, position, step, octave, extra = {}) {
  return makeNote({ id, position: fraction(position, 4), writtenDuration: quarter, pitch: makePitch(step, 0, octave), ...extra });
}

function pair(kind, clef = makeClef("G", 2), extraStart = {}, extraStop = {}) {
  return scoreWith(clef, [
    note("n1", 0, "E", 4, { string: 1, fret: 0, guitarTechniques: [{ kind, type: "start", number: 1, ...extraStart }] }),
    note("n2", 1, "G", 4, { string: 1, fret: 3, guitarTechniques: [{ kind, type: "stop", number: 1, ...extraStop }] }),
  ]);
}

function single(kind, clef = makeClef("G", 2), extra = {}) {
  return scoreWith(clef, [note("n1", 0, "E", 4, { string: 1, fret: 0, guitarTechniques: [{ kind, ...extra }] })]);
}

function render(score) {
  return { layout: layoutScore(score), svg: renderSvg(score, { glyphs }) };
}

const spanCases = [
  ["hammer-on", "H"],
  ["pull-off", "P"],
  ["tap", "T"],
  ["slide", "sl."],
  ["palm-mute", "P.M."],
  ["let-ring", "let ring"],
  ["vibrato", undefined],
];

for (const [kind, text] of spanCases) {
  test(`gallery: ${kind} span draws a labelled mark`, () => {
    const { layout, svg } = render(pair(kind));
    const span = layout.spans.find((candidate) => candidate.kind === kind);
    assert.ok(span, `${kind} span is missing`);
    assert.equal(span.text, text);
    assert.ok(span.x2 > span.x1);
    assert.match(svg, new RegExp(`data-span="${kind}"`));
    if (kind === "palm-mute" || kind === "let-ring") assert.match(svg, /stroke-dasharray=/);
    if (kind === "vibrato") assert.match(svg, /data-span="vibrato" d="M /);
  });
}

test("gallery: standard slide joins the two noteheads", () => {
  const score = pair("slide");
  const { layout } = render(score);
  const span = layout.spans.find((candidate) => candidate.kind === "slide");
  const heads = layout.events.map((event) => event.noteheads[0].y);
  assert.deepEqual([span.y1, span.y2], [heads[0], heads[1]]);
});

test("gallery: TAB slide joins the two fret anchors", () => {
  const score = pair("slide", makeClef("TAB", 5));
  const { layout } = render(score);
  const span = layout.spans.find((candidate) => candidate.kind === "slide");
  const start = layout.events[0].fretTexts[0];
  const stop = layout.events[1].fretTexts[0];
  assert.deepEqual([span.x1, span.y1], [start.x, start.y]);
  assert.deepEqual([span.x2, span.y2], [stop.x, stop.y]);
});

function getLineSpacing(layout) {
  return layout.staves[0].lineSpacing;
}

test("gallery: bend and whammy draw a direction-aware arrow with an interval", () => {
  for (const [kind, shape] of [["bend", "bend"], ["whammy-bar", "whammy"]]) {
    const above = render(single(kind, makeClef("G", 2), { alter: 2 }));
    const mark = above.layout.marks.find((candidate) => candidate.kind === "technique");
    assert.equal(mark.shape, shape);
    assert.equal(mark.placement, "above");
    assert.equal(mark.value, kind === "bend" ? "full" : "whammy");
    assert.ok(mark.x2 > mark.x);
    assert.ok(mark.y2 < mark.y);
    assert.match(above.svg, new RegExp(`data-technique="${shape}"`));

    const down = render(single(kind, makeClef("G", 2), { alter: -1 }));
    const downMark = down.layout.marks.find((candidate) => candidate.kind === "technique");
    assert.equal(downMark.value, kind === "bend" ? "1/2" : "whammy");
    assert.ok(downMark.y2 > downMark.y);
  }
});

test("gallery: single vibrato and tap marks carry a visible glyph scale", () => {
  const vibrato = render(single("vibrato"));
  const vibratoMark = vibrato.layout.marks.find((candidate) => candidate.kind === "technique");
  assert.equal(vibratoMark.glyphName, "guitarVibratoStroke");
  const vibratoBox = bravura.glyphBBoxes[vibratoMark.glyphName];
  assert.ok(Math.abs((vibratoBox.bBoxNE[1] - vibratoBox.bBoxSW[1]) * vibratoMark.glyphScale - GUITAR_GLYPH_HEIGHT) <= 1e-6, "vibrato is not one glyph height");
  assert.match(vibrato.svg, /transform="translate\(/);

  for (const [hand, glyphName] of [[undefined, "guitarRightHandTapping"], ["left", "guitarLeftHandTapping"]]) {
    const tap = render(single("tap", makeClef("G", 2), { hand }));
    const tapMark = tap.layout.marks.find((candidate) => candidate.kind === "technique");
    assert.equal(tapMark.glyphName, glyphName);
    const tapBox = bravura.glyphBBoxes[glyphName];
    assert.ok(Math.abs((tapBox.bBoxNE[1] - tapBox.bBoxSW[1]) * tapMark.glyphScale - GUITAR_GLYPH_HEIGHT) <= 1e-6, "tap is not one glyph height");
    assert.match(tap.svg, /transform="translate\(/);
  }
});

test("gallery: harmonic uses the diamond head and keeps its label", () => {
  const { layout, svg } = render(single("harmonic"));
  assert.equal(layout.events[0].noteheads[0].glyphName, "noteheadDiamondBlack");
  assert.ok(layout.marks.some((mark) => mark.kind === "technique" && mark.value === "harm."));
  assert.match(svg, /data-source-id="n1"/);
});

test("gallery: dead and ghost techniques shape the standard notehead without extra fields", () => {
  const dead = render(single("dead-note"));
  assert.equal(dead.layout.events[0].noteheads[0].glyphName, "noteheadXBlack");
  assert.equal(dead.layout.events[0].noteheads[0].parentheses, undefined);

  const ghost = render(single("ghost-note"));
  assert.equal(ghost.layout.events[0].noteheads[0].glyphName, "noteheadBlack");
  assert.equal(ghost.layout.events[0].noteheads[0].parentheses, true);
  assert.match(ghost.svg, /class="ghost-parenthesis"/);
});

test("gallery: dead and ghost techniques shape TAB frets", () => {
  const dead = render(single("dead-note", makeClef("TAB", 5)));
  const ghost = render(single("ghost-note", makeClef("TAB", 5)));
  assert.deepEqual(dead.layout.events[0].fretTexts.map((fret) => fret.text), ["x"]);
  assert.deepEqual(ghost.layout.events[0].fretTexts.map((fret) => fret.text), ["(0)"]);
});

test("gallery: below placement moves marks and spans below the staff", () => {
  const aboveBend = render(single("bend", makeClef("G", 2), { alter: 1 })).layout.marks.find((mark) => mark.shape === "bend");
  const belowBend = render(single("bend", makeClef("G", 2), { alter: 1, placement: "below" })).layout.marks.find((mark) => mark.shape === "bend");
  assert.equal(belowBend.placement, "below");
  assert.ok(belowBend.y2 > aboveBend.y2);

  for (const kind of ["hammer-on", "palm-mute", "vibrato"]) {
    const above = layoutScore(pair(kind)).spans.find((span) => span.kind === kind);
    const below = layoutScore(pair(kind, makeClef("G", 2), { placement: "below" }, { placement: "below" })).spans.find((span) => span.kind === kind);
    assert.equal(below.placement, "below");
    if (kind === "hammer-on") assert.equal(below.y1, above.y1);
    else assert.ok(below.y1 > above.y1);
  }
});

test("MusicXML maps every guitar technique name to the model", () => {
  const nodes = {
    bend: "<bend><bend-alter>2</bend-alter></bend>",
    "hammer-on": '<hammer-on type="start" number="1">H</hammer-on>',
    "pull-off": '<pull-off type="start" number="1">P</pull-off>',
    vibrato: '<vibrato type="start" number="1"/>',
    slide: '<slide type="start" number="1"/>',
    "palm-mute": '<palm-mute type="start" number="1"/>',
    "let-ring": '<let-ring type="start" number="1"/>',
    harmonic: "<harmonic/>",
    "dead-note": "<dead-note/>",
    "ghost-note": "<ghost-note/>",
    tap: '<tap type="start" number="1"/>',
    "whammy-bar": "<whammy><whammy-bar>-1</whammy-bar></whammy>",
  };
  const notes = Object.entries(nodes).map(([, node]) => `<note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><technical><string>1</string><fret>0</fret>${node}</technical></notations></note>`).join("");
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>12</beats><beat-unit>4</beat-unit></time><clef><sign>TAB</sign><line>5</line></clef></attributes>${notes}</measure></part></score-partwise>`;
  const result = readMusicXml(source);
  assert.ok(result.score);
  const kinds = new Set(result.score.parts[0].staves[0].measures[0].voices[0].events.flatMap((event) => (event.guitarTechniques ?? []).map((technique) => technique.kind)));
  assert.deepEqual([...kinds].sort(), Object.keys(nodes).sort());
});

test("MuseScore guitar articulation subtypes map to every technique kind", () => {
  const subtypes = ["hammeron", "pulloff", "palmmute", "letring", "vibrato", "harmonic", "tap", "deadnote", "ghostnote", "slide", "bend", "whammy"];
  const articulations = subtypes.map((subtype) => `<Articulation><subtype>${subtype}</subtype></Articulation>`).join("");
  const mscx = `<museScore><Score><Division>480</Division><Staff id="1"><Measure><voice><Chord><durationType>quarter</durationType><Note><pitch>64</pitch><tpc>14</tpc>${articulations}</Note></Chord></voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(mscx);
  assert.ok(result.score);
  const kinds = new Set(result.score.parts[0].staves[0].measures[0].voices[0].events[0].guitarTechniques.map((technique) => technique.kind));
  assert.deepEqual([...kinds].sort(), ["bend", "dead-note", "ghost-note", "hammer-on", "harmonic", "let-ring", "palm-mute", "pull-off", "slide", "tap", "vibrato", "whammy-bar"].sort());
});
