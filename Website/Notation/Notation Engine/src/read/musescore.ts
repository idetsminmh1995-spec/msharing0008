import { unzipBounded } from "./zip.js";
import { addFractions, fraction } from "../fraction.js";
import type { Clef, Diagnostic, Direction, Glissando, KeySignature, Measure, ScoreDocument, ScoreEvent, TimeSignature, Voice } from "../model.js";
import { makeAttributes, makeChord, makeClef, makeInstrument, makeKey, makeMeasure, makeNote, makePart, makePitch, makeRest, makeScore, makeStaff, makeTime, makeVoice, makeWrittenDuration } from "../build.js";
import { writtenDurationToFraction, type DurationBase, type WrittenDuration } from "../duration.js";
import type { Pitch, PitchStep } from "../pitch.js";
import { validateScore } from "../validate.js";
import { attribute, child, children, localName, parseXml, textOf, type XmlElement } from "./xml.js";
import type { ReadOptions, ReadResult } from "./types.js";

const DURATION: Readonly<Record<string, DurationBase>> = {
  whole: 1, half: 2, quarter: 4, eighth: 8, "16th": 16, "32nd": 32, "64th": 64, "128th": 128,
};
const STEP_BY_TPC: readonly PitchStep[] = ["C", "G", "D", "A", "E", "B", "F"];
const NATURAL_TPC: Readonly<Record<PitchStep, number>> = { C: 14, G: 15, D: 16, A: 17, E: 18, B: 19, F: 13 };

function midiToPitch(midi: number): Pitch {
  const steps: readonly PitchStep[] = ["C", "C", "D", "D", "E", "F", "F", "G", "G", "A", "A", "B"];
  const alters = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
  const octave = Math.floor(midi / 12) - 1;
  const pitchClass = ((midi % 12) + 12) % 12;
  return makePitch(steps[pitchClass]!, alters[pitchClass]!, octave);
}

function tpcToPitch(tpc: number, midi: number): Pitch | undefined {
  if (tpc < 7 || tpc > 21) return undefined;
  const step = STEP_BY_TPC[(tpc - 7) % 7]!;
  const alter = tpc - NATURAL_TPC[step];
  const octave = Math.floor(midi / 12) - 1;
  return makePitch(step, alter, octave);
}

function durationOf(element: XmlElement, tuplet?: WrittenDuration["tuplet"]): ReturnType<typeof makeWrittenDuration> | undefined {
  const type = textOf(child(element, "durationType"));
  const base = DURATION[type];
  if (base === undefined) return undefined;
  const dots = Number(textOf(child(element, "dots")) || "0");
  return makeWrittenDuration(base, { ...(Number.isInteger(dots) && dots > 0 ? { dots: Math.min(3, dots) } : {}), ...(tuplet === undefined ? {} : { tuplet }) });
}

function tupletOf(element: XmlElement): WrittenDuration["tuplet"] | undefined {
  const actual = Number(textOf(child(element, "actualNotes")));
  const normal = Number(textOf(child(element, "normalNotes")));
  if (!Number.isInteger(actual) || !Number.isInteger(normal) || actual <= 0 || normal <= 0) return undefined;
  return { actual, normal };
}

function isGrace(element: XmlElement): boolean {
  return element.children.some((child) => typeof child !== "string" && /^grace(8|16|32|64|128|4)$/.test(localName(child.name)));
}

function notePitch(note: XmlElement): Pitch | undefined {
  const midi = Number(textOf(child(note, "pitch")));
  if (!Number.isFinite(midi)) return undefined;
  const tpc = Number(textOf(child(note, "tpc")));
  return Number.isFinite(tpc) ? tpcToPitch(tpc, midi) ?? midiToPitch(midi) : midiToPitch(midi);
}

