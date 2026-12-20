import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createGlyphLibrary, layoutScore, readMusicXml, renderSvg } from "../dist/index.js";

const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));

function note(index, technical, extra = "") {
  const step = ["C", "D", "E", "F", "G", "A", "B"][index % 7];
  return `<note><pitch><step>${step}</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type><notations>${extra}<technical><string>1</string><fret>${index}</fret>${technical}</technical></notations></note>`;
}

function measure(number, notes) {
  return `<measure number="${number}"><attributes><divisions>4</divisions><time><beats>4</beats><beat-unit>4</beat-unit></time><clef><sign>TAB</sign><line>5</line></clef></attributes>${notes}</measure>`;
}

const notes = [
  note(0, "<other-technical>P.M.</other-technical>"),
  note(1, "<other-technical>let ring</other-technical>"),
  note(2, "<other-technical>tap</other-technical>"),
  note(3, "<other-technical>wide vibrato</other-technical>"),
  note(4, "<harmonic><natural/></harmonic>"),
  note(5, "<harmonic><artificial/></harmonic>"),
  note(6, "<harmonic><pinch/></harmonic>"),
  note(7, '<slide number="1" type="start"/>'),
  note(8, '<slide number="1" type="stop"/>'),
  note(9, '<hammer-on number="1" type="start"/>'),
  note(10, '<hammer-on number="1" type="stop"/>'),
  note(11, '<pull-off number="1" type="start"/>'),
  note(12, '<pull-off number="1" type="stop"/>'),
  note(13, "<bend><bend-alter>2</bend-alter></bend>"),
  note(14, "<whammy><whammy-bar>-1</whammy-bar></whammy>"),
  note(15, "<other-technical>dead note</other-technical>"),
  note(16, "<other-technical>in</other-technical>"),
  note(17, "<other-technical>out</other-technical>"),
  note(18, "<other-technical>legato</other-technical>"),
  note(19, "<other-technical>release</other-technical>"),
  note(20, "", "<ornaments><trill-mark/></ornaments>"),
  note(21, "", "<tremolo type=\"single\">3</tremolo>"),
  note(22, "", "<articulations><staccato/><accent/></articulations>"),
  note(23, "<other-technical>pick scrape</other-technical>"),
];

const source = `<?xml version="1.0"?><score-partwise><part-list><score-part id="P1"><part-name>Guitar</part-name></score-part></part-list><part id="P1">${measure("1", notes.slice(0, 4).join(""))}${measure("2", notes.slice(4, 8).join(""))}${measure("3", notes.slice(8, 12).join(""))}${measure("4", notes.slice(12, 16).join(""))}${measure("5", notes.slice(16, 20).join(""))}${measure("6", notes.slice(20, 24).join(""))}</part></score-partwise>`;

test("every guitar technique the format table names is read, drawn or diagnosed", () => {
  const result = readMusicXml(source);
  const events = result.score.parts[0].staves[0].measures.flatMap((measure) => measure.voices[0].events);
  const technique = (index, kind) => events[index].guitarTechniques?.find((candidate) => candidate.kind === kind);
  assert.equal(technique(0, "palm-mute")?.text, "P.M.");
  assert.equal(technique(1, "let-ring")?.text, "let ring");
  assert.equal(technique(2, "tap")?.text, "tap");
  assert.match(technique(3, "vibrato")?.text ?? "", /wide/i);
  assert.equal(technique(4, "harmonic")?.text, "natural");
  assert.equal(technique(5, "harmonic")?.text, "artificial");
  assert.equal(technique(6, "harmonic")?.text, "pinch");
  assert.equal(technique(7, "slide")?.type, "start");
  assert.equal(technique(8, "slide")?.type, "stop");
  assert.equal(technique(9, "hammer-on")?.type, "start");
  assert.equal(technique(10, "hammer-on")?.type, "stop");
  assert.equal(technique(11, "pull-off")?.type, "start");
  assert.equal(technique(12, "pull-off")?.type, "stop");
  assert.equal(technique(13, "bend")?.alter, 2);
  assert.equal(technique(14, "whammy-bar")?.alter, -1);
  assert.equal(technique(15, "dead-note")?.kind, "dead-note");
  for (const [index, label] of [[16, "in"], [17, "out"], [18, "legato"], [19, "release"]]) {
    assert.equal(technique(index, "slide")?.text, label);
  }
  assert.ok(events[20].ornaments?.includes("trill"));
  assert.equal(events[21].tremolo?.marks, 3);
  assert.deepEqual(events[22].articulations, ["staccato", "accent"]);
  assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === "UNSUPPORTED_GUITAR_TECHNIQUE" && diagnostic.message.includes("pick scrape")));

  const layout = layoutScore(result.score);
  const values = layout.marks.map((mark) => mark.value);
  for (const value of ["P.M.", "let ring", "wide-vibrato", "natural", "artificial", "pinch"]) assert.ok(values.includes(value), `missing ${value} mark`);
  assert.ok(layout.marks.some((mark) => mark.glyphName === "guitarRightHandTapping"));
  assert.ok(layout.marks.some((mark) => mark.shape === "bend" && mark.value.includes("2")));
  assert.ok(layout.marks.some((mark) => mark.shape === "whammy" && mark.value.includes("-1")));
  assert.ok(layout.spans.some((span) => span.kind === "slide"));
  assert.ok(layout.spans.some((span) => span.kind === "hammer-on"));
  assert.ok(layout.spans.some((span) => span.kind === "pull-off"));
  assert.ok(layout.marks.some((mark) => mark.kind === "ornament" && mark.value === "trill"));
  assert.ok(layout.marks.some((mark) => mark.kind === "articulation" && mark.value === "staccato"));
  assert.ok(layout.marks.some((mark) => mark.kind === "articulation" && mark.value === "accent"));

  const svg = renderSvg(result.score, { glyphs });
  for (const needle of ["data-span=\"slide\"", "data-span=\"hammer-on\"", "data-span=\"pull-off\"", "data-technique=\"bend\"", "data-technique=\"whammy\"", "data-ornament=\"trill\"", "data-articulation=\"staccato\"", "data-articulation=\"accent\"", "data-tremolo=\"3\""]) {
    assert.ok(svg.includes(needle), `SVG is missing ${needle}`);
  }
});
