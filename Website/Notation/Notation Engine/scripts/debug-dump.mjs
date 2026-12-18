import { readFileSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import { buildPlaybackTimeline, createGlyphLibrary, readMusicFile, renderScore } from "../dist/index.js";

const args = process.argv.slice(2);
const outIndex = args.indexOf("--out");
const out = outIndex === -1 ? undefined : args[outIndex + 1];
const input = args.find((value, index) => value !== "--out" && (outIndex === -1 || index !== outIndex + 1));
if (input === undefined) {
  console.error("usage: npm run debug:dump -- <file> [--out <file>]");
  process.exit(2);
}

const path = resolve(input);
const bytes = new Uint8Array(readFileSync(path));
const glyphs = createGlyphLibrary(readFileSync(new URL("../third_party/bravura/Bravura.otf", import.meta.url)));
const read = readMusicFile(bytes, { filename: basename(path) });
if (read.score === undefined) {
  console.error(JSON.stringify(read.diagnostics, null, 2));
  process.exit(1);
}
const rendered = renderScore(read.score, { glyphs, title: read.score.title });
const payload = {
  file: path,
  format: read.format,
  title: read.score.title,
  diagnostics: read.diagnostics,
  sourceMap: rendered.sourceMap,
  timeline: {},
};
const timeline = buildPlaybackTimeline(read.score);
payload.timeline = {
  durationTicks: timeline.durationTicks,
  notes: timeline.notes.map((note) => ({
    sourceId: note.sourceId, partId: note.partId, staffNumber: note.staffNumber, voiceNumber: note.voiceNumber,
    measureIndex: note.measureIndex, startTick: note.startTick, durationTicks: note.durationTicks,
    midiNote: note.midiNote, percussion: note.percussion, pitch: note.pitch, soundingPitch: note.soundingPitch,
  })),
  diagnostics: timeline.diagnostics,
};
const text = `${JSON.stringify(payload, null, 2)}\n`;
if (out === undefined) process.stdout.write(text);
else writeFileSync(resolve(out), text);
