import assert from "node:assert/strict";
import test from "node:test";
import {
  accidentalGlyphName,
  engraveScore,
  importMusic,
  noteheadGlyphName,
  parseMei,
  parseMusicXml,
  renderScoreSvg,
  restGlyphName,
  smuflAnchor,
  smuflGlyphMetrics,
} from "../dist/index.js";

const musicXml = `<score-partwise><part id="P1">
<measure number="1">
  <attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
  <note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type><notehead>normal</notehead></note>
</measure>
<measure number="2">
  <note><pitch><step>D</step><octave>4</octave></pitch><duration>2</duration><type>half</type></note>
  <note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type><notehead>x</notehead></note>
  <note><pitch><step>F</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type><notehead>diamond</notehead></note>
</measure>
<measure number="3">
  <note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type><notehead>triangle</notehead></note>
  <note><pitch><step>A</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type><notehead>square</notehead></note>
  <note><pitch><step>B</step><octave>4</octave></pitch><duration>2</duration><type>half</type><notehead>x</notehead></note>
</measure>
<measure number="4">
  <note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><type>whole</type><notehead>x</notehead></note>
</measure>
</part></score-partwise>`;

const expectedGlyphs = [
  "noteheadWhole",
  "noteheadHalf",
  "noteheadXBlack",
  "noteheadDiamondBlack",
  "noteheadTriangleUpBlack",
  "noteheadSquareBlack",
  "noteheadXHalf",
  "noteheadXWhole",
];

test("MusicXML notehead shapes select their own SMuFL glyph and bounds", () => {
  const parsed = parseMusicXml(musicXml);
  assert.ok(parsed.document);
  const events = parsed.document.parts[0].staves[0].measures.flatMap((measure) => measure.voices.flatMap((voice) => voice.events));
  assert.deepEqual(events.map((event) => event.notehead ?? "normal"), ["normal", "normal", "x", "diamond", "triangle", "square", "x", "x"]);

  const result = engraveScore(parsed.document);
  const heads = result.geometry.staves[0].measures.flatMap((measure) => measure.voices.flatMap((voice) => voice.noteheads));
  assert.equal(heads.length, expectedGlyphs.length);
  for (const [index, head] of heads.entries()) {
    const glyph = expectedGlyphs[index];
    const metrics = smuflGlyphMetrics(glyph);
    assert.equal(noteheadGlyphName(head.noteheadShape ?? "normal", head.filled, head.whole), glyph);
    assert.ok(Math.abs(head.bounds.width - metrics.width * head.staffSpace) < 1e-9, `${glyph} width`);
    assert.ok(Math.abs(head.bounds.height - metrics.height * head.staffSpace) < 1e-9, `${glyph} height`);
  }

  const rendered = renderScoreSvg(result.geometry, { document: parsed.document });
  assert.deepEqual(rendered.diagnostics, []);
  for (const glyph of expectedGlyphs) assert.match(rendered.svg, new RegExp(`data-glyph-id="${glyph}"`));
});

test("stems attach at the selected notehead glyph's own SMuFL anchor", () => {
  const parsed = parseMusicXml(musicXml);
  assert.ok(parsed.document);
  const measure = engraveScore(parsed.document).geometry.staves[0].measures[1];
  const heads = measure.voices.flatMap((voice) => voice.noteheads);
  const stems = measure.voices.flatMap((voice) => voice.stems);
  assert.ok(stems.length > 0);
  for (const stem of stems) {
    const head = heads.find((candidate) => candidate.eventId === stem.eventId && candidate.pitchIndex === stem.pitchIndex);
    assert.ok(head);
    const glyph = noteheadGlyphName(head.noteheadShape ?? "normal", head.filled, head.whole);
    const anchor = smuflAnchor(glyph, stem.direction === "up" ? "stemUpSE" : "stemDownNW");
    assert.ok(anchor, `${glyph} has a ${stem.direction} stem anchor`);
    const scale = head.bounds.width / (smuflGlyphMetrics(glyph).width * head.staffSpace);
    assert.ok(Math.abs(stem.start.x - (head.center.x - head.bounds.width / 2 + anchor[0] * scale * head.staffSpace)) < 1e-9);
    assert.ok(Math.abs(stem.start.y - (head.center.y - anchor[1] * scale * head.staffSpace)) < 1e-9);
  }
});

