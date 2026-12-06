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

const overlaps = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;

test("the extended bounded notehead shapes draw their own SMuFL glyphs", () => {
  const xml = `<score-partwise><part id="P1">
<measure number="1">
  <attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
  <note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><type>16th</type><notehead>slash</notehead></note>
  <note><pitch><step>D</step><octave>4</octave></pitch><duration>1</duration><type>16th</type><notehead>circle-x</notehead></note>
  <note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><type>16th</type><notehead>inverted triangle</notehead></note>
  <note><pitch><step>F</step><octave>4</octave></pitch><duration>1</duration><type>16th</type><notehead>circled</notehead></note>
  <note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><type>16th</type><notehead>slashed</notehead></note>
  <note><pitch><step>A</step><octave>4</octave></pitch><duration>1</duration><type>16th</type><notehead>back slashed</notehead></note>
  <note><pitch><step>B</step><octave>4</octave></pitch><duration>1</duration><type>16th</type><notehead>plus</notehead></note>
  <note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><type>16th</type><notehead>rectangle</notehead></note>
  <note><pitch><step>D</step><octave>5</octave></pitch><duration>1</duration><type>16th</type><notehead>none</notehead></note>
</measure>
<measure number="2">
  <note><pitch><step>E</step><octave>4</octave></pitch><duration>16</duration><type>whole</type><notehead>slash</notehead></note>
</measure>
<measure number="3">
  <note><pitch><step>F</step><octave>4</octave></pitch><duration>8</duration><type>half</type><notehead>slash</notehead></note>
</measure>
</part></score-partwise>`;
  const parsed = parseMusicXml(xml);
  assert.ok(parsed.document);
  const result = engraveScore(parsed.document);
  const heads = result.geometry.staves[0].measures.flatMap((measure) => measure.voices.flatMap((voice) => voice.noteheads));
  assert.deepEqual(
    heads.map((head) => noteheadGlyphName(head.noteheadShape ?? "normal", head.filled, head.whole)),
    [
      "noteheadSlashHorizontalEnds",
      "noteheadCircleX",
      "noteheadTriangleDownBlack",
      "noteheadCircledBlack",
      "noteheadSlashedBlack1",
      "noteheadSlashedBlack2",
      "noteheadPlusBlack",
      "noteheadSquareBlack",
      "noteheadNull",
      "noteheadSlashWhiteWhole",
      "noteheadSlashWhiteHalf",
    ],
  );
  for (const head of heads) {
    if ((head.noteheadShape ?? "normal") === "none") {
      const metrics = smuflGlyphMetrics("noteheadBlack");
      assert.ok(Math.abs(head.bounds.width - metrics.width * head.staffSpace) < 1e-9);
      continue;
    }
    const glyph = noteheadGlyphName(head.noteheadShape ?? "normal", head.filled, head.whole);
    const metrics = smuflGlyphMetrics(glyph);
    assert.ok(Math.abs(head.bounds.width - metrics.width * head.staffSpace) < 1e-9, `${glyph} width`);
    assert.ok(Math.abs(head.bounds.height - metrics.height * head.staffSpace) < 1e-9, `${glyph} height`);
  }
  const rendered = renderScoreSvg(result.geometry, { document: parsed.document });
  assert.deepEqual(rendered.diagnostics, []);
  for (const glyph of ["noteheadSlashHorizontalEnds", "noteheadCircleX", "noteheadTriangleDownBlack", "noteheadCircledBlack", "noteheadSlashedBlack1", "noteheadSlashedBlack2", "noteheadPlusBlack", "noteheadSquareBlack", "noteheadSlashWhiteWhole", "noteheadSlashWhiteHalf"]) {
    assert.match(rendered.svg, new RegExp(`data-glyph-id="${glyph}"`));
  }
  assert.doesNotMatch(rendered.svg, /data-glyph-id="noteheadNull"/, "a none notehead has no ink");
});

