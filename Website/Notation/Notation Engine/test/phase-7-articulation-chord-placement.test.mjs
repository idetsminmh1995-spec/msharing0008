import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { engraveScore, exportMusicXml, parseMusicXml, renderScoreSvg, validateScore } from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-7-articulation-chord-placement.musicxml", import.meta.url);

async function sourceDocument() {
  const parsed = parseMusicXml(await readFile(fixturePath, "utf8"));
  assert.deepEqual(parsed.diagnostics, []);
  assert.ok(parsed.document);
  return parsed.document;
}

function overlaps(left, right) {
  return left.x < right.x + right.width && left.x + left.width > right.x
    && left.y < right.y + right.height && left.y + left.height > right.y;
}

test("preserves articulation placement and chord-symbol degree types through MusicXML round-trip", async () => {
  const document = await sourceDocument();
  const measure = document.parts[0].staves[0].measures[0];
  assert.deepEqual(measure.chordSymbols.map(({ root, quality, alterations, bass }) => ({ root, quality, alterations, bass })), [
    { root: { step: "C", alter: 1 }, quality: "major-seventh", alterations: [{ degree: 9, alter: -1 }, { degree: 11, alter: 0, type: "add" }], bass: { step: "E", alter: -1 } },
    { root: { step: "G", alter: 0 }, quality: "dominant", alterations: [{ degree: 5, alter: 0, type: "subtract" }], bass: undefined },
  ]);
  assert.equal(measure.voices[0].events[0].articulationPlacement, "above");
  assert.equal(measure.voices[0].events[1].articulationPlacement, "below");
  assert.deepEqual(validateScore(document), []);

  const exported = exportMusicXml(document);
  assert.deepEqual(exported.diagnostics, []);
  assert.match(exported.source, /<degree-type>add<\/degree-type>/);
  assert.match(exported.source, /<degree-type>subtract<\/degree-type>/);
  assert.match(exported.source, /<articulations placement="above">/);
  assert.match(exported.source, /<articulations placement="below">/);
  const reparsed = parseMusicXml(exported.source);
  assert.deepEqual(reparsed.diagnostics, []);
  assert.deepEqual(reparsed.document.parts[0].staves[0].measures[0].chordSymbols, measure.chordSymbols);
  assert.deepEqual(reparsed.document.parts[0].staves[0].measures[0].voices[0].events.map(({ articulations, articulationPlacement }) => ({ articulations, articulationPlacement })), measure.voices[0].events.map(({ articulations, articulationPlacement }) => ({ articulations, articulationPlacement })));
});

test("places close chord symbols and articulations deterministically and renders owned articulation glyphs", async () => {
  const document = await sourceDocument();
  const first = engraveScore(document);
  const second = engraveScore(document);
  assert.deepEqual(first, second);

  const measure = first.geometry.staves[0].measures[0];
  const targets = measure.marks.filter(({ kind }) => kind === "articulation" || kind === "chord-symbol");
  const chordMarks = measure.marks.filter(({ kind }) => kind === "chord-symbol");
  const articulationMarks = measure.marks.filter(({ kind }) => kind === "articulation");
  assert.equal(chordMarks.length, 2);
  assert.equal(articulationMarks.length, 7);
  assert.notEqual(chordMarks[0].anchor.y, chordMarks[1].anchor.y);
  assert.ok(chordMarks[0].value.includes("add11"));
  assert.ok(chordMarks[1].value.includes("no5"));
  assert.equal(articulationMarks.find(({ sourceId }) => sourceId.includes("event-1-articulation-3")).placement, "above");
  assert.equal(articulationMarks.find(({ sourceId }) => sourceId.includes("event-2-articulation-1")).placement, "below");

  const eventGeometry = measure.voices.flatMap((voice) => [
    ...voice.noteheads,
    ...voice.stems,
    ...voice.rests,
    ...voice.accidentals,
    ...voice.dots,
    ...voice.flags,
    ...voice.beams,
  ]);
  for (const mark of targets) {
    for (const item of eventGeometry) assert.equal(overlaps(mark.bounds, item.bounds), false, `${mark.sourceId} overlaps ${item.sourceId}`);
    for (const other of measure.marks) {
      if (mark.sourceId === other.sourceId) continue;
      assert.equal(overlaps(mark.bounds, other.bounds), false, `${mark.sourceId} overlaps ${other.sourceId}`);
    }
  }

  const firstSvg = renderScoreSvg(first.geometry, { document });
  const secondSvg = renderScoreSvg(first.geometry, { document });
  assert.deepEqual(firstSvg, secondSvg);
  for (const glyph of ["articulation-staccato", "articulation-accent", "articulation-tenuto", "articulation-marcato", "articulation-staccatissimo"]) assert.match(firstSvg.svg, new RegExp(`data-glyph-id="${glyph}"`));
  assert.match(firstSvg.svg, /data-glyph-id="text-fallback"[^>]+aria-label="breath like"/);
  assert.match(firstSvg.svg, /data-source-id="part-1-measure-1-harmony-1"/);
  assert.match(firstSvg.svg, /data-placement="below"/);
});

test("reports deterministic unresolved-placement and chord-overflow diagnostics", async () => {
  const document = structuredClone(await sourceDocument());
  const measure = document.parts[0].staves[0].measures[0];
  measure.chordSymbols = Array.from({ length: 24 }, (_, index) => ({
    ...measure.chordSymbols[0],
    id: `blocker-${String(index + 1).padStart(2, "0")}`,
    quality: "M",
  }));
  measure.voices[0].events[0].articulations = ["accent"];

  const first = engraveScore(document);
  const second = engraveScore(document);
  const unresolved = first.diagnostics.filter(({ code }) => code === "GEOMETRY_ARTICULATION_PLACEMENT_UNRESOLVED");
  assert.deepEqual(unresolved, second.diagnostics.filter(({ code }) => code === "GEOMETRY_ARTICULATION_PLACEMENT_UNRESOLVED"));
  assert.equal(unresolved.length, 1);
  assert.equal(unresolved[0].message, "articulation part-1-measure-1-staff-1-event-1-articulation-1 could not be placed without overlap within 12 deterministic lanes");

  const tooWide = structuredClone(await sourceDocument());
  tooWide.parts[0].staves[0].measures[0].chordSymbols[0].quality = "x".repeat(100);
  const overflowFirst = engraveScore(tooWide);
  const overflowSecond = engraveScore(tooWide);
  const overflow = overflowFirst.diagnostics.filter(({ code }) => code === "GEOMETRY_CHORD_SYMBOL_OVERFLOW");
  assert.equal(overflow.length, 1);
  assert.deepEqual(overflow, overflowSecond.diagnostics.filter(({ code }) => code === "GEOMETRY_CHORD_SYMBOL_OVERFLOW"));
  assert.equal(overflow[0].message, "Chord symbol part-1-measure-1-harmony-1 is wider than its measure");
});
