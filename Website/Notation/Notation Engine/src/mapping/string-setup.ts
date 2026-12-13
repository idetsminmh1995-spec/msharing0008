import { makeStringSetup } from "../build.js";
import type { Diagnostic, Part, ScoreDocument, ScoreEvent, StringSetup } from "../model.js";
import { midiToPitch, pitch, pitchName, pitchToMidi, type Pitch } from "../pitch.js";

/** Highest fret the automatic position finder will use. */
export const MAX_AUTO_FRET = 24;

const string = (step: Pitch["step"], octave: number, alter = 0): Pitch => pitch(step, alter, octave);

export const GUITAR_STANDARD: StringSetup = makeStringSetup({
  count: 6,
  tuning: [string("E", 2), string("A", 2), string("D", 3), string("G", 3), string("B", 3), string("E", 4)],
});

export const GUITAR_DROP_D: StringSetup = makeStringSetup({
  count: 6,
  tuning: [string("D", 2), string("A", 2), string("D", 3), string("G", 3), string("B", 3), string("E", 4)],
});

export const GUITAR_SEVEN_STRING: StringSetup = makeStringSetup({
  count: 7,
  tuning: [string("B", 1), string("E", 2), string("A", 2), string("D", 3), string("G", 3), string("B", 3), string("E", 4)],
});

export const BASS_FOUR_STRING: StringSetup = makeStringSetup({
  count: 4,
  tuning: [string("E", 1), string("A", 1), string("D", 2), string("G", 2)],
});

export const BASS_FIVE_STRING: StringSetup = makeStringSetup({
  count: 5,
  tuning: [string("B", 0), string("E", 1), string("A", 1), string("D", 2), string("G", 2)],
});

export interface StringSetupOptions {
  readonly count?: number;
  readonly tuning?: readonly Pitch[];
  readonly capo?: number;
}

function isBassName(value: string): boolean {
  if (/\b(double bass|upright bass|contrabass|bass clarinet|bass trombone|bass sax|bass flute|bassoon)\b/i.test(value)) return false;
  return /\b(bass guitar|electric bass|acoustic bass|bass)\b/i.test(value);
}

function isGuitarName(value: string): boolean {
  return /\b(guitar|7[- ]string|seven[- ]string|drop[- ]?d)\b/i.test(value);
}

function withCount(setup: StringSetup, count: number): StringSetup {
  if (count >= setup.count) return setup;
  return makeStringSetup({ count, tuning: setup.tuning.slice(0, count) });
}

function setupForCount(count: number, bass: boolean): StringSetup {
  if (bass) {
    if (count >= 6) return withCount(makeStringSetup({ count: 6, tuning: [string("B", 0), string("E", 1), string("A", 1), string("D", 2), string("G", 2), string("C", 3)] }), count);
    if (count === 5) return BASS_FIVE_STRING;
    return withCount(BASS_FOUR_STRING, count);
  }
  if (count >= 8) return withCount(makeStringSetup({ count: 8, tuning: [string("F", 1, 1), string("B", 1), string("E", 2), string("A", 2), string("D", 3), string("G", 3), string("B", 3), string("E", 4)] }), count);
  if (count === 7) return GUITAR_SEVEN_STRING;
  return withCount(GUITAR_STANDARD, count);
}

function withCapo(setup: StringSetup, capo: number | undefined): StringSetup {
  return makeStringSetup({ count: setup.count, tuning: setup.tuning, ...(capo === undefined || capo === 0 ? {} : { capo }) });
}

/**
 * Resolve a part's string setup from its name, MIDI program or an explicit
 * override. Names carry the useful cases: "7-string", "drop D" and "capo 2".
 */