test("a file-level solid/void fill overrides the duration-derived notehead fill", () => {
  const xml = `<score-partwise><part id="P1"><measure number="1">
  <attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
  <note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type><notehead filled="no">normal</notehead></note>
  <note><pitch><step>D</step><octave>4</octave></pitch><duration>2</duration><type>half</type><notehead filled="yes">normal</notehead></note>
  <note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type><notehead filled="no">x</notehead></note>
</measure></part></score-partwise>`;
  const parsed = parseMusicXml(xml);
  assert.ok(parsed.document);
  const events = parsed.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.deepEqual(events.map((event) => event.noteheadFill), ["void", "solid", "void"]);
  const heads = engraveScore(parsed.document).geometry.staves[0].measures[0].voices[0].noteheads;
  assert.deepEqual(
    heads.map((head) => noteheadGlyphName(head.noteheadShape ?? "normal", head.filled, head.whole)),
    ["noteheadHalf", "noteheadBlack", "noteheadXHalf"],
  );
});

test("microtonal accidentals use the Stein/Zimmermann SMuFL glyphs", () => {
  const document = {
    schemaVersion: 1,
    id: "microtonal-accidentals",
    title: "Microtonal accidentals",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      voices: [{ id: "v", events: [
        { kind: "note", id: "q", onset: 0, duration: { numerator: 1, denominator: 4 }, pitch: { step: "C", alter: 0.5, octave: 4 } },
        { kind: "note", id: "fq", onset: 0.25, duration: { numerator: 1, denominator: 4 }, pitch: { step: "D", alter: -0.5, octave: 4 } },
        { kind: "note", id: "tq", onset: 0.5, duration: { numerator: 1, denominator: 4 }, pitch: { step: "E", alter: 1.5, octave: 4 } },
        { kind: "note", id: "tf", onset: 0.75, duration: { numerator: 1, denominator: 4 }, pitch: { step: "F", alter: -1.5, octave: 4 } },
      ] }],
    }] }] }],
  };
  const result = engraveScore(document);
  const accidentals = result.geometry.staves[0].measures[0].voices[0].accidentals;
  assert.deepEqual(
    accidentals.map((item) => accidentalGlyphName(item.alter)),
    ["accidentalQuarterToneSharpStein", "accidentalQuarterToneFlatStein", "accidentalThreeQuarterTonesSharpStein", "accidentalThreeQuarterTonesFlatZimmermann"],
  );
  for (const item of accidentals) {
    const glyph = accidentalGlyphName(item.alter);
    assert.ok(glyph);
    const metrics = smuflGlyphMetrics(glyph);
    assert.ok(Math.abs(item.bounds.width - metrics.width * 10) < 1e-9, `${glyph} width`);
    assert.ok(Math.abs(item.bounds.height - metrics.height * 10) < 1e-9, `${glyph} height`);
  }
  const rendered = renderScoreSvg(result.geometry, { document });
  assert.deepEqual(rendered.diagnostics, []);
  for (const glyph of ["accidentalQuarterToneSharpStein", "accidentalQuarterToneFlatStein", "accidentalThreeQuarterTonesSharpStein", "accidentalThreeQuarterTonesFlatZimmermann"]) {
    assert.match(rendered.svg, new RegExp(`data-glyph-id="${glyph}"`));
  }
});

test("a chord's accidentals are packed into non-overlapping columns", () => {
  const document = {
    schemaVersion: 1,
    id: "accidental-columns",
    title: "Accidental columns",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      voices: [{ id: "v", events: [{
        kind: "chord", id: "c", onset: 0, duration: { numerator: 1, denominator: 1 },
        pitches: [
          { step: "C", alter: 1, octave: 4 },
          { step: "D", alter: 1, octave: 4 },
          { step: "F", alter: 1, octave: 4 },
        ],
      }] }],
    }] }] }],
  };
  const accidentals = engraveScore(document).geometry.staves[0].measures[0].voices[0].accidentals;
  assert.equal(accidentals.length, 3);
  assert.equal(new Set(accidentals.map((item) => item.bounds.x)).size, 3, "each overlapping accidental gets its own column");
  for (let i = 0; i < accidentals.length; i += 1) {
    for (let j = i + 1; j < accidentals.length; j += 1) {
      assert.equal(overlaps(accidentals[i].bounds, accidentals[j].bounds), false, `accidentals ${i} and ${j} do not overlap`);
    }
  }
  const rendered = renderScoreSvg(engraveScore(document).geometry, { document });
  assert.deepEqual(rendered.diagnostics, []);
  assert.equal((rendered.svg.match(/data-glyph-id="accidentalSharp"/g) ?? []).length, 3);
});

