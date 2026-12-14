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
  makeStringSetup,
  makeTempo,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  renderScore,
  validateScore,
} from "../dist/index.js";

const font = readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url)));
const glyphs = createGlyphLibrary(font);
const quarter = makeWrittenDuration(4);
const guitarTuning = [makePitch("E", 0, 2), makePitch("A", 0, 2), makePitch("D", 0, 3), makePitch("G", 0, 3), makePitch("B", 0, 3), makePitch("E", 0, 4)];

function scoreFor(display, clef = makeClef("G", 2), lines) {
  const attributes = makeAttributes({ clef, key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(120, 4) });
  const measure = makeMeasure({
    id: "m1", number: "1", attributes,
    voices: [makeVoice({ id: "v1", number: 1, events: [
      makeNote({ id: "n1", position: fraction(0, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4), string: 2, fret: 1 }),
      makeNote({ id: "n2", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("D", 0, 4), string: 2, fret: 3 }),
      makeNote({ id: "n3", position: fraction(2, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4), string: 1, fret: 0 }),
      makeNote({ id: "n4", position: fraction(3, 4), writtenDuration: quarter, pitch: makePitch("F", 0, 4), string: 1, fret: 1 }),
    ] })],
  });
  return makeScore({
    id: `display-${display}`,
    title: "Display",
    parts: [makePart({ id: "p1", name: "Guitar", staves: [makeStaff({ id: "s1", number: 1, ...(lines === undefined ? {} : { lines }), display, measures: [measure] })], stringSetup: makeStringSetup({ count: 6, tuning: guitarTuning }) })],
  });
}

test("standard and TAB are two presentations of the same guitar staff", () => {
  const standard = layoutScore(scoreFor("standard"));
  assert.equal(standard.staves[0].display, undefined);
  assert.equal(standard.staves[0].lines, 5);
  assert.equal(standard.events[0].tablature, undefined);
  assert.equal(standard.events[0].fretTexts, undefined);

  const tab = layoutScore(scoreFor("tab"));
  assert.equal(tab.staves[0].display, "tab");
  assert.equal(tab.staves[0].lines, 6);
  assert.equal(tab.events[0].tablature, true);
  assert.deepEqual(tab.events.map((event) => event.fretTexts?.map((fret) => fret.text)), [["1"], ["3"], ["0"], ["1"]]);
  assert.ok(tab.symbols.some((symbol) => symbol.glyphName === "6stringTabClef"));
});

test("both keeps standard noteheads and adds the TAB numbers below", () => {
  const both = layoutScore(scoreFor("both"));
  assert.equal(both.staves[0].display, "both");
  assert.equal(both.staves[0].lines, 5);
  assert.equal(both.events[0].tablature, undefined);
  assert.equal(both.events[0].noteheads[0].glyphName, "noteheadBlack");
  assert.deepEqual(both.events.map((event) => event.fretTexts?.[0].text), ["1", "3", "0", "1"]);
  assert.ok(both.events[0].fretTexts[0].y > both.staves[0].y + 4 * both.staves[0].lineSpacing);
  const svg = renderScore(scoreFor("both"), { glyphs, title: "Display" }).svg;
  assert.match(svg, /class="tab-fret"/);
  assert.match(svg, /data-display="both"/);
});

test("slash notation uses slash heads on the middle line and suppresses pitch accidentals", () => {
  const slash = layoutScore(scoreFor("slash"));
  assert.equal(slash.staves[0].display, "slash");
  assert.ok(slash.events.every((event) => event.noteheads[0].glyphName.startsWith("noteheadSlash")));
  assert.ok(slash.events.every((event) => event.noteheads[0].y === slash.staves[0].y + 2 * slash.staves[0].lineSpacing));
  assert.ok(slash.events.every((event) => event.accidental === undefined && event.accidentals === undefined));
});

test("numbered notation writes scale degrees and octave dots", () => {
  const numbered = layoutScore(scoreFor("numbered"));
  assert.equal(numbered.staves[0].display, "numbered");
  assert.deepEqual(numbered.events.map((event) => event.noteheads[0].text), ["1", "2", "3", "4"]);
  assert.ok(numbered.events.every((event) => event.noteheads[0].octaveDots === 0));
  const svg = renderScore(scoreFor("numbered"), { glyphs, title: "Display" }).svg;
  assert.match(svg, /class="numbered-note"/);
  assert.match(svg, />1<\/text>/);
  assert.match(svg, /data-display="numbered"/);
});

test("a layout option can preview another display without rewriting the score", () => {
  const score = scoreFor(undefined);
  const tab = layoutScore(score, { staffDisplay: "tab" });
  assert.equal(tab.staves[0].display, "tab");
  assert.equal(tab.staves[0].lines, 6);
  assert.equal(tab.events[0].tablature, true);
  const both = layoutScore(score, { staffDisplay: "both" });
  assert.equal(both.events[0].fretTexts?.[0].text, "1");
  assert.equal(both.events[0].noteheads[0].glyphName, "noteheadBlack");
});

test("an explicit standard display converts a TAB clef back to a pitched staff", () => {
  const score = scoreFor("standard", makeClef("TAB", 5), 6);
  const standard = layoutScore(score);
  assert.equal(standard.staves[0].lines, 5);
  assert.equal(standard.events[0].tablature, undefined);
  assert.ok(standard.symbols.some((symbol) => symbol.glyphName === "gClef"));
  assert.ok(!standard.symbols.some((symbol) => symbol.glyphName === "6stringTabClef"));
});

test("invalid display values are reported by validation", () => {
  const score = scoreFor("standard");
  const invalid = { ...score, parts: [{ ...score.parts[0], staves: [{ ...score.parts[0].staves[0], display: "bogus" }] }] };
  const diagnostics = validateScore(invalid).map((diagnostic) => diagnostic.code);
  assert.ok(diagnostics.includes("INVALID_STAFF_DISPLAY"));
});
