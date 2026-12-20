import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  createGlyphLibrary, fraction, layoutScore, makeAttributes, makeClef, makeMeasure, makeNote, makePart,
  makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration, renderSvg,
} from "../dist/index.js";

const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const quarter = makeWrittenDuration(4);
const techniques = [
  ["fingering", { fingering: ["1"] }],
  ["pick-up", { guitarTechniques: [{ kind: "pick-up" }] }],
  ["pick-down", { guitarTechniques: [{ kind: "pick-down" }] }],
  ["rasgueado", { guitarTechniques: [{ kind: "rasgueado" }] }],
  ["bend", { guitarTechniques: [{ kind: "bend", alter: 2 }] }],
  ["harmonic", { guitarTechniques: [{ kind: "harmonic", text: "natural" }] }],
  ["palm-mute", { guitarTechniques: [{ kind: "palm-mute" }] }],
  ["let-ring", { guitarTechniques: [{ kind: "let-ring" }] }],
  ["vibrato", { guitarTechniques: [{ kind: "vibrato" }] }],
  ["tap", { guitarTechniques: [{ kind: "tap" }] }],
  ["dead-note", { guitarTechniques: [{ kind: "dead-note" }] }],
  ["ghost-note", { guitarTechniques: [{ kind: "ghost-note" }] }],
];
const events = techniques.map(([id, extra], index) => makeNote({
  id, position: fraction(index, 4), writtenDuration: quarter,
  pitch: makePitch("E", 0, 4), string: 1, fret: index, ...extra,
}));
const span = [
  makeNote({ id: "hammer-start", position: fraction(3, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4), string: 1, fret: 0, guitarTechniques: [{ kind: "hammer-on", type: "start", number: 1 }] }),
  makeNote({ id: "hammer-stop", position: fraction(4, 4), writtenDuration: quarter, pitch: makePitch("G", 0, 4), string: 1, fret: 3, guitarTechniques: [{ kind: "hammer-on", type: "stop", number: 1 }] }),
];
const measure = makeMeasure({
  id: "m1", number: "1", length: fraction(5, 4),
  attributes: makeAttributes({ clef: makeClef("TAB"), time: makeTime(4, 4) }),
  voices: [makeVoice({ id: "v1", number: 1, events: [...events, ...span] })],
});
const score = makeScore({
  id: "guitar-glyph-sheet",
  parts: [makePart({
    id: "p1", name: "Guitar",
    stringSetup: { count: 6, tuning: ["E2", "A2", "D3", "G3", "B3", "E4"].map((value) => makePitch(value[0], 0, Number(value.slice(1)))), capo: 2 },
    staves: [makeStaff({ id: "s1", number: 1, lines: 6, display: "tab", measures: [measure] })],
  })],
});
const svg = renderSvg(score, { glyphs });
const out = fileURLToPath(new URL("../test/fixtures/glyph-sheets/guitar-techniques.svg", import.meta.url));
mkdirSync(fileURLToPath(new URL("../test/fixtures/glyph-sheets/", import.meta.url)), { recursive: true });
writeFileSync(out, `${svg}\n`);
console.log(`wrote ${out}`);
console.log(`layout marks: ${layoutScore(score).marks.length}`);
