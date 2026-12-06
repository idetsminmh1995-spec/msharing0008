import {
  fraction,
  makeAttributes,
  makeBarline,
  makeChord,
  makeChordSymbol,
  makeClef,
  makeDirection,
  makeInstrument,
  makeKey,
  makeMeasure,
  makeNavigation,
  makeNote,
  makePart,
  makePitch,
  makeRest,
  makeScore,
  makeStaff,
  makeTempo,
  makeTime,
  makeUnpitched,
  makeVoice,
  makeWrittenDuration,
} from "../../dist/index.js";

export function validScore() {
  const quarter = makeWrittenDuration(4);
  const half = makeWrittenDuration(2);
  const triplet = makeWrittenDuration(4, { tuplet: { actual: 3, normal: 2 } });

  const pianoStaff1 = makeStaff({
    id: "staff-piano-1",
    number: 1,
    measures: [
      makeMeasure({
        id: "m-piano-1",
        number: "1",
        attributes: makeAttributes({
          clef: makeClef("G", 2),
          key: makeKey(0),
          time: makeTime(4, 4),
          tempo: makeTempo(120, 4),
        }),
        barlines: [makeBarline({ location: "left", repeat: { direction: "forward" } })],
        directions: [
          makeDirection({ id: "d-tempo", position: fraction(0, 1), kind: "tempo", value: "120", beatUnit: 4 }),
          makeDirection({ id: "d-dynamic", position: fraction(0, 1), kind: "dynamic", value: "mf", placement: "below" }),
        ],
        chordSymbols: [makeChordSymbol({ id: "cs-1", position: fraction(0, 1), value: "Cmaj7" })],
        voices: [
          makeVoice({
            id: "v-piano-1",
            number: 1,
            events: [
              makeNote({ id: "n-piano-1", position: fraction(0, 1), writtenDuration: quarter, pitch: makePitch("C", 0, 4), tie: { start: true }, dynamics: [{ value: "mf", placement: "below" }], lyrics: [{ verse: "1", text: "Hel" }] }),
              makeNote({ id: "n-piano-2", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4), tie: { stop: true } }),
              makeNote({ id: "n-piano-3", position: fraction(1, 2), writtenDuration: quarter, pitch: makePitch("E", 0, 4) }),
              makeNote({ id: "n-piano-4", position: fraction(3, 4), writtenDuration: quarter, pitch: makePitch("G", 0, 4) }),
            ],
          }),
        ],
      }),
      makeMeasure({
        id: "m-piano-2",
        number: "2",
        barlines: [makeBarline({ location: "right", repeat: { direction: "backward" } })],
        directions: [makeDirection({ id: "d-segno", position: fraction(0, 1), kind: "navigation", value: "segno", targetId: "S" })],
        navigation: [makeNavigation({ kind: "dal-segno", targetId: "S" })],
        voices: [
          makeVoice({
            id: "v-piano-2",
            number: 1,
            events: [
              makeNote({ id: "n-triplet-1", position: fraction(0, 1), writtenDuration: triplet, pitch: makePitch("C", 0, 5) }),
              makeNote({ id: "n-triplet-2", position: fraction(1, 6), writtenDuration: triplet, pitch: makePitch("D", 0, 5) }),
              makeNote({ id: "n-triplet-3", position: fraction(1, 3), writtenDuration: triplet, pitch: makePitch("E", 0, 5) }),
              makeChord({
                id: "chord-1",
                position: fraction(1, 2),
                writtenDuration: half,
                pitches: [makePitch("C", 0, 4), makePitch("E", 0, 4), makePitch("G", 0, 4)],
                dynamics: [{ value: "f" }],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const pianoStaff2 = makeStaff({
    id: "staff-piano-2",
    number: 2,
    measures: [
      makeMeasure({
        id: "m-piano-bass-1",
        number: "1",
        attributes: makeAttributes({ clef: makeClef("F", 4), key: makeKey(0), time: makeTime(4, 4) }),
        voices: [makeVoice({ id: "v-piano-bass-1", number: 1, events: [makeRest({ id: "r-bass-1", position: fraction(0, 1), writtenDuration: makeWrittenDuration(1) })] })],
      }),
      makeMeasure({
        id: "m-piano-bass-2",
        number: "2",
        voices: [makeVoice({ id: "v-piano-bass-2", number: 1, events: [makeRest({ id: "r-bass-2", position: fraction(0, 1), writtenDuration: makeWrittenDuration(1) })] })],
      }),
    ],
  });

  const clarinetStaff = makeStaff({
    id: "staff-clarinet",
    number: 1,
    measures: [
      makeMeasure({
        id: "m-clarinet-1",
        number: "1",
        attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) }),
        voices: [
          makeVoice({
            id: "v-clarinet-1",
            number: 1,
            events: [
              makeNote({ id: "n-clarinet-1", position: fraction(0, 1), writtenDuration: quarter, pitch: makePitch("C", 0, 4), transposition: { chromatic: -2, diatonic: -1 }, tie: { start: true } }),
              makeNote({ id: "n-clarinet-2", position: fraction(1, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4), transposition: { chromatic: -2, diatonic: -1 }, tie: { stop: true } }),
              makeRest({ id: "r-clarinet-1", position: fraction(1, 2), writtenDuration: half }),
            ],
          }),
        ],
      }),
    ],
  });

  const drumStaff = makeStaff({
    id: "staff-drum",
    number: 1,
    measures: [
      makeMeasure({
        id: "m-drum-1",
        number: "1",
        attributes: makeAttributes({ clef: makeClef("percussion", 3), time: makeTime(4, 4) }),
        voices: [
          makeVoice({
            id: "v-drum-1",
            number: 1,
            events: [
              makeUnpitched({ id: "u-drum-1", position: fraction(0, 1), writtenDuration: quarter, instrumentId: "inst-drum" }),
              makeRest({ id: "r-drum-1", position: fraction(1, 4), writtenDuration: makeWrittenDuration(2, { dots: 1 }) }),
            ],
          }),
        ],
      }),
    ],
  });

  return makeScore({
    id: "score-1",
    title: "Phase 1 fixture",
    composer: "M Sharing",
    instruments: [
      makeInstrument({ id: "inst-piano", name: "Piano" }),
      makeInstrument({ id: "inst-clarinet", name: "Clarinet in Bb", transposition: { chromatic: -2, diatonic: -1 } }),
      makeInstrument({ id: "inst-drum", name: "Snare Drum", percussion: true }),
    ],
    parts: [
      makePart({ id: "part-piano", name: "Piano", instrumentId: "inst-piano", staves: [pianoStaff1, pianoStaff2] }),
      makePart({ id: "part-clarinet", name: "Clarinet", instrumentId: "inst-clarinet", staves: [clarinetStaff] }),
      makePart({ id: "part-drums", name: "Drums", instrumentId: "inst-drum", staves: [drumStaff] }),
    ],
  });
}
