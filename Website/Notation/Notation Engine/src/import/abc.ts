import type { Diagnostic } from "../diagnostics.js";
import type {
  BarlineMark,
  ChordEvent,
  GraceNote,
  LyricSyllable,
  Measure,
  NoteEvent,
  Part,
  RestEvent,
  ScoreDocument,
  ScoreEvent,
} from "../document/model.js";
import { validateScore } from "../document/model.js";
import {
  addTimingPositions,
  duration,
  effectiveTimingDuration,
  timingPosition,
  type Clef,
  type KeySignature,
  type Meter,
  type Pitch,
  type Tempo,
  type TimingPosition,
  type WrittenDuration,
} from "../music/primitives.js";
import type { MusicXmlParseOptions } from "./musicxml.js";

export interface AbcParseResult {
  readonly document: ScoreDocument | null;
  readonly diagnostics: readonly Diagnostic[];
}

const DEFAULT_METER: Meter = { beats: 4, beatUnit: 4 };
const DEFAULT_KEY: KeySignature = { fifths: 0, mode: "major" };
const DEFAULT_CLEF: Clef = { sign: "G", line: 2 };
const DEFAULT_LENGTH: WrittenDuration = { numerator: 1, denominator: 8 };

const MAJOR_FIFTHS: Readonly<Record<string, number>> = {
  C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, "F#": 6, "C#": 7, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7,
};

const MINOR_FIFTHS: Readonly<Record<string, number>> = {
  A: 0, E: 1, B: 2, "F#": 3, "C#": 4, "G#": 5, "D#": 6, "A#": 7, D: -1, G: -2, C: -3, F: -4, Bb: -5, Eb: -6, Ab: -7,
};

const SHARP_ORDER = ["F", "C", "G", "D", "A", "E", "B"] as const;
const FLAT_ORDER = ["B", "E", "A", "D", "G", "C", "F"] as const;

const DECORATIONS: Readonly<Record<string, string>> = {
  staccato: "staccato",
  staccatissimo: "staccatissimo",
  accent: "accent",
  marcato: "marcato",
  tenuto: "tenuto",
};

interface AbcHeader {
  readonly title: string;
  readonly meter: Meter;
  readonly key: KeySignature;
  readonly clef: Clef;
  readonly defaultLength: WrittenDuration;
  readonly tempo?: Tempo;
}

type LyricEvent = (NoteEvent | ChordEvent) & { lyricSyllables?: LyricSyllable[]; lyrics?: string[] };

interface LengthSuffix {
  readonly numerator: number;
  readonly denominator: number;
  readonly next: number;
}

