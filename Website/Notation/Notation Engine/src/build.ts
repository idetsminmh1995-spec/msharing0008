import { fraction, type Fraction } from "./fraction.js";
import { pitch, transposePitch, type Pitch, type Transposition } from "./pitch.js";
import { writtenDurationToFraction, type DurationBase, type TupletRatio, type WrittenDuration } from "./duration.js";
import type {
  Barline,
  ChordEvent,
  ChordSymbol,
  Clef,
  Direction,
  DynamicMark,
  GraceNote,
  Instrument,
  KeySignature,
  Lyric,
  Measure,
  MeasureAttributes,
  NavigationControl,
  NoteEvent,
  Part,
  RestEvent,
  ScoreDocument,
  Staff,
  Tempo,
  Tie,
  TimeSignature,
  UnpitchedEvent,
  Voice,
} from "./model.js";

export function makePitch(step: Pitch["step"], alter = 0, octave = 4): Pitch {
  return pitch(step, alter, octave);
}

export function makeWrittenDuration(base: DurationBase, options: { readonly dots?: number; readonly tuplet?: TupletRatio } = {}): WrittenDuration {
  return {
    base,
    ...(options.dots === undefined ? {} : { dots: options.dots }),
    ...(options.tuplet === undefined ? {} : { tuplet: options.tuplet }),
  };
}

export function makeInstrument(input: {
  readonly id: string;
  readonly name: string;
  readonly transposition?: Transposition;
  readonly percussion?: boolean;
}): Instrument {
  return {
    id: input.id,
    name: input.name,
    ...(input.transposition === undefined ? {} : { transposition: input.transposition }),
    ...(input.percussion === undefined ? {} : { percussion: input.percussion }),
  };
}

export function makeClef(sign: Clef["sign"], line?: number, octaveChange?: number): Clef {
  return {
    sign,
    ...(line === undefined ? {} : { line }),
    ...(octaveChange === undefined ? {} : { octaveChange }),
  };
}

export function makeKey(fifths: number, mode?: KeySignature["mode"]): KeySignature {
  return { fifths, ...(mode === undefined ? {} : { mode }) };
}

export function makeTime(beats: number, beatUnit: number, symbol?: TimeSignature["symbol"]): TimeSignature {
  return { beats, beatUnit, ...(symbol === undefined ? {} : { symbol }) };
}

export function makeTempo(beatsPerMinute: number, beatUnit: number, dots?: number): Tempo {
  return { beatsPerMinute, beatUnit, ...(dots === undefined ? {} : { dots }) };
}

export function makeAttributes(input: {
  readonly clef?: Clef;
  readonly key?: KeySignature;
  readonly time?: TimeSignature;
  readonly tempo?: Tempo;
}): MeasureAttributes {
  return {
    ...(input.clef === undefined ? {} : { clef: input.clef }),
    ...(input.key === undefined ? {} : { key: input.key }),
    ...(input.time === undefined ? {} : { time: input.time }),
    ...(input.tempo === undefined ? {} : { tempo: input.tempo }),
  };
}

export interface NoteInput {
  readonly id: string;
  readonly position: Fraction;
  readonly writtenDuration: WrittenDuration;
  readonly pitch: Pitch;
  readonly transposition?: Transposition;
  readonly soundingPitch?: Pitch;
  readonly tie?: Tie;
  readonly grace?: GraceNote;
  readonly articulations?: readonly string[];
  readonly ornaments?: readonly string[];
  readonly dynamics?: readonly DynamicMark[];
  readonly lyrics?: readonly Lyric[];
  readonly stem?: NoteEvent["stem"];
  readonly notehead?: string;
  readonly beam?: string;
}

export function makeNote(input: NoteInput): NoteEvent {
  const soundingPitch = input.soundingPitch ?? (input.transposition === undefined ? input.pitch : transposePitch(input.pitch, input.transposition));
  return {
    kind: "note",
    id: input.id,
    position: input.position,
    duration: writtenDurationToFraction(input.writtenDuration),
    writtenDuration: input.writtenDuration,
    pitch: input.pitch,
    soundingPitch,
    ...(input.tie === undefined ? {} : { tie: input.tie }),
    ...(input.grace === undefined ? {} : { grace: input.grace }),
    ...(input.articulations === undefined ? {} : { articulations: input.articulations }),
    ...(input.ornaments === undefined ? {} : { ornaments: input.ornaments }),
    ...(input.dynamics === undefined ? {} : { dynamics: input.dynamics }),
    ...(input.lyrics === undefined ? {} : { lyrics: input.lyrics }),
    ...(input.stem === undefined ? {} : { stem: input.stem }),
    ...(input.notehead === undefined ? {} : { notehead: input.notehead }),
    ...(input.beam === undefined ? {} : { beam: input.beam }),
  };
}

