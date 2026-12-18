import { addFractions, fraction, multiplyFractions, type Fraction } from "../fraction.js";
import type { Barline, ChordSymbol, Clef, Diagnostic, KeySignature, Measure, ScoreDocument, ScoreEvent, StringSetup, TimeSignature, Voice } from "../model.js";
import { makeAttributes, makeBarline, makeChord, makeClef, makeInstrument, makeKey, makeMeasure, makeNote, makePart, makePitch, makeRest, makeScore, makeStaff, makeTempo, makeTime, makeVoice, makeWrittenDuration } from "../build.js";
import type { DurationBase, TupletRatio, WrittenDuration } from "../duration.js";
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
  let firstVoiceSeen = false;
  for (const line of source.split(/\r?\n/)) {
    const midi = /^%%\s*MIDI\s+program\s+(\d+)\b/i.exec(line.trim());
    if (midi !== null) program = Number(midi[1]);
    const instrument = /^(?:%%|I:)\s*instrument\s+(.+)$/i.exec(line.trim());
    if (instrument !== null) name = instrument[1]!.trim();
    if (/^%%\s*guitar\b/i.test(line.trim())) name = "Guitar";
    const voice = /^V:\s*([^\s]+.*)$/i.exec(line.trim());
    if (voice !== null && !firstVoiceSeen) {
      firstVoiceSeen = true;
      const voiceName = /(?:^|\s)name=("([^"]*)"|([^\s]+))/.exec(voice[1]!);
      const value = voiceName?.[2] ?? voiceName?.[3];
      if (value !== undefined && /\b(guitar|bass)\b/i.test(value)) name = value;
    }
  }
  return resolveStringSetup(name, program);
}

interface AbcVoiceSection {
  readonly id: string;
  readonly name?: string;
  readonly clef?: Clef;
  readonly headers: Map<string, string>;
  readonly body: string;
}

function parseAbcClef(value: string | undefined, diagnostics: Diagnostic[]): Clef {
  if (value === undefined) return makeClef("G", 2);
  const normalized = value.trim().toLowerCase();
  const match = /^(treble|bass|alto|tenor|soprano|mezzosoprano|mezzo-soprano|baritone|perc|percussion|none)(?:([+-^_])(8))?(\d)?$/.exec(normalized);
  if (match === null) {
    diagnostics.push({ code: "ABC_UNSUPPORTED_CLEF", severity: "warning", message: `ABC clef ${value} is not supported; treble is used` });
    return makeClef("G", 2);
  }
  const base = match[1]!;
  const octaveChange = match[2] === undefined ? undefined : match[2] === "+" || match[2] === "^" ? 1 : -1;
  if (base === "perc" || base === "percussion") return makeClef("percussion", undefined, octaveChange);
  if (base === "none") return makeClef("none", undefined, octaveChange);
  if (base === "treble") return makeClef("G", match[4] === undefined ? 2 : Number(match[4]), octaveChange);
  if (base === "bass") return makeClef("F", match[4] === undefined ? 4 : Number(match[4]), octaveChange);
  const namedLine: Readonly<Record<string, number>> = { soprano: 1, "mezzo-soprano": 2, mezzosoprano: 2, alto: 3, tenor: 4, baritone: 5 };
  return makeClef("C", match[4] === undefined ? namedLine[base]! : Number(match[4]), octaveChange);
}

function defaultTupletNormal(actual: number): number {
  if (actual === 2 || actual === 4 || actual === 8) return 3;
  if (actual === 3 || actual === 5 || actual === 6 || actual === 7) return 2;
  return actual;
}

interface AbcDocument {
  readonly headers: Map<string, string>;
  readonly voices: readonly AbcVoiceSection[];
  readonly diagnostics: readonly Diagnostic[];
}