export function resolveStringSetup(name: string | undefined, program?: number, options: StringSetupOptions = {}): StringSetup | undefined {
  const value = name ?? "";
  const bass = isBassName(value) || (program !== undefined && program >= 32 && program <= 39);
  const guitar = isGuitarName(value) || (program !== undefined && program >= 24 && program <= 31);
  if (!bass && !guitar) return undefined;

  if (options.tuning !== undefined && options.tuning.length > 0) {
    return makeStringSetup({
      count: options.tuning.length,
      tuning: options.tuning,
      ...(options.capo === undefined ? {} : { capo: options.capo }),
    });
  }

  const countMatch = /\b(\d+)[- ]string\b/i.exec(value);
  const explicitCount = options.count ?? (countMatch === null ? undefined : Number(countMatch[1]));
  let setup = setupForCount(explicitCount ?? (bass ? 4 : 6), bass);
  if (guitar && !bass && /\bdrop[- ]?d\b/i.test(value) && (explicitCount ?? 6) === 6) setup = GUITAR_DROP_D;

  const capoMatch = /\bcapo\s*(\d+)\b/i.exec(value);
  const capo = options.capo ?? (capoMatch === null ? undefined : Number(capoMatch[1]));
  return withCapo(setup, capo);
}

/** The setup a part already states, or one inferred from its name/program. */
export function stringSetupForPart(part: Part, program?: number): StringSetup | undefined {
  return part.stringSetup ?? resolveStringSetup(part.name, program);
}

interface FretPosition {
  readonly string: number;
  readonly fret: number;
}

function positionsFor(midi: number, setup: StringSetup): FretPosition[] {
  const capo = setup.capo ?? 0;
  const positions: FretPosition[] = [];
  for (const [index, open] of setup.tuning.entries()) {
    const fret = midi - pitchToMidi(open) - capo;
    if (fret >= 0 && fret <= MAX_AUTO_FRET) positions.push({ string: setup.count - index, fret });
  }
  return positions.sort((left, right) => left.fret - right.fret || left.string - right.string);
}

function bestPosition(midi: number, setup: StringSetup): FretPosition | undefined {
  return positionsFor(midi, setup)[0];
}

function bestChordPositions(midis: readonly number[], setup: StringSetup): readonly (FretPosition | undefined)[] {
  const options = midis.map((midi) => positionsFor(midi, setup));
  const chosen = new Array<FretPosition | undefined>(midis.length);
  const used = new Set<number>();
  const search = (index: number): boolean => {
    if (index >= midis.length) return true;
    for (const position of options[index] ?? []) {
      if (used.has(position.string)) continue;
      used.add(position.string);
      chosen[index] = position;
      if (search(index + 1)) return true;
      used.delete(position.string);
      chosen[index] = undefined;
    }
    return false;
  };
  return search(0) ? chosen : midis.map((midi) => bestPosition(midi, setup));
}

function expectedMidi(setup: StringSetup, stringNumber: number, fret: number): number | undefined {
  if (!Number.isInteger(stringNumber) || stringNumber < 1 || stringNumber > setup.count) return undefined;
  const open = setup.tuning[setup.count - stringNumber];
  return open === undefined ? undefined : pitchToMidi(open) + (setup.capo ?? 0) + fret;
}

function checkPosition(id: string, midi: number, stringNumber: number, fret: number, setup: StringSetup, diagnostics: Diagnostic[]): void {
  if (!Number.isInteger(fret) || fret < 0 || fret > MAX_AUTO_FRET) {
    diagnostics.push({ code: "STRING_FRET_OUT_OF_RANGE", severity: "warning", message: `Note ${id} uses fret ${fret}; frets must be 0-${MAX_AUTO_FRET}` });
    return;
  }
  const expected = expectedMidi(setup, stringNumber, fret);
  if (expected === undefined) {
    diagnostics.push({ code: "STRING_FRET_OUT_OF_RANGE", severity: "warning", message: `Note ${id} uses string ${stringNumber}, but ${setup.count}-string tuning has strings 1-${setup.count}` });
    return;
  }
  if (expected !== midi) {
    diagnostics.push({
      code: "STRING_FRET_PITCH_MISMATCH",
      severity: "warning",
      message: `Note ${id}: string ${stringNumber} fret ${fret} sounds ${pitchName(midiToPitch(expected))} but the file pitch is ${pitchName(midiToPitch(midi))}`,
    });
  }
}

