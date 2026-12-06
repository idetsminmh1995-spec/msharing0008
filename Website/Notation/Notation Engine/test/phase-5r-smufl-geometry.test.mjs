import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  NOTEHEAD_HEIGHT,
  NOTEHEAD_WIDTH,
  SMUFL_ENGRAVING_DEFAULTS,
  STEM_WIDTH,
  clefGlyphName,
  engraveScore,
  noteheadGlyphName,
  renderScoreSvg,
  smuflAnchor,
  smuflGlyphMetrics,
  validateScore,
} from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-4-geometry.json", import.meta.url);

async function fixture() {
  return JSON.parse(await readFile(fixturePath, "utf8"));
}

const close = (actual, expected) => Math.abs(actual - expected) <= 1e-9;

test("re-derives notehead, dot and stem geometry from the pinned SMuFL metadata", async () => {
  assert.equal(NOTEHEAD_WIDTH, smuflGlyphMetrics("noteheadBlack").width);
  assert.equal(NOTEHEAD_HEIGHT, smuflGlyphMetrics("noteheadBlack").height);
  assert.equal(STEM_WIDTH, SMUFL_ENGRAVING_DEFAULTS.stemThickness);

  const document = await fixture();
  assert.deepEqual(validateScore(document), []);
  const measure = engraveScore(document).geometry.staves[0].measures[0];
  const heads = measure.voices.flatMap((voice) => voice.noteheads);
  const stems = measure.voices.flatMap((voice) => voice.stems);
  const dots = measure.voices.flatMap((voice) => voice.dots);
  assert.ok(stems.length > 0);
  for (const stem of stems) {
    const head = heads.find((candidate) => candidate.eventId === stem.eventId && candidate.pitchIndex === stem.pitchIndex);
    assert.ok(head, `stem ${stem.eventId} has a matching notehead`);
    const glyph = noteheadGlyphName(head.noteheadShape ?? "normal", true, false);
    const anchor = smuflAnchor(glyph, stem.direction === "up" ? "stemUpSE" : "stemDownNW");
    assert.ok(anchor, `${glyph} has a ${stem.direction} stem anchor`);
    const scale = head.bounds.width / (NOTEHEAD_WIDTH * head.staffSpace);
    assert.ok(close(stem.start.x, head.center.x - head.bounds.width / 2 + anchor[0] * scale * head.staffSpace));
    assert.ok(close(stem.start.y, head.center.y - anchor[1] * scale * head.staffSpace));
    assert.ok(close(stem.bounds.width, STEM_WIDTH * head.staffSpace));
  }
  assert.ok(dots.length > 0);
  for (const dot of dots) {
    assert.ok(close(dot.bounds.width, smuflGlyphMetrics("augmentationDot").width * 10));
  }
});

test("draws beams, staff lines and ledger lines at SMuFL engraving thicknesses", async () => {
  const document = {
    schemaVersion: 1,
    id: "smufl-metrics-score",
    title: "SMuFL metrics",
    parts: [{ id: "p", name: "P", staves: [{ id: "s", name: "S", measures: [{
      id: "m", number: 1, meter: { beats: 4, beatUnit: 4 }, clef: { sign: "G", line: 2 }, keySignature: { fifths: 0, mode: "major" },
      voices: [{ id: "v", events: [
        { kind: "note", id: "a", onset: 0, duration: { numerator: 1, denominator: 8 }, pitch: { step: "C", alter: 0, octave: 6 } },
        { kind: "note", id: "b", onset: 0.125, duration: { numerator: 1, denominator: 8 }, pitch: { step: "C", alter: 0, octave: 6 } },
      ] }],
    }] }] }],
  };
  const staffSpace = 10;
  const result = engraveScore(document);
  const measure = result.geometry.staves[0].measures[0];
  assert.equal(measure.voices[0].beams.length, 1);
  assert.ok(close(measure.voices[0].beams[0].bounds.height, staffSpace * SMUFL_ENGRAVING_DEFAULTS.beamThickness));

  const rendered = renderScoreSvg(result.geometry, { document });
  assert.deepEqual(rendered.diagnostics, []);
  const staffLine = rendered.svg.match(/data-primitive="staff-line"[^>]*stroke-width="([^"]+)"/);
  assert.ok(staffLine);
  assert.ok(close(Number(staffLine[1]), SMUFL_ENGRAVING_DEFAULTS.staffLineThickness));

  const ledger = rendered.svg.match(/data-primitive="ledger-line"[^>]*data-bounds="([^"]+)"/);
  assert.ok(ledger);
  const [, , ledgerWidth] = ledger[1].split(",").map(Number);
  assert.ok(close(ledgerWidth, staffSpace * (NOTEHEAD_WIDTH + 2 * SMUFL_ENGRAVING_DEFAULTS.legerLineExtension)));
});