function parseHeader(source: string): AbcDocument {
  const headers = new Map<string, string>();
  const diagnostics: Diagnostic[] = [];
  let inBody = false;
  let currentVoice: { id: string; name?: string; clef?: Clef; headers: Map<string, string>; lines: string[] } | undefined;
  const voices: { id: string; name?: string; clef?: Clef; headers: Map<string, string>; lines: string[] }[] = [];
  const defaultBody: string[] = [];
  const flushVoice = (): void => {
    if (currentVoice !== undefined) voices.push(currentVoice);
    currentVoice = undefined;
  };
  const startVoice = (id: string, fields: string): void => {
    flushVoice();
    const nameMatch = /(?:^|\s)name=("([^"]*)"|([^\s]+))/.exec(fields);
    const name = nameMatch === null ? undefined : nameMatch[2] ?? nameMatch[3];
    const clefMatch = /(?:^|\s)clef=([^\s]+)/.exec(fields);
    const clef = clefMatch === null ? undefined : parseAbcClef(clefMatch[1], diagnostics);
    currentVoice = { id, ...(name === undefined ? {} : { name }), ...(clef === undefined ? {} : { clef }), headers: new Map(), lines: [] };
  };
  for (const line of source.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith("%%") || /^I:/.test(trimmed)) continue;
    if (/^w:/i.test(trimmed)) {
      diagnostics.push({ code: "ABC_UNSUPPORTED_LYRIC_LINE", severity: "warning", message: "ABC w: lyric lines are not mapped to notes" });
      continue;
    }
    const voice = /^V:\s*(\S+)(?:\s+(.*))?$/.exec(trimmed);
    if (voice !== null) {
      startVoice(voice[1]!, voice[2] ?? "");
      continue;
    }
    if (!inBody) {
      const match = /^([A-Za-z]):\s*(.*)$/.exec(line);
      if (match !== null) {
        headers.set(match[1]!.toUpperCase(), match[2]!.trim());
        if (match[1]!.toUpperCase() === "K") {
          const clefMatch = /(?:^|\s)clef=([^\s]+)/.exec(match[2]!);
          if (clefMatch !== null) headers.set("CLEF", clefMatch[1]!);
          inBody = true;
        }
        continue;
      }
    } else {
      const field = /^([MLKQ]):\s*(.*)$/.exec(trimmed);
      if (field !== null && currentVoice !== undefined) {
        const fieldName = field[1]!.toUpperCase();
        if (fieldName === "M" || fieldName === "K") {
          diagnostics.push({ code: "ABC_MIDSCORE_ATTRIBUTE_CHANGE", severity: "warning", message: `ABC mid-score ${fieldName}: change is not applied measure by measure; the voice's last value is used` });
        }
        currentVoice.headers.set(fieldName, field[2]!.trim());
        if (fieldName === "K") {
          const clefMatch = /(?:^|\s)clef=([^\s]+)/.exec(field[2]!);
          if (clefMatch !== null) currentVoice.clef = parseAbcClef(clefMatch[1], diagnostics);
        }
        continue;
      }
    }
    if (currentVoice !== undefined) currentVoice.lines.push(line);
    else if (inBody || line.trim().length > 0) defaultBody.push(line);
  }
  flushVoice();
  if (voices.length === 0) voices.push({ id: "1", headers: new Map(), lines: defaultBody });
  if (!headers.has("K")) diagnostics.push({ code: "ABC_MISSING_KEY", severity: "warning", message: "ABC has no K: header; C major is used" });
  return {
    headers,
    diagnostics,
    voices: voices.map((voice) => ({
      id: voice.id,
      ...(voice.name === undefined ? {} : { name: voice.name }),
      ...(voice.clef === undefined ? {} : { clef: voice.clef }),
      headers: voice.headers,
      body: voice.lines.join("\n"),
    })),
  };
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
  const cleaned = (value.trim().split(/\s+/)[0] ?? "").replace(/\s+/g, "");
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

