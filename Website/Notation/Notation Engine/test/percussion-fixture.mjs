import {
  DRUM_INSTRUMENTS, fraction, makeAttributes, makeChord, makeClef, makeInstrument, makeMeasure, makeNote,
  makePart, makePitch, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration,
} from "../dist/index.js";

export function percussionFixtureScore() {
  const measures = [];
  for (let key = 35; key <= 81; key += 1) {
    const mapping = DRUM_INSTRUMENTS[key];
    measures.push(makeMeasure({
      id: `key-${key}`, number: String(key),
      attributes: makeAttributes({ clef: makeClef("percussion"), time: makeTime(4, 4) }),
      voices: [makeVoice({ id: `key-voice-${key}`, number: 1, events: [makeNote({
        id: `key-note-${key}`, position: fraction(0, 4), writtenDuration: makeWrittenDuration(4),
        pitch: makePitch(mapping.step, 0, mapping.octave), notehead: mapping.notehead, stem: mapping.stem,
      })] })],
    }));
  }
  const groove = [];
  for (let index = 0; index < 16; index += 1) {
    const beam = index % 4 === 0 ? "begin" : index % 4 === 3 ? "end" : "continue";
    if (index === 4 || index === 12) {
      groove.push(makeChord({
        id: `groove-${index}`, position: fraction(index, 16), writtenDuration: makeWrittenDuration(16),
        pitches: [makePitch("G", 0, 5), makePitch("C", 0, 5)], noteheads: ["x", "normal"], stem: "up", beam,
      }));
    } else {
      groove.push(makeNote({
        id: `groove-${index}`, position: fraction(index, 16), writtenDuration: makeWrittenDuration(16),
        pitch: makePitch("G", 0, 5), notehead: "x", stem: "up", beam,
      }));
    }
  }
  const kicks = [0, 8].map((index) => makeNote({
    id: `kick-${index}`, position: fraction(index, 16), writtenDuration: makeWrittenDuration(4),
    pitch: makePitch("F", 0, 4), notehead: "normal", stem: "down",
  }));
  measures.push(makeMeasure({
    id: "groove", number: "G",
    attributes: makeAttributes({ clef: makeClef("percussion"), time: makeTime(4, 4) }),
    voices: [
      makeVoice({ id: "groove-voice-1", number: 1, events: groove }),
      makeVoice({ id: "groove-voice-2", number: 2, events: kicks }),
    ],
  }));
  return makeScore({
    id: "percussion-gm-fixture", title: "Percussion GM 35-81 and 16th groove",
    instruments: [makeInstrument({ id: "drum-kit", name: "Drum Kit", percussion: true })],
    parts: [makePart({
      id: "drum-part", name: "Drum Kit", instrumentId: "drum-kit",
      staves: [makeStaff({ id: "drum-staff", number: 1, measures })],
    })],
  });
}
