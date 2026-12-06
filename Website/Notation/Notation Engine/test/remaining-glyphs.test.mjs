import assert from "node:assert/strict";
import test from "node:test";
import { engraveScore, exportMusicXml, layoutScore, parseMusicXml, renderScoreLayoutSvg, renderScoreSvg } from "../dist/index.js";

function documentFrom(xml) {
  const parsed = parseMusicXml(xml);
  assert.ok(parsed.document);
  return parsed;
}

function render(xml) {
  const parsed = documentFrom(xml);
  return { parsed, svg: renderScoreSvg(engraveScore(parsed.document).geometry, { document: parsed.document }).svg };
}

function score({ time = "<time><beats>4</beats><beat-type>4</beat-type></time>", notes = "<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note>", direction = "", divisions = "1" } = {}) {
  return `<score-partwise><part-list><score-part id="P1"><part-name>Test</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>${divisions}</divisions>${time}<clef><sign>G</sign><line>2</line></clef></attributes>${direction}${notes}</measure></part></score-partwise>`;
}

test("fermatas use their SMuFL glyphs", () => {
  const parsed = documentFrom(score({ notes: '<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type><notations><fermata type="angled" placement="below"/></notations></note>' }));
  const event = parsed.document.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual(event.fermatas, [{ type: "angled", placement: "below" }]);
  const svg = renderScoreSvg(engraveScore(parsed.document).geometry, { document: parsed.document }).svg;
  assert.match(svg, /data-kind="fermata"/);
  assert.match(svg, /data-glyph-id="fermataShortBelow"/);
  assert.match(exportMusicXml(parsed.document).source, /<fermata type="angled" placement="below"\/>/);
});

test("ornaments use their SMuFL glyphs", () => {
  const parsed = documentFrom(score({ notes: '<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type><notations><ornaments><trill-mark/><inverted-mordent/></ornaments></notations></note>' }));
  const event = parsed.document.parts[0].staves[0].measures[0].voices[0].events[0];
  assert.deepEqual(event.ornaments, ["trill", "inverted-mordent"]);
  const svg = renderScoreSvg(engraveScore(parsed.document).geometry, { document: parsed.document }).svg;
  assert.match(svg, /data-glyph-id="ornamentTrill"/);
  assert.match(svg, /data-glyph-id="ornamentShortTrill"/);
  assert.match(exportMusicXml(parsed.document).source, /<ornaments><trill-mark\/><inverted-mordent\/><\/ornaments>/);
});

test("metronome beat units use their SMuFL glyphs", () => {
  const parsed = documentFrom(score({ direction: '<direction><direction-type><metronome><beat-unit>eighth</beat-unit><beat-unit-dot/><per-minute>120</per-minute></metronome></direction-type><sound tempo="120"/></direction>' }));
  const direction = parsed.document.parts[0].staves[0].measures[0].directions[0];
  assert.equal(direction.kind, "tempo");
  assert.equal(direction.beatUnit, 8);
  assert.equal(direction.beatUnitDots, 1);
  const svg = renderScoreSvg(engraveScore(parsed.document).geometry, { document: parsed.document }).svg;
  assert.match(svg, /data-direction-kind="tempo"/);
  assert.match(svg, /data-glyph-id="metNote8thUp"/);
  assert.match(exportMusicXml(parsed.document).source, /<beat-unit>eighth<\/beat-unit><beat-unit-dot\/>/);
});

test("tuplet numbers and brackets use their SMuFL glyphs", () => {
  const tuplet = '<notations><tuplet type="start"><tuplet-actual><tuplet-number>3</tuplet-number></tuplet-actual><tuplet-normal><tuplet-number>2</tuplet-number></tuplet-normal></tuplet></notations>';
  const notes = `<note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type>${tuplet}</note><note><pitch><step>D</step><octave>4</octave></pitch><duration>1</duration><type>quarter</type>${tuplet}</note>`;
  const parsed = documentFrom(score({ notes, divisions: "4" }));
  const svg = renderScoreSvg(engraveScore(parsed.document).geometry, { document: parsed.document }).svg;
  assert.match(svg, /data-kind="tuplet"/);
  assert.match(svg, /data-glyph-id="tuplet3"/);
  assert.match(svg, /data-primitive="tuplet-bracket"/);
});

