import type { Diagnostic, ScoreDocument } from "../model.js";
import { fraction, multiplyFractions, divideFractions, type Fraction } from "../fraction.js";
import { makeClef, makeKey, makePitch, makeTempo, makeTime } from "../build.js";
import { diagnostic, loss, READER_VERSION, resolveOptions, type LossReport, type ReadOptions, type ReadResult } from "./types.js";
import { buildReaderScore, writtenDurationFor, type ReaderEvent, type ReaderMeasure } from "./reader-score.js";

const MAJOR_FIFTHS: Readonly<Record<string, number>> = {
  C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, "F#": 6, "C#": 7,
  F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7,
};

const MINOR_FIFTHS: Readonly<Record<string, number>> = {
  A: 0, E: 1, B: 2, "F#": 3, "C#": 4, "G#": 5, "D#": 6, "A#": 7,
  D: -1, G: -2, C: -3, F: -4, Bb: -5, Eb: -6, Ab: -7,
};

function parseLength(value: string): Fraction | undefined {
  const match = /^(\d+)\s*\/\s*(\d+)$/.exec(value.trim());
  if (match === null) return undefined;
  const numerator = Number(match[1]);
  const denominator = Number(match[2]);
  if (!Number.isInteger(numerator) || !Number.isInteger(denominator) || numerator <= 0 || denominator <= 0) return undefined;
  return fraction(numerator, denominator);
}

function parseMeter(value: string): { readonly beats: number; readonly beatUnit: number } | undefined {
  const trimmed = value.trim();
  if (trimmed === "C") return { beats: 4, beatUnit: 4 };
  if (trimmed === "C|") return { beats: 2, beatUnit: 2 };
  const match = /^(\d+)\s*\/\s*(\d+)$/.exec(trimmed);
  if (match === null) return undefined;
  const beats = Number(match[1]);
  const beatUnit = Number(match[2]);
  if (!Number.isInteger(beats) || !Number.isInteger(beatUnit) || beats <= 0 || beatUnit <= 0) return undefined;
  return { beats, beatUnit };
}

