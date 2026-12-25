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

/** GM 35-87 one measure each, plus x-head duration and open-marker variants. */
export function percussionReviewScore() {
  const measures = [];
  for (let key = 35; key <= 87; key += 1) {
    const mapping = DRUM_INSTRUMENTS[key];
    const events = [0, 1, 2].map((beat) => makeNote({
      id: `key-${key}-${beat}`, position: fraction(beat, 4), writtenDuration: makeWrittenDuration(4),
      pitch: makePitch(mapping.step, 0, mapping.octave),
      notehead: key === 46 ? (beat === 2 ? "x-open" : "x") : mapping.notehead,
      stem: mapping.stem,
    }));
    measures.push(makeMeasure({
      id: `key-${key}`, number: String(key),
      attributes: makeAttributes({ clef: makeClef("percussion"), time: makeTime(4, 4) }),
      voices: [makeVoice({ id: `key-voice-${key}`, number: 1, events })],
    }));
  }
  const durationMeasure = (id, number, duration, notehead = "x") => makeMeasure({
    id, number,
    attributes: makeAttributes({ clef: makeClef("percussion"), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: `${id}-voice`, number: 1, events: [makeNote({
      id: `${id}-note`, position: fraction(0, 4), writtenDuration: makeWrittenDuration(duration),
      pitch: makePitch("G", 0, 5), notehead, stem: "up",
    })] })],
  });
  measures.push(durationMeasure("duration-whole", "W", 1));
  measures.push(durationMeasure("duration-half", "H", 2));
  measures.push(durationMeasure("duration-quarter", "Q", 4));
  measures.push(durationMeasure("duration-eighth", "E", 8));
  measures.push(durationMeasure("duration-open-half", "OH", 2, "x-open"));
  measures.push(durationMeasure("duration-open-whole", "OW", 1, "x-open"));
  const beamed = [0, 1, 2, 3].map((index) => makeNote({
    id: `open-beam-${index}`, position: fraction(index, 4), writtenDuration: makeWrittenDuration(8),
    pitch: makePitch("G", 0, 5), notehead: index === 2 ? "x-open" : "x", stem: "up",
    beam: index === 0 ? "begin" : index === 3 ? "end" : "continue",
  }));
  measures.push(makeMeasure({
    id: "open-beamed", number: "OB",
    attributes: makeAttributes({ clef: makeClef("percussion"), time: makeTime(4, 4) }),
    voices: [makeVoice({ id: "open-beamed-voice", number: 1, events: beamed })],
  }));
  return makeScore({
    id: "percussion-review", title: "Percussion GM 35-87, durations and open hi-hat",
    instruments: [makeInstrument({ id: "drum-kit", name: "Drum Kit", percussion: true })],
    parts: [makePart({
      id: "drum-part", name: "Drum Kit", instrumentId: "drum-kit",
      staves: [makeStaff({ id: "drum-staff", number: 1, measures })],
    })],
  });
}
