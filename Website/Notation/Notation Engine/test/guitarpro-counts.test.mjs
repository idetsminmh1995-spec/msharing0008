import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { buildPlaybackTimeline, readMusicFile } from "../dist/index.js";
import { engineFacts, sourceGuitarPro } from "./source-oracle.mjs";

const root = fileURLToPath(new URL("./corpus/guitarpro", import.meta.url));

for (const name of readdirSync(root).sort()) {
  test(`Guitar Pro source and model counts agree for ${name}`, () => {
    const bytes = new Uint8Array(readFileSync(`${root}/${name}`));
    const source = sourceGuitarPro(bytes);
    const read = readMusicFile(bytes, { filename: name });
    assert.ok(read.score, `${name} produced no score: ${JSON.stringify(read.diagnostics.slice(0, 2))}`);
    const model = engineFacts(read.score);
    const events = read.score.parts.flatMap((part) => part.staves).flatMap((staff) => staff.measures)
      .flatMap((measure) => measure.voices).flatMap((voice) => voice.events);
    const modelTones = events.reduce((count, event) => count + (event.kind === "chord" ? event.tones.length : event.kind === "note" ? 1 : 0), 0);
    assert.equal(model.measureCount, source.measureCount, `${name} measure count`);
    assert.equal(model.pitches.length, source.pitches.length, `${name} pitched-note count`);
    assert.equal(model.percussionPitches?.length ?? 0, source.percussionPitches?.length ?? 0, `${name} percussion-note count`);
    assert.ok(modelTones > 0, `${name} has no notes`);
    const playback = buildPlaybackTimeline(read.score);
    assert.ok(playback.notes.length > 0, `${name} has no playback notes`);
    assert.ok(playback.notes.length <= modelTones, `${name} playback invented notes`);
  });
}