export function parseAbc(source: string, options: MusicXmlParseOptions = {}): AbcParseResult {
  const diagnostics: Diagnostic[] = [];
  const limit = options.maxInputBytes ?? 5 * 1024 * 1024;
  if (new TextEncoder().encode(source).byteLength > limit) {
    diagnostics.push({ severity: "error", code: "ABC_INPUT_LIMIT_EXCEEDED", message: `ABC input exceeds ${limit} UTF-8 bytes` });
    return { document: null, diagnostics };
  }
  const lines = source.split(/\r?\n/);
  const headers = new Map<string, string[]>();
  let bodyStart = -1;
  for (let index = 0; index < lines.length; index += 1) {
    const line = (lines[index] ?? "").trim();
    if (line.length === 0 || line.startsWith("%")) continue;
    const match = /^([A-Za-z]):\s*(.*)$/.exec(line);
    if (match === null) {
      if (bodyStart < 0) {
        if (headers.size > 0) diagnostics.push({ severity: "error", code: "MISSING_ABC_KEY", message: "ABC input must contain a K: key field before the music body", line: index + 1, column: 1 });
        else diagnostics.push({ severity: "error", code: "INVALID_ABC_HEADER", message: "ABC header lines must start with a field letter and a colon", line: index + 1, column: 1 });
        return { document: null, diagnostics };
      }
      continue;
    }
    const field = (match[1] ?? "").toUpperCase();
    const value = match[2] ?? "";
    if (field === "K") {
      headers.set("K", [...(headers.get("K") ?? []), value]);
      bodyStart = index + 1;
      break;
    }
    headers.set(field, [...(headers.get(field) ?? []), value]);
  }
  if (bodyStart < 0) {
    diagnostics.push({ severity: "error", code: "MISSING_ABC_KEY", message: "ABC input must contain a K: key field" });
    return { document: null, diagnostics };
  }
  if (first(headers, "X") === undefined) diagnostics.push({ severity: "warning", code: "MISSING_ABC_REFERENCE", message: "ABC tune has no X: reference field" });
  if ((headers.get("V")?.length ?? 0) > 1) diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_VOICE", message: "Multiple ABC voices are outside the bounded adapter; the first voice is read" });
  const header = buildHeader(headers, diagnostics);
  const measures: Measure[] = [];
  let measureIndex = 0;
  let lastNoteRefs: LyricEvent[] | null = null;
  for (let index = bodyStart; index < lines.length; index += 1) {
    const line = (lines[index] ?? "").trim();
    if (line.length === 0 || line.startsWith("%")) continue;
    if (line.startsWith("w:")) {
      if (lastNoteRefs === null) diagnostics.push({ severity: "warning", code: "ABC_LYRIC_WITHOUT_MUSIC", message: "ABC lyric line has no preceding music line", line: index + 1, column: 1 });
      else {
        assignLyrics(lastNoteRefs, parseLyricLine(line.slice(2)), index + 1, diagnostics);
        lastNoteRefs = null;
      }
      continue;
    }
    if (line.startsWith("V:")) {
      const voice = line.slice(2).trim();
      if (voice.length > 0 && voice !== "1") diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_VOICE", message: `ABC voice ${voice} is outside the bounded single-voice adapter`, line: index + 1, column: 1 });
      continue;
    }
    if (/^[A-Za-z]:/.test(line)) {
      diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_FIELD", message: `ABC field ${line.slice(0, 2)} after K: is outside the bounded adapter`, line: index + 1, column: 1 });
      continue;
    }
    if (line.startsWith("%%")) {
      diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_DIRECTIVE", message: "ABC %% directives are outside the bounded adapter", line: index + 1, column: 1 });
      continue;
    }
    const parsed = parseMusicLine(line, header, measureIndex, index + 1, diagnostics);
    measures.push(...parsed.measures);
    measureIndex += parsed.measures.length;
    lastNoteRefs = parsed.noteRefs;
  }
  if (measures.length === 0) {
    diagnostics.push({ severity: "error", code: "MISSING_ABC_MEASURE", message: "ABC input must contain at least one measure" });
    return { document: null, diagnostics };
  }
  const part: Part = {
    id: "part-1",
    name: header.title,
    staves: [{ id: "part-1-staff-1", name: header.title, measures }],
  };
  const document: ScoreDocument = { schemaVersion: 1, id: "abc-score", title: header.title, parts: [part] };
  diagnostics.push(...validateScore(document));
  if (diagnostics.some(({ severity }) => severity === "error")) return { document: null, diagnostics };
  return { document, diagnostics };
}

function buildHeader(headers: ReadonlyMap<string, string[]>, diagnostics: Diagnostic[]): AbcHeader {
  const meter = parseMeter(first(headers, "M"), diagnostics);
  const defaultLength = parseDefaultLength(first(headers, "L"), diagnostics);
  const keyAndClef = parseKey(first(headers, "K") ?? "", diagnostics);
  const tempo = parseTempo(first(headers, "Q"));
  return {
    title: first(headers, "T")?.trim() || "Untitled tune",
    meter,
    key: keyAndClef.key,
    clef: keyAndClef.clef,
    defaultLength,
    ...(tempo === undefined ? {} : { tempo }),
  };
}

