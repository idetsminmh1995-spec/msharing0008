import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  addFractions, buildPlaybackTimeline, createGlyphLibrary, deserializeScore, fraction, fractionEquals, layoutScore,
  makeAttributes, makeClef, makeKey, makeMeasure, makeNote, makePart, makePitch, makeRest, makeScore, makeStaff,
  makeTempo, makeTime, makeVoice, makeWrittenDuration, parseXml, readMusicFile, readMusicXml, renderScore,
  serializeScore, validateScore,
} from "../dist/index.js";

const font = readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url)));
const glyphs = createGlyphLibrary(font);
const quarter = makeWrittenDuration(4);
const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(1), time: makeTime(4, 4), tempo: makeTempo(120, 4) });
const measure = makeMeasure({ id: "m1", number: "1", attributes, voices: [makeVoice({ id: "v1", number: 1, events: [
  makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4) }),
  makeRest({ id: "r1", position: fraction(1, 4), writtenDuration: quarter }),
] })] });
const goldenScore = makeScore({ id: "golden", title: "Golden", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })] })] });

function seeded(seed) {
  let value = seed >>> 0;
  return () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 0x100000000; };
}

test("golden layout and SVG hashes stay stable", () => {
  const layout = layoutScore(goldenScore);
  const render = renderScore(goldenScore, { glyphs, title: "Golden" });
  assert.equal(createHash("sha256").update(JSON.stringify(layout)).digest("hex"), "e8640cb2801a97da060f89d208a531479702d8e18493dd638c6a54900bc49aab");
  assert.equal(createHash("sha256").update(render.svg).digest("hex"), "fdfbd1525461835c8d701aceb30ee32af5257d4b0ade1119cb4fcd057b9ccf76");
  assert.deepEqual(render.sourceMap.map((entry) => entry.sourceId), ["n1", "r1"]);
});

test("layout exposes stable measure and voice IDs for editor selection", () => {
  const layout = layoutScore(goldenScore);
  assert.equal(layout.measures[0]?.measureId, "m1");
  assert.equal(layout.measures[0]?.staffId, "s1");
  const interactive = renderScore(goldenScore, { glyphs, title: "Golden", measureHitTargets: true });
  assert.equal(interactive.sourceMap[0]?.measureId, "m1");
  assert.equal(interactive.sourceMap[0]?.staffId, "s1");
  assert.equal(interactive.sourceMap[0]?.voiceId, "v1");
  assert.match(interactive.svg, /data-measure-hit="true"/);
  assert.doesNotMatch(renderScore(goldenScore, { glyphs, title: "Golden" }).svg, /data-measure-hit/);
});

test("fraction arithmetic and serialization hold under seeded property checks", () => {
  const random = seeded(20261207);
  for (let index = 0; index < 200; index += 1) {
    const left = fraction(Math.floor(random() * 41) - 20, Math.floor(random() * 19) + 1);
    const right = fraction(Math.floor(random() * 41) - 20, Math.floor(random() * 19) + 1);
    assert.ok(fractionEquals(addFractions(left, right), addFractions(right, left)));
    const score = makeScore({ id: `property-${index}`, title: "Property", parts: [makePart({ id: `p-${index}`, name: "P", staves: [makeStaff({ id: `s-${index}`, number: 1, measures: [makeMeasure({ id: `m-${index}`, number: "1", attributes, voices: [makeVoice({ id: `v-${index}`, number: 1, events: [makeNote({ id: `n-${index}`, position: fraction(0, 1), writtenDuration: quarter, pitch: makePitch("C", 0, 4) })] })] })] })] })] });
    const serialized = serializeScore(score);
    const restored = deserializeScore(serialized);
    assert.equal(restored.score?.id, score.id);
    assert.equal(serializeScore(restored.score), serialized);
  }
});

test("XML and MusicXML intake limits are bounded", () => {
  assert.equal(parseXml("x".repeat(100), { maxCharacters: 10 }).diagnostics[0].code, "XML_TOO_LARGE");
  assert.equal(parseXml("<a><b/></a>", { maxElements: 1 }).diagnostics[0].code, "XML_TOO_MANY_ELEMENTS");
  assert.equal(parseXml("<a><b><c/></b></a>", { maxDepth: 1 }).diagnostics[0].code, "XML_TOO_DEEP");
  assert.equal(readMusicFile(new Uint8Array(10), { maxBytes: 1 }).diagnostics[0].code, "FILE_TOO_LARGE");
  const nested = `<score-partwise>${"<part>".repeat(300)}`;
  assert.ok(readMusicXml(nested, { maxDepth: 20 }).diagnostics.some((diagnostic) => diagnostic.code === "XML_TOO_DEEP"));
});

test("mutated MusicXML never escapes as an exception", () => {
  const source = readFileSync(fileURLToPath(new URL("./fixtures/simple.musicxml", import.meta.url)), "utf8");
  const random = seeded(7);
  for (let index = 0; index < 80; index += 1) {
    const chars = source.split("");
    const mutations = 1 + Math.floor(random() * 8);
    for (let mutation = 0; mutation < mutations; mutation += 1) {
      const position = Math.floor(random() * chars.length);
      chars[position] = "<>/&;\"' abcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(random() * 46)];
    }
    const result = readMusicFile(new TextEncoder().encode(chars.join("")), { filename: "fuzz.musicxml" });
    assert.ok(Array.isArray(result.diagnostics));
  }
});

test("playback expansion has a hard measure budget", () => {
  const timeline = buildPlaybackTimeline(goldenScore, { maxMeasures: 1 });
  assert.ok(timeline.measures.length <= 1);
  assert.ok(timeline.diagnostics.some((diagnostic) => diagnostic.code === "PLAYBACK_LIMIT_REACHED"));
});


test("validation names malformed chord frames, chord symbols and accidental displays", () => {
  const badMeasure = makeMeasure({
    id: "m1", number: "1", attributes,
    chordSymbols: [
      { id: "cs1", position: fraction(0, 4), value: "", placement: "sideways", frame: { strings: 0, frets: 4, firstFret: 0, notes: [{ string: 9, fret: -1, fingering: "" }] } },
      { id: "cs1", position: fraction(0, 4), value: "C" },
    ],
    voices: [makeVoice({ id: "v1", number: 1, events: [makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4), accidentalDisplay: "sometimes", fingering: [""], guitarTechniques: [{ kind: "unknown" }] })] })],
  });
  const invalid = makeScore({ id: "invalid-detail", title: "Invalid", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures: [badMeasure] })] })] });
  const codes = validateScore(invalid).map((diagnostic) => diagnostic.code);
  for (const code of ["INVALID_ACCIDENTAL_DISPLAY", "INVALID_STRING_LIST", "INVALID_GUITAR_TECHNIQUE", "INVALID_CHORD_FRAME", "INVALID_CHORD_SYMBOL", "MISSING_CHORD_SYMBOL", "DUPLICATE_ID"]) {
    assert.ok(codes.includes(code), `expected ${code} in ${codes.join(", ")}`);
  }
});
