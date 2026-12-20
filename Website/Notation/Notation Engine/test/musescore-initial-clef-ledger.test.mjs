import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { layoutScore, readMusicFile } from "../dist/index.js";
import { sourceMuseScoreStaffClefs } from "./source-oracle.mjs";

const root = fileURLToPath(new URL("./corpus/musescore", import.meta.url));
const expectedClef = (text) => {
  if (text.startsWith("F")) return { sign: "F", line: 4 };
  if (text.startsWith("C")) return { sign: "C", line: 3 };
  return { sign: "G", line: 2 };
};

test("MuseScore initial clef comes from the instrument staff clef, not the staff number", () => {
  for (const name of ["wolf-der-musikant.mscx", "wolf-verschwiegene-liebe.mscx", "bantock-under-the-moon.mscx"]) {
    const bytes = new Uint8Array(readFileSync(`${root}/${name}`));
    const oracle = sourceMuseScoreStaffClefs(bytes, name);
    const read = readMusicFile(bytes, { filename: name });
    const staves = new Map(read.score.parts.flatMap((part) => part.staves).map((staff) => [staff.number, staff]));
    for (const [staffNumber, text] of oracle) {
      assert.deepEqual(staves.get(staffNumber)?.measures[0].attributes?.clef, expectedClef(text), `${name} staff ${staffNumber}`);
    }
  }
});

test("wolf LH stays bass-clef and the high first system is diagnosed", () => {
  const name = "wolf-der-musikant.mscx";
  const bytes = new Uint8Array(readFileSync(`${root}/${name}`));
  const read = readMusicFile(bytes, { filename: name });
  const piano = read.score.parts.find((part) => part.name === "Piano");
  const lh = piano?.staves.find((staff) => staff.number === 3);
  assert.deepEqual(lh?.measures[0].attributes?.clef, { sign: "F", line: 4 });
  const layout = layoutScore(read.score);
  const diagnostic = layout.diagnostics.find((candidate) => candidate.code === "EXCESSIVE_LEDGER_LINES" && candidate.message.includes("mscx-part-2:3"));
  assert.ok(diagnostic, "the high bass-clef staff must be diagnosed");
});
