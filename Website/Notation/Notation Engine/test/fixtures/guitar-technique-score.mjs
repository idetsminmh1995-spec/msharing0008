import { fraction, makeAttributes, makeClef, makeMeasure, makeNote, makePart, makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration } from "../../dist/index.js";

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

export function guitarTechniqueScore() {
  const events = techniques.map(([id, extra], index) => makeNote({
    id, position: fraction(index, 4), writtenDuration: quarter,
    pitch: makePitch("E", 0, 4), string: 1, fret: index, ...extra,
  }));
  const span = [
    makeNote({ id: "hammer-start", position: fraction(12, 4), writtenDuration: quarter, pitch: makePitch("E", 0, 4), string: 1, fret: 0, guitarTechniques: [{ kind: "hammer-on", type: "start", number: 1 }] }),
    makeNote({ id: "hammer-stop", position: fraction(13, 4), writtenDuration: quarter, pitch: makePitch("G", 0, 4), string: 1, fret: 3, guitarTechniques: [{ kind: "hammer-on", type: "stop", number: 1 }] }),
  ];
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(14, 4),
    attributes: makeAttributes({ clef: makeClef("TAB"), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events: [...events, ...span] })],
  });
  return makeScore({
    id: "guitar-glyph-sheet",
    parts: [makePart({
      id: "p1", name: "Guitar",
      stringSetup: { count: 6, tuning: ["E2", "A2", "D3", "G3", "B3", "E4"].map((value) => makePitch(value[0], 0, Number(value.slice(1)))), capo: 2 },
      staves: [makeStaff({ id: "s1", number: 1, lines: 6, display: "tab", measures: [measure] })],
    })],
  });
}