test("cluster, arrow and harmonic noteheads map to their bundled SMuFL glyphs", () => {
  const xml = `<score-partwise><part id="P1"><measure number="1">
  <attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
  <note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type><notehead>cluster</notehead></note>
  <note><pitch><step>D</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type><notehead>arrow up</notehead></note>
  <note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type><notehead>arrow down</notehead></note>
  <note><pitch><step>F</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type><notehead>harmonic</notehead></note>
</measure></part></score-partwise>`;
  const parsed = parseMusicXml(xml);
  assert.ok(parsed.document);
  const heads = engraveScore(parsed.document).geometry.staves[0].measures[0].voices[0].noteheads;
  assert.deepEqual(
    heads.map((head) => noteheadGlyphName(head.noteheadShape ?? "normal", head.filled, head.whole)),
    ["noteheadClusterQuarter2nd", "noteheadLargeArrowUpBlack", "noteheadLargeArrowDownBlack", "noteheadDiamondBlack"],
  );
  for (const head of heads) {
    const glyph = noteheadGlyphName(head.noteheadShape ?? "normal", head.filled, head.whole);
    const metrics = smuflGlyphMetrics(glyph);
    assert.ok(Math.abs(head.bounds.width - metrics.width * head.staffSpace) < 1e-9, `${glyph} width`);
    assert.ok(Math.abs(head.bounds.height - metrics.height * head.staffSpace) < 1e-9, `${glyph} height`);
  }
  const rendered = renderScoreSvg(engraveScore(parsed.document).geometry, { document: parsed.document });
  assert.deepEqual(rendered.diagnostics, []);
  for (const glyph of ["noteheadClusterQuarter2nd", "noteheadLargeArrowUpBlack", "noteheadLargeArrowDownBlack", "noteheadDiamondBlack"]) {
    assert.match(rendered.svg, new RegExp(`data-glyph-id="${glyph}"`));
  }
});

test("five-quarter-tone accidentals use the arrow SMuFL glyphs", () => {
  const document = {
    schemaVersion: 1,
    id: "five-quarter-tones",
    title: "Five quarter tones",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      voices: [{ id: "v", events: [
        { kind: "note", id: "up", onset: 0, duration: { numerator: 1, denominator: 4 }, pitch: { step: "C", alter: 2.5, octave: 4 } },
        { kind: "note", id: "down", onset: 0.25, duration: { numerator: 1, denominator: 4 }, pitch: { step: "D", alter: -2.5, octave: 4 } },
      ] }],
    }] }] }],
  };
  assert.equal(accidentalGlyphName(2.5), "accidentalFiveQuarterTonesSharpArrowUp");
  assert.equal(accidentalGlyphName(-2.5), "accidentalFiveQuarterTonesFlatArrowDown");
  const accidentals = engraveScore(document).geometry.staves[0].measures[0].voices[0].accidentals;
  assert.deepEqual(accidentals.map((item) => accidentalGlyphName(item.alter)), ["accidentalFiveQuarterTonesSharpArrowUp", "accidentalFiveQuarterTonesFlatArrowDown"]);
  for (const item of accidentals) {
    const glyph = accidentalGlyphName(item.alter);
    assert.ok(glyph);
    const metrics = smuflGlyphMetrics(glyph);
    assert.ok(Math.abs(item.bounds.width - metrics.width * 10) < 1e-9, `${glyph} width`);
    assert.ok(Math.abs(item.bounds.height - metrics.height * 10) < 1e-9, `${glyph} height`);
  }
  const rendered = renderScoreSvg(engraveScore(document).geometry, { document });
  assert.deepEqual(rendered.diagnostics, []);
  assert.match(rendered.svg, /data-glyph-id="accidentalFiveQuarterTonesSharpArrowUp"/);
  assert.match(rendered.svg, /data-glyph-id="accidentalFiveQuarterTonesFlatArrowDown"/);
});