function parseMusicLine(text: string, header: AbcHeader, startIndex: number, lineNumber: number, diagnostics: Diagnostic[]): { measures: Measure[]; noteRefs: LyricEvent[] } {
  const measures: Measure[] = [];
  const noteRefs: LyricEvent[] = [];
  let events: ScoreEvent[] = [];
  let barlines: BarlineMark[] = [];
  let pendingLeftRepeat = false;
  let onset: TimingPosition = timingPosition(0, 1);
  let measureIndex = startIndex;
  let eventIndex = 0;
  const accidentals = new Map<string, number>();
  let pendingTie: Pitch | null = null;
  let pendingSlurStart = false;
  let pendingArticulations: string[] = [];
  let pendingGrace: GraceNote[] = [];
  let tuplet: { actual: number; normal: number; remaining: number } | null = null;
  let lastEvent: ScoreEvent | null = null;

  const nextId = (): string => `part-1-staff-1-measure-${measureIndex + 1}-voice-1-event-${++eventIndex}`;

  const finish = (right?: BarlineMark): void => {
    if (events.length === 0 && right === undefined && !pendingLeftRepeat) return;
    if (events.length === 0) events.push(fullMeasureRest(header.meter, measureIndex));
    const allBarlines: BarlineMark[] = [
      ...(pendingLeftRepeat ? [{ location: "left" as const, repeat: { direction: "forward" as const } }] : []),
      ...barlines,
      ...(right === undefined ? [] : [right]),
    ];
    measures.push({
      id: `part-1-staff-1-measure-${measureIndex + 1}`,
      number: measureIndex + 1,
      meter: header.meter,
      clef: header.clef,
      keySignature: header.key,
      ...(header.tempo === undefined || measures.length > 0 ? {} : { tempo: header.tempo }),
      ...(allBarlines.length === 0 ? {} : { barlines: allBarlines }),
      voices: [{ id: `part-1-staff-1-measure-${measureIndex + 1}-voice-1`, events }],
    });
    measureIndex += 1;
    events = [];
    barlines = [];
    onset = timingPosition(0, 1);
    eventIndex = 0;
    accidentals.clear();
    pendingLeftRepeat = false;
  };

  const addEvent = (event: ScoreEvent, written: WrittenDuration): void => {
    events.push(event);
    if (event.kind === "note" || event.kind === "chord") noteRefs.push(event as LyricEvent);
    lastEvent = event;
    onset = addTimingPositions(onset, effectiveTimingDuration(written, event.tuplet));
    if (tuplet !== null) {
      tuplet.remaining -= 1;
      if (tuplet.remaining <= 0) tuplet = null;
    }
  };

  const currentLastEvent = (): ScoreEvent | null => lastEvent;
  let index = 0;
  while (index < text.length) {
    const char = text[index] ?? "";
    if (char === " " || char === "\t" || char === "\\") {
      index += 1;
      continue;
    }
    if (char === "%") break;
    if (char === "|" || char === ":") {
      if (text.startsWith("|:", index)) {
        finish();
        pendingLeftRepeat = true;
        index += 2;
        continue;
      }
      if (text.startsWith(":|", index)) {
        finish({ location: "right", repeat: { direction: "backward" } });
        index += 2;
        continue;
      }
      if (text.startsWith("::", index)) {
        finish({ location: "right", repeat: { direction: "backward" } });
        pendingLeftRepeat = true;
        index += 2;
        continue;
      }
      if (text.startsWith("||", index) || text.startsWith("|]", index)) {
        finish();
        index += 2;
        continue;
      }
      if (char === "|") {
        finish();
        index += 1;
        continue;
      }
      index += 1;
      continue;
    }
    if (char === "[") {
      const next = text[index + 1] ?? "";
      if (/[0-9]/.test(next)) {
        diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_ENDING", message: "ABC first/second endings are outside the bounded adapter", line: lineNumber, column: index + 1 });
        const end = text.indexOf("]", index + 1);
        index = end === -1 ? text.length : end + 1;
        continue;
      }
      const chord = parseChordAt(text, index, header, accidentals, nextId, onset, pendingGrace, tuplet, pendingArticulations, pendingSlurStart, diagnostics, lineNumber);
      if (chord === null) {
        index += 1;
        continue;
      }
      pendingGrace = [];
      pendingArticulations = [];
      pendingSlurStart = false;
      addEvent(chord.event, chord.event.duration);
      index = chord.next;
      continue;
    }
    if (char === "{") {
      const grace = parseGraceAt(text, index, header, accidentals, diagnostics, lineNumber);
      pendingGrace = grace.graces;
      index = grace.next;
      continue;
    }
    if (char === "(") {
      const next = text[index + 1] ?? "";
      if (/[0-9]/.test(next)) {
        const digits = readDigits(text, index + 1);
        let count = digits.value ?? 0;
        index = digits.next;
        let normal = count === 3 ? 2 : count === 5 ? 4 : count === 7 ? 4 : count - 1;
        if (text[index] === ":") {
          const parts = text.slice(index + 1).match(/^(\d+)(?::(\d+))?/);
          if (parts !== null) {
            normal = Number(parts[1]);
            count = parts[2] === undefined ? count : Number(parts[2]);
            index += 1 + parts[0].length;
          }
        }
        if (count >= 2 && normal >= 1) tuplet = { actual: count, normal, remaining: count };
        else diagnostics.push({ severity: "warning", code: "INVALID_ABC_TUPLET", message: "ABC tuplet requires a positive count and normal value", line: lineNumber, column: index + 1 });
        continue;
      }
      pendingSlurStart = true;
      index += 1;
      continue;
    }
    if (char === ")") {
      const last = currentLastEvent();
      if (last !== null && (last.kind === "note" || last.kind === "chord")) (last as unknown as { slurStop?: boolean }).slurStop = true;
      else diagnostics.push({ severity: "warning", code: "ABC_SLUR_WITHOUT_EVENT", message: "ABC slur closes without a preceding note", line: lineNumber, column: index + 1 });
      index += 1;
      continue;
    }
    if (char === "!") {
      const end = text.indexOf("!", index + 1);
      if (end === -1) {
        diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_DECORATION", message: "ABC decoration is not closed", line: lineNumber, column: index + 1 });
        index += 1;
        continue;
      }
      const name = text.slice(index + 1, end);
      const mapped = DECORATIONS[name];
      if (mapped === undefined) diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_DECORATION", message: `ABC decoration ${name} is outside the bounded adapter`, line: lineNumber, column: index + 1 });
      else pendingArticulations.push(mapped);
      index = end + 1;
      continue;
    }
    if (char === ".") {
      pendingArticulations.push("staccato");
      index += 1;
      continue;
    }
    if (char === '"') {
      const end = text.indexOf('"', index + 1);
      diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_CHORD_SYMBOL", message: "ABC chord symbols are outside the bounded adapter", line: lineNumber, column: index + 1 });
      index = end === -1 ? text.length : end + 1;
      continue;
    }
    if (char === ">" || char === "<") {
      diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_BROKEN_RHYTHM", message: "ABC broken rhythm is outside the bounded adapter", line: lineNumber, column: index + 1 });
      index += 1;
      continue;
    }
    if (char === "z" || char === "Z" || char === "x") {
      const length = readLength(text, index + 1);
      const written = char === "Z" ? duration(header.meter.beats, header.meter.beatUnit) : scaleLength(header.defaultLength, length);
      if (char === "x") diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_INVISIBLE_REST", message: "ABC invisible rest is read as a visible rest", line: lineNumber, column: index + 1 });
      const event: RestEvent = {
        kind: "rest",
        id: nextId(),
        duration: written,
        onsetPosition: onset,
        ...(tuplet === null ? {} : { tuplet: { actual: tuplet.actual, normal: tuplet.normal } }),
      };
      addEvent(event, written);
      index = length.next;
      continue;
    }
    if (/[\^_=A-Ga-g]/.test(char)) {
      const parsed = parsePitchToken(text, index, header, accidentals);
      if (parsed === null) {
        index += 1;
        continue;
      }
      const length = readLength(text, parsed.next);
      const written = scaleLength(header.defaultLength, length);
      const tieStop = pendingTie !== null && samePitch(pendingTie, parsed.pitch);
      if (pendingTie !== null && !tieStop) diagnostics.push({ severity: "warning", code: "ABC_TIE_MISMATCH", message: "ABC tie target does not match the tied pitch", line: lineNumber, column: index + 1 });
      pendingTie = null;
      const tieStart = text[length.next] === "-";
      const event: NoteEvent = {
        kind: "note",
        id: nextId(),
        duration: written,
        onsetPosition: onset,
        pitch: parsed.pitch,
        ...(tuplet === null ? {} : { tuplet: { actual: tuplet.actual, normal: tuplet.normal } }),
        ...(pendingGrace.length === 0 ? {} : { graceNotes: pendingGrace }),
        ...(tieStart ? { tieStart: true } : {}),
        ...(tieStop ? { tieStop: true } : {}),
        ...(pendingSlurStart ? { slurStart: true } : {}),
        ...(pendingArticulations.length === 0 ? {} : { articulations: pendingArticulations, articulationPlacement: "above" as const }),
      };
      pendingGrace = [];
      pendingArticulations = [];
      pendingSlurStart = false;
      if (tieStart) pendingTie = parsed.pitch;
      addEvent(event, written);
      index = tieStart ? length.next + 1 : length.next;
      continue;
    }
    diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_TOKEN", message: `ABC token ${char} is outside the bounded adapter`, line: lineNumber, column: index + 1 });
    index += 1;
  }
  finish();
  if (pendingTie !== null) diagnostics.push({ severity: "warning", code: "ABC_TIE_WITHOUT_TARGET", message: "ABC tie has no following note", line: lineNumber, column: text.length });
  return { measures, noteRefs };
}

