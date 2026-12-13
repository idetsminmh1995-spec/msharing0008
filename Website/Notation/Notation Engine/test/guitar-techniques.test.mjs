import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  buildPlaybackTimeline,
  createGlyphLibrary,
  fraction,
  layoutScore,
  makeAttributes,
  makeChord,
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
  validateScore,
} from "../dist/index.js";

const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const quarter = makeWrittenDuration(4);

function scoreWith(events, extra = {}) {
  const measure = makeMeasure({
    id: "m1", number: "1",
    attributes: makeAttributes({ clef: makeClef("G", 2), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events })],
  });
  return makeScore({
    id: "guitar-techniques",
    parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })], ...extra })],
  });
}

function note(id, position, step, octave, extra = {}) {
  return makeNote({ id, position: fraction(position, 4), writtenDuration: quarter, pitch: makePitch(step, 0, octave), ...extra });
}

test("validation accepts every guitar technique and rejects a bad span type", () => {
  const kinds = ["bend", "hammer-on", "pull-off", "vibrato", "slide", "palm-mute", "let-ring", "harmonic", "dead-note", "ghost-note", "tap", "whammy-bar"];
  const score = scoreWith([note("n1", 0, "E", 4, { guitarTechniques: kinds.map((kind) => ({ kind })) })]);
  assert.deepEqual(validateScore(score), []);
  const invalid = scoreWith([note("n1", 0, "E", 4, { guitarTechniques: [{ kind: "slide", type: "middle" }] })]);
  assert.ok(validateScore(invalid).some((diagnostic) => diagnostic.code === "INVALID_GUITAR_TECHNIQUE"));
});