export function makeRest(input: { readonly id: string; readonly position: Fraction; readonly writtenDuration: WrittenDuration }): RestEvent {
  return {
    kind: "rest",
    id: input.id,
    position: input.position,
    duration: writtenDurationToFraction(input.writtenDuration),
    writtenDuration: input.writtenDuration,
  };
}

export interface ChordInput {
  readonly id: string;
  readonly position: Fraction;
  readonly writtenDuration: WrittenDuration;
  readonly pitches: readonly Pitch[];
  readonly transposition?: Transposition;
  readonly toneTies?: readonly (Tie | undefined)[];
  readonly articulations?: readonly string[];
  readonly ornaments?: readonly string[];
  readonly dynamics?: readonly DynamicMark[];
  readonly lyrics?: readonly Lyric[];
  readonly stem?: ChordEvent["stem"];
  readonly beam?: string;
}

export function makeChord(input: ChordInput): ChordEvent {
  return {
    kind: "chord",
    id: input.id,
    position: input.position,
    duration: writtenDurationToFraction(input.writtenDuration),
    writtenDuration: input.writtenDuration,
    tones: input.pitches.map((tonePitch, index) => {
      const tie = input.toneTies?.[index];
      return {
        id: `${input.id}-${index + 1}`,
        pitch: tonePitch,
        soundingPitch: input.transposition === undefined ? tonePitch : transposePitch(tonePitch, input.transposition),
        ...(tie === undefined ? {} : { tie }),
      };
    }),
    ...(input.articulations === undefined ? {} : { articulations: input.articulations }),
    ...(input.ornaments === undefined ? {} : { ornaments: input.ornaments }),
    ...(input.dynamics === undefined ? {} : { dynamics: input.dynamics }),
    ...(input.lyrics === undefined ? {} : { lyrics: input.lyrics }),
    ...(input.stem === undefined ? {} : { stem: input.stem }),
    ...(input.beam === undefined ? {} : { beam: input.beam }),
  };
}

export interface UnpitchedInput {
  readonly id: string;
  readonly position: Fraction;
  readonly writtenDuration: WrittenDuration;
  readonly instrumentId: string;
  readonly tie?: Tie;
  readonly articulations?: readonly string[];
  readonly ornaments?: readonly string[];
  readonly dynamics?: readonly DynamicMark[];
  readonly lyrics?: readonly Lyric[];
  readonly stem?: UnpitchedEvent["stem"];
  readonly notehead?: string;
}

export function makeUnpitched(input: UnpitchedInput): UnpitchedEvent {
  return {
    kind: "unpitched",
    id: input.id,
    position: input.position,
    duration: writtenDurationToFraction(input.writtenDuration),
    writtenDuration: input.writtenDuration,
    instrumentId: input.instrumentId,
    ...(input.tie === undefined ? {} : { tie: input.tie }),
    ...(input.articulations === undefined ? {} : { articulations: input.articulations }),
    ...(input.ornaments === undefined ? {} : { ornaments: input.ornaments }),
    ...(input.dynamics === undefined ? {} : { dynamics: input.dynamics }),
    ...(input.lyrics === undefined ? {} : { lyrics: input.lyrics }),
    ...(input.stem === undefined ? {} : { stem: input.stem }),
    ...(input.notehead === undefined ? {} : { notehead: input.notehead }),
  };
}

export function makeVoice(input: { readonly id: string; readonly number: number; readonly events: readonly Voice["events"][number][] }): Voice {
  return { id: input.id, number: input.number, events: input.events };
}

export function makeBarline(input: {
  readonly location: Barline["location"];
  readonly style?: string;
  readonly repeat?: Barline["repeat"];
  readonly ending?: Barline["ending"];
}): Barline {
  return {
    location: input.location,
    ...(input.style === undefined ? {} : { style: input.style }),
    ...(input.repeat === undefined ? {} : { repeat: input.repeat }),
    ...(input.ending === undefined ? {} : { ending: input.ending }),
  };
}

