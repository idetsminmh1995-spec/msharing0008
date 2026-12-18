import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  buildPlaybackTimeline,
  createGlyphLibrary,
  layoutScore,
  midiToScoreWithDiagnostics,
  readMusicFile,
  renderScore,
} from "../dist/index.js";

const fixture = (name) => new Uint8Array(readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url))));
const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const code = (result, name) => result.diagnostics.some((entry) => entry.code === name);

function assertRendered(score, label) {
  const layout = layoutScore(score);
  const rendered = renderScore(score, { glyphs, title: score.title });
  assert.match(rendered.svg, /^<svg\b/, `${label} svg`);
  assert.match(rendered.svg, /<\/svg>$/, `${label} svg close`);
  assert.doesNotMatch(rendered.svg, /NaN|undefined|Infinity/, `${label} svg numbers`);
  assert.equal(rendered.layout.events.length, layout.events.length, `${label} layout`);
  return layout;
}

test("ABC coverage: multi-voice, tuplets, repeats and diagnosed mid-score changes/lyrics", () => {
  const read = readMusicFile(fixture("coverage.abc"), { filename: "coverage.abc" });
  assert.equal(read.format, "abc");
  assert.deepEqual(read.diagnostics.filter((entry) => entry.severity === "error"), []);
  assert.equal(read.score.parts[0].staves.length, 2);
  assert.deepEqual(read.score.parts[0].staves.map((staff) => staff.measures.length), [3, 3]);
  assert.deepEqual(read.score.parts[0].staves[0].measures[0].attributes.key, { fifths: 2, mode: "major" });
  assert.equal(read.score.parts[0].staves[0].measures[0].barlines?.[0]?.repeat?.direction, "forward");
  assert.equal(read.score.parts[0].staves[0].measures[2].barlines?.[0]?.repeat?.direction, "backward");
  assert.equal(code(read, "ABC_MIDSCORE_ATTRIBUTE_CHANGE"), true);
  assert.equal(code(read, "ABC_UNSUPPORTED_LYRIC_LINE"), true);
  const layout = assertRendered(read.score, "ABC");
  assert.equal(layout.events.length, 20);
  assert.equal(layout.tuplets.length, 1);
  assert.ok(layout.beams.length >= 1);
});

test("MEI coverage: two staves, two layers, beams, tuplet, slur, tie, lyrics and a diagnosed repeat", () => {
  const read = readMusicFile(fixture("coverage.mei"), { filename: "coverage.mei" });
  assert.equal(read.format, "mei");
  assert.deepEqual(read.diagnostics.filter((entry) => entry.severity === "error"), []);
  assert.equal(read.score.parts[0].staves.length, 2);
  assert.equal(read.score.parts[0].staves[0].measures[0].voices.length, 2);
  assert.equal(code(read, "MEI_UNSUPPORTED_CONTROL"), true);
  assert.equal(read.diagnostics.find((entry) => entry.code === "MEI_UNSUPPORTED_CONTROL")?.path, "repeat1");
  const layout = assertRendered(read.score, "MEI");
  assert.equal(layout.events.length, 10);
  assert.equal(layout.tuplets.length, 1);
  assert.equal(layout.beams.length, 1);
  assert.equal(layout.spans.length, 2);
  assert.equal(layout.lyrics.length, 1);
});

test("MIDI coverage: program changes, drums, overlapping notes, tempo and time changes", () => {
  const read = readMusicFile(fixture("coverage.mid"), { filename: "coverage.mid" });
  assert.equal(read.format, "midi");
  assert.ok(read.midi !== undefined);
  assert.equal(read.midi.notes.length, 12);
  assert.deepEqual(read.midi.programChanges?.map((change) => change.program), [0, 0]);
  assert.deepEqual(read.midi.timeSignatures?.map((change) => [change.tick, change.numerator, change.denominator]), [[0, 4, 4], [1920, 3, 4]]);
  assert.deepEqual(read.midi.tempos?.map((change) => [change.tick, change.microsecondsPerQuarter]), [[0, 500000], [960, 400000]]);
  const converted = midiToScoreWithDiagnostics(read.midi);
  assert.equal(code(converted, "MIDI_PREVIEW_APPROXIMATED"), true);
  assert.deepEqual(converted.score.parts.map((part) => part.name), ["Piano", "Drums"]);
  assert.equal(converted.score.instruments.find((instrument) => instrument.name === "Drums")?.percussion, true);
  const layout = assertRendered(converted.score, "MIDI");
  assert.ok(layout.events.length > 0);
  const timeline = buildPlaybackTimeline(converted.score);
  assert.equal(timeline.notes.length, 12);
  const overlapping = timeline.notes.some((left, index) => timeline.notes.slice(index + 1).some((right) => left.startTick < right.endTick && right.startTick < left.endTick));
  assert.equal(overlapping, true, "the fixture keeps overlapping notes in the generated preview");
});