function parseClef(element: XmlElement | undefined): Clef | undefined {
  if (element === undefined) return undefined;
  const type = (textOf(child(element, "concertClefType")) || textOf(child(element, "clefType"))).toUpperCase();
  if (type.length === 0) return undefined;
  if (type.startsWith("TAB")) return makeClef("TAB");
  if (type.startsWith("PERC")) return makeClef("percussion");
  if (type === "NONE") return makeClef("none");
  const match = /^([GFC])(\d)?(8VB|8VA|15MB|15MA)?$/.exec(type);
  if (match === null) return undefined;
  const sign = match[1] as "G" | "F" | "C";
  const line = match[2] === undefined ? sign === "F" ? 4 : sign === "C" ? 3 : 2 : Number(match[2]);
  const octave = match[3] === "8VB" ? -1 : match[3] === "8VA" ? 1 : match[3] === "15MB" ? -2 : match[3] === "15MA" ? 2 : 0;
  return makeClef(sign, line, octave === 0 ? undefined : octave);
}

function parseKey(element: XmlElement | undefined): KeySignature | undefined {
  if (element === undefined) return undefined;
  const accidental = Number(textOf(child(element, "accidental")));
  return Number.isFinite(accidental) ? makeKey(Math.max(-7, Math.min(7, accidental))) : undefined;
}

function parseTime(element: XmlElement | undefined): TimeSignature | undefined {
  if (element === undefined) return undefined;
  const beats = Number(textOf(child(element, "sigN")));
  const beatUnit = Number(textOf(child(element, "sigD")));
  return Number.isFinite(beats) && Number.isFinite(beatUnit) && beats > 0 && beatUnit > 0 ? makeTime(beats, beatUnit) : undefined;
}

function parseLyrics(element: XmlElement): readonly { verse: string; text: string }[] {
  return children(element, "Lyrics").flatMap((lyrics) => {
    const text = textOf(child(lyrics, "text"));
    return text.length === 0 ? [] : [{ verse: textOf(child(lyrics, "no")) || "1", text }];
  });
}

function parseArticulations(element: XmlElement): readonly string[] {
  return children(element, "Articulation").flatMap((articulation) => {
    const subtype = textOf(child(articulation, "subtype"));
    return subtype.length === 0 ? [] : [subtype];
  });
}

function parseGlissando(note: XmlElement): Glissando | undefined {
  const spanners = children(note, "Spanner").filter((spanner) => attribute(spanner, "type") === "Glissando");
  const start = spanners.find((spanner) => child(spanner, "next") !== undefined);
  const stop = spanners.find((spanner) => child(spanner, "prev") !== undefined);
  const spanner = start ?? stop;
  if (spanner === undefined) return undefined;
  const detail = child(spanner, "Glissando");
  const text = textOf(child(detail, "text"));
  return { type: start === undefined ? "stop" : "start", lineType: "solid", ...(text.length === 0 ? {} : { text }) };
}

function parseTie(note: XmlElement): { start?: boolean; stop?: boolean } | undefined {
  const tie = child(note, "Tie");
  if (tie === undefined) return undefined;
  const type = attribute(tie, "type");
  const hasStart = type === "start" || child(tie, "startNote") !== undefined || child(tie, "start") !== undefined;
  const hasStop = type === "stop" || child(tie, "endNote") !== undefined || child(tie, "end") !== undefined;
  if (!hasStart && !hasStop) return { start: true };
  return { ...(hasStart ? { start: true } : {}), ...(hasStop ? { stop: true } : {}) };
}

