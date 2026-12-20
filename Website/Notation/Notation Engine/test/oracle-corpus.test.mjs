import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { readMusicFile } from "../dist/index.js";

const expected = JSON.parse(readFileSync(new URL("./corpus/expected.json", import.meta.url), "utf8"));
const corpusRoot = fileURLToPath(new URL("./corpus/", import.meta.url));

function counts(score) {
  const attacks = [], tieOrigins = [], tuplets = [];
  for (const part of score.parts) {
    let a = 0, o = 0, t = 0;
    for (const staff of part.staves) for (const measure of staff.measures) for (const voice of measure.voices) for (const event of voice.events) {
      if (event.writtenDuration?.tuplet) t++;
      const tones = event.kind === "note" ? [event] : event.kind === "chord" ? event.tones : [];
      for (const tone of tones) {
        if (tone.tie?.stop !== true) a++;
        if (tone.tie?.start === true) o++;
      }
    }
    attacks.push(a); tieOrigins.push(o); tuplets.push(t);
  }
  return { attacks, tieOrigins, tuplets };
}

test("every alphaTab-verifiable corpus file keeps its stored oracle counts", () => {
  for (const [key, entry] of Object.entries(expected.files)) {
    if (entry.oracle === undefined) continue;
    const name = key.split("/").pop();
    const read = readMusicFile(new Uint8Array(readFileSync(`${corpusRoot}${key}`)), { filename: name });
    assert.deepEqual(counts(read.score), entry.oracle, key);
  }
});
