import { addFractions, fraction, multiplyFractions, type Fraction } from "../fraction.js";
import type { Clef, Diagnostic, KeySignature, Measure, ScoreDocument, ScoreEvent, StringSetup, TimeSignature, Voice } from "../model.js";
import { makeAttributes, makeChord, makeClef, makeInstrument, makeKey, makeMeasure, makeNote, makePart, makePitch, makeRest, makeScore, makeStaff, makeTempo, makeTime, makeVoice, makeWrittenDuration } from "../build.js";
import type { DurationBase, WrittenDuration } from "../duration.js";
import type { Pitch, PitchStep } from "../pitch.js";
import { validateScore } from "../validate.js";
import { finalizeStringFrets, resolveStringSetup } from "../mapping/string-setup.js";
import type { ReadOptions, ReadResult } from "./types.js";

const KEY_FIFTHS: Readonly<Record<string, number>> = {
  C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, "F#": 6, "C#": 7,
  F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7,
};
const DURATION_BASE: Readonly<Record<string, DurationBase>> = {
  "1/1": 1, "1/2": 2, "1/4": 4, "1/8": 8, "1/16": 16, "1/32": 32, "1/64": 64, "1/128": 128,
};

function parseLength(value: string): Fraction | undefined {
  const match = /^(\d+)?(?:\/(\d*))?$/.exec(value.trim());
  if (match === null) return undefined;
  const numerator = match[1] === undefined ? 1 : Number(match[1]);
  const denominator = match[2] === undefined ? 1 : match[2] === "" ? 2 : Number(match[2]);
  if (!Number.isInteger(numerator) || !Number.isInteger(denominator) || numerator <= 0 || denominator <= 0) return undefined;
  return fraction(numerator, denominator);
}

function abcStringSetup(source: string): StringSetup | undefined {
  let name: string | undefined;
  let program: number | undefined;
  for (const line of source.split(/\r?\n/)) {
    const midi = /^%%\s*MIDI\s+program\s+(\d+)\b/i.exec(line.trim());
    if (midi !== null) program = Number(midi[1]);
    const instrument = /^(?:%%|I:)\s*instrument\s+(.+)$/i.exec(line.trim());
    if (instrument !== null) name = instrument[1]!.trim();
    if (/^%%\s*guitar\b/i.test(line.trim())) name = "Guitar";
    const voice = /^V:\s*([^\s]+.*)$/i.exec(line.trim());
    if (voice !== null && /\b(guitar|bass)\b/i.test(voice[1]!)) name = voice[1]!.trim();
  }
  return resolveStringSetup(name, program);
}

function parseHeader(source: string): { headers: Map<string, string>; body: string; diagnostics: Diagnostic[] } {
  const headers = new Map<string, string>();
  const body: string[] = [];
  const diagnostics: Diagnostic[] = [];
  let inBody = false;
  for (const line of source.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith("%%") || /^I:/.test(trimmed)) continue;
    const match = /^([A-Za-z]):\s*(.*)$/.exec(line);
    if (!inBody && match !== null) {
      headers.set(match[1]!.toUpperCase(), match[2]!.trim());
      if (match[1]!.toUpperCase() === "K") inBody = true;
      continue;
    }
    if (inBody || line.trim().length > 0) body.push(line);
  }
  if (!headers.has("K")) diagnostics.push({ code: "ABC_MISSING_KEY", severity: "warning", message: "ABC has no K: header; C major is used" });
  return { headers, body: body.join("\n"), diagnostics };
}

function parseMeter(value: string | undefined, diagnostics: Diagnostic[]): TimeSignature {
  if (value === undefined || value === "C") return makeTime(4, 4, value === "C" ? "common" : undefined);
  if (value === "C|") return makeTime(2, 2, "cut");
  const match = /^(\d+)\/(\d+)$/.exec(value);
  if (match === null) {
    diagnostics.push({ code: "ABC_INVALID_METER", severity: "warning", message: `ABC meter ${value} is not supported; 4/4 is used` });
    return makeTime(4, 4);
  }
  const beats = Number(match[1]);
  const beatUnit = Number(match[2]);
  if (!Number.isSafeInteger(beats) || !Number.isSafeInteger(beatUnit) || beats <= 0 || beatUnit <= 0) {
    diagnostics.push({ code: "ABC_INVALID_METER", severity: "warning", message: `ABC meter ${value} is invalid; 4/4 is used` });
    return makeTime(4, 4);
  }
  return makeTime(beats, beatUnit);
}

