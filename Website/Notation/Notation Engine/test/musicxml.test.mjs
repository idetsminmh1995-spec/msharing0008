import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { parseMusicXml, serializeScore } from "../dist/index.js";

const fixturePath = new URL("./fixtures/phase-1-subset.musicxml", import.meta.url);
const multistaffFixturePath = new URL("./fixtures/phase-1-multistaff.musicxml", import.meta.url);

function codes(result) {
  return result.diagnostics.map((diagnostic) => diagnostic.code);
}

test("parses the owned MusicXML subset deterministically", async () => {
  const source = await readFile(fixturePath, "utf8");
  const first = parseMusicXml(source);
  const second = parseMusicXml(source);
  assert.deepEqual(first, second);
  assert.equal(first.document?.title, "Subset Fixture");
  assert.equal(first.document?.parts[0]?.name, "Demo Part");
  assert.equal(first.document?.parts[0]?.staves[0]?.measures[0]?.tempo?.beatsPerMinute, 96);
  assert.deepEqual(first.document?.parts[0]?.staves[0]?.measures[0]?.directions?.map(({ kind, value }) => ({ kind, value })), [
    { kind: "tempo", value: "96" },
    { kind: "dynamic", value: "mf" },
    { kind: "text", value: "dolce" },
  ]);
  const events = first.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events ?? [];
  assert.equal(events.length, 3);
  assert.equal(events[0]?.kind, "chord");
  assert.equal(events[0]?.pitches.length, 2);
  assert.equal(events[0]?.duration.numerator, 1);
  assert.equal(events[0]?.duration.denominator, 4);
  assert.equal(events[0]?.onset, 0);
  assert.equal(events[1]?.kind, "rest");
  assert.equal(events[1]?.onset, 0.25);
  assert.deepEqual(events[1]?.onsetPosition, { numerator: 1, denominator: 4 });
  assert.equal(events[2]?.kind, "note");
  assert.equal(events[2]?.onset, 0.5);
  assert.deepEqual(events[2]?.onsetPosition, { numerator: 1, denominator: 2 });
  assert.equal(events[2]?.pitch.alter, -1);
  assert.equal(events[2]?.tieStop, true);
  assert.deepEqual(events[0]?.articulations, ["staccato"]);
  assert.deepEqual(events[0]?.lyrics, ["Do"]);
  assert.deepEqual(codes(first), []);
  assert.equal(serializeScore(first.document), serializeScore(second.document));
});

test("uses deterministic defaults when optional attributes are absent", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  assert.equal(result.document?.parts[0]?.staves[0]?.measures[0]?.meter.beats, 4);
  assert.equal(result.document?.parts[0]?.staves[0]?.measures[0]?.clef.sign, "G");
  assert.deepEqual(codes(result), []);
});

