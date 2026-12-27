import { fraction, type Fraction } from "./fraction.js";
import { pitch, transposePitch, type Pitch } from "./pitch.js";
import { writtenDurationToFraction, type DurationBase, type TupletRatio, type WrittenDuration } from "./duration.js";
import type { StaffDisplay } from "./model.js";
import type {
  AccidentalDisplay, Arpeggio, Barline, ChordEvent, ChordFrame, ChordFrameNote, ChordSymbol, Clef, ClefChange, Direction, DynamicMark, FiguredBass, Glissando, GuitarTechnique, Instrument, InstrumentChange, KeySignature, Lyric,
  Measure, MeasureAttributes, NavigationControl, NonArpeggio, NoteEvent, Part, RestEvent, ScoreDocument, ScoreEvent,
  Slur, Staff, StringSetup, Tempo, Tie, TimeSignature, Tremolo, Voice, WavyLine,
} from "./model.js";
import { SCHEMA_VERSION } from "./model.js";

export function makePitch(step: Pitch["step"], alter = 0, octave = 4): Pitch {
  return pitch(step, alter, octave);
}

export function makeWrittenDuration(base: DurationBase, options: { readonly dots?: number; readonly tuplet?: TupletRatio } = {}): WrittenDuration {
  return { base, ...(options.dots === undefined ? {} : { dots: options.dots }), ...(options.tuplet === undefined ? {} : { tuplet: options.tuplet }) };
}

export function makeChordFrame(input: {
  readonly strings: number;
  readonly frets: number;
  readonly firstFret?: number;
  readonly barres?: readonly number[];
  readonly notes: readonly ChordFrameNote[];
}): ChordFrame {
  return {
    strings: Math.max(1, Math.min(12, Math.trunc(input.strings))),
    frets: Math.max(1, Math.min(12, Math.trunc(input.frets))),
    ...(input.firstFret === undefined ? {} : { firstFret: Math.max(1, Math.trunc(input.firstFret)) }),
    ...(input.barres === undefined ? {} : { barres: input.barres.map((fret) => Math.max(0, Math.trunc(fret))).filter((fret) => fret > 0) }),
    notes: input.notes
      .map((note) => ({ ...note, string: Math.max(1, Math.min(12, Math.trunc(note.string))), fret: note.fret === null ? null : Math.max(0, Math.trunc(note.fret)) }))
      .filter((note) => note.string <= Math.max(1, Math.min(12, Math.trunc(input.strings)))),
  };
}

/**
 * Build a guitar chord frame from fret positions. Index 0 is string 1 (the
 * highest string); `null`/negative means muted and 0 means open.
 */
export function chordFrameFromFrets(
  frets: readonly (number | null)[],
  options: { readonly strings?: number; readonly frets?: number; readonly firstFret?: number; readonly barres?: readonly number[]; readonly fingerings?: readonly (string | undefined)[] } = {},
): ChordFrame | undefined {
  const strings = Math.max(1, Math.min(12, Math.trunc(options.strings ?? frets.length)));
  const notes: ChordFrameNote[] = frets.slice(0, strings).map((fret, index) => {
    if (fret === null || fret < 0) return { string: index + 1, fret: null };
    const fingering = options.fingerings?.[index];
    return { string: index + 1, fret: Math.trunc(fret), ...(fingering === undefined ? {} : { fingering }) };
  });
  if (notes.length === 0) return undefined;
  const positive = notes.map((note) => note.fret).filter((fret): fret is number => fret !== null && fret > 0);
  const minimum = positive.length === 0 ? 1 : Math.min(...positive);
  const firstFret = options.firstFret ?? (minimum > 4 ? minimum : 1);
  const maximum = Math.max(1, ...notes.map((note) => note.fret ?? 0));
  const window = options.frets ?? (firstFret === 1 ? Math.max(4, Math.min(7, maximum)) : Math.max(4, Math.min(7, maximum - firstFret + 1)));
  return makeChordFrame({ strings, frets: window, firstFret, ...(options.barres === undefined ? {} : { barres: options.barres }), notes });
}

export function makeStringSetup(input: { readonly count: number; readonly tuning: readonly Pitch[]; readonly capo?: number }): StringSetup {
  return { count: input.count, tuning: input.tuning, ...(input.capo === undefined ? {} : { capo: input.capo }) };
}