function parseKey(value: string | undefined, diagnostics: Diagnostic[]): KeySignature {
  if (value === undefined) return makeKey(0);
  const cleaned = value.replace(/\s+/g, "");
  const minor = /m(inor)?$/.test(cleaned);
  const root = cleaned.replace(/m(inor)?$/, "");
  const majorFifths = KEY_FIFTHS[root];
  if (majorFifths === undefined) {
    diagnostics.push({ code: "ABC_UNSUPPORTED_KEY", severity: "warning", message: `ABC key ${value} is not in the bounded key table; C major is used` });
    return makeKey(0);
  }
  const fifths = minor ? majorFifths - 3 : majorFifths;
  if (fifths < -7 || fifths > 7) {
    diagnostics.push({ code: "ABC_UNSUPPORTED_KEY", severity: "warning", message: `ABC key ${value} needs more than seven accidentals; the nearest supported key is used` });
  }
  return makeKey(Math.max(-7, Math.min(7, fifths)), minor ? "minor" : "major");
}

function parseTempo(value: string | undefined): { beatsPerMinute: number; beatUnit: number } | undefined {
  if (value === undefined) return undefined;
  const match = /(\d+)\s*\/\s*(\d+)\s*=\s*(\d+(?:\.\d+)?)/.exec(value);
  if (match !== null) return { beatUnit: Number(match[2]), beatsPerMinute: Number(match[3]) };
  const simple = /(\d+(?:\.\d+)?)/.exec(value);
  return simple === null ? undefined : { beatUnit: 4, beatsPerMinute: Number(simple[1]) };
}

function writtenDurationFromLength(length: Fraction): WrittenDuration {
  for (const base of [1, 2, 4, 8, 16, 32, 64, 128] as const) {
    if (Math.abs(length.numerator * base - length.denominator) < 1e-9) return makeWrittenDuration(base);
    if (Math.abs(length.numerator * 2 * base - 3 * length.denominator) < 1e-9) return makeWrittenDuration(base, { dots: 1 });
  }
  return makeWrittenDuration(4);
}

function notePitch(letter: string, accidental: string, octaveMarks: number, state: Map<PitchStep, number>): Pitch | undefined {
  const step = letter.toUpperCase() as PitchStep;
  if (!"ABCDEFG".includes(step)) return undefined;
  let alter = state.get(step) ?? 0;
  if (accidental === "^") alter = 1;
  else if (accidental === "^^") alter = 2;
  else if (accidental === "_") alter = -1;
  else if (accidental === "__") alter = -2;
  else if (accidental === "=") alter = 0;
  if (accidental !== "") state.set(step, alter);
  const octave = (letter === letter.toUpperCase() ? 4 : 5) + octaveMarks;
  return makePitch(step, alter, octave);
}

interface ParsedNote {
  readonly pitches: readonly Pitch[];
  readonly rest: boolean;
  readonly length: Fraction;
  readonly tie: boolean;
  readonly tieStop: boolean;
}

