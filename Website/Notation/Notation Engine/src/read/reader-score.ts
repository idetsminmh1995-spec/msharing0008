import type { Fraction } from "../fraction.js";
import { addFractions, fraction, fractionToNumber } from "../fraction.js";
import type { Pitch } from "../pitch.js";
import type { DynamicMark, Lyric, ScoreDocument, Tie } from "../model.js";
import type { WrittenDuration } from "../duration.js";
import { writtenDurationToFraction } from "../duration.js";
import {
  makeAttributes,
  makeChord,
  makeClef,
  makeInstrument,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeRest,
  makeScore,
  makeStaff,
  makeTempo,
  makeTime,
  makeVoice,
  makeWrittenDuration,
} from "../build.js";

export interface ReaderEvent {
  readonly kind: "note" | "rest" | "chord";
  readonly writtenDuration: WrittenDuration;
  readonly pitch?: Pitch;
  readonly pitches?: readonly Pitch[];
  readonly tie?: Tie;
  readonly articulations?: readonly string[];
  readonly lyrics?: readonly Lyric[];
  readonly dynamics?: readonly DynamicMark[];
}

export interface ReaderMeasure {
  readonly number?: string;
  readonly events: readonly ReaderEvent[];
}

export interface ReaderScoreInput {
  readonly title?: string;
  readonly composer?: string;
  readonly partName?: string;
  readonly instrumentName?: string;
  readonly clef?: ReturnType<typeof makeClef>;
  readonly key?: ReturnType<typeof makeKey>;
  readonly time?: ReturnType<typeof makeTime>;
  readonly tempo?: ReturnType<typeof makeTempo>;
  readonly measures: readonly ReaderMeasure[];
}

export function writtenDurationFor(value: Fraction): WrittenDuration | undefined {
  const target = fractionToNumber(value);
  for (const base of [1, 2, 4, 8, 16, 32, 64, 128] as const) {
    for (let dots = 0; dots <= 3; dots += 1) {
      const candidate = makeWrittenDuration(base, dots === 0 ? {} : { dots });
      if (Math.abs(fractionToNumber(writtenDurationToFraction(candidate)) - target) < 1e-9) return candidate;
    }
  }
  return undefined;
}

export function buildReaderScore(input: ReaderScoreInput): ScoreDocument {
  const instrumentId = "P1-I1";
  const partId = "P1";
  const staffId = "P1-S1";
  const measures = input.measures.map((measure, measureIndex) => {
    const measureId = `${staffId}-M${measureIndex + 1}`;
    const voiceId = `${measureId}-V1`;
    let position = fraction(0, 1);
    const events = measure.events.map((event, eventIndex) => {
      const eventId = `${voiceId}-E${eventIndex + 1}`;
      const common = {
        id: eventId,
        position,
        writtenDuration: event.writtenDuration,
        ...(event.articulations === undefined ? {} : { articulations: event.articulations }),
        ...(event.dynamics === undefined ? {} : { dynamics: event.dynamics }),
        ...(event.lyrics === undefined ? {} : { lyrics: event.lyrics }),
      };
      const built = event.kind === "rest"
        ? makeRest({ id: eventId, position, writtenDuration: event.writtenDuration })
        : event.kind === "chord"
          ? makeChord({ ...common, pitches: event.pitches ?? [], ...(event.tie === undefined ? {} : { toneTies: [event.tie] }) })
          : makeNote({ ...common, pitch: event.pitch ?? makePitch("C", 0, 4), ...(event.tie === undefined ? {} : { tie: event.tie }) });
      position = addFractions(position, writtenDurationToFraction(event.writtenDuration));
      return built;
    });
    return makeMeasure({
      id: measureId,
      number: measure.number ?? String(measureIndex + 1),
      ...(measureIndex === 0
        ? {
          attributes: makeAttributes({
            clef: input.clef ?? makeClef("G", 2),
            key: input.key ?? makeKey(0),
            time: input.time ?? makeTime(4, 4),
            ...(input.tempo === undefined ? {} : { tempo: input.tempo }),
          }),
        }
        : {}),
      voices: [makeVoice({ id: voiceId, number: 1, events })],
    });
  });
  return makeScore({
    id: "reader-score",
    ...(input.title === undefined ? {} : { title: input.title }),
    ...(input.composer === undefined ? {} : { composer: input.composer }),
    instruments: [makeInstrument({ id: instrumentId, name: input.instrumentName ?? "Piano" })],
    parts: [makePart({ id: partId, name: input.partName ?? "Piano", instrumentId, staves: [makeStaff({ id: staffId, number: 1, measures })] })],
  });
}