function parseChord(element: XmlElement, id: string, position: ReturnType<typeof fraction>, writtenDuration: ReturnType<typeof makeWrittenDuration>, diagnostics: Diagnostic[], grace = false): ScoreEvent | undefined {
  const notes = children(element, "Note");
  const pitches = notes.map(notePitch).filter((value): value is Pitch => value !== undefined);
  if (pitches.length === 0) {
    diagnostics.push({ code: "MUSESCORE_CHORD_WITHOUT_PITCH", severity: "warning", message: "A MuseScore chord has no readable pitch" });
    return undefined;
  }
  const lyrics = notes.flatMap(parseLyrics);
  const articulations = notes.flatMap(parseArticulations);
  const toneTies = notes.map(parseTie);
  const tie = toneTies.find((value) => value !== undefined);
  const slur = child(element, "Slur");
  const beam = textOf(child(element, "Beam"));
  const arpeggio = child(element, "Arpeggio");
  const arpeggioSubtype = textOf(child(arpeggio, "subtype"));
  const arpeggioValue = arpeggio === undefined ? undefined : { direction: arpeggioSubtype === "2" || arpeggioSubtype === "5" ? "down" as const : "up" as const };
  const tremolo = child(element, "Tremolo");
  const tremoloSubtype = Number(textOf(child(tremolo, "subtype")));
  const tremoloMarks = tremoloSubtype === 6 ? 3 : tremoloSubtype + 1;
  const tremoloValue = Number.isInteger(tremoloSubtype) && tremoloSubtype >= 0 && tremoloSubtype <= 6 ? { marks: tremoloMarks, type: "single" as const } : undefined;
  const glissando = notes.map(parseGlissando).find((value) => value !== undefined);
  if (pitches.length === 1) {
    return makeNote({
      id, position, writtenDuration, pitch: pitches[0]!,
      ...(tie === undefined ? {} : { tie }),
      ...(slur === undefined ? {} : { slur: { start: attribute(slur, "type") === "start", stop: attribute(slur, "type") === "stop", ...(attribute(slur, "number") === undefined ? {} : { number: Number(attribute(slur, "number")) }) } }),
      ...(lyrics.length === 0 ? {} : { lyrics }),
      ...(articulations.length === 0 ? {} : { articulations }),
      ...(beam.length === 0 ? {} : { beam: `1:${beam}` }),
      ...(arpeggioValue === undefined ? {} : { arpeggio: arpeggioValue }),
      ...(tremoloValue === undefined ? {} : { tremolo: tremoloValue }),
      ...(glissando === undefined ? {} : { glissando }),
      ...(grace ? { grace: true } : {}),
    });
  }
  return makeChord({
    id, position, writtenDuration, pitches,
    ...(toneTies.some((value) => value !== undefined) ? { toneTies } : {}),
    ...(lyrics.length === 0 ? {} : { lyrics }),
    ...(articulations.length === 0 ? {} : { articulations }),
    ...(beam.length === 0 ? {} : { beam: `1:${beam}` }),
    ...(arpeggioValue === undefined ? {} : { arpeggio: arpeggioValue }),
    ...(tremoloValue === undefined ? {} : { tremolo: tremoloValue }),
    ...(glissando === undefined ? {} : { glissando }),
    ...(grace ? { grace: true } : {}),
  });
}

function parseSpannerDirection(node: XmlElement, position: ReturnType<typeof fraction>, id: string): Direction | undefined {
  const kind = attribute(node, "type");
  if (kind !== "Ottava" && kind !== "Pedal") return undefined;
  const starts = child(node, "next") !== undefined;
  const stops = child(node, "prev") !== undefined;
  if (!starts && !stops) return undefined;
  if (kind === "Ottava") {
    if (stops) return { id, position, kind: "ottava", value: "8", octaveShift: { type: "stop", size: 8 } };
    const detail = child(node, "Ottava");
    const subtype = textOf(child(detail, "subtype"));
    const size = subtype.startsWith("15") ? 15 : subtype.startsWith("22") ? 22 : 8;
    return { id, position, kind: "ottava", value: subtype.length === 0 ? "8va" : subtype, octaveShift: { type: subtype.endsWith("b") ? "down" : "up", size } };
  }
  if (stops) return { id, position, kind: "pedal", value: "*", pedal: { type: "stop" } };
  return { id, position, kind: "pedal", value: "Ped.", pedal: { type: "start" } };
}