test("a dotted note reserves its augmentation dot before the next onset", () => {
  const document = {
    schemaVersion: 1,
    id: "dotted-spacing",
    title: "Dotted spacing",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      voices: [{ id: "v", events: [
        { kind: "note", id: "dotted", onset: 0, duration: { numerator: 3, denominator: 4 }, pitch: { step: "C", alter: 0, octave: 4 } },
        { kind: "note", id: "next", onset: 3 / 4, duration: { numerator: 1, denominator: 16 }, pitch: { step: "D", alter: 0, octave: 4 } },
      ] }],
    }] }] }],
  };
  const voice = engraveScore(document).geometry.staves[0].measures[0].voices[0];
  const dot = voice.dots.find((item) => item.eventId === "dotted");
  const next = voice.noteheads.find((item) => item.eventId === "next");
  assert.ok(dot, "a dotted quarter draws an augmentation dot");
  assert.ok(next);
  assert.ok(dot.bounds.x + dot.bounds.width < next.bounds.x, "the dot is reserved before the next onset");
  const rendered = renderScoreSvg(engraveScore(document).geometry, { document });
  assert.deepEqual(rendered.diagnostics, []);
  assert.match(rendered.svg, /data-glyph-id="augmentationDot"/);
});

test("double and triple dots draw and space every augmentation dot", () => {
  const document = {
    schemaVersion: 1,
    id: "multiple-dots",
    title: "Multiple dots",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      voices: [{ id: "v", events: [
        { kind: "note", id: "double", onset: 0, duration: { numerator: 7, denominator: 16 }, pitch: { step: "C", alter: 0, octave: 4 } },
        { kind: "note", id: "triple", onset: 7 / 16, duration: { numerator: 15, denominator: 32 }, pitch: { step: "D", alter: 0, octave: 4 } },
        { kind: "note", id: "next", onset: 29 / 32, duration: { numerator: 1, denominator: 32 }, pitch: { step: "E", alter: 0, octave: 4 } },
      ] }],
    }] }] }],
  };
  const voice = engraveScore(document).geometry.staves[0].measures[0].voices[0];
  const doubleDots = voice.dots.filter((dot) => dot.eventId === "double");
  const tripleDots = voice.dots.filter((dot) => dot.eventId === "triple");
  assert.equal(doubleDots.length, 2);
  assert.equal(tripleDots.length, 3);
  assert.ok(doubleDots[0].bounds.x + doubleDots[0].bounds.width <= doubleDots[1].bounds.x);
  assert.ok(tripleDots[0].bounds.x + tripleDots[0].bounds.width <= tripleDots[1].bounds.x);
  assert.ok(tripleDots[1].bounds.x + tripleDots[1].bounds.width <= tripleDots[2].bounds.x);
  const next = voice.noteheads.find((head) => head.eventId === "next");
  assert.ok(next);
  assert.ok(tripleDots[2].bounds.x + tripleDots[2].bounds.width < next.bounds.x, "the next onset clears every dot");
  const rendered = renderScoreSvg(engraveScore(document).geometry, { document });
  assert.deepEqual(rendered.diagnostics, []);
  assert.equal((rendered.svg.match(/data-glyph-id="augmentationDot"/g) ?? []).length, 5);
});

test("shape-note values map to the bundled noteShape glyphs", () => {
  const xml = `<score-partwise><part id="P1"><measure number="1">
  <attributes><divisions>2</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
  <note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><type>eighth</type><notehead>do</notehead></note>
  <note><pitch><step>D</step><octave>4</octave></pitch><duration>1</duration><type>eighth</type><notehead>re</notehead></note>
  <note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><type>eighth</type><notehead>mi</notehead></note>
  <note><pitch><step>F</step><octave>4</octave></pitch><duration>1</duration><type>eighth</type><notehead>fa</notehead></note>
  <note><pitch><step>G</step><octave>4</octave></pitch><duration>1</duration><type>eighth</type><notehead>fa up</notehead></note>
  <note><pitch><step>A</step><octave>4</octave></pitch><duration>1</duration><type>eighth</type><notehead>so</notehead></note>
  <note><pitch><step>B</step><octave>4</octave></pitch><duration>1</duration><type>eighth</type><notehead>la</notehead></note>
  <note><pitch><step>C</step><octave>5</octave></pitch><duration>1</duration><type>eighth</type><notehead>ti</notehead></note>
</measure></part></score-partwise>`;
  const parsed = parseMusicXml(xml);
  assert.ok(parsed.document);
  const heads = engraveScore(parsed.document).geometry.staves[0].measures[0].voices[0].noteheads;
  assert.deepEqual(
    heads.map((head) => noteheadGlyphName(head.noteheadShape ?? "normal", head.filled, head.whole)),
    [
      "noteShapeIsoscelesTriangleBlack",
      "noteShapeMoonBlack",
      "noteShapeDiamondBlack",
      "noteShapeTriangleRightBlack",
      "noteShapeTriangleUpBlack",
      "noteShapeSquareBlack",
      "noteShapeKeystoneBlack",
      "noteShapeTriangleUpBlack",
    ],
  );
  const rendered = renderScoreSvg(engraveScore(parsed.document).geometry, { document: parsed.document });
  assert.deepEqual(rendered.diagnostics, []);
  for (const glyph of ["noteShapeIsoscelesTriangleBlack", "noteShapeMoonBlack", "noteShapeDiamondBlack", "noteShapeTriangleRightBlack", "noteShapeTriangleUpBlack", "noteShapeSquareBlack", "noteShapeKeystoneBlack"]) {
    assert.match(rendered.svg, new RegExp(`data-glyph-id="${glyph}"`));
  }
});