test("MEI head.shape and MuseScore headType select the same SMuFL shapes", () => {
  const mei = `<mei><music><body><mdiv><score><scoreDef meter.count="4" meter.unit="4"><staffGrp><staffDef n="1" clef.shape="G" clef.line="2"/></staffGrp></scoreDef><section><measure n="1"><staff n="1"><layer n="1"><note pname="c" oct="4" dur="4" head.shape="x"/><note pname="d" oct="4" dur="4" head.shape="diamond"/><note pname="e" oct="4" dur="2" head.shape="square"/></layer></staff></measure></section></score></mdiv></body></music></mei>`;
  const meiParsed = parseMei(mei);
  assert.ok(meiParsed.document);
  assert.deepEqual(meiParsed.document.parts[0].staves[0].measures[0].voices[0].events.map((event) => event.notehead), ["x", "diamond", "square"]);

  const mscx = `<museScore><Score><Part><Staff><Measure><voice><Chord><durationType>quarter</durationType><Note><pitch>60</pitch><headType>1</headType></Note></Chord></voice></Measure></Staff></Part></Score></museScore>`;
  const mscxParsed = importMusic(mscx, { fileName: "shape.mscx" });
  assert.ok(mscxParsed.document);
  assert.equal(mscxParsed.document.parts[0].staves[0].measures[0].voices[0].events[0].notehead, "x");
});

test("rests and accidentals use their own SMuFL metrics and staff anchors", () => {
  const document = {
    schemaVersion: 1,
    id: "rest-accidental-metrics",
    title: "Rest and accidental metrics",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [
      {
        id: "m1", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
        voices: [{ id: "v1", events: [
          { kind: "rest", id: "r4", onset: 0, duration: { numerator: 1, denominator: 4 } },
          { kind: "rest", id: "r8", onset: 0.25, duration: { numerator: 1, denominator: 8 } },
          { kind: "rest", id: "r16", onset: 0.375, duration: { numerator: 1, denominator: 16 } },
          { kind: "rest", id: "r32", onset: 0.4375, duration: { numerator: 1, denominator: 32 } },
        ] }],
      },
      {
        id: "m2", number: 2, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
        voices: [{ id: "v2", events: [
          { kind: "note", id: "nSharp", onset: 0, duration: { numerator: 1, denominator: 4 }, pitch: { step: "C", alter: 1, octave: 4 } },
          { kind: "note", id: "nFlat", onset: 0.25, duration: { numerator: 1, denominator: 4 }, pitch: { step: "D", alter: -1, octave: 4 } },
          { kind: "note", id: "nDoubleSharp", onset: 0.5, duration: { numerator: 1, denominator: 4 }, pitch: { step: "E", alter: 2, octave: 4 } },
          { kind: "note", id: "nDoubleFlat", onset: 0.75, duration: { numerator: 1, denominator: 4 }, pitch: { step: "F", alter: -2, octave: 4 } },
        ] }],
      },
      {
        id: "m3", number: 3, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
        voices: [{ id: "v3", events: [{ kind: "rest", id: "rWhole", onset: 0, duration: { numerator: 1, denominator: 1 } }] }],
      },
      {
        id: "m4", number: 4, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
        voices: [{ id: "v4", events: [{ kind: "rest", id: "rHalf", onset: 0, duration: { numerator: 1, denominator: 2 } }] }],
      },
    ] }] }],
  };
  const result = engraveScore(document);
  const [m1, m2, m3, m4] = result.geometry.staves[0].measures;
  assert.ok(m1 && m2 && m3 && m4);
  for (const rest of m1.voices[0].rests) {
    const glyph = restGlyphName(rest.duration.numerator / rest.duration.denominator);
    const metrics = smuflGlyphMetrics(glyph);
    assert.ok(Math.abs(rest.bounds.width - metrics.width * 10) < 1e-9, `${glyph} width`);
    assert.ok(Math.abs(rest.bounds.height - metrics.height * 10) < 1e-9, `${glyph} height`);
  }
  for (const accidental of m2.voices[0].accidentals) {
    const glyph = accidentalGlyphName(accidental.alter);
    assert.ok(glyph);
    const metrics = smuflGlyphMetrics(glyph);
    assert.ok(Math.abs(accidental.bounds.width - metrics.width * 10) < 1e-9, `${glyph} width`);
    assert.ok(Math.abs(accidental.bounds.height - metrics.height * 10) < 1e-9, `${glyph} height`);
  }
  const wholeRest = m3.voices[0].rests[0];
  const halfRest = m4.voices[0].rests[0];
  assert.ok(wholeRest && halfRest);
  assert.ok(Math.abs(wholeRest.bounds.y - m3.staff.lineY[3]) < 1e-9, "whole rest hangs from the fourth line");
  assert.ok(Math.abs(halfRest.bounds.y + halfRest.bounds.height - m4.staff.lineY[2]) < 1e-9, "half rest sits on the middle line");

  const rendered = renderScoreSvg(result.geometry, { document });
  assert.deepEqual(rendered.diagnostics, []);
  for (const glyph of ["restQuarter", "rest8th", "rest16th", "rest32nd", "restWhole", "restHalf", "accidentalSharp", "accidentalFlat", "accidentalDoubleSharp", "accidentalDoubleFlat"]) {
    assert.match(rendered.svg, new RegExp(`data-glyph-id="${glyph}"`));
  }
});