function parseNotes(segment: string, defaultLength: Fraction, diagnostics: Diagnostic[]): ParsedNote[] {
  const notes: ParsedNote[] = [];
  const accidentals = new Map<PitchStep, number>();
  let index = 0;
  while (index < segment.length) {
    const char = segment[index]!;
    if (/\s/.test(char)) { index += 1; continue; }
    if (char === "(" || char === ")") {
      if (char === "(") {
        const tuplet = /^\((\d+)/.exec(segment.slice(index));
        if (tuplet !== null) diagnostics.push({ code: "UNSUPPORTED_ABC_TUPLET", severity: "info", message: "ABC tuplets are read as ordinary notes" });
      }
      index += 1;
      continue;
    }
    if (char === "[" && segment[index + 1] !== "|") {
      const end = segment.indexOf("]", index + 1);
      if (end === -1) { diagnostics.push({ code: "ABC_UNCLOSED_CHORD", severity: "warning", message: "ABC chord has no closing bracket" }); break; }
      const inner = segment.slice(index + 1, end);
      const pitches: Pitch[] = [];
      for (const match of inner.matchAll(/(\^+|_{1,2}|=)?([A-Ga-g])([,']*)/g)) {
        const parsed = notePitch(match[2]!, match[1] ?? "", (match[3]!.match(/'/g) ?? []).length - (match[3]!.match(/,/g) ?? []).length, accidentals);
        if (parsed !== undefined) pitches.push(parsed);
      }
      let cursor = end + 1;
      const lengthMatch = /^(\d+(?:\/\d*)?|\/\d*|>|<)/.exec(segment.slice(cursor));
      const length = lengthMatch === null ? defaultLength : multiplyFractions(defaultLength, parseLength(lengthMatch[1]!) ?? fraction(1, 1));
      if (lengthMatch !== null) cursor += lengthMatch[1]!.length;
      if (pitches.length > 0) notes.push({ pitches, rest: false, length, tie: false, tieStop: false });
      index = cursor;
      continue;
    }
    if (char === "z" || char === "x" || char === "Z" || char === "X") {
      index += 1;
      const lengthMatch = /^(\d+(?:\/\d*)?|\/\d*)/.exec(segment.slice(index));
      const length = lengthMatch === null ? defaultLength : multiplyFractions(defaultLength, parseLength(lengthMatch[1]!) ?? fraction(1, 1));
      if (lengthMatch !== null) index += lengthMatch[1]!.length;
      notes.push({ pitches: [], rest: true, length, tie: false, tieStop: false });
      continue;
    }
    const match = /^(\^+|_{1,2}|=)?([A-Ga-g])([,']*)(\d+(?:\/\d*)?|\/\d*|>|<)?(-)?/.exec(segment.slice(index));
    if (match === null) { index += 1; continue; }
    const parsedPitch = notePitch(match[2]!, match[1] ?? "", (match[3]!.match(/'/g) ?? []).length - (match[3]!.match(/,/g) ?? []).length, accidentals);
    const length = match[4] === undefined ? defaultLength : multiplyFractions(defaultLength, parseLength(match[4]) ?? fraction(1, 1));
    notes.push({ pitches: parsedPitch === undefined ? [] : [parsedPitch], rest: parsedPitch === undefined, length, tie: match[5] === "-", tieStop: false });
    index += match[0].length;
  }
  for (let index = 1; index < notes.length; index += 1) {
    if (notes[index - 1]!.tie && !notes[index]!.rest) notes[index] = { ...notes[index]!, tieStop: true };
  }
  return notes;
}

export function readAbc(source: string, options: ReadOptions = {}): ReadResult {
  const { headers, body, diagnostics } = parseHeader(source);
  const meter = parseMeter(headers.get("M"), diagnostics);
  const defaultLengthText = headers.get("L") ?? (meter.beatUnit >= 8 ? "1/8" : "1/8");
  const defaultLength = parseLength(defaultLengthText) ?? fraction(1, 8);
  const key = parseKey(headers.get("K"), diagnostics);
  const tempo = parseTempo(headers.get("Q"));
  const title = headers.get("T") ?? "Untitled ABC";
  const measures: Measure[] = [];
  const segments = body.split(/\|\]|:\|:?|\[\||\|{1,2}/).map((segment) => segment.trim()).filter((segment) => segment.length > 0);
  for (const [measureIndex, segment] of segments.entries()) {
    const events: ScoreEvent[] = [];
    let cursor = fraction(0, 1);
    const parsed = parseNotes(segment, defaultLength, diagnostics);
    for (const [eventIndex, note] of parsed.entries()) {
      const id = `abc-m${measureIndex + 1}-e${eventIndex + 1}`;
      const writtenDuration = writtenDurationFromLength(note.length);
      const tie = note.tie || note.tieStop
        ? { ...(note.tie ? { start: true } : {}), ...(note.tieStop ? { stop: true } : {}) }
        : undefined;
      const event = note.rest
        ? makeRest({ id, position: cursor, writtenDuration })
        : note.pitches.length > 1
          ? makeChord({ id, position: cursor, writtenDuration, pitches: note.pitches, ...(tie === undefined ? {} : { toneTies: note.pitches.map(() => tie) }) })
          : makeNote({ id, position: cursor, writtenDuration, pitch: note.pitches[0]!, ...(tie === undefined ? {} : { tie }) });
      events.push(event);
      cursor = addFractions(cursor, note.length);
    }
    if (events.length === 0) events.push(makeRest({ id: `abc-m${measureIndex + 1}-e1`, position: fraction(0, 1), writtenDuration: makeWrittenDuration(1) }));
    measures.push(makeMeasure({
      id: `abc-m${measureIndex + 1}`, number: String(measureIndex + 1),
      length: fraction(meter.beats, meter.beatUnit),
      attributes: makeAttributes({ clef: makeClef("G", 2), key, time: meter, ...(tempo === undefined ? {} : { tempo: makeTempo(tempo.beatsPerMinute, tempo.beatUnit) }) }),
      voices: [makeVoice({ id: `abc-m${measureIndex + 1}-v1`, number: 1, events })],
    }));
  }
  if (measures.length === 0) measures.push(makeMeasure({ id: "abc-m1", number: "1", length: fraction(meter.beats, meter.beatUnit), attributes: makeAttributes({ clef: makeClef("G", 2), key, time: meter }), voices: [makeVoice({ id: "abc-m1-v1", number: 1, events: [] })] }));
  const stringSetup = abcStringSetup(source);
  const part = makePart({ id: "abc-part", name: "Melody", instrumentId: "instrument-abc", ...(stringSetup === undefined ? {} : { stringSetup }), staves: [makeStaff({ id: "abc-staff", number: 1, measures })] });
  const composer = headers.get("C");
  const score: ScoreDocument = makeScore({
    id: "abc-score", title, ...(composer === undefined ? {} : { composer }),
    instruments: [makeInstrument({ id: "instrument-abc", name: "Melody" })], parts: [part],
  });
  diagnostics.push(...validateScore(score));
  const finalized = finalizeStringFrets(score);
  diagnostics.push(...finalized.diagnostics);
  return { format: "abc", score: finalized.score, diagnostics };
}