test("draws ties and slurs with SMuFL engraving thicknesses", async () => {
  const document = await fixture();
  const geometry = engraveScore(document).geometry;
  const rendered = renderScoreSvg(geometry, { document });
  assert.deepEqual(rendered.diagnostics, []);
  const tie = rendered.svg.match(/data-primitive="tie"[\s\S]*?data-endpoint-thickness="([^"]+)"/);
  const slur = rendered.svg.match(/data-primitive="slur"[\s\S]*?data-endpoint-thickness="([^"]+)"/);
  assert.ok(tie && slur);
  assert.ok(close(Number(tie[1]), 10 * SMUFL_ENGRAVING_DEFAULTS.tieEndpointThickness));
  assert.ok(close(Number(slur[1]), 10 * SMUFL_ENGRAVING_DEFAULTS.slurEndpointThickness));
  const tieMid = rendered.svg.match(/data-primitive="tie"[\s\S]*?data-midpoint-thickness="([^"]+)"/);
  const slurMid = rendered.svg.match(/data-primitive="slur"[\s\S]*?data-midpoint-thickness="([^"]+)"/);
  assert.ok(tieMid && slurMid);
  assert.ok(close(Number(tieMid[1]), 10 * SMUFL_ENGRAVING_DEFAULTS.tieMidpointThickness));
  assert.ok(close(Number(slurMid[1]), 10 * SMUFL_ENGRAVING_DEFAULTS.slurMidpointThickness));
  const tiePath = rendered.svg.match(/data-primitive="tie"[\s\S]*?<path d="([^"]+)" fill="currentColor"/);
  const slurPath = rendered.svg.match(/data-primitive="slur"[\s\S]*?<path d="([^"]+)" fill="currentColor"/);
  assert.ok(tiePath && slurPath);
  assert.equal((tiePath[1].match(/Q/g) ?? []).length, 2, "a tie is an outer and an inner curve");
  assert.equal((slurPath[1].match(/Q/g) ?? []).length, 2, "a slur is an outer and an inner curve");
});

test("anchors ties and slurs to notehead boxes and maps TAB clefs to SMuFL", async () => {
  const document = await fixture();
  const measure = engraveScore(document).geometry.staves[0].measures[0];
  const heads = measure.voices.flatMap((voice) => voice.noteheads);
  const tie = measure.ties[0];
  const tieFrom = heads.find((head) => head.eventId === tie.fromEventId);
  const tieTo = heads.find((head) => head.eventId === tie.toEventId);
  assert.ok(tieFrom && tieTo);
  assert.ok(close(tie.start.x, tieFrom.bounds.x + tieFrom.bounds.width));
  assert.ok(close(tie.end.x, tieTo.bounds.x));
  assert.equal(tie.staffSpace, 10);

  const slur = measure.slurs[0];
  const slurFrom = heads.find((head) => head.eventId === slur.fromEventId);
  const slurTo = heads.find((head) => head.eventId === slur.toEventId);
  assert.ok(slurFrom && slurTo);
  assert.ok(close(slur.start.x, slurFrom.bounds.x + slurFrom.bounds.width));
  assert.ok(close(slur.end.x, slurTo.bounds.x));
  assert.equal(slur.staffSpace, 10);

  assert.equal(clefGlyphName("TAB", 6), "6stringTabClef");
  assert.equal(clefGlyphName("TAB", 4), "4stringTabClef");
  assert.equal(clefGlyphName("TAB"), "6stringTabClef");
});