function assignNote(event: ScoreEvent, setup: StringSetup, diagnostics: Diagnostic[]): ScoreEvent {
  if (event.kind === "rest") return event;
  if (event.kind === "note") {
    const midi = pitchToMidi(event.soundingPitch);
    if (event.string !== undefined && event.fret !== undefined) {
      checkPosition(event.id, midi, event.string, event.fret, setup, diagnostics);
      return event;
    }
    if (event.string !== undefined) {
      const open = setup.tuning[setup.count - event.string];
      const fret = open === undefined ? undefined : midi - pitchToMidi(open) - (setup.capo ?? 0);
      if (fret === undefined || fret < 0 || fret > MAX_AUTO_FRET) {
        diagnostics.push({ code: "UNPLAYABLE_STRING_PITCH", severity: "warning", message: `Note ${event.id} cannot be placed on string ${event.string}` });
        return event;
      }
      return { ...event, fret };
    }
    if (event.fret !== undefined) {
      const match = positionsFor(midi, setup).find((position) => position.fret === event.fret);
      if (match === undefined) {
        diagnostics.push({ code: "STRING_FRET_PITCH_MISMATCH", severity: "warning", message: `Note ${event.id} has fret ${event.fret}, which does not sound ${pitchName(event.soundingPitch)} in this tuning` });
        return event;
      }
      return { ...event, string: match.string };
    }
    const position = bestPosition(midi, setup);
    if (position === undefined) {
      diagnostics.push({ code: "UNPLAYABLE_STRING_PITCH", severity: "warning", message: `Note ${event.id} (${pitchName(event.soundingPitch)}) is outside the ${setup.count}-string range` });
      return event;
    }
    return { ...event, string: position.string, fret: position.fret };
  }

  const midis = event.tones.map((tone) => pitchToMidi(tone.soundingPitch));
  const allExplicit = event.tones.every((tone) => tone.string !== undefined && tone.fret !== undefined);
  if (allExplicit) {
    for (const tone of event.tones) checkPosition(tone.id, pitchToMidi(tone.soundingPitch), tone.string!, tone.fret!, setup, diagnostics);
    return event;
  }
  const positions = bestChordPositions(midis, setup);
  return {
    ...event,
    tones: event.tones.map((tone, index) => {
      const midi = midis[index]!;
      if (tone.string !== undefined && tone.fret !== undefined) {
        checkPosition(tone.id, midi, tone.string, tone.fret, setup, diagnostics);
        return tone;
      }
      if (tone.string !== undefined) {
        const open = setup.tuning[setup.count - tone.string];
        const fret = open === undefined ? undefined : midi - pitchToMidi(open) - (setup.capo ?? 0);
        if (fret === undefined || fret < 0 || fret > MAX_AUTO_FRET) {
          diagnostics.push({ code: "UNPLAYABLE_STRING_PITCH", severity: "warning", message: `Note ${tone.id} cannot be placed on string ${tone.string}` });
          return tone;
        }
        return { ...tone, fret };
      }
      if (tone.fret !== undefined) {
        const match = positionsFor(midi, setup).find((position) => position.fret === tone.fret);
        if (match === undefined) {
          diagnostics.push({ code: "STRING_FRET_PITCH_MISMATCH", severity: "warning", message: `Note ${tone.id} has fret ${tone.fret}, which does not sound ${pitchName(tone.soundingPitch)} in this tuning` });
          return tone;
        }
        return { ...tone, string: match.string };
      }
      const position = positions[index];
      if (position === undefined) {
        diagnostics.push({ code: "UNPLAYABLE_STRING_PITCH", severity: "warning", message: `Note ${tone.id} (${pitchName(tone.soundingPitch)}) is outside the ${setup.count}-string range` });
        return tone;
      }
      return { ...tone, string: position.string, fret: position.fret };
    }),
  };
}

/**
 * Add or verify string/fret positions for every fretted part. The function is
 * pure: it returns a new score and the diagnostics it found.
 */
export function finalizeStringFrets(score: ScoreDocument, programs: ReadonlyMap<string, number> = new Map()): { readonly score: ScoreDocument; readonly diagnostics: readonly Diagnostic[] } {
  const diagnostics: Diagnostic[] = [];
  const parts = score.parts.map((part) => {
    const setup = stringSetupForPart(part, programs.get(part.id));
    if (setup === undefined) return part;
    return {
      ...part,
      stringSetup: setup,
      staves: part.staves.map((staff) => ({
        ...staff,
        measures: staff.measures.map((measure) => ({
          ...measure,
          voices: measure.voices.map((voice) => ({
            ...voice,
            events: voice.events.map((event) => assignNote(event, setup, diagnostics)),
          })),
        })),
      })),
    };
  });
  return { score: { ...score, parts }, diagnostics };
}
