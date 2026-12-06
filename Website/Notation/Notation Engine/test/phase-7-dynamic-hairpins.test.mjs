import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { engraveScore, exportMusicXml, parseMusicXml, renderScoreSvg, validateScore } from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-7-dynamic-hairpins.musicxml", import.meta.url);

async function fixture() {
  return readFile(fixturePath, "utf8");
}

function codes(result) {
  return result.diagnostics.map(({ code }) => code);
}

test("pairs numbered crescendo and diminuendo wedges at exact offset positions", async () => {
  const parsed = parseMusicXml(await fixture());
  assert.deepEqual(parsed.diagnostics, []);
  const measure = parsed.document.parts[0].staves[0].measures[0];
  assert.deepEqual(measure.hairpins.map(({ number, type, startPosition, endPosition, placement }) => ({ number, type, startPosition, endPosition, placement })), [
    { number: 1, type: "crescendo", startPosition: { numerator: 1, denominator: 8 }, endPosition: { numerator: 3, denominator: 4 }, placement: "below" },
    { number: 2, type: "diminuendo", startPosition: { numerator: 1, denominator: 4 }, endPosition: { numerator: 7, denominator: 8 }, placement: "below" },
  ]);
  assert.deepEqual(validateScore(parsed.document), []);
});

test("exports and reimports paired wedges with exact rational offsets", async () => {
  const parsed = parseMusicXml(await fixture());
  const exported = exportMusicXml(parsed.document);
  assert.deepEqual(exported.diagnostics, []);
  assert.match(exported.source, /<wedge type="crescendo" number="1"\/>/);
  assert.match(exported.source, /<wedge type="diminuendo" number="2"\/>/);
  assert.match(exported.source, /<wedge type="stop" number="1"\/>/);
  assert.match(exported.source, /<wedge type="stop" number="2"\/>/);
  const reparsed = parseMusicXml(exported.source);
  assert.deepEqual(reparsed.diagnostics, []);
  assert.deepEqual(reparsed.document.parts[0].staves[0].measures[0].hairpins, parsed.document.parts[0].staves[0].measures[0].hairpins);
});

test("adds division offsets exactly to a rational cursor after a tuplet", () => {
  const source = `<score-partwise><part id="P1"><measure><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>
    <note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><notations><tuplet type="start"><tuplet-actual><tuplet-number>3</tuplet-number></tuplet-actual><tuplet-normal><tuplet-number>2</tuplet-number></tuplet-normal></tuplet></notations></note>
    <direction><direction-type><wedge type="crescendo" number="1"/></direction-type><offset>1</offset></direction>
    <direction><direction-type><wedge type="stop" number="1"/></direction-type><offset>2</offset></direction>
    <note><rest/><duration>1</duration></note>
  </measure></part></score-partwise>`;
  const parsed = parseMusicXml(source);
  assert.deepEqual(parsed.diagnostics, []);
  assert.deepEqual(parsed.document.parts[0].staves[0].measures[0].hairpins[0], {
    id: "part-1-measure-1-hairpin-1",
    number: 1,
    type: "crescendo",
    startPosition: { numerator: 5, denominator: 48 },
    endPosition: { numerator: 1, denominator: 6 },
  });
});

test("engraves collision-aware deterministic hairpin geometry and accessible vector SVG", async () => {
  const parsed = parseMusicXml(await fixture());
  const first = engraveScore(parsed.document);
  const second = engraveScore(parsed.document);
  assert.deepEqual(first, second);
  assert.deepEqual(codes(first), []);
  const marks = first.geometry.staves[0].measures[0].marks.filter(({ kind }) => kind === "hairpin");
  assert.equal(marks.length, 2);
  assert.deepEqual(marks.map(({ value }) => value), ["crescendo", "diminuendo"]);
  assert.ok(marks.every(({ bounds }) => bounds.width > 0 && bounds.height > 0));
  assert.ok(marks[0].bounds.x < marks[1].bounds.x + marks[1].bounds.width && marks[1].bounds.x < marks[0].bounds.x + marks[0].bounds.width);
  assert.ok(marks[0].bounds.y + marks[0].bounds.height <= marks[1].bounds.y || marks[1].bounds.y + marks[1].bounds.height <= marks[0].bounds.y);
  const firstSvg = renderScoreSvg(first.geometry, { document: parsed.document });
  const secondSvg = renderScoreSvg(second.geometry, { document: parsed.document });
  assert.deepEqual(firstSvg, secondSvg);
  assert.deepEqual(firstSvg.diagnostics, []);
  assert.match(firstSvg.svg, /data-kind="hairpin"[^>]+data-type="crescendo"/);
  assert.match(firstSvg.svg, /data-kind="hairpin"[^>]+data-type="diminuendo"/);
  assert.match(firstSvg.svg, /aria-label="crescendo hairpin"/);
  assert.match(firstSvg.svg, /data-glyph-id="dynamicCrescendoHairpin"/);
  assert.match(firstSvg.svg, /data-glyph-id="dynamicDiminuendoHairpin"/);
  assert.doesNotMatch(firstSvg.svg, /data-kind="hairpin"[^>]+data-glyph-id="text-fallback"/);
});

test("reports stable diagnostics for unmatched, duplicate, unsupported, and out-of-measure wedges", () => {
  const source = `<score-partwise><part id="P1"><measure><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>
    <direction><direction-type><wedge type="stop" number="3"/></direction-type><offset>1</offset></direction>
    <direction><direction-type><wedge type="crescendo" number="1"/></direction-type></direction>
    <direction><direction-type><wedge type="diminuendo" number="1"/></direction-type></direction>
    <direction><direction-type><wedge type="continue" number="4"/></direction-type></direction>
    <direction><direction-type><wedge type="crescendo" number="5"/></direction-type><offset>17</offset></direction>
    <note><rest/><duration>16</duration></note>
  </measure></part></score-partwise>`;
  const first = parseMusicXml(source);
  const second = parseMusicXml(source);
  assert.deepEqual(first, second);
  assert.ok(first.document);
  assert.deepEqual(codes(first), [
    "UNMATCHED_WEDGE_STOP",
    "DUPLICATE_WEDGE_START",
    "UNSUPPORTED_WEDGE_TYPE",
    "WEDGE_POSITION_OUTSIDE_MEASURE",
    "UNMATCHED_WEDGE_START",
  ]);
  assert.deepEqual(first.document.parts[0].staves[0].measures[0].hairpins ?? [], []);
});
