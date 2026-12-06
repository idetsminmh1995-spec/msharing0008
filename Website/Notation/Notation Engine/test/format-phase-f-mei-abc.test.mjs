import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  detectMusicFormat,
  engraveScore,
  importMusic,
  listFormatCapabilities,
  parseAbc,
  parseMei,
  renderScoreSvg,
  validateScore,
} from "../dist/index.js";

const fixtures = new URL("./fixtures/", import.meta.url);
const meiSource = await readFile(new URL("format-phase-f-mei.mei", fixtures), "utf8");
const abcSource = await readFile(new URL("format-phase-f-abc.abc", fixtures), "utf8");
const codes = (result) => result.diagnostics.map(({ code }) => code);
const errors = (result) => result.diagnostics.filter(({ severity }) => severity === "error");

test("MEI and ABC are detected by content even with a misleading suffix", () => {
  assert.equal(detectMusicFormat(meiSource, { fileName: "score.abc" }).formatId, "mei");
  assert.ok(codes(detectMusicFormat(meiSource, { fileName: "score.abc" })).includes("FORMAT_HINT_MISMATCH"));
  assert.equal(detectMusicFormat(abcSource, { fileName: "score.mei" }).formatId, "abc");
  assert.ok(codes(detectMusicFormat(abcSource, { fileName: "score.mei" })).includes("FORMAT_HINT_MISMATCH"));
});

test("bounded MEI import maps scoreDef, measures, layers, notes, chords, beams, ties, articulations, lyrics, dynamics, and tempo", () => {
  const imported = importMusic(meiSource, { fileName: "fixture.mei" });
  assert.equal(imported.formatId, "mei");
  assert.equal(imported.adapterVersion, "1");
  assert.equal(imported.fidelityClass, "bounded-semantic");
  assert.ok(imported.document);
  assert.equal(imported.document.title, "Bounded MEI Fixture");
  assert.equal(imported.document.parts[0]?.name, "Violin");
  const measures = imported.document.parts[0]?.staves[0]?.measures ?? [];
  assert.equal(measures.length, 2);
  assert.deepEqual(measures[0]?.meter, { beats: 4, beatUnit: 4 });
  assert.deepEqual(measures[0]?.clef, { sign: "G", line: 2 });
  assert.deepEqual(measures[0]?.keySignature, { fifths: 1, mode: "major" });
  assert.deepEqual(measures[0]?.tempo, { beatsPerMinute: 96, beatUnit: 4 });
  const events = measures[0]?.voices[0]?.events ?? [];
  assert.deepEqual(events.map(({ kind }) => kind), ["note", "note", "note", "chord", "rest"]);
  assert.deepEqual(events.slice(0, 3).map(({ duration, onsetPosition }) => ({ duration, onsetPosition })), [
    { duration: { numerator: 1, denominator: 8 }, onsetPosition: { numerator: 0, denominator: 1 } },
    { duration: { numerator: 1, denominator: 8 }, onsetPosition: { numerator: 1, denominator: 8 } },
    { duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 1, denominator: 4 } },
  ]);
  assert.deepEqual(events[0]?.beamMarkers, [{ number: 1, value: "begin" }]);
  assert.deepEqual(events[1]?.beamMarkers, [{ number: 1, value: "end" }]);
  assert.equal(events[2]?.kind === "note" ? events[2].tieStart : undefined, true);
  assert.deepEqual(events[2]?.kind === "note" ? events[2].articulations : undefined, ["staccato"]);
  assert.deepEqual(events[2]?.kind === "note" ? events[2].lyricSyllables : undefined, [{ verse: "1", text: "Hel", syllabic: "single" }]);
  assert.deepEqual(events[3]?.kind === "chord" ? events[3].pitches : undefined, [
    { step: "D", alter: 0, octave: 5 },
    { step: "F", alter: 1, octave: 5 },
  ]);
  assert.equal(measures[1]?.voices[0]?.events[0]?.kind === "note" ? measures[1].voices[0].events[0].tieStop : undefined, true);
  assert.deepEqual(measures[1]?.directions, [{ id: "part-1-staff-1-measure-2-direction-1", kind: "dynamic", value: "mf", placement: "below" }]);
  assert.deepEqual(errors(imported), []);
  assert.deepEqual(validateScore(imported.document).filter(({ severity }) => severity === "error"), []);
});