function parseStaff(staff: XmlElement, staffNumber: number, diagnostics: Diagnostic[]): Measure[] {
  const measures: Measure[] = [];
  let clef: Clef = makeClef(staffNumber >= 2 ? "F" : "G", staffNumber >= 2 ? 4 : 2);
  let key = makeKey(0);
  let time = makeTime(4, 4);
  for (const [measureIndex, measureElement] of children(staff, "Measure").entries()) {
    const clefChange = parseClef(child(measureElement, "Clef"));
    if (clefChange !== undefined) clef = clefChange;
    const keyChange = parseKey(child(measureElement, "KeySig"));
    if (keyChange !== undefined) key = keyChange;
    const timeChange = parseTime(child(measureElement, "TimeSig"));
    if (timeChange !== undefined) time = timeChange;
    const breakElement = child(measureElement, "LayoutBreak");
    const breakSubtype = breakElement === undefined ? undefined : textOf(child(breakElement, "subtype"));
    const layoutBreak = breakSubtype === "page" ? "page" : breakSubtype === "line" ? "system" : undefined;
    const multiRestText = textOf(child(measureElement, "multiMeasureRest"));
    const multiRestCount = multiRestText === undefined ? undefined : Number(multiRestText);
    const multiMeasureRest = multiRestCount !== undefined && Number.isInteger(multiRestCount) && multiRestCount > 1 ? multiRestCount : undefined;
    const voices: Voice[] = [];
    const directions: Direction[] = [];
    for (const [voiceIndex, voiceElement] of children(measureElement, "voice").entries()) {
      const events: ScoreEvent[] = [];
      let cursor = fraction(0, 1);
      let eventIndex = 0;
      const visit = (container: XmlElement, tuplet?: WrittenDuration["tuplet"]): void => {
        for (const node of container.children) {
          if (typeof node === "string") continue;
          const name = localName(node.name);
          if (name === "Spanner") {
            const direction = parseSpannerDirection(node, cursor, `mscx-s${staffNumber}-m${measureIndex + 1}-v${voiceIndex + 1}-d${directions.length + 1}`);
            if (direction !== undefined) directions.push(direction);
            continue;
          }
          if (name === "Tuplet") { visit(node, tupletOf(node) ?? tuplet); continue; }
          if (name === "Chord" || name === "Rest") {
            const writtenDuration = durationOf(node, tuplet);
            if (writtenDuration === undefined) {
              diagnostics.push({ code: "UNSUPPORTED_MUSESCORE_DURATION", severity: "warning", message: `MuseScore ${name} has an unsupported durationType` });
              continue;
            }
            const grace = name === "Chord" && isGrace(node);
            const id = `mscx-s${staffNumber}-m${measureIndex + 1}-v${voiceIndex + 1}-e${++eventIndex}`;
            const event = name === "Rest"
              ? makeRest({ id, position: cursor, writtenDuration })
              : parseChord(node, id, cursor, writtenDuration, diagnostics, grace);
            if (event !== undefined) events.push(event);
            if (!grace) cursor = addFractions(cursor, writtenDurationToFraction(writtenDuration));
          }
        }
      };
      visit(voiceElement);
      if (events.length > 0) voices.push(makeVoice({ id: `mscx-s${staffNumber}-m${measureIndex + 1}-v${voiceIndex + 1}`, number: voiceIndex + 1, events }));
    }
    if (voices.length === 0) voices.push(makeVoice({ id: `mscx-s${staffNumber}-m${measureIndex + 1}-v1`, number: 1, events: [] }));
    measures.push(makeMeasure({
      id: `mscx-s${staffNumber}-m${measureIndex + 1}`, number: attribute(measureElement, "number") ?? String(measureIndex + 1),
      length: fraction(time.beats, time.beatUnit),
      ...(layoutBreak === undefined ? {} : { layoutBreak }),
      ...(multiMeasureRest === undefined ? {} : { multiMeasureRest }),
      attributes: makeAttributes({ clef, key, time }),
      voices,
      ...(directions.length === 0 ? {} : { directions }),
    }));
  }
  return measures;
}

