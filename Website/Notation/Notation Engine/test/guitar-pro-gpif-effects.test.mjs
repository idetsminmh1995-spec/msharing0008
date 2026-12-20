import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { zipSync, strToU8 } from "fflate";
import { readGuitarProPackage, readMusicFile } from "../dist/index.js";

function gpifNote(string, fret, inner = "") {
  return `<Note><String>${string}</String><Fret>${fret}</Fret><Velocity>96</Velocity>${inner}</Note>`;
}

function readGpif(notes) {
  return readGpifBeats([notes]);
}

function readGpifBeats(beats) {
  const beatXml = beats.map((notes) => `<Beat><Duration>4</Duration><Notes>${notes.join("")}</Notes></Beat>`).join("");
  const xml = `<?xml version="1.0"?><GPIF><Score><Title>Effects</Title><MasterBars><MasterBar><TimeSignature>4/4</TimeSignature></MasterBar></MasterBars><Tracks><Track><Name>Guitar</Name><Tuning><String>64</String><String>59</String><String>55</String><String>50</String><String>45</String><String>40</String></Tuning><Staves><Staff><Bars><Bar><Voices><Voice><Beats>${beatXml}</Beats></Voice></Voices></Bar></Bars></Staff></Staves></Track></Tracks></Score></GPIF>`;
  return readGuitarProPackage(zipSync({ "Content/score.gpif": strToU8(xml) }));
}

function eventsOf(result) {
  return result.score.parts[0].staves[0].measures[0].voices[0].events;
}

test("GPIF direct note effect elements become guitar techniques", () => {
  const result = readGpif([gpifNote(0, 3, "<LetRing /><PalmMuted><Enable /></PalmMuted><Vibrato>Slight</Vibrato><Trill>0</Trill><Accent>4</Accent>")]);
  const [event] = eventsOf(result);
  const kinds = (event.guitarTechniques ?? []).map((technique) => technique.kind);
  assert.ok(kinds.includes("let-ring"), "let-ring");
  assert.ok(kinds.includes("palm-mute"), "palm-mute");
  assert.ok(kinds.includes("vibrato"), "vibrato");
  assert.ok((event.ornaments ?? []).includes("trill"), "trill");
  assert.ok((event.articulations ?? []).includes("accent"), "accent");
});

test("GPIF Muted and AntiAccent elements mark dead and ghost notes", () => {
  const result = readGpifBeats([[gpifNote(0, 3, "<Muted><Enable /></Muted>")], [gpifNote(1, 5, "<AntiAccent>normal</AntiAccent>")]]);
  const [dead, ghost] = eventsOf(result);
  assert.equal(dead.notehead, "x");
  assert.ok((dead.guitarTechniques ?? []).some((technique) => technique.kind === "dead-note"));
  assert.equal(ghost.noteheadParentheses, true);
  assert.ok((ghost.guitarTechniques ?? []).some((technique) => technique.kind === "ghost-note"));
});

test("the serenade corpus keeps every let-ring mark", () => {
  const read = readMusicFile(new Uint8Array(readFileSync(new URL("./corpus/guitarpro/serenade.gp", import.meta.url))), { filename: "serenade.gp" });
  const counts = read.score.parts.map((part) => part.staves.flatMap((staff) => staff.measures.flatMap((measure) => measure.voices.flatMap((voice) => voice.events)))
    .filter((event) => (event.guitarTechniques ?? []).some((technique) => technique.kind === "let-ring")).length);
  assert.deepEqual(counts, [10, 94, 0, 0]);
});
