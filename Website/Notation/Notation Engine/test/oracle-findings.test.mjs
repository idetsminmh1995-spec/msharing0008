import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { strFromU8, unzipSync } from "fflate";
import { buildPlaybackTimeline, child, children, descendants, parseXml, readMusicFile, textOf } from "../dist/index.js";

const path = fileURLToPath(new URL("./corpus/musicxml/wolf-das-staendchen.mxl", import.meta.url));
const bytes = new Uint8Array(readFileSync(path));
const scoreXml = strFromU8(unzipSync(bytes)["score.xml"]);
const root = parseXml(scoreXml).root;
const piano = children(root, "part").find((part) => part.name === "part" && part.attributes.id === "P2");

function walk(element) {
  const found = [];
  for (const node of element.children) {
    if (typeof node === "string") continue;
    found.push(node, ...walk(node));
  }
  return found;
}

test("wolf-das-staendchen has no grace or cue notes, so neither can explain the count", () => {
  assert.equal(descendants(piano, "grace").length, 0);
  assert.equal(descendants(piano, "cue").length, 0);
});

test("the repeated G4 is offset by a written forward, not an attack at the barline", () => {
  const measure = children(piano, "measure")[0];
  assert.equal(children(measure, "forward").map(textOf).join(","), "6");
  const read = readMusicFile(bytes, { filename: "wolf-das-staendchen.mxl" });
  const timeline = buildPlaybackTimeline(read.score);
  const track = timeline.tracks.find((candidate) => candidate.partId === "P2" && candidate.staffNumber === 1);
  const g4 = track.notes.filter((note) => note.midiNote === 67 && (note.startTick === 480 || note.startTick === 3360)).map((note) => note.startTick);
  assert.deepEqual(g4, [480, 3360]);
});

test("tie continuations are not new attacks; the orphan tie stop is diagnosed", () => {
  const read = readMusicFile(bytes, { filename: "wolf-das-staendchen.mxl" });
  const timeline = buildPlaybackTimeline(read.score);
  const pianoNotes = timeline.notes.filter((note) => note.partId === "P2");
  assert.equal(pianoNotes.length, 740);
  assert.equal(pianoNotes.filter((note) => note.startTick === 187200 && note.midiNote === 57).length, 0);
  assert.equal(pianoNotes.filter((note) => note.startTick === 190080 && (note.midiNote === 57 || note.midiNote === 66)).length, 0);
  const continued = pianoNotes.find((note) => note.startTick === 184320 && note.midiNote === 57);
  assert.equal(continued?.durationTicks, 8640);
  assert.ok(continued?.tieGroup);
  assert.ok(timeline.diagnostics.some((diagnostic) => diagnostic.code === "UNMATCHED_TIE_STOP" && diagnostic.message.includes("P2-s2-m66-v5-e2")));
});

test("the source's 739 non-tie-stop attacks become 740 engine attacks through the orphan stop", () => {
  const notes = descendants(piano, "note").filter((note) => child(note, "pitch") !== undefined);
  const attacks = notes.filter((note) => !children(note, "tie").some((tie) => tie.attributes.type === "stop"));
  assert.equal(attacks.length, 739);
});
