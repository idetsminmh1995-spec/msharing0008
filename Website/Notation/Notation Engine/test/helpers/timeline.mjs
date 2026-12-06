import {
  fraction,
  makeAttributes,
  makeBarline,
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

export const whole = makeWrittenDuration(1);
export const half = makeWrittenDuration(2);
export const quarter = makeWrittenDuration(4);
export const eighth = makeWrittenDuration(8);

export function measure({ id, number, events, attributes, barlines, directions, navigation }) {
  return makeMeasure({
    id,
    number,
    ...(attributes === undefined ? {} : { attributes }),
    voices: [makeVoice({ id: `v-${id}`, number: 1, events })],
    ...(barlines === undefined ? {} : { barlines }),
    ...(directions === undefined ? {} : { directions }),
    ...(navigation === undefined ? {} : { navigation }),
  });
}

export function simpleScore(measures, options = {}) {
  const instrument = options.instrument ?? makeInstrument({ id: "inst-1", name: "Piano" });
  const part = makePart({
    id: options.partId ?? "p-1",
    name: options.partName ?? "Piano",
    instrumentId: instrument.id,
    staves: [makeStaff({ id: `staff-${instrument.id}`, number: 1, measures })],
  });
  return makeScore({
    id: "timeline-score",
    instruments: [instrument, ...(options.extraInstruments ?? [])],
    parts: [part, ...(options.extraParts ?? [])],
  });
}

export function attributes(tempo = 120) {
  return makeAttributes({
    clef: makeClef("G", 2),
    key: makeKey(0),
    time: makeTime(4, 4),
    tempo: makeTempo(tempo, 4),
  });
}

export function note(id, position, duration, step, octave = 4, extra = {}) {
  return makeNote({ id, position, writtenDuration: duration, pitch: makePitch(step, 0, octave), ...extra });
}

export function rest(id, position, duration) {
  return makeRest({ id, position, writtenDuration: duration });
}

export function unpitched(id, position, duration, instrumentId) {
  return makeUnpitched({ id, position, writtenDuration: duration, instrumentId });
}

export { fraction, makeBarline, makeDirection, makeInstrument, makeNavigation, makePitch, makeTempo, makeTime };