function parsePitchToken(text: string, start: number, header: AbcHeader, accidentals: Map<string, number>): { pitch: Pitch; next: number } | null {
  let index = start;
  let explicit: number | undefined;
  if (text[index] === "^") {
    explicit = 1;
    index += 1;
    if (text[index] === "^") {
      explicit = 2;
      index += 1;
    }
  } else if (text[index] === "_") {
    explicit = -1;
    index += 1;
    if (text[index] === "_") {
      explicit = -2;
      index += 1;
    }
  } else if (text[index] === "=") {
    explicit = 0;
    index += 1;
  }
  const letter = text[index];
  if (letter === undefined || !/[A-Ga-g]/.test(letter)) return null;
  index += 1;
  let octave = letter === letter.toUpperCase() ? 4 : 5;
  while (text[index] === "'" || text[index] === ",") {
    octave += text[index] === "'" ? 1 : -1;
    index += 1;
  }
  const step = letter.toUpperCase() as Pitch["step"];
  const key = `${step}${octave}`;
  const alter = explicit ?? accidentals.get(key) ?? keyAlterFor(step, header.key.fifths);
  if (explicit !== undefined) accidentals.set(key, explicit);
  return { pitch: { step, alter, octave }, next: index };
}

function parseChordAt(text: string, start: number, header: AbcHeader, accidentals: Map<string, number>, nextId: () => string, onset: TimingPosition, graces: readonly GraceNote[], tuplet: { actual: number; normal: number; remaining: number } | null, articulations: readonly string[], slurStart: boolean, diagnostics: Diagnostic[], lineNumber: number): { event: ChordEvent; next: number } | null {
  let index = start + 1;
  const pitches: Pitch[] = [];
  while (index < text.length && text[index] !== "]") {
    const parsed = parsePitchToken(text, index, header, accidentals);
    if (parsed === null) {
      index += 1;
      continue;
    }
    pitches.push(parsed.pitch);
    index = parsed.next;
  }
  if (text[index] === "]") index += 1;
  const length = readLength(text, index);
  const written = scaleLength(header.defaultLength, length);
  if (pitches.length === 0) {
    diagnostics.push({ severity: "warning", code: "EMPTY_ABC_CHORD", message: "ABC chord has no supported pitch", line: lineNumber, column: start + 1 });
    return null;
  }
  const event: ChordEvent = {
    kind: "chord",
    id: nextId(),
    duration: written,
    onsetPosition: onset,
    pitches,
    ...(tuplet === null ? {} : { tuplet: { actual: tuplet.actual, normal: tuplet.normal } }),
    ...(graces.length === 0 ? {} : { graceNotes: graces }),
    ...(slurStart ? { slurStart: true } : {}),
    ...(articulations.length === 0 ? {} : { articulations, articulationPlacement: "above" as const }),
  };
  return { event, next: length.next };
}