test("a dotted rest draws its dots and spaces the next onset after them", () => {
  const document = {
    schemaVersion: 1,
    id: "dotted-rest",
    title: "Dotted rest",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      voices: [{ id: "v", events: [
        { kind: "rest", id: "rest", onset: 0, duration: { numerator: 3, denominator: 8 } },
        { kind: "note", id: "next", onset: 3 / 8, duration: { numerator: 1, denominator: 16 }, pitch: { step: "D", alter: 0, octave: 4 } },
      ] }],
    }] }] }],
  };
  const voice = engraveScore(document).geometry.staves[0].measures[0].voices[0];
  const rest = voice.rests.find((item) => item.eventId === "rest");
  const dot = voice.dots.find((item) => item.eventId === "rest");
  const next = voice.noteheads.find((item) => item.eventId === "next");
  assert.ok(rest && dot && next, "a dotted quarter rest draws a dot");
  assert.ok(dot.bounds.x >= rest.bounds.x + rest.bounds.width);
  assert.ok(dot.bounds.x + dot.bounds.width < next.bounds.x, "the next onset clears the rest dot");
  const rendered = renderScoreSvg(engraveScore(document).geometry, { document });
  assert.deepEqual(rendered.diagnostics, []);
  assert.match(rendered.svg, /data-glyph-id="augmentationDot"/);
});

test("a quadruple-dotted duration draws four dots", () => {
  const document = {
    schemaVersion: 1,
    id: "quadruple-dot",
    title: "Quadruple dot",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      voices: [{ id: "v", events: [
        { kind: "note", id: "quad", onset: 0, duration: { numerator: 31, denominator: 64 }, pitch: { step: "C", alter: 0, octave: 4 } },
      ] }],
    }] }] }],
  };
  const voice = engraveScore(document).geometry.staves[0].measures[0].voices[0];
  const dots = voice.dots.filter((dot) => dot.eventId === "quad");
  assert.equal(dots.length, 4);
  for (let index = 1; index < dots.length; index += 1) {
    assert.ok(dots[index - 1].bounds.x + dots[index - 1].bounds.width <= dots[index].bounds.x);
  }
  const rendered = renderScoreSvg(engraveScore(document).geometry, { document });
  assert.deepEqual(rendered.diagnostics, []);
  assert.equal((rendered.svg.match(/data-glyph-id="augmentationDot"/g) ?? []).length, 4);
});

