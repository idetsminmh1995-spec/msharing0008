import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  createGlyphLibrary,
  fraction,
  layoutScore,
  makeAttributes,
  makeClef,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeScore,
  makeStaff,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  readMusicFile,
} from "../dist/index.js";
import { corpusFiles } from "./corpus-metrics.mjs";

const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const corpusRoot = fileURLToPath(new URL("./corpus", import.meta.url));
const entries = corpusFiles(corpusRoot);
const eighth = makeWrittenDuration(8);

const ARTICULATIONS = [
  "staccato", "staccatissimo", "spiccato", "accent", "marcato", "tenuto", "detached-legato",
  "strong-accent", "stress", "unstress", "soft-accent", "down-bow", "up-bow", "scoop", "plop",
  "doit", "falloff", "fermata", "fermata-very-short", "fermata-short", "fermata-long",
  "fermata-very-long", "breath-mark", "breath-mark-tick", "breath-mark-upbow", "breath-mark-salzedo", "caesura",
];
const ORNAMENTS = [
  "trill", "turn", "turn-slash", "inverted-turn", "delayed-turn", "delayed-inverted-turn",
  "vertical-turn", "inverted-vertical-turn", "mordent", "inverted-mordent", "upper-mordent",
  "lower-mordent", "schleifer", "tremblement", "haydn", "shake",
];
const DYNAMICS = [
  "p", "pp", "ppp", "pppp", "ppppp", "pppppp", "f", "ff", "fff", "ffff", "fffff", "ffffff",
  "mp", "mf", "fp", "pf", "sf", "sfz", "sfp", "sfpp", "sff", "sffz", "fz", "rf", "rfz", "n", "z",
];

function galleryScore() {
  const values = [
    ...ARTICULATIONS.map((value) => ({ articulation: value })),
    ...ORNAMENTS.map((value) => ({ ornament: value })),
    ...DYNAMICS.map((value) => ({ dynamic: value })),
  ];
  const measures = [];
  for (let measureIndex = 0; measureIndex < Math.ceil(values.length / 8); measureIndex += 1) {
    const events = [];
    for (let slot = 0; slot < 8; slot += 1) {
      const item = values[measureIndex * 8 + slot];
      if (item === undefined) break;
      events.push(makeNote({
        id: `n-${measureIndex}-${slot}`,
        position: fraction(slot, 8),
        writtenDuration: eighth,
        pitch: makePitch("C", 0, 4),
        ...(item.articulation === undefined ? {} : { articulations: [item.articulation] }),
        ...(item.ornament === undefined ? {} : { ornaments: [item.ornament] }),
        ...(item.dynamic === undefined ? {} : { dynamics: [{ value: item.dynamic }] }),
      }));
    }
    measures.push(makeMeasure({
      id: `m${measureIndex + 1}`,
      number: String(measureIndex + 1),
      attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) }),
      voices: [makeVoice({ id: `v${measureIndex + 1}`, number: 1, events })],
    }));
  }
  return makeScore({ id: "mark-gallery", title: "Mark gallery", parts: [makePart({ id: "p1", name: "Marks", staves: [makeStaff({ id: "s1", number: 1, measures })] })] });
}

test("glyph/mark audit: every articulation, ornament and dynamic in the tables has drawable ink", () => {
  const layout = layoutScore(galleryScore());
  const marks = layout.marks;
  const dynamicSymbols = layout.symbols.filter((symbol) => symbol.kind === "dynamic");
  for (const value of ARTICULATIONS) {
    const mark = marks.find((candidate) => candidate.kind === "articulation" && candidate.value === value);
    assert.ok(mark !== undefined, `articulation ${value} produced no mark`);
    assert.ok(mark.glyphName !== undefined, `articulation ${value} has no glyph`);
    assert.ok(glyphs.hasGlyphOutline(mark.glyphName), `articulation ${value} glyph ${mark.glyphName} has no ink`);
  }
  for (const value of ORNAMENTS) {
    const mark = marks.find((candidate) => candidate.kind === "ornament" && candidate.value === value);
    assert.ok(mark !== undefined, `ornament ${value} produced no mark`);
    assert.ok(mark.glyphName !== undefined, `ornament ${value} has no glyph`);
    assert.ok(glyphs.hasGlyphOutline(mark.glyphName), `ornament ${value} glyph ${mark.glyphName} has no ink`);
  }
  for (const value of DYNAMICS) {
    const mark = [...marks, ...dynamicSymbols].find((candidate) => candidate.value === value);
    assert.ok(mark !== undefined, `dynamic ${value} produced no mark`);
    assert.ok(mark.glyphName !== undefined, `dynamic ${value} has no glyph`);
    assert.ok(glyphs.hasGlyphOutline(mark.glyphName), `dynamic ${value} glyph ${mark.glyphName} has no ink`);
  }
});

test("glyph/mark audit: every corpus mark names a glyph with Bravura ink", () => {
  const seen = new Set();
  for (const entry of entries) {
    const read = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
    if (read.score === undefined) continue;
    const layout = layoutScore(read.score);
    for (const mark of layout.marks) {
      if (mark.glyphName === undefined) continue;
      seen.add(mark.glyphName);
      assert.ok(glyphs.hasGlyphOutline(mark.glyphName), `${entry.key} mark ${mark.kind} ${mark.value} names ${mark.glyphName}`);
    }
    for (const symbol of layout.symbols) {
      if (symbol.glyphName === undefined) continue;
      seen.add(symbol.glyphName);
      assert.ok(glyphs.hasGlyphOutline(symbol.glyphName), `${entry.key} symbol ${symbol.kind} names ${symbol.glyphName}`);
    }
  }
  assert.ok(seen.size >= 20, `corpus mark audit only reached ${seen.size} glyph names`);
});

test("glyph/mark audit: every corpus mark that points at a note points at that note's event", () => {
  for (const entry of entries) {
    const read = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
    if (read.score === undefined) continue;
    const ids = new Set();
    for (const part of read.score.parts) for (const staff of part.staves) for (const measure of staff.measures) for (const voice of measure.voices) for (const event of voice.events) {
      ids.add(event.id);
      if (event.kind === "chord") for (const tone of event.tones) ids.add(tone.id);
    }
    for (const mark of layoutScore(read.score).marks) {
      if (mark.sourceId !== undefined) assert.ok(ids.has(mark.sourceId), `${entry.key} mark ${mark.value} points at ${mark.sourceId}`);
    }
  }
});