function parseGraceAt(text: string, start: number, header: AbcHeader, accidentals: Map<string, number>, diagnostics: Diagnostic[], lineNumber: number): { graces: GraceNote[]; next: number } {
  let index = start + 1;
  const graces: GraceNote[] = [];
  const slash = text[index] === "/";
  if (slash) index += 1;
  while (index < text.length && text[index] !== "}") {
    const parsed = parsePitchToken(text, index, header, accidentals);
    if (parsed === null) {
      index += 1;
      continue;
    }
    graces.push({ pitch: parsed.pitch, ...(slash ? { slash: true } : {}) });
    index = parsed.next;
  }
  if (text[index] === "}") index += 1;
  if (graces.length === 0) diagnostics.push({ severity: "warning", code: "EMPTY_ABC_GRACE", message: "ABC grace group has no supported pitch", line: lineNumber, column: start + 1 });
  return { graces, next: index };
}

function parseLyricLine(value: string): string[] {
  return value.trim().split(/\s+/).filter((token) => token.length > 0);
}

function assignLyrics(events: readonly LyricEvent[], syllables: readonly string[], lineNumber: number, diagnostics: Diagnostic[]): void {
  let index = 0;
  for (const token of syllables) {
    if (token === "*") continue;
    if (token === "_") {
      diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_LYRIC_EXTENDER", message: "ABC lyric extenders are outside the bounded adapter", line: lineNumber, column: 1 });
      continue;
    }
    if (token === "|") continue;
    const event = events[index];
    if (event === undefined) {
      diagnostics.push({ severity: "warning", code: "ABC_LYRIC_COUNT_MISMATCH", message: "ABC lyric line has more syllables than notes", line: lineNumber, column: 1 });
      return;
    }
    const syllabic = token.endsWith("-") ? "begin" : token.startsWith("-") ? "end" : "single";
    const text = token.replace(/^-+|-+$/g, "");
    if (text.length > 0) {
      event.lyricSyllables = [{ verse: "1", text, syllabic }];
      event.lyrics = [text];
    }
    index += 1;
  }
  if (index < events.length) diagnostics.push({ severity: "warning", code: "ABC_LYRIC_COUNT_MISMATCH", message: "ABC lyric line has fewer syllables than notes", line: lineNumber, column: 1 });
}