test("whole and double-whole notes draw no stem and use their own glyphs", () => {
  const wholeXml = `<score-partwise><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note></measure></part></score-partwise>`;
  const whole = parseMusicXml(wholeXml);
  assert.ok(whole.document);
  const wholeVoice = engraveScore(whole.document).geometry.staves[0].measures[0].voices[0];
  assert.equal(wholeVoice.stems.length, 0, "a whole note has no stem");
  assert.equal(wholeVoice.noteheads[0].whole, true);
  assert.match(renderScoreSvg(engraveScore(whole.document).geometry, { document: whole.document }).svg, /data-glyph-id="noteheadWhole"/);

  const breve = (head) => {
    const xml = `<score-partwise><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>2</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>8</duration><type>breve</type>${head === undefined ? "" : `<notehead>${head}</notehead>`}</note></measure></part></score-partwise>`;
    const parsed = parseMusicXml(xml);
    assert.ok(parsed.document);
    const geometry = engraveScore(parsed.document).geometry;
    return { voice: geometry.staves[0].measures[0].voices[0], svg: renderScoreSvg(geometry, { document: parsed.document }).svg };
  };
  const normal = breve(undefined);
  assert.equal(normal.voice.stems.length, 0, "a breve has no stem");
  assert.equal(normal.voice.noteheads[0].doubleWhole, true);
  assert.equal(normal.voice.noteheads[0].whole, false);
  assert.match(normal.svg, /data-glyph-id="noteheadDoubleWhole"/);
  assert.match(breve("x").svg, /data-glyph-id="noteheadXDoubleWhole"/);
  assert.match(breve("do").svg, /data-glyph-id="noteShapeIsoscelesTriangleDoubleWhole"/);

  const diamondWholeXml = `<score-partwise><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type><notehead>diamond</notehead></note></measure></part></score-partwise>`;
  const diamondWhole = parseMusicXml(diamondWholeXml);
  assert.ok(diamondWhole.document);
  assert.match(renderScoreSvg(engraveScore(diamondWhole.document).geometry, { document: diamondWhole.document }).svg, /data-glyph-id="noteheadDiamondWhole"/);
});

test("breve rests use restDoubleWhole and a dotted breve keeps its dot", () => {
  const restXml = `<score-partwise><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>2</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note><rest/><duration>8</duration><type>breve</type></note></measure></part></score-partwise>`;
  const restParsed = parseMusicXml(restXml);
  assert.ok(restParsed.document);
  assert.match(renderScoreSvg(engraveScore(restParsed.document).geometry, { document: restParsed.document }).svg, /data-glyph-id="restDoubleWhole"/);

  const dottedXml = `<score-partwise><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>6</beats><beat-type>2</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>12</duration><type>breve</type><dot/></note></measure></part></score-partwise>`;
  const dottedParsed = parseMusicXml(dottedXml);
  assert.ok(dottedParsed.document);
  const dottedVoice = engraveScore(dottedParsed.document).geometry.staves[0].measures[0].voices[0];
  assert.equal(dottedVoice.noteheads[0].doubleWhole, true);
  assert.equal(dottedVoice.dots.length, 1, "a dotted breve keeps one dot");
  const dottedSvg = renderScoreSvg(engraveScore(dottedParsed.document).geometry, { document: dottedParsed.document }).svg;
  assert.match(dottedSvg, /data-glyph-id="noteheadDoubleWhole"/);
  assert.match(dottedSvg, /data-glyph-id="augmentationDot"/);
});

test("longa and maxima use their own mensural heads and draw no stem", () => {
  const longXml = `<score-partwise><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>1</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>16</duration><type>long</type></note></measure></part></score-partwise>`;
  const longParsed = parseMusicXml(longXml);
  assert.ok(longParsed.document);
  const longVoice = engraveScore(longParsed.document).geometry.staves[0].measures[0].voices[0];
  assert.equal(longVoice.noteheads[0].longa, true);
  assert.equal(longVoice.stems.length, 0, "a longa has no stem");
  assert.match(renderScoreSvg(engraveScore(longParsed.document).geometry, { document: longParsed.document }).svg, /data-glyph-id="mensuralNoteheadLongaWhite"/);

  const maximaDocument = {
    schemaVersion: 1,
    id: "maxima",
    title: "Maxima",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 8, beatUnit: 1 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      voices: [{ id: "v", events: [
        { kind: "note", id: "maxima", onset: 0, duration: { numerator: 8, denominator: 1 }, pitch: { step: "C", alter: 0, octave: 4 } },
      ] }],
    }] }] }],
  };
  const maximaVoice = engraveScore(maximaDocument).geometry.staves[0].measures[0].voices[0];
  assert.equal(maximaVoice.noteheads[0].maxima, true);
  assert.equal(maximaVoice.stems.length, 0, "a maxima has no stem");
  assert.match(renderScoreSvg(engraveScore(maximaDocument).geometry, { document: maximaDocument }).svg, /data-glyph-id="mensuralNoteheadMaximaWhite"/);

  const dottedDocument = {
    schemaVersion: 1,
    id: "dotted-longa",
    title: "Dotted longa",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 6, beatUnit: 1 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      voices: [{ id: "v", events: [
        { kind: "note", id: "dotted", onset: 0, duration: { numerator: 6, denominator: 1 }, pitch: { step: "C", alter: 0, octave: 4 } },
      ] }],
    }] }] }],
  };
  const dottedVoice = engraveScore(dottedDocument).geometry.staves[0].measures[0].voices[0];
  assert.equal(dottedVoice.noteheads[0].longa, true);
  assert.equal(dottedVoice.dots.length, 1, "a dotted longa keeps one dot");
  const dottedSvg = renderScoreSvg(engraveScore(dottedDocument).geometry, { document: dottedDocument }).svg;
  assert.match(dottedSvg, /data-glyph-id="mensuralNoteheadLongaWhite"/);
  assert.match(dottedSvg, /data-glyph-id="augmentationDot"/);
});