test("preserves exact rational positions for non-binary MusicXML divisions", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><attributes><divisions>3</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note><note><rest/><duration>2</duration></note></measure></part></score-partwise>`);
  assert.deepEqual(result.diagnostics, []);
  const events = result.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events ?? [];
  assert.deepEqual(events.map((event) => event.onsetPosition), [
    { numerator: 0, denominator: 1 },
    { numerator: 1, denominator: 12 },
  ]);
  assert.deepEqual(events.map((event) => event.onset), [0, 1 / 12]);
});

test("applies a tuplet ratio to effective cursor timing", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><attributes><divisions>4</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><notations><tuplet type="start"><tuplet-actual><tuplet-number>3</tuplet-number></tuplet-actual><tuplet-normal><tuplet-number>2</tuplet-number></tuplet-normal></tuplet></notations></note><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  assert.deepEqual(result.diagnostics, []);
  const events = result.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events ?? [];
  assert.deepEqual(events[0]?.tuplet, { actual: 3, normal: 2 });
  assert.deepEqual(events.map((event) => event.onsetPosition), [
    { numerator: 0, denominator: 1 },
    { numerator: 1, denominator: 24 },
  ]);
});

test("recovers from malformed tuplet metadata with a stable diagnostic", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration><notations><tuplet type="start"><tuplet-actual><tuplet-number>0</tuplet-number></tuplet-actual></tuplet></notations></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  assert.ok(codes(result).includes("INVALID_TUPLET_RATIO"));
  assert.equal(result.document.parts[0].staves[0].measures[0].voices[0].events[0]?.tuplet, undefined);
});

test("bounds malformed backup and forward cursor shifts without dropping notes", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><attributes><divisions>4</divisions></attributes><backup><duration>1</duration></backup><note><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note><forward><duration>20</duration></forward><note><pitch><step>E</step><octave>4</octave></pitch><duration>1</duration></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  assert.ok(codes(result).includes("NEGATIVE_TIME_CURSOR"));
  assert.ok(codes(result).includes("TIME_CURSOR_EXCEEDS_MEASURE"));
  const events = result.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events.length, 2);
  assert.deepEqual(events.map((event) => event.onsetPosition), [
    { numerator: 0, denominator: 1 },
    { numerator: 1, denominator: 1 },
  ]);
});

test("reports invalid time-shift duration without throwing", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><forward><duration>0</duration></forward><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  assert.ok(result.document);
  assert.ok(codes(result).includes("INVALID_TIME_SHIFT"));
  assert.equal(result.document.parts[0].staves[0].measures[0].voices[0].events.length, 1);
});

test("constructs multiple staves and recovers backup/forward timing", async () => {
  const source = await readFile(multistaffFixturePath, "utf8");
  const result = parseMusicXml(source);
  assert.deepEqual(codes(result), ["TIME_CURSOR_EXCEEDS_MEASURE"]);
  assert.equal(result.document?.parts[0]?.staves.length, 2);
  assert.equal(result.document?.parts[0]?.staves[0]?.measures[0]?.voices.length, 2);
  assert.equal(result.document?.parts[0]?.staves[0]?.measures[0]?.voices[0]?.events.length, 1);
  assert.equal(result.document?.parts[0]?.staves[0]?.measures[0]?.voices[1]?.events.length, 2);
  assert.equal(result.document?.parts[0]?.staves[1]?.measures[0]?.voices[0]?.events.length, 1);
});

test("reports invalid roots and malformed XML with stable source locations", () => {
  const unsupported = parseMusicXml("\n<score-timewise></score-timewise>");
  assert.equal(unsupported.document, null);
  assert.equal(unsupported.diagnostics[0]?.code, "UNSUPPORTED_MUSICXML_ROOT");
  assert.deepEqual(unsupported.diagnostics[0] && { line: unsupported.diagnostics[0].line, column: unsupported.diagnostics[0].column }, { line: 2, column: 1 });

  const malformed = parseMusicXml("<score-partwise>\n  <part>\n</score-partwise>");
  assert.equal(malformed.document, null);
  assert.equal(malformed.diagnostics[0]?.code, "MALFORMED_XML");
  assert.equal(malformed.diagnostics[0]?.line, 3);
});

test("recovers with diagnostics for invalid values and unsupported constructs", () => {
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure number="x"><attributes><divisions>0</divisions></attributes><note><pitch><step>H</step><octave>x</octave></pitch><duration>0</duration></note><note><grace/><pitch><step>C</step><octave>4</octave></pitch><duration>1</duration></note><barline/></measure></part></score-partwise>`);
  assert.ok(result.document);
  assert.ok(codes(result).includes("INVALID_DIVISIONS"));
  assert.ok(codes(result).includes("INVALID_NOTE_DURATION"));
  assert.ok(codes(result).includes("UNSUPPORTED_GRACE_NOTE"));
  assert.ok(codes(result).includes("UNSUPPORTED_MEASURE_ELEMENT"));
  assert.ok(codes(result).includes("INVALID_MEASURE_NUMBER"));
  const events = result.document.parts[0].staves[0].measures[0].voices[0].events;
  assert.equal(events.length, 1);
});

test("does not require DOM globals", () => {
  assert.equal(typeof globalThis.DOMParser, "undefined");
  const result = parseMusicXml(`<score-partwise><part id="P1"><measure><note><rest/><duration>1</duration></note></measure></part></score-partwise>`);
  assert.ok(result.document);
});
