import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  detectMusicFormat,
  readAbc,
  readMei,
  readMuseScoreArchive,
  readMuseScoreText,
  readMusicFile,
  validateScore,
} from "../dist/index.js";
import { makeZip } from "./helpers/zip.mjs";

const mscx = readFileSync(new URL("./fixtures/phase8/shared.mscx", import.meta.url), "utf8");
const abc = readFileSync(new URL("./fixtures/phase8/shared.abc", import.meta.url), "utf8");
const mei = readFileSync(new URL("./fixtures/phase8/shared.mei", import.meta.url), "utf8");
const codes = (result) => result.diagnostics.map((entry) => entry.code);

function mscz(entries = []) {
  return makeZip([
    { name: "style.mss", data: "<style/>", method: 0 },
    ...entries,
    { name: "shared.mscx", data: mscx, method: 8 },
  ]);
}

test("MuseScore .mscx reads into the canonical score", () => {
  const result = readMusicFile(mscx);
  assert.equal(result.format, "musescore");
  assert.equal(result.container, "xml");
  assert.equal(result.fidelity, "semantic");
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.losses, []);
  assert.ok(result.score);
  assert.equal(result.score.title, "Phase 8 shared");
  assert.deepEqual(validateScore(result.score), []);
  const measures = result.score.parts[0].staves[0].measures;
  assert.equal(measures.length, 2);
  assert.equal(measures[0].voices[0].events[0].pitch.step, "C");
  assert.equal(measures[1].voices[0].events[0].kind, "chord");
  assert.equal(measures[1].voices[0].events[0].tones.length, 2);
  assert.deepEqual(measures[0].attributes, {
    clef: { sign: "G", line: 2 },
    key: { fifths: 0 },
    time: { beats: 4, beatUnit: 4 },
    tempo: { beatsPerMinute: 120, beatUnit: 4 },
  });
});

test("ABC reads into the canonical score", () => {
  const result = readMusicFile(abc);
  assert.equal(result.format, "abc");
  assert.equal(result.container, "text");
  assert.equal(result.fidelity, "semantic");
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.losses, []);
  assert.ok(result.score);
  assert.equal(result.score.title, "Phase 8 shared");
  assert.deepEqual(validateScore(result.score), []);
  assert.equal(result.score.parts[0].staves[0].measures[1].voices[0].events[0].kind, "chord");
});

test("MEI reads into the canonical score", () => {
  const result = readMusicFile(mei);
  assert.equal(result.format, "mei");
  assert.equal(result.container, "xml");
  assert.equal(result.fidelity, "semantic");
  assert.deepEqual(result.diagnostics, []);
  assert.deepEqual(result.losses, []);
  assert.ok(result.score);
  assert.equal(result.score.title, "Phase 8 shared");
  assert.deepEqual(validateScore(result.score), []);
  assert.equal(result.score.parts[0].staves[0].measures[1].voices[0].events[1].pitch.step, "G");
});

test("equivalent content gives the same score for the shared fields", () => {
  const musescore = readMusicFile(mscx).score;
  const abcScore = readMusicFile(abc).score;
  const meiScore = readMusicFile(mei).score;
  assert.deepEqual(musescore, abcScore);
  assert.deepEqual(musescore, meiScore);
});

test("a .mscz archive gives the same score and diagnostics as its .mscx", () => {
  const plain = readMusicFile(mscx);
  const archive = readMusicFile(mscz());
  assert.equal(archive.format, "musescore");
  assert.equal(archive.container, "zip");
  assert.deepEqual(archive.score, plain.score);
  assert.deepEqual(archive.diagnostics, plain.diagnostics);
  assert.deepEqual(archive.losses, plain.losses);
  const reordered = readMusicFile(mscz([{ name: "extra/readme.txt", data: "ignored", method: 0 }]));
  assert.deepEqual(reordered.score, plain.score);
  assert.deepEqual(reordered.diagnostics, plain.diagnostics);
});

test("content detection does not trust the filename extension", () => {
  assert.equal(readMusicFile(mscx, { filename: "score.abc" }).format, "musescore");
  assert.equal(readMusicFile(abc, { filename: "score.mscx" }).format, "abc");
  assert.equal(readMusicFile(mei, { filename: "score.mid" }).format, "mei");
  assert.equal(detectMusicFormat(mscx).format, "musescore");
  assert.equal(detectMusicFormat(abc).format, "abc");
  assert.equal(detectMusicFormat(mei).format, "mei");
});

test("each reader keeps its own parser and reports unsupported content as a loss", () => {
  const multiStaff = mscx.replace("</Part>", '<Staff id="2"></Staff></Part>');
  const musescoreLoss = readMusicFile(multiStaff);
  assert.equal(musescoreLoss.format, "musescore");
  assert.ok(musescoreLoss.losses.some((entry) => entry.code === "MUSESCORE_UNSUPPORTED_MULTI_STAFF"));

  const abcVoice = abc.replace("K:C", "K:C\nV:2\nC D E F");
  const abcLoss = readMusicFile(abcVoice);
  assert.equal(abcLoss.format, "abc");
  assert.ok(abcLoss.losses.some((entry) => entry.code === "ABC_UNSUPPORTED_VOICE"));

  const meiBeam = mei.replace("<note pname=\"c\" oct=\"4\" dur=\"4\"/>", '<beam><note pname="c" oct="4" dur="4"/></beam>');
  const meiLoss = readMusicFile(meiBeam);
  assert.equal(meiLoss.format, "mei");
  assert.ok(meiLoss.losses.some((entry) => entry.code === "MEI_UNSUPPORTED_GROUP"));
});

test("safe intake limits and malformed input are bounded", () => {
  assert.ok(codes(readMusicFile(mscx, { maxInputBytes: 10 })).includes("INPUT_TOO_LARGE"));
  assert.ok(codes(readMusicFile(mscx, { maxXmlDepth: 2 })).includes("XML_TOO_DEEP"));
  assert.ok(codes(readMusicFile(mei, { maxXmlNodes: 3 })).includes("XML_TOO_MANY_NODES"));
  assert.ok(codes(readMusicFile(abc, { maxAbcLines: 2 })).includes("ABC_TOO_MANY_LINES"));
  assert.ok(codes(readMusicFile(abc, { maxAbcLineLength: 3 })).includes("ABC_LINE_TOO_LONG"));
  assert.ok(codes(readMusicFile(mscx, { maxMeasures: 1 })).includes("READER_LIMIT_EXCEEDED"));
  assert.ok(codes(readMusicFile("<museScore><Score>")).includes("MALFORMED_XML"));
  assert.ok(codes(readMusicFile("<other/>")).includes("UNSUPPORTED_FORMAT"));
});

test("direct reader entry points and archive extraction are available", () => {
  assert.equal(readMuseScoreText(mscx).format, "musescore");
  assert.equal(readAbc(abc).format, "abc");
  assert.equal(readMei(mei).format, "mei");
  const archive = readMuseScoreArchive(mscz());
  assert.equal(archive.format, "musescore");
  assert.equal(archive.container, "zip");
  assert.ok(archive.score);
});

test("new readers do not call the MusicXML reader", () => {
  for (const name of ["musescore.ts", "abc.ts", "mei.ts"]) {
    const source = readFileSync(new URL(`../src/read/${name}`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /musicxml/);
  }
});
