import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { buildPlaybackTimeline, readMusicFile } from "../dist/index.js";

const expected = JSON.parse(readFileSync(new URL("./corpus/expected.json", import.meta.url), "utf8"));
const root = fileURLToPath(new URL("./corpus/guitarpro", import.meta.url));

test("Guitar Pro's reserved second voice is not engraved when it holds only rests", () => {
  const bytes = new Uint8Array(readFileSync(`${root}/tuplets.gp5`));
  const read = readMusicFile(bytes, { filename: "tuplets.gp5" });
  assert.ok(read.score);
  const measures = read.score.parts.flatMap((part) => part.staves).flatMap((staff) => staff.measures);
  assert.ok(measures.length > 0);
  for (const measure of measures) {
    assert.equal(measure.voices.length, 1, `measure ${measure.number} keeps only its sounding voice`);
    assert.equal(measure.voices[0].events.some((event) => event.kind === "rest"), false, `measure ${measure.number} has no placeholder rest`);
  }
});

for (const name of readdirSync(root).sort()) {
  test(`Guitar Pro stored counts agree for ${name}`, () => {
    const bytes = new Uint8Array(readFileSync(`${root}/${name}`));
    const read = readMusicFile(bytes, { filename: name });
    assert.ok(read.score, `${name} produced no score: ${JSON.stringify(read.diagnostics.slice(0, 2))}`);
    const entry = expected.files[`guitarpro/${name}`];
    assert.ok(entry, `${name} has no stored expectation`);
    const measures = read.score.parts.flatMap((part) => part.staves).reduce((total, staff) => total + staff.measures.length, 0);
    assert.equal(measures, entry.measures, `${name} measure count`);
    const events = read.score.parts.flatMap((part) => part.staves).flatMap((staff) => staff.measures)
      .flatMap((measure) => measure.voices).flatMap((voice) => voice.events);
    const modelTones = events.reduce((count, event) => count + (event.kind === "chord" ? event.tones.length : event.kind === "note" ? 1 : 0), 0);
    assert.ok(modelTones > 0, `${name} has no notes`);
    const playback = buildPlaybackTimeline(read.score);
    assert.deepEqual(playback.tracks.map((track) => ({ partId: track.partId, staffNumber: track.staffNumber, attacks: track.notes.length })), entry.attacksByTrack, `${name} attacks`);
    assert.ok(playback.notes.length <= modelTones, `${name} playback invented notes`);
  });
}