export interface DirectionInput {
  readonly id: string;
  readonly position: Fraction;
  readonly kind: Direction["kind"];
  readonly value: string;
  readonly placement?: Direction["placement"];
  readonly targetId?: string;
  readonly beatUnit?: number;
  readonly beatUnitDots?: number;
  readonly pedalType?: Direction["pedalType"];
  readonly octaveShift?: Direction["octaveShift"];
  readonly wedge?: Direction["wedge"];
}

export function makeDirection(input: DirectionInput): Direction {
  return {
    id: input.id,
    position: input.position,
    kind: input.kind,
    value: input.value,
    ...(input.placement === undefined ? {} : { placement: input.placement }),
    ...(input.targetId === undefined ? {} : { targetId: input.targetId }),
    ...(input.beatUnit === undefined ? {} : { beatUnit: input.beatUnit }),
    ...(input.beatUnitDots === undefined ? {} : { beatUnitDots: input.beatUnitDots }),
    ...(input.pedalType === undefined ? {} : { pedalType: input.pedalType }),
    ...(input.octaveShift === undefined ? {} : { octaveShift: input.octaveShift }),
    ...(input.wedge === undefined ? {} : { wedge: input.wedge }),
  };
}

export function makeChordSymbol(input: {
  readonly id: string;
  readonly position: Fraction;
  readonly value: string;
  readonly kind?: string;
  readonly degrees?: readonly string[];
}): ChordSymbol {
  return {
    id: input.id,
    position: input.position,
    value: input.value,
    ...(input.kind === undefined ? {} : { kind: input.kind }),
    ...(input.degrees === undefined ? {} : { degrees: input.degrees }),
  };
}

export function makeNavigation(input: { readonly kind: NavigationControl["kind"]; readonly targetId?: string }): NavigationControl {
  return { kind: input.kind, ...(input.targetId === undefined ? {} : { targetId: input.targetId }) };
}

export function makeMeasure(input: {
  readonly id: string;
  readonly number: string;
  readonly implicit?: boolean;
  readonly length?: Fraction;
  readonly attributes?: MeasureAttributes;
  readonly voices: readonly Voice[];
  readonly barlines?: readonly Barline[];
  readonly directions?: readonly Direction[];
  readonly chordSymbols?: readonly ChordSymbol[];
  readonly navigation?: readonly NavigationControl[];
}): Measure {
  return {
    id: input.id,
    number: input.number,
    ...(input.implicit === undefined ? {} : { implicit: input.implicit }),
    ...(input.length === undefined ? {} : { length: input.length }),
    ...(input.attributes === undefined ? {} : { attributes: input.attributes }),
    voices: input.voices,
    ...(input.barlines === undefined ? {} : { barlines: input.barlines }),
    ...(input.directions === undefined ? {} : { directions: input.directions }),
    ...(input.chordSymbols === undefined ? {} : { chordSymbols: input.chordSymbols }),
    ...(input.navigation === undefined ? {} : { navigation: input.navigation }),
  };
}

export function makeStaff(input: { readonly id: string; readonly number: number; readonly lines?: number; readonly measures: readonly Measure[] }): Staff {
  return {
    id: input.id,
    number: input.number,
    ...(input.lines === undefined ? {} : { lines: input.lines }),
    measures: input.measures,
  };
}

export function makePart(input: { readonly id: string; readonly name: string; readonly instrumentId?: string; readonly staves: readonly Staff[] }): Part {
  return {
    id: input.id,
    name: input.name,
    ...(input.instrumentId === undefined ? {} : { instrumentId: input.instrumentId }),
    staves: input.staves,
  };
}

export function makeScore(input: {
  readonly id: string;
  readonly title?: string;
  readonly composer?: string;
  readonly instruments?: readonly Instrument[];
  readonly parts: readonly Part[];
}): ScoreDocument {
  return {
    schemaVersion: 1,
    id: input.id,
    ...(input.title === undefined ? {} : { title: input.title }),
    ...(input.composer === undefined ? {} : { composer: input.composer }),
    instruments: input.instruments ?? [],
    parts: input.parts,
  };
}

export { fraction };