export function makeInstrument(input: {
  readonly id: string;
  readonly name: string;
  readonly percussion?: boolean;
  readonly midiProgram?: number;
  readonly midiBank?: number;
  readonly midiChannel?: number;
  readonly midiVolume?: number;
  readonly midiPan?: number;
}): Instrument {
  return {
    id: input.id, name: input.name,
    ...(input.percussion === undefined ? {} : { percussion: input.percussion }),
    ...(input.midiProgram === undefined ? {} : { midiProgram: input.midiProgram }),
    ...(input.midiBank === undefined ? {} : { midiBank: input.midiBank }),
    ...(input.midiChannel === undefined ? {} : { midiChannel: input.midiChannel }),
    ...(input.midiVolume === undefined ? {} : { midiVolume: input.midiVolume }),
    ...(input.midiPan === undefined ? {} : { midiPan: input.midiPan }),
  };
}

export function makeClef(sign: Clef["sign"], line?: number, octaveChange?: number): Clef {
  return { sign, ...(line === undefined ? {} : { line }), ...(octaveChange === undefined ? {} : { octaveChange }) };
}

export function makeKey(fifths: number, mode?: KeySignature["mode"]): KeySignature {
  return { fifths, ...(mode === undefined ? {} : { mode }) };
}

export function makeTime(beats: number, beatUnit: number, symbol?: TimeSignature["symbol"], beatsDisplay?: readonly number[]): TimeSignature {
  return { beats, beatUnit, ...(symbol === undefined ? {} : { symbol }), ...(beatsDisplay === undefined ? {} : { beatsDisplay }) };
}

export function makeTempo(beatsPerMinute: number, beatUnit: number, dots?: number): Tempo {
  return { beatsPerMinute, beatUnit, ...(dots === undefined ? {} : { dots }) };
}

export function makeBarline(input: { readonly location: Barline["location"]; readonly style?: string; readonly repeat?: Barline["repeat"]; readonly endings?: Barline["endings"] }): Barline {
  return { location: input.location, ...(input.style === undefined ? {} : { style: input.style }), ...(input.repeat === undefined ? {} : { repeat: input.repeat }), ...(input.endings === undefined ? {} : { endings: input.endings }) };
}