function fullMeasureRest(meter: Meter, measureIndex: number): RestEvent {
  return { kind: "rest", id: `part-1-staff-1-measure-${measureIndex + 1}-voice-1-event-1`, duration: duration(meter.beats, meter.beatUnit), onsetPosition: timingPosition(0, 1) };
}

function parseMeter(value: string | undefined, diagnostics: Diagnostic[]): Meter {
  if (value === undefined) {
    diagnostics.push({ severity: "warning", code: "MISSING_ABC_METER", message: "ABC tune has no M: meter field; 4/4 is used" });
    return DEFAULT_METER;
  }
  if (value === "C") return { beats: 4, beatUnit: 4 };
  if (value === "C|") return { beats: 2, beatUnit: 2 };
  if (value === "none") {
    diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_METER", message: "ABC free meter is outside the bounded adapter; 4/4 is used" });
    return DEFAULT_METER;
  }
  const match = /^(\d+)\s*\/\s*(\d+)$/.exec(value);
  if (match !== null) {
    const beats = Number(match[1]);
    const beatUnit = Number(match[2]);
    if (Number.isSafeInteger(beats) && beats > 0 && Number.isSafeInteger(beatUnit) && beatUnit > 0) return { beats, beatUnit };
  }
  diagnostics.push({ severity: "warning", code: "INVALID_ABC_METER", message: `ABC meter ${value} is invalid; 4/4 is used` });
  return DEFAULT_METER;
}

function parseDefaultLength(value: string | undefined, diagnostics: Diagnostic[]): WrittenDuration {
  if (value === undefined) {
    diagnostics.push({ severity: "warning", code: "MISSING_ABC_DEFAULT_LENGTH", message: "ABC tune has no L: default length; 1/8 is used" });
    return DEFAULT_LENGTH;
  }
  const match = /^(\d+)\s*\/\s*(\d+)$/.exec(value);
  if (match !== null) return duration(Number(match[1]), Number(match[2]));
  diagnostics.push({ severity: "warning", code: "INVALID_ABC_DEFAULT_LENGTH", message: `ABC default length ${value} is invalid; 1/8 is used` });
  return DEFAULT_LENGTH;
}