function writtenDurationFromLength(length: Fraction, tuplet?: TupletRatio): WrittenDuration {
  const plain = tuplet === undefined ? length : multiplyFractions(length, fraction(tuplet.actual, tuplet.normal));
  for (const base of [1, 2, 4, 8, 16, 32, 64, 128] as const) {
    if (Math.abs(plain.numerator * base - plain.denominator) < 1e-9) return makeWrittenDuration(base, tuplet === undefined ? {} : { tuplet });
    if (Math.abs(plain.numerator * 2 * base - 3 * plain.denominator) < 1e-9) return makeWrittenDuration(base, { dots: 1, ...(tuplet === undefined ? {} : { tuplet }) });
  }
  return makeWrittenDuration(4, tuplet === undefined ? {} : { tuplet });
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
  readonly tuplet?: TupletRatio;
}

interface ParsedChordSymbol {
  readonly value: string;
  readonly noteIndex: number;
}

interface ParsedNotes {
  readonly notes: readonly ParsedNote[];
  readonly chordSymbols: readonly ParsedChordSymbol[];
}

interface LengthToken {
  readonly length?: Fraction;
  readonly broken?: ">" | "<";
  readonly brokenCount: number;
}

function readLengthToken(segment: string, index: number): { readonly token: LengthToken; readonly next: number } {
  const match = /^(\d+(?:\/\d*)?|\/\d*)?((?:>|<)+)?/.exec(segment.slice(index));
  if (match === null || (match[1] === undefined && match[2] === undefined)) return { token: { brokenCount: 0 }, next: index };
  const brokenText = match[2] ?? "";
  const broken = brokenText.startsWith(">") ? ">" : brokenText.startsWith("<") ? "<" : undefined;
  const length = match[1] === undefined ? undefined : parseLength(match[1]);
  return {
    token: { ...(length === undefined ? {} : { length }), ...(broken === undefined ? {} : { broken }), brokenCount: brokenText.length },
    next: index + match[0].length,
  };
}

function applyBroken(length: Fraction, token: LengthToken, pending: { factor: Fraction }): Fraction {
  let result = length;
  if (pending.factor.numerator !== pending.factor.denominator) result = multiplyFractions(result, pending.factor);
  pending.factor = fraction(1, 1);
  if (token.broken !== undefined) {
    const step = 2 ** Math.max(1, token.brokenCount);
    result = multiplyFractions(result, fraction(token.broken === ">" ? 1 : step, token.broken === ">" ? step : 1));
    pending.factor = fraction(token.broken === ">" ? step : 1, token.broken === ">" ? 1 : step);
  }
  return result;
}