export function makeAttributes(input: { readonly clef?: Clef; readonly clefChanges?: readonly ClefChange[]; readonly key?: KeySignature; readonly time?: TimeSignature; readonly tempo?: Tempo }): MeasureAttributes {
  return {
    ...(input.clef === undefined ? {} : { clef: input.clef }),
    ...(input.clefChanges === undefined || input.clefChanges.length === 0 ? {} : { clefChanges: input.clefChanges }),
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
  readonly soundingPitch?: Pitch;
  readonly velocity?: number;
  readonly tie?: Tie;
  readonly slur?: Slur;
  readonly lyrics?: readonly Lyric[];
  readonly articulations?: readonly string[];
  readonly articulationPlacements?: NoteEvent["articulationPlacements"];
  readonly ornaments?: readonly string[];
  readonly ornamentPlacements?: NoteEvent["ornamentPlacements"];
  readonly fingering?: readonly string[];
  readonly guitarTechniques?: readonly GuitarTechnique[];
  readonly accidentalDisplay?: AccidentalDisplay;
  readonly wavyLines?: readonly WavyLine[];
  readonly dynamics?: readonly DynamicMark[];
  readonly arpeggio?: Arpeggio;
  readonly nonArpeggiate?: NonArpeggio;
  readonly tremolo?: Tremolo;
  readonly glissando?: Glissando;
  readonly stem?: NoteEvent["stem"];
  readonly notehead?: string;
  readonly noteheadParentheses?: boolean;
  readonly beam?: string;
  readonly cue?: boolean;
  readonly noteSize?: number;
  readonly grace?: boolean;
  readonly graceSlash?: boolean;
  readonly string?: number;
  readonly fret?: number;
  readonly staffMove?: number;
}

export function makeNote(input: NoteInput): NoteEvent {
  return {
    kind: "note",
    id: input.id,
    position: input.position,
    duration: input.grace === true ? fraction(0, 1) : writtenDurationToFraction(input.writtenDuration),
    writtenDuration: input.writtenDuration,
    ...(input.grace === true ? { grace: true } : {}),
    ...(input.graceSlash === true ? { graceSlash: true } : {}),
    pitch: input.pitch,
    soundingPitch: input.soundingPitch ?? input.pitch,
    ...(input.velocity === undefined ? {} : { velocity: input.velocity }),
    ...(input.tie === undefined ? {} : { tie: input.tie }),
    ...(input.slur === undefined ? {} : { slur: input.slur }),
    ...(input.lyrics === undefined ? {} : { lyrics: input.lyrics }),
    ...(input.articulations === undefined ? {} : { articulations: input.articulations }),
    ...(input.articulationPlacements === undefined ? {} : { articulationPlacements: input.articulationPlacements }),
    ...(input.ornaments === undefined ? {} : { ornaments: input.ornaments }),
    ...(input.ornamentPlacements === undefined ? {} : { ornamentPlacements: input.ornamentPlacements }),
    ...(input.fingering === undefined ? {} : { fingering: input.fingering }),
    ...(input.guitarTechniques === undefined ? {} : { guitarTechniques: input.guitarTechniques }),
    ...(input.accidentalDisplay === undefined ? {} : { accidentalDisplay: input.accidentalDisplay }),
    ...(input.wavyLines === undefined ? {} : { wavyLines: input.wavyLines }),
    ...(input.dynamics === undefined ? {} : { dynamics: input.dynamics }),
    ...(input.arpeggio === undefined ? {} : { arpeggio: input.arpeggio }),
    ...(input.nonArpeggiate === undefined ? {} : { nonArpeggiate: input.nonArpeggiate }),
    ...(input.tremolo === undefined ? {} : { tremolo: input.tremolo }),
    ...(input.glissando === undefined ? {} : { glissando: input.glissando }),
    ...(input.stem === undefined ? {} : { stem: input.stem }),
    ...(input.notehead === undefined ? {} : { notehead: input.notehead }),
    ...(input.noteheadParentheses === true ? { noteheadParentheses: true } : {}),
    ...(input.beam === undefined ? {} : { beam: input.beam }),
    ...(input.cue === undefined ? {} : { cue: input.cue }),
    ...(input.noteSize === undefined ? {} : { noteSize: input.noteSize }),
    ...(input.string === undefined ? {} : { string: input.string }),
    ...(input.fret === undefined ? {} : { fret: input.fret }),
    ...(input.staffMove === undefined ? {} : { staffMove: input.staffMove }),
  };
}

export function makeRest(input: { readonly id: string; readonly position: Fraction; readonly writtenDuration: WrittenDuration; readonly displayPitch?: Pitch; readonly staffMove?: number }): RestEvent {
  return {
    kind: "rest",
    id: input.id,
    position: input.position,
    duration: writtenDurationToFraction(input.writtenDuration),
    writtenDuration: input.writtenDuration,
    ...(input.displayPitch === undefined ? {} : { displayPitch: input.displayPitch }),
    ...(input.staffMove === undefined ? {} : { staffMove: input.staffMove }),
  };
}

export interface ChordInput {
  readonly id: string;
  readonly position: Fraction;
  readonly writtenDuration: WrittenDuration;
  readonly pitches: readonly Pitch[];
  readonly soundingPitches?: readonly Pitch[];
  readonly velocity?: number;
  readonly toneTies?: readonly (Tie | undefined)[];
  readonly lyrics?: readonly Lyric[];
  readonly articulations?: readonly string[];
  readonly articulationPlacements?: ChordEvent["articulationPlacements"];
  readonly ornaments?: readonly string[];
  readonly ornamentPlacements?: ChordEvent["ornamentPlacements"];
  readonly fingering?: readonly string[];
  readonly guitarTechniques?: readonly GuitarTechnique[];
  readonly toneAccidentalDisplays?: readonly (AccidentalDisplay | undefined)[];
  readonly wavyLines?: readonly WavyLine[];
  readonly dynamics?: readonly DynamicMark[];
  readonly arpeggio?: Arpeggio;
  readonly nonArpeggiate?: NonArpeggio;
  readonly tremolo?: Tremolo;
  readonly glissando?: Glissando;
  readonly slur?: Slur;
  readonly stem?: ChordEvent["stem"];
  readonly beam?: string;
  readonly cue?: boolean;
  readonly noteSize?: number;
  readonly grace?: boolean;
  readonly graceSlash?: boolean;
  readonly string?: number;
  readonly fret?: number;
  readonly toneStrings?: readonly (number | undefined)[];
  readonly toneFrets?: readonly (number | undefined)[];
  readonly toneNoteheads?: readonly (string | undefined)[];
  readonly toneNoteheadParentheses?: readonly (boolean | undefined)[];
  readonly staffMove?: number;
}

export function makeChord(input: ChordInput): ChordEvent {
  return {
    kind: "chord",
    id: input.id,
    position: input.position,
    duration: input.grace === true ? fraction(0, 1) : writtenDurationToFraction(input.writtenDuration),
    writtenDuration: input.writtenDuration,
    ...(input.grace === true ? { grace: true } : {}),
    ...(input.graceSlash === true ? { graceSlash: true } : {}),
    ...(input.velocity === undefined ? {} : { velocity: input.velocity }),
    tones: input.pitches.map((tonePitch, index) => ({
      id: `${input.id}-${index + 1}`,
      pitch: tonePitch,
      soundingPitch: input.soundingPitches?.[index] ?? tonePitch,
      ...(input.toneTies?.[index] === undefined ? {} : { tie: input.toneTies[index] }),
      ...(input.toneNoteheads?.[index] === undefined ? {} : { notehead: input.toneNoteheads[index] }),
      ...(input.toneNoteheadParentheses?.[index] === true ? { noteheadParentheses: true } : {}),
      ...(input.toneStrings?.[index] === undefined ? {} : { string: input.toneStrings[index] }),
      ...(input.toneFrets?.[index] === undefined ? {} : { fret: input.toneFrets[index] }),
      ...(input.toneAccidentalDisplays?.[index] === undefined ? {} : { accidentalDisplay: input.toneAccidentalDisplays[index] }),
    })),
    ...(input.lyrics === undefined ? {} : { lyrics: input.lyrics }),
    ...(input.articulations === undefined ? {} : { articulations: input.articulations }),
    ...(input.articulationPlacements === undefined ? {} : { articulationPlacements: input.articulationPlacements }),
    ...(input.ornaments === undefined ? {} : { ornaments: input.ornaments }),
    ...(input.ornamentPlacements === undefined ? {} : { ornamentPlacements: input.ornamentPlacements }),
    ...(input.fingering === undefined ? {} : { fingering: input.fingering }),
    ...(input.guitarTechniques === undefined ? {} : { guitarTechniques: input.guitarTechniques }),
    ...(input.wavyLines === undefined ? {} : { wavyLines: input.wavyLines }),
    ...(input.dynamics === undefined ? {} : { dynamics: input.dynamics }),
    ...(input.arpeggio === undefined ? {} : { arpeggio: input.arpeggio }),
    ...(input.nonArpeggiate === undefined ? {} : { nonArpeggiate: input.nonArpeggiate }),
    ...(input.tremolo === undefined ? {} : { tremolo: input.tremolo }),
    ...(input.glissando === undefined ? {} : { glissando: input.glissando }),
    ...(input.slur === undefined ? {} : { slur: input.slur }),
    ...(input.stem === undefined ? {} : { stem: input.stem }),
    ...(input.beam === undefined ? {} : { beam: input.beam }),
    ...(input.cue === undefined ? {} : { cue: input.cue }),
    ...(input.noteSize === undefined ? {} : { noteSize: input.noteSize }),
    ...(input.string === undefined ? {} : { string: input.string }),
    ...(input.fret === undefined ? {} : { fret: input.fret }),
    ...(input.staffMove === undefined ? {} : { staffMove: input.staffMove }),
  };
}

export function makeVoice(input: { readonly id: string; readonly number: number; readonly events: readonly ScoreEvent[] }): Voice {
  return { id: input.id, number: input.number, events: input.events };
}

export function makeMeasure(input: {
  readonly id: string;
  readonly number: string;
  readonly implicit?: boolean;
  readonly length?: Fraction;
  readonly layoutBreak?: "system" | "page";
  readonly multiMeasureRest?: number;
  readonly spacing?: import("./model.js").LayoutSpacing;
  readonly attributes?: MeasureAttributes;
  readonly voices: readonly Voice[];
  readonly barlines?: readonly Barline[];
  readonly directions?: readonly Direction[];
  readonly chordSymbols?: readonly ChordSymbol[];
  readonly figuredBass?: readonly FiguredBass[];
  readonly navigation?: readonly NavigationControl[];
  readonly instrumentChanges?: readonly InstrumentChange[];
}): Measure {
  return {
    id: input.id,
    number: input.number,
    ...(input.implicit === undefined ? {} : { implicit: input.implicit }),
    ...(input.length === undefined ? {} : { length: input.length }),
    ...(input.layoutBreak === undefined ? {} : { layoutBreak: input.layoutBreak }),
    ...(input.multiMeasureRest === undefined ? {} : { multiMeasureRest: input.multiMeasureRest }),
    ...(input.spacing === undefined ? {} : { spacing: input.spacing }),
    ...(input.attributes === undefined ? {} : { attributes: input.attributes }),
    voices: input.voices,
    ...(input.barlines === undefined ? {} : { barlines: input.barlines }),
    ...(input.directions === undefined ? {} : { directions: input.directions }),
    ...(input.chordSymbols === undefined ? {} : { chordSymbols: input.chordSymbols }),
    ...(input.figuredBass === undefined ? {} : { figuredBass: input.figuredBass }),
    ...(input.navigation === undefined ? {} : { navigation: input.navigation }),
    ...(input.instrumentChanges === undefined ? {} : { instrumentChanges: input.instrumentChanges }),
  };
}

export function makeStaff(input: { readonly id: string; readonly number: number; readonly lines?: number; readonly display?: StaffDisplay; readonly measures: readonly Measure[] }): Staff {
  return { id: input.id, number: input.number, ...(input.lines === undefined ? {} : { lines: input.lines }), ...(input.display === undefined ? {} : { display: input.display }), measures: input.measures };
}

export function makePart(input: { readonly id: string; readonly name: string; readonly instrumentId?: string; readonly stringSetup?: StringSetup; readonly staves: readonly Staff[] }): Part {
  return { id: input.id, name: input.name, ...(input.instrumentId === undefined ? {} : { instrumentId: input.instrumentId }), ...(input.stringSetup === undefined ? {} : { stringSetup: input.stringSetup }), staves: input.staves };
}

export interface CreateScoreInput {
  readonly id: string;
  readonly title?: string;
  readonly partName?: string;
  readonly partId?: string;
  readonly instrumentId?: string;
  readonly meter?: { readonly beats: number; readonly beatUnit: number };
  readonly clef?: Clef;
  readonly keySignature?: KeySignature;
  readonly staffId?: string;
  readonly measureId?: string;
  readonly voiceId?: string;
  readonly staffLines?: number;
}

/**
 * Create a valid empty canonical score for authoring hosts.
 *
 * This is deliberately a score constructor, not an editor-history API. The
 * returned document contains one part, one staff, one measure and one empty
 * voice; hosts add authoring policy and undo/redo outside the Engine.
 */
export function createScore(input: CreateScoreInput): ScoreDocument {
  const meter = input.meter ?? { beats: 4, beatUnit: 4 };
  const partId = input.partId ?? `${input.id}-part-1`;
  const instrumentId = input.instrumentId ?? `${input.id}-instrument-1`;
  const staffId = input.staffId ?? `${input.id}-staff-1`;
  const measureId = input.measureId ?? `${input.id}-measure-1`;
  const voiceId = input.voiceId ?? `${input.id}-voice-1`;
  const instrumentName = input.partName ?? "Piano";
  const time = makeTime(meter.beats, meter.beatUnit);
  const measure = makeMeasure({
    id: measureId,
    number: "1",
    length: fraction(meter.beats, meter.beatUnit),
    attributes: makeAttributes({
      clef: input.clef ?? makeClef("G", 2),
      key: input.keySignature ?? makeKey(0, "major"),
      time,
    }),
    voices: [makeVoice({ id: voiceId, number: 1, events: [] })],
  });
  const part = makePart({
    id: partId,
    name: instrumentName,
    instrumentId,
    staves: [makeStaff({ id: staffId, number: 1, lines: input.staffLines ?? 5, measures: [measure] })],
  });
  return makeScore({
    id: input.id,
    ...(input.title === undefined ? {} : { title: input.title }),
    instruments: [makeInstrument({ id: instrumentId, name: instrumentName })],
    parts: [part],
  });
}

export function makeScore(input: {
  readonly id: string;
  readonly title?: string;
  readonly subtitle?: string;
  readonly composer?: string;
  readonly lyricist?: string;
  readonly copyright?: string;
  readonly layout?: import("./model.js").LayoutSpacing;
  readonly instruments?: readonly Instrument[];
  readonly parts: readonly Part[];
  readonly partGroups?: readonly import("./model.js").PartGroup[];
  readonly performance?: readonly import("./model.js").PerformanceEvent[];
  readonly performanceTicksPerQuarter?: number;
}): ScoreDocument {
  return {
    schemaVersion: SCHEMA_VERSION,
    id: input.id,
    ...(input.title === undefined ? {} : { title: input.title }),
    ...(input.subtitle === undefined ? {} : { subtitle: input.subtitle }),
    ...(input.composer === undefined ? {} : { composer: input.composer }),
    ...(input.lyricist === undefined ? {} : { lyricist: input.lyricist }),
    ...(input.copyright === undefined ? {} : { copyright: input.copyright }),
    ...(input.layout === undefined ? {} : { layout: input.layout }),
    instruments: input.instruments ?? [],
    parts: input.parts,
    ...(input.partGroups === undefined ? {} : { partGroups: input.partGroups }),
    ...(input.performance === undefined ? {} : { performance: input.performance }),
    ...(input.performanceTicksPerQuarter === undefined ? {} : { performanceTicksPerQuarter: input.performanceTicksPerQuarter }),
  };
}

export { fraction, transposePitch };
