import assert from "node:assert/strict";
import test from "node:test";
import { engraveScore, exportMusicXml, parseMusicXml, renderScoreSvg, validateScore } from "../dist/index.js";

const source = `<score-partwise version="4.0"><part id="P1"><measure number="1">
  <attributes><divisions>1</divisions><key><fifths>0</fifths><mode>major</mode></key><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes>
  <direction placement="below"><direction-type><dynamics><mf/></dynamics></direction-type></direction>
  <note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><lyric number="1"><syllabic>single</syllabic><text>sing</text><extend type="start"/></lyric><lyric number="2"><text>one</text></lyric></note>
  <note><pitch><step>D</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><lyric number="1"><syllabic>single</syllabic><text>long</text><extend type="stop"/></lyric><lyric number="2"><text>two</text></lyric></note>
  <note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration><voice>1</voice><lyric number="2"><text>three</text></lyric></note>
</measure></part></score-partwise>`;

test("places lyric extenders and below dynamics in deterministic non-colliding lanes", () => {
  const parsed = parseMusicXml(source);
  assert.deepEqual(parsed.diagnostics, []);
  assert.deepEqual(validateScore(parsed.document), []);
  const result = engraveScore(parsed.document);
  assert.deepEqual(result.diagnostics, []);
  const marks = result.geometry.staves[0].measures[0].marks;
  const lyrics = marks.filter(({ kind }) => kind === "lyric");
  const extender = lyrics.find(({ value }) => value === "‾");
  const dynamic = marks.find(({ kind }) => kind === "direction");
  assert.ok(extender);
  assert.equal(dynamic?.value, "mf");
  assert.ok(dynamic.bounds.y > lyrics.filter(({ verse }) => verse === "2")[0].bounds.y);
  assert.ok(lyrics.filter(({ verse }) => verse === "2")[0].anchor.y > lyrics.filter(({ verse }) => verse === "1")[0].anchor.y);
  assert.equal(lyrics.filter(({ verse }) => verse === "2").length, 3);
  const svg = renderScoreSvg(result.geometry, { document: parsed.document }).svg;
  assert.match(svg, /sing/);
  assert.match(svg, /data-kind="lyric"/);
  assert.match(svg, /mf/);
  const roundTrip = parseMusicXml(exportMusicXml(parsed.document).source);
  assert.deepEqual(roundTrip.diagnostics, []);
  assert.deepEqual(roundTrip.document.parts[0].staves[0].measures[0].voices[0].events[0].lyricSyllables, parsed.document.parts[0].staves[0].measures[0].voices[0].events[0].lyricSyllables);
});

test("places same-measure lyric hyphens in clear gaps and diagnoses insufficient space", () => {
  const hyphenSource = source
    .replace("<syllabic>single</syllabic><text>sing</text>", "<syllabic>begin</syllabic><text>sing</text>")
    .replace("<syllabic>single</syllabic><text>long</text>", "<syllabic>end</syllabic><text>song</text>")
    .replace('<extend type="start"/>', "")
    .replace('<extend type="stop"/>', "");
  const parsed = parseMusicXml(hyphenSource);
  assert.deepEqual(parsed.diagnostics, []);
  const result = engraveScore(parsed.document);
  assert.deepEqual(result.diagnostics, []);
  const marks = result.geometry.staves[0].measures[0].marks;
  const hyphen = marks.find(({ kind }) => kind === "lyric-hyphen");
  const events = parsed.document.parts[0].staves[0].measures[0].voices[0].events;
  const firstLyric = marks.find(({ kind, eventId, verse }) => kind === "lyric" && eventId === events[0].id && verse === "1");
  const secondLyric = marks.find(({ kind, eventId, verse }) => kind === "lyric" && eventId === events[1].id && verse === "1");
  assert.ok(hyphen);
  assert.ok(firstLyric);
  assert.ok(secondLyric);
  assert.equal(hyphen.value, "-");
  assert.equal(hyphen.eventId, events[0].id);
  assert.ok(hyphen.bounds.x >= firstLyric.bounds.x + firstLyric.bounds.width);
  assert.ok(hyphen.bounds.x + hyphen.bounds.width <= secondLyric.bounds.x);
  const svg = renderScoreSvg(result.geometry, { document: parsed.document }).svg;
  assert.match(svg, /data-kind="lyric-hyphen"/);
  assert.match(svg, /aria-label="lyric syllable separator"/);
  assert.match(svg, /data-verse="1"/);

  const squeezed = engraveScore(parsed.document, { measureWidth: 70 });
  assert.ok(squeezed.diagnostics.some(({ code }) => code === "GEOMETRY_LYRIC_HYPHEN_UNRESOLVED"));
  assert.equal(squeezed.geometry.staves[0].measures[0].marks.filter(({ kind }) => kind === "lyric-hyphen").length, 0);

  const extenderSource = source
    .replace("<syllabic>single</syllabic><text>sing</text>", "<syllabic>begin</syllabic><text>sing</text>")
    .replace("<syllabic>single</syllabic><text>long</text>", "<syllabic>end</syllabic><text>song</text>");
  const extenderCollision = engraveScore(parseMusicXml(extenderSource).document);
  assert.ok(extenderCollision.diagnostics.some(({ code }) => code === "GEOMETRY_LYRIC_HYPHEN_UNRESOLVED"));
  assert.equal(extenderCollision.geometry.staves[0].measures[0].marks.filter(({ kind }) => kind === "lyric-hyphen").length, 0);

  const boundarySource = hyphenSource.replace('<lyric number="1"><syllabic>end</syllabic><text>song</text></lyric>', "");
  const boundary = engraveScore(parseMusicXml(boundarySource).document);
  assert.equal(boundary.diagnostics.some(({ code }) => code === "GEOMETRY_LYRIC_HYPHEN_UNRESOLVED"), false);
  assert.ok(boundary.geometry.staves[0].measures[0].marks.some(({ kind, value }) => kind === "lyric" && value === "sing-"));
});
