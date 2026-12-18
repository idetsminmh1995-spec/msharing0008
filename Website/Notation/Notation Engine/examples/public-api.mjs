import {
  buildPlaybackTimeline,
  deserializeScore,
  exportMusicXml,
  fraction,
  layoutScore,
  makeAttributes,
  makeChord,
  makeClef,
  makeInstrument,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeScore,
  makeStaff,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  serializeScore,
  validateScore,
} from "../dist/index.js";

const pitch = (step, alter = 0, octave = 4) => makePitch(step, alter, octave);
const duration = (base) => makeWrittenDuration(base);
const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4) });

const measure = makeMeasure({
  id: "m1",
  number: "1",
  length: fraction(4, 4),
  attributes,
  voices: [makeVoice({
    id: "v1",
    number: 1,
    events: [
      makeNote({ id: "n1", position: fraction(0, 1), writtenDuration: duration(4), pitch: pitch("C", 0, 5) }),
      makeChord({ id: "c1", position: fraction(1, 4), writtenDuration: duration(4), pitches: [pitch("C", 0, 4), pitch("E", 0, 4)] }),
    ],
  })],
});

const score = makeScore({
  id: "example-score",
  title: "Public API example",
  instruments: [makeInstrument({ id: "piano", name: "Piano" })],
  parts: [makePart({
    id: "part-1",
    name: "Piano",
    instrumentId: "piano",
    staves: [makeStaff({ id: "staff-1", number: 1, measures: [measure] })],
  })],
});

const diagnostics = validateScore(score);
const layout = layoutScore(score);
const timeline = buildPlaybackTimeline(score);
const musicXml = exportMusicXml(score);
const roundTrip = deserializeScore(serializeScore(score));

console.log(JSON.stringify({
  diagnostics: diagnostics.length,
  pages: layout.pages.length,
  systems: layout.systems.length,
  events: layout.events.length,
  notes: timeline.notes.length,
  musicXmlBytes: musicXml.text?.length ?? 0,
  roundTrip: roundTrip.score?.id,
}, null, 2));