test("repeat barlines use repeatDot glyphs", () => {
  const parsed = documentFrom(score({ notes: '<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type></note><barline location="right"><repeat direction="backward"/></barline>' }));
  const svg = renderScoreSvg(engraveScore(parsed.document).geometry, { document: parsed.document }).svg;
  assert.match(svg, /data-primitive="barline-repeat"/);
  assert.match(svg, /data-glyph-id="repeatDot"/);
  assert.match(exportMusicXml(parsed.document).source, /<barline location="right"><repeat direction="backward"\/><\/barline>/);
});

test("pedals and ottava use their SMuFL glyphs", () => {
  const start = documentFrom(score({ direction: '<direction><direction-type><pedal type="start"/></direction-type></direction>' }));
  assert.equal(start.document.parts[0].staves[0].measures[0].directions[0].kind, "pedal");
  assert.match(renderScoreSvg(engraveScore(start.document).geometry, { document: start.document }).svg, /data-glyph-id="keyboardPedalPed"/);
  assert.match(exportMusicXml(start.document).source, /<pedal type="start" line="yes"\/>/);

  const stop = documentFrom(score({ direction: '<direction><direction-type><pedal type="stop"/></direction-type></direction>' }));
  assert.match(renderScoreSvg(engraveScore(stop.document).geometry, { document: stop.document }).svg, /data-glyph-id="keyboardPedalUp"/);

  const ottava = documentFrom(score({ direction: '<direction><direction-type><octave-shift type="down" size="8"/></direction-type></direction>' }));
  assert.equal(ottava.document.parts[0].staves[0].measures[0].directions[0].kind, "ottava");
  assert.match(renderScoreSvg(engraveScore(ottava.document).geometry, { document: ottava.document }).svg, /data-glyph-id="ottavaBassa"/);
  assert.match(exportMusicXml(ottava.document).source, /<octave-shift type="down" size="8"\/>/);
});

test("the editor layout path renders the new marks", () => {
  const parsed = documentFrom(score({ notes: '<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><type>whole</type><notations><fermata type="angled" placement="below"/></notations></note>' }));
  const engraved = engraveScore(parsed.document);
  const laidOut = layoutScore(engraved.geometry, { mode: "continuous", systemWidth: 720, pageWidth: 800, pageHeight: 1000, systemGap: 0 });
  const rendered = renderScoreLayoutSvg(engraved.geometry, laidOut.layout, { document: parsed.document });
  assert.match(rendered.pages.map((page) => page.svg).join(""), /data-glyph-id="fermataShortBelow"/);
});

test("common and cut time use their SMuFL glyphs", () => {
  const common = documentFrom(score({ time: '<time symbol="common"><beats>4</beats><beat-type>4</beat-type></time>' }));
  assert.deepEqual(common.document.parts[0].staves[0].measures[0].meter, { beats: 4, beatUnit: 4, symbol: "common" });
  assert.match(renderScoreSvg(engraveScore(common.document).geometry, { document: common.document }).svg, /data-glyph-id="timeSigCommon"/);
  assert.match(exportMusicXml(common.document).source, /<time symbol="common">/);

  const cut = documentFrom(score({ time: '<time symbol="cut"><beats>2</beats><beat-type>2</beat-type></time>' }));
  assert.deepEqual(cut.document.parts[0].staves[0].measures[0].meter, { beats: 2, beatUnit: 2, symbol: "cut" });
  assert.match(renderScoreSvg(engraveScore(cut.document).geometry, { document: cut.document }).svg, /data-glyph-id="timeSigCutCommon"/);
});