function parseKey(value: string): { readonly fifths: number; readonly mode?: "major" | "minor" } | undefined {
  const match = /^([A-G][#b]?)(m?)$/.exec(value.trim());
  if (match === null) return undefined;
  const tonic = match[1]!;
  const minor = match[2] === "m";
  const fifths = (minor ? MINOR_FIFTHS : MAJOR_FIFTHS)[tonic];
  if (fifths === undefined) return undefined;
  return { fifths, ...(minor ? { mode: "minor" as const } : {}) };
}

function parseTempo(value: string): number | undefined {
  const match = /^(\d+)\s*\/\s*(\d+)\s*=\s*(\d+)/.exec(value.trim()) ?? /^(\d+)$/.exec(value.trim());
  if (match === null) return undefined;
  const bpm = Number(match[match.length - 1]);
  return Number.isFinite(bpm) && bpm > 0 ? bpm : undefined;
}

function accidentalValue(text: string): number {
  if (text.startsWith("^^") || text.startsWith("__")) return text.startsWith("^") ? 2 : -2;
  if (text.startsWith("^")) return 1;
  if (text.startsWith("_")) return -1;
  return 0;
}

function parseDurationSuffix(text: string, index: number, unit: Fraction): { readonly value: Fraction; readonly next: number } {
  let position = index;
  let numerator = 1;
  let denominator = 1;
  let hasSuffix = false;
  if (text[position] === "/") {
    hasSuffix = true;
    position += 1;
    if (text[position] === "/") {
      denominator = 2;
      position += 1;
    } else {
      const match = /^\d+/.exec(text.slice(position));
      if (match === null) denominator = 2;
      else {
        denominator = Number(match[0]);
        position += match[0].length;
      }
    }
  } else {
    const match = /^\d+/.exec(text.slice(position));
    if (match !== null) {
      hasSuffix = true;
      numerator = Number(match[0]);
      position += match[0].length;
      if (text[position] === "/") {
        position += 1;
        const denominatorMatch = /^\d+/.exec(text.slice(position));
        if (denominatorMatch !== null) {
          denominator = Number(denominatorMatch[0]);
          position += denominatorMatch[0].length;
        }
      }
    }
  }
  if (!hasSuffix) return { value: unit, next: index };
  if (numerator <= 0 || denominator <= 0) return { value: unit, next: position };
  return { value: divideFractions(multiplyFractions(unit, fraction(numerator, 1)), fraction(denominator, 1)), next: position };
}

export function readAbc(text: string, options?: ReadOptions): ReadResult {
  const limits = resolveOptions(options);
  const diagnostics: Diagnostic[] = [];
  const losses: LossReport[] = [];
  const lines = text.split(/\r?\n/);
  if (lines.length > limits.maxAbcLines) diagnostics.push(diagnostic("ABC_TOO_MANY_LINES", `ABC has more than ${limits.maxAbcLines} lines`));
  const usable = lines.slice(0, limits.maxAbcLines);
  let title: string | undefined;
  let composer: string | undefined;
  let time = makeTime(4, 4);
  let unit = fraction(1, 8);
  let key = makeKey(0);
  let tempo: ReturnType<typeof makeTempo> | undefined;
  let sawKey = false;
  const body: string[] = [];
  for (const rawLine of usable) {
    const line = rawLine.length > limits.maxAbcLineLength ? rawLine.slice(0, limits.maxAbcLineLength) : rawLine;
    if (rawLine.length > limits.maxAbcLineLength) diagnostics.push(diagnostic("ABC_LINE_TOO_LONG", `An ABC line was truncated to ${limits.maxAbcLineLength} characters`));
    const trimmed = line.trim();
    if (trimmed.length === 0 || trimmed.startsWith("%")) continue;
    if (!sawKey) {
      const match = /^([A-Za-z]):\s*(.*)$/.exec(trimmed);
      if (match !== null) {
        const code = match[1]!.toUpperCase();
        const value = match[2]!.trim();
        if (code === "T") title = value;
        else if (code === "C") composer = value;
        else if (code === "M") {
          const meter = parseMeter(value);
          if (meter === undefined) losses.push(loss("ABC_UNSUPPORTED_METER", `Meter ${value} is not supported`));
          else time = makeTime(meter.beats, meter.beatUnit);
        } else if (code === "L") {
          const length = parseLength(value);
          if (length === undefined) losses.push(loss("ABC_UNSUPPORTED_LENGTH", `Default length ${value} is not supported`));
          else unit = length;
        } else if (code === "Q") {
          const bpm = parseTempo(value);
          if (bpm === undefined) losses.push(loss("ABC_UNSUPPORTED_TEMPO", `Tempo ${value} is not supported`));
          else tempo = makeTempo(bpm, 4);
        } else if (code === "K") {
          const parsed = parseKey(value);
          if (parsed === undefined) {
            diagnostics.push(diagnostic("ABC_MISSING_KEY", `Key ${value} is not supported; C major was used`, "K", "warning"));
            key = makeKey(0);
          } else key = makeKey(parsed.fifths, parsed.mode);
          sawKey = true;
        } else if (code === "V") {
          losses.push(loss("ABC_UNSUPPORTED_VOICE", "ABC voices are not read"));
        } else if (code === "w") {
          losses.push(loss("ABC_UNSUPPORTED_LYRICS", "ABC lyric lines are not read"));
        }
        continue;
      }
    }
    body.push(trimmed);
  }
  if (!sawKey) diagnostics.push(diagnostic("ABC_MISSING_KEY", "ABC has no K: header; C major was used", "K", "warning"));
  const measures: ReaderMeasure[] = [];
  let events: ReaderEvent[] = [];
  let measureNumber = 1;
  let lastTieIndex = -1;
  const finishMeasure = (): void => {
    if (events.length === 0) return;
    measures.push({ number: String(measureNumber), events });
    events = [];
    measureNumber += 1;
  };
  const pushEvent = (event: ReaderEvent): void => {
    events.push(event);
    if (events.length > limits.maxEvents) diagnostics.push(diagnostic("READER_LIMIT_EXCEEDED", `ABC has more than ${limits.maxEvents} events`));
  };
  const source = body.join("\n");
  let index = 0;
  while (index < source.length) {
    const char = source[index]!;
    if (/\s/.test(char)) { index += 1; continue; }
    if (char === "%") {
      const end = source.indexOf("\n", index);
      index = end < 0 ? source.length : end + 1;
      continue;
    }
    if (char === "V" && source[index + 1] === ":") {
      losses.push(loss("ABC_UNSUPPORTED_VOICE", "ABC voices are not read"));
      const end = source.indexOf("\n", index);
      index = end < 0 ? source.length : end + 1;
      continue;
    }
    if (char === "|" || char === ":") {
      let end = index;
      while (end < source.length && /[|:\]]/.test(source[end]!)) end += 1;
      if (source.slice(index, end).includes(":")) losses.push(loss("ABC_UNSUPPORTED_REPEAT", "ABC repeat marks are not read"));
      finishMeasure();
      index = end;
      continue;
    }
    if (char === "[") {
      const close = source.indexOf("]", index + 1);
      if (close < 0) { diagnostics.push(diagnostic("ABC_INVALID_TOKEN", "Unterminated ABC chord", "body")); break; }
      const chordText = source.slice(index + 1, close);
      const pitches: ReturnType<typeof makePitch>[] = [];
      for (const noteMatch of chordText.matchAll(/(\^{1,2}|_{1,2}|=)?([A-Ga-g])([',]*)/g)) {
        const accidental = accidentalValue(noteMatch[1] ?? "");
        const letter = noteMatch[2]!;
        const octaveMarks = noteMatch[3] ?? "";
        let octave = letter === letter.toLowerCase() ? 5 : 4;
        for (const mark of octaveMarks) octave += mark === "'" ? 1 : -1;
        pitches.push(makePitch(letter.toUpperCase() as "A" | "B" | "C" | "D" | "E" | "F" | "G", accidental, octave));
      }
      const duration = parseDurationSuffix(source, close + 1, unit);
      const written = writtenDurationFor(duration.value);
      if (written === undefined) losses.push(loss("ABC_UNSUPPORTED_DURATION", "An ABC chord duration is not a supported written duration"));
      else if (pitches.length === 0) losses.push(loss("ABC_EMPTY_CHORD", "An ABC chord has no notes"));
      else pushEvent({ kind: "chord", writtenDuration: written, pitches });
      index = duration.next;
      continue;
    }
    if (/[\^_=]/.test(char) || /[A-Ga-gzZxX]/.test(char)) {
      const start = index;
      let accidentals = "";
      while (index < source.length && /[\^_=]/.test(source[index]!)) { accidentals += source[index]!; index += 1; }
      const letter = source[index];
      if (letter === undefined) { diagnostics.push(diagnostic("ABC_INVALID_TOKEN", "ABC note is incomplete", "body")); break; }
      if (!/[A-Ga-gzZxX]/.test(letter)) {
        diagnostics.push(diagnostic("ABC_INVALID_TOKEN", `ABC token ${source.slice(start, index + 1)} is invalid`, "body"));
        index += 1;
        continue;
      }
      index += 1;
      let octave = letter === letter.toLowerCase() && /[a-g]/.test(letter) ? 5 : 4;
      while (index < source.length && (source[index] === "'" || source[index] === ",")) {
        octave += source[index] === "'" ? 1 : -1;
        index += 1;
      }
      const duration = parseDurationSuffix(source, index, unit);
      index = duration.next;
      const written = writtenDurationFor(duration.value);
      if (written === undefined) {
        losses.push(loss("ABC_UNSUPPORTED_DURATION", "An ABC duration is not a supported written duration", source.slice(start, index)));
        continue;
      }
      if (/[zZxX]/.test(letter)) pushEvent({ kind: "rest", writtenDuration: written });
      else {
        const pitch = makePitch(letter.toUpperCase() as "A" | "B" | "C" | "D" | "E" | "F" | "G", accidentalValue(accidentals), octave);
        const previous = lastTieIndex >= 0 && lastTieIndex === events.length - 1 ? events[lastTieIndex] : undefined;
        const tied = previous !== undefined && previous.kind === "note" && previous.pitch !== undefined && previous.pitch.step === pitch.step && previous.pitch.alter === pitch.alter && previous.pitch.octave === pitch.octave;
        if (lastTieIndex >= 0 && !tied) losses.push(loss("ABC_UNSUPPORTED_TIE", "An ABC tie did not connect the same pitch"));
        const event: ReaderEvent = { kind: "note", writtenDuration: written, pitch, ...(tied ? { tie: { stop: true } } : {}) };
        pushEvent(event);
        lastTieIndex = -1;
      }
      continue;
    }
    if (char === "-") {
      if (events.length > 0 && events[events.length - 1]!.kind !== "rest") {
        const previous = events[events.length - 1]!;
        events[events.length - 1] = { ...previous, tie: { ...(previous.tie ?? {}), start: true } };
        lastTieIndex = events.length - 1;
      }
      index += 1;
      continue;
    }
    if (/[(){}!+~"<>&]/.test(char)) {
      losses.push(loss("ABC_UNSUPPORTED_FEATURE", `ABC feature ${char} is not read`));
      index += 1;
      continue;
    }
    diagnostics.push(diagnostic("ABC_INVALID_TOKEN", `ABC token ${char} is not supported`, "body"));
    index += 1;
  }
  finishMeasure();
  if (measures.length === 0) diagnostics.push(diagnostic("ABC_NO_MEASURES", "ABC has no readable measures", "body"));
  if (measures.length > limits.maxMeasures) diagnostics.push(diagnostic("READER_LIMIT_EXCEEDED", `ABC has more than ${limits.maxMeasures} measures`));
  const score: ScoreDocument = buildReaderScore({
    ...(title === undefined ? {} : { title }),
    ...(composer === undefined ? {} : { composer }),
    partName: "Piano",
    instrumentName: "Piano",
    clef: makeClef("G", 2),
    key,
    time,
    ...(tempo === undefined ? {} : { tempo }),
    measures: measures.slice(0, limits.maxMeasures),
  });
  return {
    format: "abc",
    container: "text",
    readerVersion: READER_VERSION,
    fidelity: "semantic",
    score,
    diagnostics,
    losses,
  };
}