test("an unsupported fractional alter keeps the note and renders a text accidental", () => {
  const document = {
    schemaVersion: 1,
    id: "text-accidental",
    title: "Text accidental",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      voices: [{ id: "v", events: [
        { kind: "note", id: "quarter-tone", onset: 0, duration: { numerator: 1, denominator: 4 }, pitch: { step: "C", alter: 0.25, octave: 4 } },
      ] }],
    }] }] }],
  };
  const rendered = renderScoreSvg(engraveScore(document).geometry, { document });
  assert.ok(rendered.diagnostics.some((diagnostic) => diagnostic.code === "SVG_MISSING_GLYPH"));
  assert.match(rendered.svg, /\+0\.25/);
  assert.match(rendered.svg, /data-glyph-id="noteheadBlack"/);
});

test("an isolated flag stays clear of the next onset", () => {
  const document = {
    schemaVersion: 1,
    id: "flag-gap",
    title: "Flag gap",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      voices: [{ id: "v", events: [
        { kind: "note", id: "sixteenth", onset: 0, duration: { numerator: 1, denominator: 16 }, pitch: { step: "C", alter: 0, octave: 4 } },
        { kind: "note", id: "next", onset: 1 / 16, duration: { numerator: 1, denominator: 4 }, pitch: { step: "D", alter: 0, octave: 4 } },
      ] }],
    }] }] }],
  };
  const voice = engraveScore(document).geometry.staves[0].measures[0].voices[0];
  const flag = voice.flags.find((item) => item.eventId === "sixteenth");
  const next = voice.noteheads.find((item) => item.eventId === "next");
  assert.ok(flag && next, "the isolated sixteenth draws a flag");
  assert.ok(flag.bounds.x + flag.bounds.width < next.bounds.x, "the flag stays clear of the next notehead");
});

test("cross maps to the plus head and x stays diagonal", () => {
  const xml = `<score-partwise><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>2</duration><type>half</type><notehead>cross</notehead></note><note><pitch><step>D</step><octave>4</octave></pitch><duration>2</duration><type>half</type><notehead>x</notehead></note></measure></part></score-partwise>`;
  const parsed = parseMusicXml(xml);
  assert.ok(parsed.document);
  const heads = engraveScore(parsed.document).geometry.staves[0].measures[0].voices[0].noteheads;
  assert.deepEqual(heads.map((head) => noteheadGlyphName(head.noteheadShape ?? "normal", head.filled, head.whole)), ["noteheadPlusHalf", "noteheadXHalf"]);
  const svg = renderScoreSvg(engraveScore(parsed.document).geometry, { document: parsed.document }).svg;
  assert.match(svg, /data-glyph-id="noteheadPlusHalf"/);
  assert.match(svg, /data-glyph-id="noteheadXHalf"/);
});

test("dynamics use their SMuFL glyphs and an unknown dynamic keeps text", () => {
  const xml = `<score-partwise><part id="P1"><measure number="1"><attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><direction><direction-type><dynamics><p/></dynamics></direction-type></direction><direction><direction-type><dynamics><ff/></dynamics></direction-type></direction><direction><direction-type><dynamics><other-dynamics>custom-forte</other-dynamics></dynamics></direction-type></direction><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note></measure></part></score-partwise>`;
  const parsed = parseMusicXml(xml);
  assert.ok(parsed.document);
  const rendered = renderScoreSvg(engraveScore(parsed.document).geometry, { document: parsed.document });
  assert.match(rendered.svg, /data-glyph-id="dynamicPiano"/);
  assert.match(rendered.svg, /data-glyph-id="dynamicFF"/);
  assert.match(rendered.svg, /custom-forte/);
});