function parseNotes(segment: string, defaultLength: Fraction, diagnostics: Diagnostic[]): ParsedNotes {
  const notes: ParsedNote[] = [];
  const chordSymbols: ParsedChordSymbol[] = [];
  const accidentals = new Map<PitchStep, number>();
  const pending = { factor: fraction(1, 1) };
  let activeTuplet: { actual: number; normal: number; remaining: number } | undefined;
  const applyTuplet = (length: Fraction): { length: Fraction; tuplet?: TupletRatio } => {
    if (activeTuplet === undefined) return { length };
    const { actual, normal } = activeTuplet;
    activeTuplet.remaining -= 1;
    if (activeTuplet.remaining <= 0) activeTuplet = undefined;
    return { length: multiplyFractions(length, fraction(normal, actual)), tuplet: { actual, normal } };
  };
  let index = 0;
  while (index < segment.length) {
    const char = segment[index]!;
    if (/\s/.test(char)) { index += 1; continue; }
    if (char === "!" || char === "+") {
      const end = segment.indexOf(char, index + 1);
      const decoration = end === -1 ? segment.slice(index + 1) : segment.slice(index + 1, end);
      diagnostics.push({ code: "ABC_UNSUPPORTED_DECORATION", severity: "warning", message: `ABC decoration ${char}${decoration}${end === -1 ? "" : char} is not drawn` });
      index = end === -1 ? segment.length : end + 1;
      continue;
    }
    if (char === "{") {
      const end = segment.indexOf("}", index + 1);
      const grace = end === -1 ? segment.slice(index + 1) : segment.slice(index + 1, end);
      diagnostics.push({ code: "ABC_UNSUPPORTED_GRACE", severity: "warning", message: `ABC grace group {${grace}} is not represented in the score model` });
      index = end === -1 ? segment.length : end + 1;
      continue;
    }
    if (char === "~" || char === "H" || char === "h" || char === "u" || char === "v") {
      diagnostics.push({ code: "ABC_UNSUPPORTED_DECORATION", severity: "warning", message: `ABC decoration ${char} is not drawn` });
      index += 1;
      continue;
    }
    if (char === "\"") {
      const end = segment.indexOf("\"", index + 1);
      if (end === -1) { diagnostics.push({ code: "ABC_UNCLOSED_ANNOTATION", severity: "warning", message: "ABC annotation has no closing quote" }); break; }
      const value = segment.slice(index + 1, end).trim();
      if (value.length > 0) chordSymbols.push({ value, noteIndex: notes.length });
      index = end + 1;
      continue;
    }
    if (char === "(" || char === ")") {
      if (char === ")") {
        activeTuplet = undefined;
        index += 1;
        continue;
      }
      const tuplet = /^\((\d+)(?::(\d*))?(?::(\d*))?/.exec(segment.slice(index));
      if (tuplet === null) {
        index += 1;
        continue;
      }
      const actual = Number(tuplet[1]);
      const normal = tuplet[2] === undefined || tuplet[2] === "" ? defaultTupletNormal(actual) : Number(tuplet[2]);
      const remaining = tuplet[3] === undefined || tuplet[3] === "" ? actual : Number(tuplet[3]);
      if (!Number.isSafeInteger(actual) || actual <= 0 || !Number.isSafeInteger(normal) || normal <= 0 || !Number.isSafeInteger(remaining) || remaining <= 0) {
        diagnostics.push({ code: "ABC_INVALID_TUPLET", severity: "warning", message: "ABC tuplet count is invalid; the bracket is skipped" });
      } else {
        activeTuplet = { actual, normal, remaining };
      }
      index += tuplet[0].length;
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
      const lengthToken = readLengthToken(segment, end + 1);
      const base = lengthToken.token.length ?? fraction(1, 1);
      const rawLength = applyBroken(multiplyFractions(defaultLength, base), lengthToken.token, pending);
      const tuplet = applyTuplet(rawLength);
      if (pitches.length > 0) notes.push({ pitches, rest: false, length: tuplet.length, tie: false, tieStop: false, ...(tuplet.tuplet === undefined ? {} : { tuplet: tuplet.tuplet }) });
      index = lengthToken.next;
      continue;
    }
    if (char === "z" || char === "x" || char === "Z" || char === "X") {
      index += 1;
      const lengthToken = readLengthToken(segment, index);
      const base = lengthToken.token.length ?? fraction(1, 1);
      const rawLength = char === "Z" || char === "X"
        ? multiplyFractions(defaultLength, fraction(8, 1))
        : applyBroken(multiplyFractions(defaultLength, base), lengthToken.token, pending);
      if (lengthToken.token.broken === undefined && char !== "Z" && char !== "X") pending.factor = fraction(1, 1);
      const tuplet = char === "Z" || char === "X" ? { length: rawLength } : applyTuplet(rawLength);
      notes.push({ pitches: [], rest: true, length: tuplet.length, tie: false, tieStop: false, ...(tuplet.tuplet === undefined ? {} : { tuplet: tuplet.tuplet }) });
      index = lengthToken.next;
      continue;
    }
    const match = /^(\^+|_{1,2}|=)?([A-Ga-g])([,']*)/.exec(segment.slice(index));
    if (match === null) { index += 1; continue; }
    index += match[0].length;
    const parsedPitch = notePitch(match[2]!, match[1] ?? "", (match[3]!.match(/'/g) ?? []).length - (match[3]!.match(/,/g) ?? []).length, accidentals);
    const lengthToken = readLengthToken(segment, index);
    const base = lengthToken.token.length ?? fraction(1, 1);
    const rawLength = applyBroken(multiplyFractions(defaultLength, base), lengthToken.token, pending);
    const tuplet = applyTuplet(rawLength);
    const tie = /^-/.test(segment.slice(lengthToken.next));
    if (tie) index = lengthToken.next + 1;
    else index = lengthToken.next;
    notes.push({ pitches: parsedPitch === undefined ? [] : [parsedPitch], rest: parsedPitch === undefined, length: tuplet.length, tie, tieStop: false, ...(tuplet.tuplet === undefined ? {} : { tuplet: tuplet.tuplet }) });
  }
  for (let noteIndex = 1; noteIndex < notes.length; noteIndex += 1) {
    if (notes[noteIndex - 1]!.tie && !notes[noteIndex]!.rest) notes[noteIndex] = { ...notes[noteIndex]!, tieStop: true };
  }
  return { notes, chordSymbols };
}

interface AbcMeasureChunk {
  readonly segment: string;
  readonly barlines: readonly Barline[];
}

function splitAbcMeasures(body: string): AbcMeasureChunk[] {
  const tokens = body.split(/(\|]|\|\||:\||\|:|::|\[\||\|)/);
  const chunks: AbcMeasureChunk[] = [];
  let current: { segment: string; barlines: Barline[] } | undefined;
  let pendingLeft: Barline | undefined;
  let activeEnding: string | undefined;
  const startCurrent = (text: string): void => {
    let segment = text.trim();
    if (segment.length === 0) return;
    const barlines: Barline[] = [];
    if (pendingLeft !== undefined) { barlines.push(pendingLeft); pendingLeft = undefined; }
    const ending = /^\[(\d+(?:,\d+)*)\s*/.exec(segment);
    if (ending !== null) {
      activeEnding = ending[1]!;
      segment = segment.slice(ending[0].length).trim();
      barlines.push(makeBarline({ location: "left", endings: [{ number: activeEnding, type: "start" }] }));
    }
    if (segment.length > 0) current = { segment, barlines };
  };
  for (const token of tokens) {
    if (!/^(\|]|\|\||:\||\|:|::|\[\||\|)$/.test(token)) {
      startCurrent(token);
      continue;
    }
    if (current !== undefined) {
      if (token === ":|" || token === "::") {
        current.barlines.push(makeBarline({ location: "right", repeat: { direction: "backward" }, ...(activeEnding === undefined ? {} : { endings: [{ number: activeEnding, type: "stop" }] }) }));
      } else if (token === "|]") {
        current.barlines.push(makeBarline({ location: "right", style: "light-heavy" }));
      } else if (token === "||") {
        current.barlines.push(makeBarline({ location: "right", style: "light-light" }));
      }
      if (activeEnding !== undefined && token !== ":|" && token !== "::") {
        current.barlines.push(makeBarline({ location: "right", endings: [{ number: activeEnding, type: "stop" }] }));
        activeEnding = undefined;
      }
      if (current.segment.length > 0) chunks.push({ segment: current.segment, barlines: current.barlines });
      current = undefined;
    }
    if (token === "|:" || token === "::") pendingLeft = makeBarline({ location: "left", repeat: { direction: "forward" } });
    if (token === ":|" || token === "::") activeEnding = undefined;
  }
  if (current !== undefined && current.segment.length > 0) {
    if (activeEnding !== undefined) current.barlines.push(makeBarline({ location: "right", endings: [{ number: activeEnding, type: "stop" }] }));
    chunks.push({ segment: current.segment, barlines: current.barlines });
  }
  return chunks;
}

interface AbcVoiceData {
  readonly number: number;
  readonly name?: string;
  readonly clef: Clef;
  readonly meter: TimeSignature;
  readonly key: KeySignature;
  readonly tempo?: { readonly beatsPerMinute: number; readonly beatUnit: number };
  readonly measures: readonly { events: readonly ScoreEvent[]; chordSymbols: readonly ChordSymbol[]; barlines: readonly Barline[] }[];
}

export function readAbc(source: string, options: ReadOptions = {}): ReadResult {
  const document = parseHeader(source);
  const diagnostics: Diagnostic[] = [...document.diagnostics];
  const title = document.headers.get("T") ?? "Untitled ABC";
  const composer = document.headers.get("C");
  const stringSetup = abcStringSetup(source);
  const voiceData: AbcVoiceData[] = document.voices.map((voice, voiceIndex) => {
    const meter = parseMeter(voice.headers.get("M") ?? document.headers.get("M"), diagnostics);
    const defaultLengthText = voice.headers.get("L") ?? document.headers.get("L") ?? (meter.beatUnit >= 8 ? "1/8" : "1/8");
    const defaultLength = parseLength(defaultLengthText) ?? fraction(1, 8);
    const key = parseKey(voice.headers.get("K") ?? document.headers.get("K"), diagnostics);
    const clef = voice.clef ?? parseAbcClef(document.headers.get("CLEF"), diagnostics);
    const tempo = parseTempo(voice.headers.get("Q") ?? document.headers.get("Q"));
    const chunks = splitAbcMeasures(voice.body);
    const measures = chunks.map((chunk, measureIndex) => {
      const parsed = parseNotes(chunk.segment, defaultLength, diagnostics);
      const events: ScoreEvent[] = [];
      const symbols: ChordSymbol[] = [];
      let cursor = fraction(0, 1);
      let symbolIndex = 0;
      for (const [eventIndex, note] of parsed.notes.entries()) {
        while (symbolIndex < parsed.chordSymbols.length && parsed.chordSymbols[symbolIndex]!.noteIndex === eventIndex) {
          const symbol = parsed.chordSymbols[symbolIndex]!;
          symbols.push({ id: `abc-v${voiceIndex + 1}-m${measureIndex + 1}-h${symbolIndex + 1}`, position: cursor, value: symbol.value });
          symbolIndex += 1;
        }
        const id = `abc-v${voiceIndex + 1}-m${measureIndex + 1}-e${eventIndex + 1}`;
        const writtenDuration = writtenDurationFromLength(note.length, note.tuplet);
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
      while (symbolIndex < parsed.chordSymbols.length) {
        const symbol = parsed.chordSymbols[symbolIndex]!;
        symbols.push({ id: `abc-v${voiceIndex + 1}-m${measureIndex + 1}-h${symbolIndex + 1}`, position: cursor, value: symbol.value });
        symbolIndex += 1;
      }
      if (events.length === 0) events.push(makeRest({ id: `abc-v${voiceIndex + 1}-m${measureIndex + 1}-e1`, position: fraction(0, 1), writtenDuration: makeWrittenDuration(1) }));
      return { events, chordSymbols: symbols, barlines: chunk.barlines };
    });
    return { number: voiceIndex + 1, ...(voice.name === undefined ? {} : { name: voice.name }), clef, meter, key, ...(tempo === undefined ? {} : { tempo }), measures };
  });
  const first = voiceData[0]!;
  const measureCount = Math.max(0, ...voiceData.map((voice) => voice.measures.length));
  const sameClef = (left: Clef, right: Clef): boolean => left.sign === right.sign && left.line === right.line && left.octaveChange === right.octaveChange;
  const sameKeySignature = (left: KeySignature, right: KeySignature): boolean => left.fifths === right.fifths && (left.mode ?? "major") === (right.mode ?? "major");
  const distinctStaves = voiceData.some((voice, voiceIndex) => voiceIndex > 0
    && (!sameClef(voice.clef, first.clef)
      || !sameKeySignature(voice.key, first.key)
      || voice.meter.beats !== first.meter.beats
      || voice.meter.beatUnit !== first.meter.beatUnit));
  let staves: ReturnType<typeof makeStaff>[];
  if (distinctStaves) {
    staves = voiceData.map((voice, voiceIndex) => {
      const staffMeasures: Measure[] = [];
      for (let measureIndex = 0; measureIndex < measureCount; measureIndex += 1) {
        const data = voice.measures[measureIndex];
        staffMeasures.push(makeMeasure({
          id: `abc-v${voiceIndex + 1}-m${measureIndex + 1}`, number: String(measureIndex + 1),
          length: fraction(voice.meter.beats, voice.meter.beatUnit),
          attributes: makeAttributes({
            clef: voice.clef, key: voice.key, time: voice.meter,
            ...(voiceIndex === 0 && measureIndex === 0 && voice.tempo !== undefined ? { tempo: makeTempo(voice.tempo.beatsPerMinute, voice.tempo.beatUnit) } : {}),
          }),
          voices: [makeVoice({ id: `abc-m${measureIndex + 1}-v${voiceIndex + 1}`, number: voice.number, events: data?.events ?? [] })],
          ...(data?.barlines.length === 0 || data?.barlines === undefined ? {} : { barlines: data.barlines }),
          ...(data?.chordSymbols.length === 0 || data?.chordSymbols === undefined ? {} : { chordSymbols: data.chordSymbols }),
        }));
      }
      if (staffMeasures.length === 0) staffMeasures.push(makeMeasure({ id: `abc-v${voiceIndex + 1}-m1`, number: "1", length: fraction(voice.meter.beats, voice.meter.beatUnit), attributes: makeAttributes({ clef: voice.clef, key: voice.key, time: voice.meter }), voices: [makeVoice({ id: `abc-m1-v${voiceIndex + 1}`, number: voice.number, events: [] })] }));
      return makeStaff({ id: `abc-staff-${voiceIndex + 1}`, number: voiceIndex + 1, measures: staffMeasures });
    });
  } else {
    const measures: Measure[] = [];
    for (let measureIndex = 0; measureIndex < measureCount; measureIndex += 1) {
      const measureVoices = voiceData.map((voice, voiceIndex) => {
        const data = voice.measures[measureIndex];
        return makeVoice({ id: `abc-m${measureIndex + 1}-v${voiceIndex + 1}`, number: voice.number, events: data?.events ?? [] });
      });
      const primary = voiceData[0]!.measures[measureIndex];
      const barlines = [...(primary?.barlines ?? [])];
      const chordSymbols = voiceData.flatMap((voice) => voice.measures[measureIndex]?.chordSymbols ?? []);
      measures.push(makeMeasure({
        id: `abc-m${measureIndex + 1}`, number: String(measureIndex + 1),
        length: fraction(first.meter.beats, first.meter.beatUnit),
        attributes: makeAttributes({ clef: first.clef, key: first.key, time: first.meter, ...(first.tempo === undefined ? {} : { tempo: makeTempo(first.tempo.beatsPerMinute, first.tempo.beatUnit) }) }),
        voices: measureVoices,
        ...(barlines.length === 0 ? {} : { barlines }),
        ...(chordSymbols.length === 0 ? {} : { chordSymbols }),
      }));
    }
    if (measures.length === 0) measures.push(makeMeasure({ id: "abc-m1", number: "1", length: fraction(first.meter.beats, first.meter.beatUnit), attributes: makeAttributes({ clef: first.clef, key: first.key, time: first.meter }), voices: [makeVoice({ id: "abc-m1-v1", number: 1, events: [] })] }));
    staves = [makeStaff({ id: "abc-staff", number: 1, measures })];
  }
  const part = makePart({ id: "abc-part", name: first.name ?? "Melody", instrumentId: "instrument-abc", ...(stringSetup === undefined ? {} : { stringSetup }), staves });
  const score: ScoreDocument = makeScore({
    id: "abc-score", title, ...(composer === undefined ? {} : { composer }),
    instruments: [makeInstrument({ id: "instrument-abc", name: first.name ?? "Melody" })], parts: [part],
  });
  diagnostics.push(...validateScore(score));
  const finalized = finalizeStringFrets(score);
  diagnostics.push(...finalized.diagnostics);
  return { format: "abc", score: finalized.score, diagnostics };
}