test("bounded ABC import maps headers, notes, rests, chords, repeats, tempo, and lyrics", () => {
  const imported = importMusic(abcSource, { fileName: "fixture.abc" });
  assert.equal(imported.formatId, "abc");
  assert.equal(imported.adapterVersion, "1");
  assert.equal(imported.fidelityClass, "bounded-semantic");
  assert.ok(imported.document);
  assert.equal(imported.document.title, "Bounded ABC Fixture");
  const measures = imported.document.parts[0]?.staves[0]?.measures ?? [];
  assert.equal(measures.length, 4);
  assert.deepEqual(measures[0]?.tempo, { beatsPerMinute: 120, beatUnit: 4 });
  assert.deepEqual(measures[0]?.barlines, [{ location: "left", repeat: { direction: "forward" } }]);
  assert.deepEqual(measures[3]?.barlines, [{ location: "right", repeat: { direction: "backward" } }]);
  const first = measures[0]?.voices[0]?.events ?? [];
  assert.deepEqual(first.map(({ kind }) => kind), ["note", "note", "note"]);
  assert.deepEqual(first.map(({ duration, onsetPosition }) => ({ duration, onsetPosition })), [
    { duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 0, denominator: 1 } },
    { duration: { numerator: 1, denominator: 4 }, onsetPosition: { numerator: 1, denominator: 4 } },
    { duration: { numerator: 1, denominator: 2 }, onsetPosition: { numerator: 1, denominator: 2 } },
  ]);
  const third = measures[2]?.voices[0]?.events ?? [];
  assert.deepEqual(third.map(({ kind }) => kind), ["chord", "rest", "note", "note"]);
  assert.deepEqual(third[0]?.kind === "chord" ? third[0].pitches.map(({ step, octave }) => ({ step, octave })) : undefined, [
    { step: "C", octave: 4 },
    { step: "E", octave: 4 },
    { step: "G", octave: 4 },
  ]);
  assert.deepEqual(third[1]?.duration, { numerator: 1, denominator: 4 });
  assert.deepEqual(first[0]?.kind === "note" ? first[0].lyricSyllables : undefined, [{ verse: "1", text: "Hel", syllabic: "begin" }]);
  assert.deepEqual(first[1]?.kind === "note" ? first[1].lyricSyllables : undefined, [{ verse: "1", text: "lo", syllabic: "single" }]);
  assert.deepEqual(errors(imported), []);
  assert.deepEqual(validateScore(imported.document).filter(({ severity }) => severity === "error"), []);
});

test("MEI and ABC imports render without missing glyphs", () => {
  for (const [source, name] of [[meiSource, "score.mei"], [abcSource, "score.abc"]]) {
    const imported = importMusic(source, { fileName: name });
    assert.ok(imported.document);
    const rendered = renderScoreSvg(engraveScore(imported.document).geometry, { document: imported.document });
    assert.deepEqual(rendered.diagnostics.filter(({ code }) => code === "SVG_MISSING_GLYPH"), []);
    assert.match(rendered.svg, /data-glyph-id="/);
  }
});

test("direct MEI and ABC parsers return the same documents as the format API", () => {
  const mei = parseMei(meiSource);
  const abc = parseAbc(abcSource);
  assert.ok(mei.document);
  assert.ok(abc.document);
  assert.deepEqual(mei.document, importMusic(meiSource, { fileName: "score.mei" }).document);
  assert.deepEqual(abc.document, importMusic(abcSource, { fileName: "score.abc" }).document);
});

test("MEI and ABC adapters diagnose malformed or unsupported input", () => {
  const missingScore = importMusic('<mei xmlns="http://www.music-encoding.org/ns/mei"><music/></mei>', { fileName: "empty.mei" });
  assert.equal(missingScore.document, null);
  assert.ok(codes(missingScore).includes("MISSING_MEI_SCORE"));

  const badPitch = parseMei('<mei><music><body><mdiv><score><section><measure n="1"><staff n="1"><layer n="1"><note pname="h" oct="4" dur="4"/></layer></staff></measure></section></score></mdiv></body></music></mei>');
  assert.equal(badPitch.document, null);
  assert.ok(badPitch.diagnostics.map(({ code }) => code).includes("INVALID_MEI_PITCH"));

  const badDuration = parseMei('<mei><music><body><mdiv><score><section><measure n="1"><staff n="1"><layer n="1"><note pname="c" oct="4" dur="tricky"/></layer></staff></measure></section></score></mdiv></body></music></mei>');
  assert.equal(badDuration.document, null);
  assert.ok(badDuration.diagnostics.map(({ code }) => code).includes("UNSUPPORTED_MEI_DURATION"));

  const missingKey = parseAbc("X:1\nT:No key\nM:4/4\nL:1/4\nC D E F|");
  assert.equal(missingKey.document, null);
  assert.ok(missingKey.diagnostics.map(({ code }) => code).includes("MISSING_ABC_KEY"));

  const badToken = parseAbc("X:1\nT:Bad\nM:4/4\nL:1/4\nK:C\nC D @ E|");
  assert.ok(badToken.diagnostics.map(({ code }) => code).includes("UNSUPPORTED_ABC_TOKEN"));

  const multipleVoices = parseAbc("X:1\nT:Two\nM:4/4\nL:1/4\nK:C\nV:1\nC D E F|\nV:2\nG A B c|");
  assert.ok(multipleVoices.diagnostics.map(({ code }) => code).includes("UNSUPPORTED_ABC_VOICE"));
});

test("MEI and ABC are promoted in the format registry", () => {
  const capabilities = listFormatCapabilities();
  for (const id of ["mei", "abc"]) {
    const capability = capabilities.find(({ formatId }) => formatId === id);
    assert.equal(capability?.status, "supported-subset");
    assert.equal(capability?.import, true);
    assert.equal(capability?.export, false);
    assert.equal(capability?.adapterVersion, "1");
    assert.deepEqual(capability?.fixturePaths, [`test/fixtures/format-phase-f-${id}.${id}`]);
  }
});
