import {
  chordFrameFromFrets, fraction, makeAttributes, makeClef, makeMeasure, makeNote, makePart,
  makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration,
} from "../../dist/index.js";

const quarter = makeWrittenDuration(4);

const TAB_TUNING = ["E2", "A2", "D3", "G3", "B3", "E4"].map((value) => makePitch(value[0], 0, Number(value.slice(1))));

function tabScore(id, events, length) {
  const measure = makeMeasure({
    id: "m1", number: "1", length,
    attributes: makeAttributes({ clef: makeClef("TAB"), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events })],
  });
  return makeScore({
    id,
    parts: [makePart({
      id: "p1", name: "Guitar",
      stringSetup: { count: 6, tuning: TAB_TUNING },
      staves: [makeStaff({ id: "s1", number: 1, lines: 6, display: "tab", measures: [measure] })],
    })],
  });
}

function note(id, index, technique, fret = index) {
  return makeNote({
    id, position: fraction(index, 4), writtenDuration: quarter,
    pitch: makePitch("E", 0, 4), string: 1, fret,
    ...(technique === undefined ? {} : { guitarTechniques: [technique] }),
  });
}

/** One note or start/stop pair for every guitar technique the review must cover. */
export function guitarTechniqueReviewScore() {
  const events = [
    note("bend", 0, { kind: "bend", alter: 2 }),
    note("slide-start", 1, { kind: "slide", type: "start", number: 1, text: "sl." }),
    note("slide-stop", 2, { kind: "slide", type: "stop", number: 1 }, 5),
    note("hammer-start", 3, { kind: "hammer-on", type: "start", number: 2 }),
    note("hammer-stop", 4, { kind: "hammer-on", type: "stop", number: 2 }, 3),
    note("pull-start", 5, { kind: "pull-off", type: "start", number: 3 }, 5),
    note("pull-stop", 6, { kind: "pull-off", type: "stop", number: 3 }, 3),
    note("harmonic", 7, { kind: "harmonic", text: "natural" }),
    note("palm-mute-start", 8, { kind: "palm-mute", type: "start", number: 4 }),
    note("palm-mute-stop", 9, { kind: "palm-mute", type: "stop", number: 4 }),
    note("vibrato", 10, { kind: "vibrato" }),
    note("let-ring-start", 11, { kind: "let-ring", type: "start", number: 5 }),
    note("let-ring-stop", 12, { kind: "let-ring", type: "stop", number: 5 }),
  ];
  return tabScore("guitar-technique-review", events, fraction(13, 4));
}

const CHORDS = [
  { value: "C", frets: [0, 3, 2, 0, 1, 0] },
  { value: "G", frets: [3, 2, 0, 0, 0, 3] },
  { value: "D", frets: [null, 0, 0, 2, 3, 2] },
  { value: "F", frets: [1, 3, 3, 2, 1, 1], barres: [1] },
  { value: "Bm", frets: [null, 2, 4, 4, 3, 2], firstFret: 2 },
];

/** Standard staff with a framed chord diagram for each common guitar shape. */
export function guitarChordDiagramScore() {
  const events = CHORDS.map((_, index) => makeNote({
    id: `n${index + 1}`, position: fraction(index, 4), writtenDuration: quarter,
    pitch: makePitch("C", 0, 4),
  }));
  const chordSymbols = CHORDS.map((chord, index) => ({
    id: `c${index + 1}`,
    position: fraction(index, 4),
    value: chord.value,
    placement: "above",
    frame: chordFrameFromFrets(chord.frets, {
      ...(chord.firstFret === undefined ? {} : { firstFret: chord.firstFret }),
      ...(chord.barres === undefined ? {} : { barres: chord.barres }),
    }),
  }));
  const measure = makeMeasure({
    id: "m1", number: "1", length: fraction(CHORDS.length, 4),
    attributes: makeAttributes({ clef: makeClef("G", 2), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "v1", number: 1, events })],
    chordSymbols,
  });
  return makeScore({
    id: "guitar-chord-diagram-review",
    parts: [makePart({
      id: "p1", name: "Guitar",
      stringSetup: { count: 6, tuning: TAB_TUNING },
      staves: [makeStaff({ id: "s1", number: 1, measures: [measure] })],
    })],
  });
}