function parseKey(value: string, diagnostics: Diagnostic[]): { key: KeySignature; clef: Clef } {
  const tokens = value.trim().split(/\s+/).filter(Boolean);
  let clef = DEFAULT_CLEF;
  for (const token of tokens) {
    if (!token.startsWith("clef=")) continue;
    const mapped = parseClefToken(token.slice(5));
    if (mapped === undefined) diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_CLEF", message: `ABC clef ${token} falls back to treble` });
    else clef = mapped;
  }
  const cleaned = tokens.filter((token) => !token.includes("=")).join(" ");
  const match = /^([A-Ga-g])([#b]?)(.*)$/.exec(cleaned);
  if (match === null) {
    diagnostics.push({ severity: "warning", code: "INVALID_ABC_KEY", message: `ABC key ${value} is invalid; C major is used` });
    return { key: DEFAULT_KEY, clef };
  }
  const tonic = `${(match[1] ?? "").toUpperCase()}${match[2] ?? ""}`;
  const mode = (match[3] ?? "").toLowerCase();
  const minor = mode === "m" || mode === "min" || mode === "aeo";
  const fifths = minor ? MINOR_FIFTHS[tonic] : MAJOR_FIFTHS[tonic];
  if (fifths === undefined) {
    diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_KEY", message: `ABC key ${value} is outside the bounded -7..7 subset; C major is used` });
    return { key: DEFAULT_KEY, clef };
  }
  if (mode.length > 0 && !["m", "min", "maj", "major", "aeo", "ion"].includes(mode)) diagnostics.push({ severity: "warning", code: "UNSUPPORTED_ABC_KEY_MODE", message: `ABC key mode ${mode} is outside the engine's major/minor model; ${minor ? "minor" : "major"} is used` });
  return { key: { fifths, mode: minor ? "minor" : "major" }, clef };
}

function parseClefToken(value: string): Clef | undefined {
  if (value === "treble") return { sign: "G", line: 2 };
  if (value === "bass") return { sign: "F", line: 4 };
  if (value === "alto") return { sign: "C", line: 3 };
  if (value === "tenor") return { sign: "C", line: 4 };
  if (value === "perc" || value === "percussion") return { sign: "percussion" };
  if (value === "none") return DEFAULT_CLEF;
  return undefined;
}

function parseTempo(value: string | undefined): Tempo | undefined {
  if (value === undefined) return undefined;
  const match = /(\d+)\s*\/\s*(\d+)\s*=\s*(\d+)/.exec(value);
  if (match !== null) {
    const beatsPerMinute = Number(match[3]);
    const beatUnit = Number(match[2]);
    return Number.isFinite(beatsPerMinute) && beatsPerMinute > 0 && Number.isSafeInteger(beatUnit) && beatUnit > 0 ? { beatsPerMinute, beatUnit } : undefined;
  }
  const single = /(\d+)/.exec(value);
  if (single !== null) {
    const beatsPerMinute = Number(single[1]);
    return Number.isFinite(beatsPerMinute) && beatsPerMinute > 0 ? { beatsPerMinute, beatUnit: 4 } : undefined;
  }
  return undefined;
}

function keyAlterFor(step: Pitch["step"], fifths: number): number {
  if (fifths > 0) return (SHARP_ORDER as readonly string[]).slice(0, fifths).includes(step) ? 1 : 0;
  if (fifths < 0) return (FLAT_ORDER as readonly string[]).slice(0, -fifths).includes(step) ? -1 : 0;
  return 0;
}

function samePitch(a: Pitch, b: Pitch): boolean {
  return a.step === b.step && a.alter === b.alter && a.octave === b.octave;
}

function scaleLength(base: WrittenDuration, length: LengthSuffix): WrittenDuration {
  return duration(base.numerator * length.numerator, base.denominator * length.denominator);
}

function readLength(source: string, index: number): LengthSuffix {
  let cursor = index;
  let numerator = 1;
  let denominator = 1;
  let has = false;
  if (source[cursor] === "/") {
    has = true;
    cursor += 1;
    if (source[cursor] === "/") {
      denominator = 4;
      cursor += 1;
    } else {
      const digits = readDigits(source, cursor);
      denominator = digits.value ?? 2;
      cursor = digits.next;
    }
  } else {
    const digits = readDigits(source, cursor);
    if (digits.value !== undefined) {
      numerator = digits.value;
      cursor = digits.next;
      has = true;
      if (source[cursor] === "/") {
        cursor += 1;
        const denominatorDigits = readDigits(source, cursor);
        denominator = denominatorDigits.value ?? 2;
        cursor = denominatorDigits.next;
      }
    }
  }
  return { numerator: has ? numerator : 1, denominator: has ? denominator : 1, next: cursor };
}

function readDigits(source: string, index: number): { value: number | undefined; next: number } {
  let cursor = index;
  let digits = "";
  while (cursor < source.length && /[0-9]/.test(source[cursor] ?? "")) {
    digits += source[cursor];
    cursor += 1;
  }
  return { value: digits.length === 0 ? undefined : Number(digits), next: cursor };
}

function first(headers: ReadonlyMap<string, string[]>, field: string): string | undefined {
  return headers.get(field)?.[0];
}