test("MusicXML reads spans, bends, dead notes and ghost notes", () => {
  const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1"><measure number="1">
    <attributes><divisions>4</divisions><time><beats>4</beats><beat-unit>4</beat-unit></time><clef><sign>TAB</sign><line>5</line></clef></attributes>
    <note><pitch><step>E</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><technical><string>1</string><fret>0</fret><hammer-on number="1" type="start">H</hammer-on></technical></notations></note>
    <note><pitch><step>F</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><technical><string>1</string><fret>1</fret><hammer-on number="1" type="stop"/><slide number="1" type="start"/></technical></notations></note>
    <note><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><technical><string>1</string><fret>3</fret><slide number="1" type="stop"/><bend><bend-alter>2</bend-alter></bend></technical></notations></note>
    <note><pitch><step>A</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notehead parentheses="yes">normal</notehead><notations><technical><string>1</string><fret>5</fret></technical></notations></note>
    <note><pitch><step>B</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notehead>x</notehead><notations><technical><string>1</string><fret>7</fret></technical></notations></note>
    <note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations><technical><string>1</string><fret>8</fret><harmonic/><whammy><whammy-bar>1</whammy-bar></whammy></technical></notations></note>
  </measure></part></score-partwise>`;
  const result = readMusicXml(source);
  const events = result.score.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events[0].guitarTechniques[0].kind, "hammer-on");
  assert.equal(events[0].guitarTechniques[0].type, "start");
  assert.equal(events[1].guitarTechniques.find((technique) => technique.kind === "hammer-on").type, "stop");
  assert.equal(events[1].guitarTechniques.find((technique) => technique.kind === "slide").type, "start");
  assert.equal(events[2].guitarTechniques.find((technique) => technique.kind === "bend").alter, 2);
  assert.equal(events[3].noteheadParentheses, true);
  assert.ok(events[3].guitarTechniques.some((technique) => technique.kind === "ghost-note"));
  assert.equal(events[4].notehead, "x");
  assert.ok(events[4].guitarTechniques.some((technique) => technique.kind === "dead-note"));
  assert.ok(events[5].guitarTechniques.some((technique) => technique.kind === "harmonic"));
  assert.equal(events[5].guitarTechniques.find((technique) => technique.kind === "whammy-bar").alter, 1);
});

test("layout draws technique spans, bend arrows and ghost/dead noteheads", () => {
  const score = scoreWith([
    note("n1", 0, "E", 4, { guitarTechniques: [{ kind: "hammer-on", type: "start", number: 1 }] }),
    note("n2", 1, "F", 4, { guitarTechniques: [{ kind: "hammer-on", type: "stop", number: 1 }] }),
    note("n3", 2, "G", 4, { guitarTechniques: [{ kind: "slide", type: "start", number: 1 }, { kind: "bend", alter: 2 }] }),
    note("n4", 3, "A", 4, { guitarTechniques: [{ kind: "slide", type: "stop", number: 1 }, { kind: "palm-mute", type: "start", number: 1 }] }),
    note("n5", 4, "B", 4, { noteheadParentheses: true, guitarTechniques: [{ kind: "ghost-note" }] }),
    note("n6", 5, "C", 5, { notehead: "x", guitarTechniques: [{ kind: "dead-note" }] }),
    note("n7", 6, "D", 5, { guitarTechniques: [{ kind: "harmonic" }] }),
    note("n8", 7, "E", 5, { guitarTechniques: [{ kind: "whammy-bar", alter: -1 }] }),
  ]);
  const layout = layoutScore(score);
  assert.ok(layout.spans.some((span) => span.kind === "hammer-on" && span.text === "H"));
  assert.ok(layout.spans.some((span) => span.kind === "slide"));
  assert.ok(layout.spans.some((span) => span.kind === "palm-mute"));
  assert.ok(layout.marks.some((mark) => mark.shape === "bend" && mark.x2 !== undefined));
  assert.ok(layout.marks.some((mark) => mark.shape === "whammy" && mark.y2 !== undefined));
  const ghost = layout.events.find((event) => event.sourceId === "n5");
  assert.equal(ghost.noteheads[0].parentheses, true);
  const dead = layout.events.find((event) => event.sourceId === "n6");
  assert.equal(dead.noteheads[0].glyphName, "noteheadXBlack");
  const harmonic = layout.events.find((event) => event.sourceId === "n7");
  assert.equal(harmonic.noteheads[0].glyphName, "noteheadDiamondBlack");
  const svg = renderSvg(score, { glyphs });
  assert.match(svg, /data-span="hammer-on"/);
  assert.match(svg, /data-technique="bend"/);
  assert.match(svg, /class="ghost-parenthesis"/);
});

test("playback timeline exposes technique marks with string and fret", () => {
  const score = scoreWith([
    note("n1", 0, "E", 4, { string: 1, fret: 0, guitarTechniques: [{ kind: "bend", alter: 2 }] }),
    note("n2", 1, "F", 4, { string: 1, fret: 1, guitarTechniques: [{ kind: "hammer-on", type: "start", number: 1 }] }),
    note("n3", 2, "G", 4, { string: 1, fret: 3, guitarTechniques: [{ kind: "hammer-on", type: "stop", number: 1 }, { kind: "vibrato", type: "start" }] }),
  ]);
  const timeline = buildPlaybackTimeline(score);
  assert.equal(timeline.techniqueEvents.length, 4);
  const bend = timeline.techniqueEvents.find((technique) => technique.kind === "bend");
  assert.deepEqual([bend.tick, bend.alter, bend.string, bend.fret], [0, 2, 1, 0]);
  assert.equal(timeline.techniqueEvents.find((technique) => technique.kind === "hammer-on" && technique.type === "stop").sourceId, "n3");
  assert.equal(timeline.techniqueEvents.find((technique) => technique.kind === "vibrato").endTick, 3 * 960);
});

test("TAB writes a dead fret as x and a ghost fret in parentheses", () => {
  const measure = makeMeasure({
    id: "m1", number: "1",
    attributes: makeAttributes({ clef: makeClef("TAB", 5), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events: [
      note("n1", 0, "E", 4, { string: 1, fret: 0, guitarTechniques: [{ kind: "dead-note" }] }),
      note("n2", 1, "F", 4, { string: 1, fret: 1, noteheadParentheses: true, guitarTechniques: [{ kind: "ghost-note" }] }),
    ] })],
  });
  const score = makeScore({ id: "tab-techniques", parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] });
  const layout = layoutScore(score);
  assert.deepEqual(layout.events.map((event) => event.fretTexts?.[0]?.text), ["x", "(1)"]);
});

test("MuseScore guitar articulations reach the model", () => {
  const mscx = `<museScore><Score><Division>480</Division><Staff id="1"><Measure><voice><Chord><durationType>quarter</durationType><Note><pitch>64</pitch><tpc>14</tpc><Articulation><subtype>palmMute</subtype></Articulation><Articulation><subtype>vibrato</subtype></Articulation></Note></Chord></voice></Measure></Staff></Score></museScore>`;
  const result = readMuseScore(mscx);
  assert.deepEqual(result.score.parts[0].staves[0].measures[0].voices[0].events[0].guitarTechniques.map((technique) => technique.kind), ["palm-mute", "vibrato"]);
});

test("a chord carries a technique mark for each tone", () => {
  const chord = makeChord({
    id: "c1", position: fraction(0, 4), writtenDuration: quarter,
    pitches: [makePitch("E", 0, 4), makePitch("B", 0, 3)], toneStrings: [1, 2], toneFrets: [0, 0],
    guitarTechniques: [{ kind: "palm-mute", type: "start", number: 1 }],
  });
  const timeline = buildPlaybackTimeline(scoreWith([chord]));
  assert.deepEqual(timeline.techniqueEvents.map((technique) => [technique.sourceId, technique.string, technique.fret]), [
    ["c1-tone-1", 1, 0],
    ["c1-tone-2", 2, 0],
  ]);
});
