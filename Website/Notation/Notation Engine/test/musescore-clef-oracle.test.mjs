import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { readMusicFile, readMuseScore } from "../dist/index.js";
import { sourceMuseScoreStaffClefs } from "./source-oracle.mjs";

const root = fileURLToPath(new URL("./corpus/musescore", import.meta.url));
const files = [
  "bantock-under-the-moon.mscx",
  "beach-take-o-take.mscx",
  "beethoven-bitten.mscx",
  "beethoven-die-liebe-des-naechsten.mscx",
  "beethoven-vom-tode.mscx",
  "wolf-der-musikant.mscx",
  "wolf-der-soldat-ii.mscx",
  "wolf-verschwiegene-liebe.mscx",
];
const expectedClef = (text) => {
  if (text.startsWith("F")) return { sign: "F", line: 4 };
  if (text.startsWith("C")) return { sign: "C", line: 3 };
  return { sign: "G", line: 2 };
};

test("MuseScore instrument <clef staff> is read for the left-hand staff", () => {
  for (const name of files) {
    const bytes = new Uint8Array(readFileSync(`${root}/${name}`));
    const oracle = sourceMuseScoreStaffClefs(bytes, name);
    const read = readMusicFile(bytes, { filename: name });
    const staves = new Map(read.score.parts.flatMap((part) => part.staves).map((staff) => [staff.number, staff]));
    for (const [staffNumber, text] of oracle) {
      const staff = staves.get(staffNumber);
      assert.ok(staff !== undefined, `${name} staff ${staffNumber} is missing from the model`);
      assert.deepEqual(staff.measures[0].attributes?.clef, expectedClef(text), `${name} staff ${staffNumber} clef`);
    }
  }
});

test("wolf LH staves are bass clefs from the instrument declaration", () => {
  for (const name of ["wolf-der-musikant.mscx", "wolf-verschwiegene-liebe.mscx"]) {
    const bytes = new Uint8Array(readFileSync(`${root}/${name}`));
    const read = readMusicFile(bytes, { filename: name });
    const piano = read.score.parts.find((part) => part.name === "Piano");
    assert.ok(piano !== undefined);
    const lh = piano.staves.find((staff) => staff.number === 3);
    assert.ok(lh !== undefined, `${name} has no left-hand staff`);
    assert.deepEqual(lh.measures[0].attributes?.clef, { sign: "F", line: 4 }, `${name} LH clef`);
  }
});

test("a malformed instrument clef is diagnosed instead of silently ignored", () => {
  const mscx = `<museScore><Score><Part><Staff id="1"/><Instrument><clef staff="9">F</clef></Instrument></Part></Score></museScore>`;
  const result = readMuseScore(mscx);
  assert.ok(result.diagnostics.some((diagnostic) => diagnostic.code === "MUSESCORE_UNSUPPORTED_INSTRUMENT_CLEF"));
  const unsupported = readMuseScore(`<museScore><Score><Part><Staff id="1"/><Instrument><clef staff="1">Q</clef></Instrument></Part></Score></museScore>`);
  assert.ok(unsupported.diagnostics.some((diagnostic) => diagnostic.code === "MUSESCORE_UNSUPPORTED_INSTRUMENT_CLEF"));
});