export function readMuseScore(source: string, options: ReadOptions = {}): ReadResult {
  const parsed = parseXml(source, {
    ...(options.maxElements === undefined ? {} : { maxElements: options.maxElements }),
    ...(options.maxDepth === undefined ? {} : { maxDepth: options.maxDepth }),
  });
  const diagnostics: Diagnostic[] = [...parsed.diagnostics];
  if (parsed.root === undefined) return { format: "mscx", diagnostics };
  const root = parsed.root;
  if (localName(root.name) !== "museScore") {
    diagnostics.push({ code: "UNSUPPORTED_MUSESCORE_ROOT", severity: "error", message: `MuseScore root ${root.name} is outside the bounded reader` });
    return { format: "mscx", diagnostics };
  }
  const scoreElement = child(root, "Score");
  if (scoreElement === undefined) {
    diagnostics.push({ code: "MISSING_MUSESCORE_SCORE", severity: "error", message: "MuseScore file has no Score element" });
    return { format: "mscx", diagnostics };
  }
  const staffElements = children(scoreElement, "Staff");
  if (staffElements.length === 0) {
    diagnostics.push({ code: "MUSESCORE_NO_STAVES", severity: "error", message: "MuseScore score has no Staff elements" });
    return { format: "mscx", diagnostics };
  }
  const staves = staffElements.map((staff, index) => {
    const number = Number(attribute(staff, "id") ?? index + 1);
    return makeStaff({ id: `mscx-staff-${number}`, number, measures: parseStaff(staff, number, diagnostics) });
  });
  const part = makePart({ id: "mscx-part", name: "MuseScore part", instrumentId: "instrument-mscx", staves });
  const metaTags = children(scoreElement, "metaTag");
  const meta = (name: string): string | undefined => {
    const value = textOf(metaTags.find((tag) => attribute(tag, "name") === name));
    return value.length === 0 ? undefined : value;
  };
  const title = meta("workTitle");
  const subtitle = meta("subtitle");
  const composer = meta("composer");
  const lyricist = meta("lyricist");
  const copyright = meta("copyright");
  const score: ScoreDocument = makeScore({
    id: "mscx-score", title: title ?? "Untitled MuseScore",
    ...(subtitle === undefined ? {} : { subtitle }),
    ...(composer === undefined ? {} : { composer }),
    ...(lyricist === undefined ? {} : { lyricist }),
    ...(copyright === undefined ? {} : { copyright }),
    instruments: [makeInstrument({ id: "instrument-mscx", name: "MuseScore part" })], parts: [part],
  });
  diagnostics.push(...validateScore(score));
  return { format: "mscx", score, diagnostics };
}

export function readMscz(bytes: Uint8Array, options: ReadOptions = {}): ReadResult {
  const archive = unzipBounded(bytes, {
    ...(options.maxArchiveEntries === undefined ? {} : { maxEntries: options.maxArchiveEntries }),
    ...(options.maxExpandedBytes === undefined ? {} : { maxExpandedBytes: options.maxExpandedBytes }),
  });
  if ("error" in archive) {
    return {
      format: "mscz",
      diagnostics: [{
        code: archive.error === "ZIP_TOO_LARGE" ? "MSCZ_TOO_LARGE" : "INVALID_MSCZ_ZIP",
        severity: "error",
        message: archive.error === "ZIP_TOO_LARGE" ? `The MSCZ archive is outside the reader limits: ${archive.message}` : "The MSCZ file is not a readable ZIP archive",
      }],
    };
  }
  const files = archive.files;
  const path = Object.keys(files).find((name) => name.toLowerCase().endsWith(".mscx"));
  if (path === undefined || files[path] === undefined) {
    return { format: "mscz", diagnostics: [{ code: "MSCZ_WITHOUT_SCORE", severity: "error", message: "The MSCZ archive has no MSCX score file" }] };
  }
  return { ...readMuseScore(new TextDecoder("utf-8", { fatal: false }).decode(files[path]!), options), format: "mscz" };
}
