import { unzipBounded } from "./zip.js";
import { addFractions, compareFractions, fraction, subtractFractions, type Fraction } from "../fraction.js";
import type {
  AccidentalDisplay, Barline, ChordFrame, ChordSymbol, Clef, ClefChange, Diagnostic, Direction, DynamicMark, FiguredBass, KeySignature, LayoutSpacing, Lyric, Measure, NavigationControl, Part,
  PartGroup, Repeat, ScoreDocument, ScoreEvent, Slur, Staff, StringSetup, Tempo, Tie, TimeSignature, VerticalPlacement, Voice, WavyLine, GuitarTechnique, GuitarTechniqueKind,
} from "../model.js";
import {
  makeAttributes, makeChord, makeClef, makeInstrument, makeKey, makeMeasure, makeNote, makePart, makePitch,
  makeRest, makeScore, makeStaff, makeStringSetup, makeTempo, makeTime, makeVoice, makeWrittenDuration,
} from "../build.js";
import type { DurationBase, TupletRatio, WrittenDuration } from "../duration.js";
import { midiToPitch, pitch, transposePitch, type Pitch } from "../pitch.js";
import { validateScore } from "../validate.js";
import { attribute, child, children, localName, parseXml, textOf, type XmlElement } from "./xml.js";
import { singleLineText } from "../text.js";

import type { ReadOptions, ReadResult } from "./types.js";
import { readAbc } from "./abc.js";
import { readMei } from "./mei.js";
import { readMscz, readMuseScore } from "./musescore.js";
import { readMidiFile } from "./midi.js";
import { readGuitarPro, readGuitarProPackage } from "./guitarpro.js";
import { profileForInstrumentName, profileForMidiProgram } from "../mapping/instruments.js";
import { drumDisplayFor, drumDisplayForPitch, drumKeyForPitch } from "../mapping/drums.js";
import { finalizeStringFrets, resolveStringSetup } from "../mapping/string-setup.js";
export type { ReadOptions, ReadResult } from "./types.js";

const DEFAULT_MAX_BYTES = 20_000_000;
const TYPE_BASE: Readonly<Record<string, DurationBase>> = {
  whole: 1, half: 2, quarter: 4, eighth: 8, "16th": 16, "32nd": 32, "64th": 64, "128th": 128,
};

interface Transpose {
  readonly chromatic: number;
  readonly diatonic: number;
}

interface CurrentAttributes {
  divisions: number;
  staves: number;
  clefs: Map<number, Clef>;
  keys: Map<number, KeySignature>;
  times: Map<number, TimeSignature>;
  transposes: Map<number, Transpose>;
  staffLines: Map<number, number>;
  staffSetups: Map<number, StringSetup>;
}

interface PartInfo {
  readonly id: string;
  readonly name: string;
  readonly staves: number;
  readonly percussion?: boolean;
  readonly midiProgram?: number;
  readonly midiBank?: number;
  readonly midiChannel?: number;
  readonly midiVolume?: number;
  readonly midiPan?: number;
  readonly midiUnpitched?: ReadonlyMap<string, number>;
}

function partLooksPercussion(scorePart: XmlElement, name: string): boolean {
  if (/\b(drum|drums|kit|cymbal|cymbals|snare|hi.?hat|tom-tom|bass drum)\b/i.test(name)) return true;
  for (const midi of children(scorePart, "midi-instrument")) {
    if (textAt(midi, "midi-channel") === "10") return true;
    if (child(midi, "midi-unpitched") !== undefined) return true;
  }
  return false;
}

function midiPitchFromNumber(note: number): Pitch {
  return midiToPitch(note);
}

function integer(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) ? parsed : fallback;
}

function positive(value: string | undefined, fallback: number): number {
  const parsed = integer(value, fallback);
  return parsed > 0 ? parsed : fallback;
}

function positiveDecimal(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

/** MusicXML layout distances are tenths of a staff space. */
function tenths(value: string | undefined): number | undefined {
  const parsed = positiveDecimal(value);
  return parsed === undefined ? undefined : parsed / 10;
}

function mergeSpacing(base: LayoutSpacing | undefined, next: LayoutSpacing | undefined): LayoutSpacing | undefined {
  if (next === undefined) return base;
  const staffDistances = { ...(base?.staffDistances ?? {}), ...(next.staffDistances ?? {}) };
  const systemDistance = next.systemDistance ?? base?.systemDistance;
  const topSystemDistance = next.topSystemDistance ?? base?.topSystemDistance;
  return {
    ...(systemDistance === undefined ? {} : { systemDistance }),
    ...(topSystemDistance === undefined ? {} : { topSystemDistance }),
    ...(Object.keys(staffDistances).length === 0 ? {} : { staffDistances }),
  };
}

function parseLayoutSpacing(element: XmlElement | undefined): LayoutSpacing | undefined {
  if (element === undefined) return undefined;
  const systemLayout = child(element, "system-layout");
  const systemDistance = tenths(textAt(systemLayout, "system-distance"));
  const topSystemDistance = tenths(textAt(systemLayout, "top-system-distance"));
  const staffDistances: Record<string, number> = {};
  for (const staffLayout of children(element, "staff-layout")) {
    const number = attribute(staffLayout, "number") ?? "1";
    const distance = tenths(textAt(staffLayout, "staff-distance"));
    if (distance !== undefined) staffDistances[number] = distance;
  }
  if (systemDistance === undefined && topSystemDistance === undefined && Object.keys(staffDistances).length === 0) return undefined;
  return {
    ...(systemDistance === undefined ? {} : { systemDistance }),
    ...(topSystemDistance === undefined ? {} : { topSystemDistance }),
    ...(Object.keys(staffDistances).length === 0 ? {} : { staffDistances }),
  };
}

function textAt(element: XmlElement | undefined, name: string): string | undefined {
  const value = textOf(child(element, name));
  return value.length === 0 ? undefined : value;
}

function parseClef(element: XmlElement): Clef | undefined {
  const sign = textAt(element, "sign");
  if (sign === undefined) return undefined;
  const mapped = sign === "percussion" || sign === "TAB" || sign === "none" ? sign : sign === "G" || sign === "F" || sign === "C" ? sign : undefined;
  if (mapped === undefined) return undefined;
  const line = textAt(element, "line");
  const octave = textAt(element, "clef-octave-change");
  return makeClef(mapped, line === undefined ? undefined : integer(line, 0), octave === undefined ? undefined : integer(octave, 0));
}

function parseTranspose(element: XmlElement): Transpose | undefined {
  const chromatic = integer(textAt(element, "chromatic"), 0);
  const diatonic = integer(textAt(element, "diatonic"), 0);
  const octaveChange = integer(textAt(element, "octave-change"), 0);
  const double = textAt(element, "double") === "yes";
  const semitones = chromatic + octaveChange * 12 + (double ? 12 : 0);
  const steps = diatonic + octaveChange * 7 + (double ? 7 : 0);
  if (semitones === 0 && steps === 0) return undefined;
  return { chromatic: semitones, diatonic: steps };
}

function parseKey(element: XmlElement): KeySignature | undefined {
  const fifths = textAt(element, "fifths");
  if (fifths === undefined) return undefined;
  const mode = textAt(element, "mode");
  return makeKey(integer(fifths, 0), mode === "minor" ? "minor" : mode === "major" ? "major" : undefined);
}

function parseTime(element: XmlElement): TimeSignature | undefined {
  const beatsText = textAt(element, "beats");
  const beatUnit = textAt(element, "beat-type");
  if (beatsText === undefined || beatUnit === undefined) return undefined;
  const groups = beatsText.split("+").map((value) => integer(value, 0)).filter((value) => value > 0);
  const beats = groups.reduce((sum, value) => sum + value, 0);
  if (beats <= 0) return undefined;
  const symbol = attribute(element, "symbol");
  return makeTime(beats, positive(beatUnit, 4), symbol === "common" ? "common" : symbol === "cut" ? "cut" : undefined, groups.length > 1 ? groups : undefined);
}

function applyAttributes(element: XmlElement, current: CurrentAttributes, diagnostics: Diagnostic[], percussion = false): Map<number, Clef> {
  const clefs = new Map<number, Clef>();
  const divisions = textAt(element, "divisions");
  if (divisions !== undefined) current.divisions = positive(divisions, current.divisions);
  const staves = textAt(element, "staves");
  if (staves !== undefined) current.staves = Math.min(8, positive(staves, current.staves));
  for (const key of children(element, "key")) {
    const parsed = parseKey(key);
    if (parsed === undefined) continue;
    const number = Math.max(1, Math.min(current.staves, integer(attribute(key, "number"), 1)));
    current.keys.set(number, parsed);
  }
  for (const time of children(element, "time")) {
    const parsed = parseTime(time);
    if (parsed === undefined) continue;
    const number = Math.max(1, Math.min(current.staves, integer(attribute(time, "number"), 1)));
    current.times.set(number, parsed);
  }
  for (const clef of children(element, "clef")) {
    const parsed = parseClef(clef);
    if (parsed === undefined) {
      diagnostics.push({ code: "MUSICXML_UNSUPPORTED_CLEF", severity: "warning", message: `MusicXML clef ${textAt(clef, "sign") ?? "(missing)"} is not supported` });
      continue;
    }
    const number = Math.max(1, Math.min(current.staves, integer(attribute(clef, "number"), 1)));
    const value = percussion && parsed.sign !== "percussion" ? makeClef("percussion") : parsed;
    current.clefs.set(number, value);
    clefs.set(number, value);
  }
  for (const details of children(element, "staff-details")) {
    const number = Math.max(1, Math.min(current.staves, integer(attribute(details, "number"), 1)));
    const lines = textAt(details, "staff-lines");
    if (lines !== undefined) current.staffLines.set(number, Math.max(1, Math.min(12, positive(lines, 5))));
    const tuning = children(details, "staff-tuning").flatMap((node, index) => {
      const step = textAt(node, "tuning-step");
      if (step === undefined || !["A", "B", "C", "D", "E", "F", "G"].includes(step)) {
        diagnostics.push({ code: "INVALID_STAFF_TUNING", severity: "warning", message: `MusicXML staff-tuning has an unsupported step ${step ?? "(missing)"}` });
        return [];
      }
      const line = Math.max(1, integer(attribute(node, "line"), index + 1));
      const octave = integer(textAt(node, "tuning-octave"), 4);
      const alter = integer(textAt(node, "tuning-alter"), 0);
      try {
        return [{ line, pitch: pitch(step as Pitch["step"], Math.max(-2, Math.min(2, alter)), Math.max(-1, Math.min(9, octave))) }];
      } catch {
        diagnostics.push({ code: "INVALID_STAFF_TUNING", severity: "warning", message: `MusicXML staff-tuning line ${line} is outside the pitch range` });
        return [];
      }
    }).sort((left, right) => left.line - right.line);
    if (tuning.length > 0) {
      const capoText = textAt(details, "capo");
      const capo = capoText === undefined ? undefined : Math.max(0, Math.min(24, integer(capoText, 0)));
      current.staffSetups.set(number, makeStringSetup({
        count: tuning.length,
        tuning: tuning.map((item) => item.pitch),
        ...(capo === undefined || capo === 0 ? {} : { capo }),
      }));
    }
  }
  const transpose = child(element, "transpose");
  if (transpose !== undefined) {
    const number = Math.max(1, Math.min(current.staves, integer(attribute(transpose, "number"), 1)));
    const parsed = parseTranspose(transpose);
    if (parsed === undefined) current.transposes.delete(number);
    else current.transposes.set(number, parsed);
  }
  return clefs;
}

function parseWrittenDuration(note: XmlElement, divisions: number, durationText: string | undefined, diagnostics: Diagnostic[]): WrittenDuration {
  const type = textAt(note, "type");
  const dots = children(note, "dot").length;
  const modification = child(note, "time-modification");
  const actual = modification === undefined ? undefined : textAt(modification, "actual-notes");
  const normal = modification === undefined ? undefined : textAt(modification, "normal-notes");
  const tupletNotation = children(child(note, "notations"), "tuplet")[0];
  const bracketText = attribute(tupletNotation, "bracket");
  const bracket = bracketText === "yes" ? true : bracketText === "no" ? false : undefined;
  const tuplet: TupletRatio | undefined = actual !== undefined && normal !== undefined
    ? { actual: positive(actual, 1), normal: positive(normal, 1), ...(bracket === undefined ? {} : { bracket }) }
    : undefined;
  const mapped = type === undefined ? undefined : TYPE_BASE[type];
  if (mapped !== undefined) return makeWrittenDuration(mapped, { ...(dots === 0 ? {} : { dots }), ...(tuplet === undefined ? {} : { tuplet }) });
  if (type !== undefined) diagnostics.push({ code: "UNSUPPORTED_DURATION_TYPE", severity: "warning", message: `MusicXML duration type ${type} is outside the bounded set` });
  const duration = durationText === undefined ? 1 : Math.max(1, integer(durationText, 1));
  const candidates: readonly DurationBase[] = [1, 2, 4, 8, 16, 32, 64, 128];
  const base = candidates.find((candidate) => duration * candidate === divisions * 4) ?? 4;
  return makeWrittenDuration(base, { ...(dots === 0 ? {} : { dots }), ...(tuplet === undefined ? {} : { tuplet }) });
}

function parsePitch(note: XmlElement, diagnostics: Diagnostic[]): Pitch | undefined {
  const pitchElement = child(note, "pitch");
  const unpitched = child(note, "unpitched");
  const source = pitchElement ?? unpitched;
  if (source === undefined) return undefined;
  const step = textAt(source, "step") || textAt(source, "display-step");
  const octave = textAt(source, "octave") || textAt(source, "display-octave");
  const alter = textAt(source, "alter") || "0";
  if (step === undefined || octave === undefined) {
    diagnostics.push({ code: "MISSING_PITCH", severity: "warning", message: "A pitched MusicXML note has no step or octave" });
    return undefined;
  }
  try {
    return pitch(step as Pitch["step"], integer(alter, 0), integer(octave, 4));
  } catch {
    diagnostics.push({ code: "INVALID_PITCH", severity: "warning", message: `MusicXML pitch ${step}${alter}${octave} is outside the supported range` });
    return undefined;
  }
}

function parseRestDisplayPitch(note: XmlElement, diagnostics: Diagnostic[]): Pitch | undefined {
  const rest = child(note, "rest");
  const step = textAt(rest, "display-step");
  const octave = textAt(rest, "display-octave");
  if (step === undefined || octave === undefined) return undefined;
  try {
    return pitch(step as Pitch["step"], 0, integer(octave, 4));
  } catch {
    diagnostics.push({ code: "INVALID_REST_DISPLAY_PITCH", severity: "warning", message: `MusicXML rest display pitch ${step}${octave} is outside the supported range` });
    return undefined;
  }
}

function parseTie(note: XmlElement): Tie | undefined {
  const types = new Set(children(note, "tie").map((tie) => attribute(tie, "type")).filter((value): value is string => value !== undefined));
  for (const tied of children(child(note, "notations"), "tied")) {
    const type = attribute(tied, "type");
    if (type !== undefined) types.add(type);
  }
  if (types.size === 0) return undefined;
  return { ...(types.has("start") ? { start: true } : {}), ...(types.has("stop") ? { stop: true } : {}) };
}

function parseSlur(note: XmlElement): Slur | undefined {
  const slurs = children(child(note, "notations"), "slur");
  if (slurs.length === 0) return undefined;
  let start = false;
  let stop = false;
  let number: number | undefined;
  let placement: VerticalPlacement | undefined;
  for (const slur of slurs) {
    const type = attribute(slur, "type");
    if (type === "start") start = true;
    if (type === "stop") stop = true;
    const value = attribute(slur, "number");
    if (value !== undefined) number = integer(value, 1);
    const stated = attribute(slur, "placement");
    if (stated === "above" || stated === "below") placement = stated;
  }
  return { ...(start ? { start: true } : {}), ...(stop ? { stop: true } : {}), ...(number === undefined ? {} : { number }), ...(placement === undefined ? {} : { placement }) };
}

function parseLyrics(note: XmlElement): readonly Lyric[] {
  return children(note, "lyric").flatMap((lyric) => {
    const text = textAt(lyric, "text");
    if (text === undefined || text.length === 0) return [];
    const syllabicText = textAt(lyric, "syllabic");
    const syllabic = syllabicText === "single" || syllabicText === "begin" || syllabicText === "middle" || syllabicText === "end" ? syllabicText : undefined;
    const extendElement = child(lyric, "extend");
    const extendType = extendElement === undefined ? undefined : attribute(extendElement, "type");
    const extend = extendElement === undefined ? undefined : extendType === "continue" || extendType === "stop" ? extendType : "start";
    const placement = attribute(lyric, "placement");
    return [{
      verse: attribute(lyric, "number") ?? "1",
      text,
      ...(syllabic === undefined ? {} : { syllabic }),
      ...(extend === undefined ? {} : { extend }),
      ...(placement === "above" || placement === "below" ? { placement } : {}),
    }];
  });
}

function parseDynamicMarks(note: XmlElement): readonly DynamicMark[] {
  return children(child(note, "notations"), "dynamics").flatMap((dynamics) => {
    const placement = attribute(dynamics, "placement");
    const vertical = placement === "above" || placement === "below" ? placement : undefined;
    return dynamics.children.flatMap((node) => typeof node === "string" ? [] : [{ value: localName(node.name), ...(vertical === undefined ? {} : { placement: vertical }) }]);
  });
}

const SUPPORTED_ARTICULATIONS = new Set([
  "accent", "strong-accent", "staccato", "tenuto", "detached-legato", "staccatissimo", "spiccato",
  "scoop", "plop", "doit", "falloff", "breath-mark", "caesura", "stress", "unstress", "soft-accent", "down-bow", "up-bow",
  "breath-mark-tick", "breath-mark-upbow", "breath-mark-salzedo",
  "fermata", "fermata-very-short", "fermata-short", "fermata-long", "fermata-very-long",
]);

const SUPPORTED_NOTEHEADS = new Set([
  "normal", "x", "x-open", "cross", "diamond", "harmonic", "arrow down", "arrow up", "circled",
  "circled large", "triangle", "inverted triangle", "slash", "square", "none", "circle-x",
  "do", "re", "mi", "fa", "fa up", "so", "la", "ti",
]);

function parseArticulationData(note: XmlElement, diagnostics: Diagnostic[]): { readonly articulations: readonly string[]; readonly placements?: Readonly<Record<string, VerticalPlacement>> } {
  const notations = child(note, "notations");
  const nodes = [
    ...children(notations, "articulations").flatMap((group) => group.children.flatMap((node) => typeof node === "string" ? [] : [node])),
    ...children(notations, "fermata"),
  ];
  const marks = new Map<string, VerticalPlacement | undefined>();
  for (const node of nodes) {
    let name = localName(node.name);
    if (name === "fermata") {
      const type = attribute(node, "type");
      if (type === "very-short" || type === "short" || type === "long" || type === "very-long") name = `fermata-${type}`;
    } else if (name === "breath-mark") {
      const value = attribute(node, "value") ?? textOf(node);
      if (value === "tick" || value === "upbow" || value === "salzedo") name = `breath-mark-${value}`;
    }
    if (!SUPPORTED_ARTICULATIONS.has(name)) {
      diagnostics.push({ code: "UNSUPPORTED_ARTICULATION", severity: "warning", message: `MusicXML articulation <${name}> is outside the bounded set` });
      continue;
    }
    if (marks.has(name)) continue;
    const placement = attribute(node, "placement");
    marks.set(name, placement === "above" || placement === "below" ? placement : undefined);
  }
  const placements = Object.fromEntries([...marks.entries()].flatMap(([name, placement]) => placement === undefined ? [] : [[name, placement]]));
  return { articulations: [...marks.keys()], ...(Object.keys(placements).length === 0 ? {} : { placements }) };
}

const UNSUPPORTED_NOTE_NOTATIONS = new Set(["other-notation"]);

function reportUnsupportedNotations(note: XmlElement, diagnostics: Diagnostic[]): void {
  const notations = child(note, "notations");
  if (notations === undefined) return;
  for (const node of notations.children) {
    if (typeof node === "string") continue;
    const name = localName(node.name);
    if (UNSUPPORTED_NOTE_NOTATIONS.has(name)) {
      diagnostics.push({ code: "UNSUPPORTED_NOTATION", severity: "info", message: `MusicXML <${name}> is outside the bounded notation set` });
    }
  }
}

function parseOrnamentData(note: XmlElement): { readonly ornaments: readonly string[]; readonly placements?: Readonly<Record<string, VerticalPlacement>> } {
  const ornaments: string[] = [];
  const placements: Record<string, VerticalPlacement> = {};
  for (const group of children(child(note, "notations"), "ornaments")) {
    for (const node of group.children) {
      if (typeof node === "string") continue;
      const name = localName(node.name);
      // wavy-line is represented as a span, while tremolo has its own model
      // field. accidental-mark belongs to an ornament and is not itself an
      // ornament name; the bounded model does not yet expose its relative
      // accidental payload, so do not turn it into a bogus mark.
      if (name === "wavy-line" || name === "tremolo" || name === "accidental-mark") continue;
      const ornament = name === "trill-mark" ? "trill" : name === "turn" && node.attributes.slash === "yes" ? "turn-slash" : name;
      ornaments.push(ornament);
      const placement = attribute(node, "placement");
      if (placement === "above" || placement === "below") placements[ornament] ??= placement;
    }
  }
  return { ornaments, ...(Object.keys(placements).length === 0 ? {} : { placements }) };
}

function parseWavyLines(note: XmlElement): readonly WavyLine[] {
  return children(child(note, "notations"), "ornaments").flatMap((ornaments) => children(ornaments, "wavy-line").flatMap((line) => {
    const type = attribute(line, "type");
    if (type !== "start" && type !== "continue" && type !== "stop") return [];
    const number = attribute(line, "number");
    return [{ type, ...(number === undefined ? {} : { number: positive(number, 1) }) }];
  }));
}

function parseNoteSize(note: XmlElement): number | undefined {
  const node = child(note, "note-size");
  if (node === undefined) return undefined;
  const percentage = Number(textOf(node).trim());
  if (!Number.isFinite(percentage) || percentage <= 0) return undefined;
  return Math.max(0.1, Math.min(1, percentage / 100));
}

function parseAccidentalDisplay(note: XmlElement): AccidentalDisplay | undefined {
  const accidental = child(note, "accidental");
  if (accidental === undefined) return undefined;
  if (attribute(accidental, "parentheses") === "yes") return "parentheses";
  if (attribute(accidental, "cautionary") === "yes") return "cautionary";
  if (attribute(accidental, "editorial") === "yes") return "editorial";
  return "normal";
}

function parseGuitarTechniqueNode(node: XmlElement, kind: GuitarTechniqueKind): GuitarTechnique {
  const type = attribute(node, "type");
  const numberText = attribute(node, "number");
  const direction = attribute(node, "direction");
  const hand = attribute(node, "hand");
  const placement = attribute(node, "placement");
  const text = textOf(node).trim();
  return {
    kind,
    ...(type === "start" || type === "stop" || type === "continue" ? { type } : {}),
    ...(numberText === undefined ? {} : { number: Math.max(1, integer(numberText, 1)) }),
    ...(direction === "up" || direction === "down" ? { direction } : {}),
    ...(hand === "left" || hand === "right" ? { hand } : {}),
    ...(placement === "above" || placement === "below" ? { placement } : {}),
    ...(text.length === 0 || /^[0-9.]+$/.test(text) ? {} : { text }),
  };
}

function addGuitarTechnique(list: GuitarTechnique[], technique: GuitarTechnique): void {
  if (!list.some((candidate) => candidate.kind === technique.kind && candidate.type === technique.type && candidate.number === technique.number)) list.push(technique);
}

function parseTechnical(note: XmlElement, diagnostics: Diagnostic[] = []): { string?: number; fret?: number; fingering?: string[]; guitarTechniques?: GuitarTechnique[] } {
  const notations = child(note, "notations");
  const technical = child(notations, "technical");
  const string = textAt(technical, "string");
  const fret = textAt(technical, "fret");
  const fingering = children(technical, "fingering").map((node) => textOf(node).trim()).filter((value) => value.length > 0);
  const guitarTechniques: GuitarTechnique[] = [];
  const bend = child(technical, "bend");
  if (bend !== undefined) {
    const alterText = textAt(bend, "bend-alter");
    const alter = alterText === undefined ? undefined : Number(alterText);
    const preBend = child(bend, "pre-bend") !== undefined;
    const release = child(bend, "release") !== undefined;
    addGuitarTechnique(guitarTechniques, {
      ...parseGuitarTechniqueNode(bend, "bend"),
      ...(alter === undefined || !Number.isFinite(alter) ? {} : { alter }),
      bendType: preBend && release ? "pre-bend-release" : preBend ? "pre-bend" : release ? "release" : "bend",
    });
  }
  const whammy = child(technical, "whammy");
  if (whammy !== undefined) {
    const alterText = textAt(whammy, "whammy-bar");
    const alter = alterText === undefined ? undefined : Number(alterText);
    addGuitarTechnique(guitarTechniques, {
      ...parseGuitarTechniqueNode(whammy, "whammy-bar"),
      ...(alter === undefined || !Number.isFinite(alter) ? {} : { alter }),
    });
  }
  for (const node of children(technical, "other-technical")) {
    const label = textOf(node).trim().toLowerCase();
    const kind = /whammy/.test(label) ? "whammy-bar"
      : /palm|p\.m\./.test(label) ? "palm-mute"
        : /let ring/.test(label) ? "let-ring"
          : /dead/.test(label) ? "dead-note"
            : /ghost/.test(label) ? "ghost-note"
              : /harmonic/.test(label) ? "harmonic"
                : /tap/.test(label) ? "tap"
                  : /rasgueado|rasgeo/.test(label) ? "rasgueado"
                    : /^(in|out|legato|shift|release|slide)\b/.test(label) ? "slide"
                      : /vibrato/.test(label) ? "vibrato" : undefined;
    if (kind === undefined) {
      diagnostics.push({ code: "UNSUPPORTED_GUITAR_TECHNIQUE", severity: "warning", message: `MusicXML <other-technical>${textOf(node).trim()}</other-technical> is outside the drawn guitar technique set` });
      continue;
    }
    addGuitarTechnique(guitarTechniques, { kind, text: textOf(node).trim() });
  }
  const arrow = child(technical, "arrow");
  if (arrow !== undefined) {
    const direction = textAt(arrow, "arrow-direction");
    if (direction === "up" || direction === "down") addGuitarTechnique(guitarTechniques, { kind: direction === "up" ? "pick-up" : "pick-down" });
    else diagnostics.push({ code: "UNSUPPORTED_GUITAR_TECHNIQUE", severity: "warning", message: `MusicXML <arrow> direction ${direction ?? "(missing)"} is not a guitar pick stroke` });
  }
  for (const [nodeName, kind] of [
    ["hammer-on", "hammer-on"], ["pull-off", "pull-off"], ["vibrato", "vibrato"],
    ["slide", "slide"], ["palm-mute", "palm-mute"], ["let-ring", "let-ring"],
    ["harmonic", "harmonic"], ["tap", "tap"], ["dead-note", "dead-note"],
    ["ghost-note", "ghost-note"], ["whammy", "whammy-bar"], ["whammy-bar", "whammy-bar"],
  ] as const) {
    for (const node of [child(technical, nodeName), ...(nodeName === "slide" ? [child(notations, "slide")] : [])]) {
      if (node === undefined) continue;
      const parsed = parseGuitarTechniqueNode(node, kind);
      if (nodeName === "harmonic") {
        const harmonicType = ["natural", "artificial", "pinch"].find((candidate) => child(node, candidate) !== undefined);
        if (harmonicType !== undefined) addGuitarTechnique(guitarTechniques, { ...parsed, text: harmonicType });
        else addGuitarTechnique(guitarTechniques, parsed);
      } else {
        addGuitarTechnique(guitarTechniques, parsed);
      }
    }
  }
  return {
    ...(string === undefined ? {} : { string: positive(string, 1) }),
    ...(fret === undefined ? {} : { fret: Math.max(0, integer(fret, 0)) }),
    ...(fingering.length === 0 ? {} : { fingering }),
    ...(guitarTechniques.length === 0 ? {} : { guitarTechniques }),
  };
}

function parseArpeggio(note: XmlElement): { direction?: "up" | "down"; number?: number } | undefined {
  const arpeggio = children(child(note, "notations"), "arpeggiate")[0];
  if (arpeggio === undefined) return undefined;
  const direction = attribute(arpeggio, "direction");
  const number = attribute(arpeggio, "number");
  return {
    ...(direction === "up" || direction === "down" ? { direction } : {}),
    ...(number === undefined ? {} : { number: positive(number, 1) }),
  };
}

function parseNonArpeggiate(note: XmlElement): { direction?: "up" | "down"; number?: number } | undefined {
  const bracket = children(child(note, "notations"), "non-arpeggiate")[0];
  if (bracket === undefined) return undefined;
  const direction = attribute(bracket, "direction");
  const number = attribute(bracket, "number");
  return {
    ...(direction === "up" || direction === "down" ? { direction } : {}),
    ...(number === undefined ? {} : { number: positive(number, 1) }),
  };
}

function parseTremolo(note: XmlElement): { marks: number; type: "single" | "start" | "stop" } | undefined {
  const notations = child(note, "notations");
  const tremolo = children(notations, "tremolo")[0] ?? children(child(notations, "ornaments"), "tremolo")[0];
  if (tremolo === undefined) return undefined;
  const marks = Math.max(0, Math.min(8, integer(textOf(tremolo), 3)));
  const stated = attribute(tremolo, "type");
  const type = stated === "start" || stated === "stop" ? stated : "single";
  return { marks, type };
}

function parseGlissando(note: XmlElement): { type: "start" | "stop"; number?: number; lineType?: "solid" | "wavy"; text?: string } | undefined {
  const notations = child(note, "notations");
  const node = children(notations, "glissando")[0] ?? children(notations, "slide")[0];
  if (node === undefined) return undefined;
  const type = attribute(node, "type");
  if (type !== "start" && type !== "stop") return undefined;
  const number = attribute(node, "number");
  const lineType = attribute(node, "line-type");
  const text = textOf(node).trim();
  return {
    type,
    ...(number === undefined ? {} : { number: positive(number, 1) }),
    ...(lineType === "wavy" ? { lineType: "wavy" as const } : lineType === "solid" ? { lineType: "solid" as const } : {}),
    ...(text.length === 0 ? {} : { text }),
  };
}

function parseBeam(note: XmlElement): string | undefined {
  const beam = children(note, "beam")[0];
  if (beam === undefined) return undefined;
  const state = textOf(beam);
  if (state.length === 0) return undefined;
  return `${attribute(beam, "number") ?? "1"}:${state}`;
}

function eventId(partId: string, staffNumber: number, measureIndex: number, voice: number, eventIndex: number): string {
  return `${partId}-s${staffNumber}-m${measureIndex + 1}-v${voice}-e${eventIndex + 1}`;
}

function noteToEvent(
  note: XmlElement,
  partId: string,
  staffNumber: number,
  measureIndex: number,
  voiceNumber: number,
  eventIndex: number,
  position: Fraction,
  divisions: number,
  diagnostics: Diagnostic[],
  transpose?: Transpose,
  midiUnpitchedByInstrument?: ReadonlyMap<string, number>,
  clef?: Clef,
): ScoreEvent | undefined {
  const isRest = child(note, "rest") !== undefined;
  const restDisplayPitch = isRest ? parseRestDisplayPitch(note, diagnostics) : undefined;
  const graceElement = child(note, "grace");
  const grace = graceElement !== undefined;
  const graceSlash = attribute(graceElement, "slash") === "yes";
  const writtenDuration = parseWrittenDuration(note, divisions, textAt(note, "duration"), diagnostics);
  const id = eventId(partId, staffNumber, measureIndex, voiceNumber, eventIndex);
  if (isRest) return makeRest({ id, position, writtenDuration, ...(restDisplayPitch === undefined ? {} : { displayPitch: restDisplayPitch }) });
  const parsedPitch = parsePitch(note, diagnostics);
  if (parsedPitch === undefined) {
    const unpitched = child(note, "unpitched");
    if (unpitched !== undefined) {
      const missing = textAt(unpitched, "display-step") === undefined || textAt(unpitched, "display-octave") === undefined;
      diagnostics.push({
        code: "MUSICXML_PERCUSSION_DROPPED_EVENT",
        severity: "warning",
        message: `Percussion note ${id} was dropped: ${missing ? "no display-step or display-octave" : "display pitch outside the supported range"}`,
      });
    }
    return undefined;
  }
  const instrumentId = attribute(child(note, "instrument"), "id");
  const midiUnpitched = child(note, "unpitched") === undefined || instrumentId === undefined
    ? undefined
    : midiUnpitchedByInstrument?.get(instrumentId);
  const noteheadElement = child(note, "notehead");
  const explicitNotehead = textAt(note, "notehead");
  const noteheadParentheses = attribute(noteheadElement, "parentheses") === "yes";
  if (explicitNotehead !== undefined && !SUPPORTED_NOTEHEADS.has(explicitNotehead)) {
    diagnostics.push({ code: "UNSUPPORTED_NOTEHEAD", severity: "warning", message: `MusicXML notehead ${explicitNotehead} is outside the bounded set` });
  }
  let soundingPitch: Pitch | undefined;
  if (midiUnpitched !== undefined) {
    if (midiUnpitched >= 1 && midiUnpitched <= 128) soundingPitch = midiPitchFromNumber(midiUnpitched - 1);
    else diagnostics.push({ code: "INVALID_MIDI_UNPITCHED", severity: "warning", message: `MusicXML midi-unpitched ${midiUnpitched} is outside 1-128` });
  } else if (child(note, "unpitched") !== undefined) {
    const inferred = drumKeyForPitch(parsedPitch, explicitNotehead);
    if (inferred !== undefined) soundingPitch = midiPitchFromNumber(inferred);
  } else if (transpose !== undefined) {
    try {
      soundingPitch = transposePitch(parsedPitch, transpose.chromatic, transpose.diatonic);
    } catch {
      diagnostics.push({ code: "INVALID_TRANSPOSE", severity: "warning", message: "MusicXML transpose is outside the supported pitch range" });
    }
  } else if (child(note, "unpitched") === undefined && clef?.octaveChange !== undefined && clef.octaveChange !== 0) {
    try {
      soundingPitch = transposePitch(parsedPitch, clef.octaveChange * 12, clef.octaveChange * 7);
    } catch {
      diagnostics.push({ code: "INVALID_CLEF_OCTAVE", severity: "warning", message: "MusicXML clef octave change is outside the supported pitch range" });
    }
  }
  const tie = parseTie(note);
  const slur = parseSlur(note);
  const lyrics = parseLyrics(note);
  const dynamics = parseDynamicMarks(note);
  const articulationData = parseArticulationData(note, diagnostics);
  const ornamentData = parseOrnamentData(note);
  const arpeggio = parseArpeggio(note);
  const nonArpeggiate = parseNonArpeggiate(note);
  const tremolo = parseTremolo(note);
  const glissando = parseGlissando(note);
  reportUnsupportedNotations(note, diagnostics);
  const wavyLines = parseWavyLines(note);
  const explicitStem = textAt(note, "stem");
  const drumDisplay = child(note, "unpitched") === undefined
    ? undefined
    : midiUnpitched === undefined
      ? drumDisplayForPitch(parsedPitch, explicitNotehead)
      : drumDisplayFor(midiUnpitched - 1);
  const writtenPitch = drumDisplay === undefined ? parsedPitch : makePitch(drumDisplay.step, 0, drumDisplay.octave);
  const stem = explicitStem ?? drumDisplay?.stem;
  const notehead = explicitNotehead ?? drumDisplay?.notehead;
  const beam = parseBeam(note);
  const cue = child(note, "cue") !== undefined;
  const noteSize = parseNoteSize(note);
  const technical = parseTechnical(note, diagnostics);
  const guitarTechniques = [...(technical.guitarTechniques ?? [])];
  if (noteheadParentheses) addGuitarTechnique(guitarTechniques, { kind: "ghost-note" });
  if ((explicitNotehead === "x" || explicitNotehead === "x-open") && child(note, "unpitched") === undefined) addGuitarTechnique(guitarTechniques, { kind: "dead-note" });
  const accidentalDisplay = parseAccidentalDisplay(note);
  return makeNote({
    id, position, writtenDuration, pitch: writtenPitch,
    ...(soundingPitch === undefined ? {} : { soundingPitch }),
    ...(tie === undefined ? {} : { tie }),
    ...(slur === undefined ? {} : { slur }),
    ...(lyrics.length === 0 ? {} : { lyrics }),
    ...(dynamics.length === 0 ? {} : { dynamics }),
    ...(articulationData.articulations.length === 0 ? {} : { articulations: articulationData.articulations }),
    ...(articulationData.placements === undefined ? {} : { articulationPlacements: articulationData.placements }),
    ...(ornamentData.ornaments.length === 0 ? {} : { ornaments: ornamentData.ornaments }),
    ...(ornamentData.placements === undefined ? {} : { ornamentPlacements: ornamentData.placements }),
    ...(wavyLines.length === 0 ? {} : { wavyLines }),
    ...(arpeggio === undefined ? {} : { arpeggio }),
    ...(nonArpeggiate === undefined ? {} : { nonArpeggiate }),
    ...(tremolo === undefined ? {} : { tremolo }),
    ...(glissando === undefined ? {} : { glissando }),
    ...(stem === "up" || stem === "down" ? { stem } : {}),
    ...(notehead === undefined ? {} : { notehead }),
    ...(noteheadParentheses ? { noteheadParentheses: true } : {}),
    ...(beam === undefined ? {} : { beam }),
    ...(cue ? { cue: true } : {}),
    ...(noteSize === undefined ? {} : { noteSize }),
    ...(grace ? { grace: true } : {}),
    ...(graceSlash ? { graceSlash: true } : {}),
    ...(technical.string === undefined ? {} : { string: technical.string }),
    ...(technical.fret === undefined ? {} : { fret: technical.fret }),
    ...(technical.fingering === undefined ? {} : { fingering: technical.fingering }),
    ...(guitarTechniques.length === 0 ? {} : { guitarTechniques }),
    ...(accidentalDisplay === undefined ? {} : { accidentalDisplay }),
  });
}

function addChordTone(existing: ScoreEvent, next: ScoreEvent, diagnostics: Diagnostic[]): ScoreEvent {
  if (next.kind !== "note") return existing;
  if (existing.kind === "rest") return existing;
  const articulations = [...new Set([...(existing.articulations ?? []), ...(next.articulations ?? [])])];
  const articulationPlacements = { ...(existing.articulationPlacements ?? {}), ...(next.articulationPlacements ?? {}) };
  const ornaments = [...new Set([...(existing.ornaments ?? []), ...(next.ornaments ?? [])])];
  const ornamentPlacements = { ...(existing.ornamentPlacements ?? {}), ...(next.ornamentPlacements ?? {}) };
  const lyrics = [...(existing.lyrics ?? []), ...(next.lyrics ?? [])].filter((lyric, index, values) => values.findIndex((candidate) => candidate.verse === lyric.verse && candidate.text === lyric.text && candidate.syllabic === lyric.syllabic && candidate.extend === lyric.extend && candidate.placement === lyric.placement) === index);
  const dynamics = [...(existing.dynamics ?? []), ...(next.dynamics ?? [])].filter((dynamic, index, values) => values.findIndex((candidate) => candidate.value === dynamic.value && candidate.placement === dynamic.placement) === index);
  const fingering = [...(existing.fingering ?? []), ...(next.fingering ?? [])];
  const guitarTechniques = [...(existing.guitarTechniques ?? []), ...(next.guitarTechniques ?? [])];
  const wavyLines = [...(existing.wavyLines ?? []), ...(next.wavyLines ?? [])].filter((line, index, values) => values.findIndex((candidate) => candidate.type === line.type && candidate.number === line.number) === index);
  if (existing.kind === "note") {
    return makeChord({
      id: existing.id, position: existing.position, writtenDuration: existing.writtenDuration,
      pitches: [existing.pitch, next.pitch],
      soundingPitches: [existing.soundingPitch, next.soundingPitch],
      toneTies: [existing.tie, next.tie],
      toneNoteheads: [existing.notehead, next.notehead],
      toneNoteheadParentheses: [existing.noteheadParentheses, next.noteheadParentheses],
      toneStrings: [existing.string, next.string],
      toneFrets: [existing.fret, next.fret],
      toneAccidentalDisplays: [existing.accidentalDisplay, next.accidentalDisplay],
      ...(fingering.length === 0 ? {} : { fingering }),
      ...(guitarTechniques.length === 0 ? {} : { guitarTechniques }),
      ...(lyrics.length === 0 ? {} : { lyrics }),
      ...(articulations.length === 0 ? {} : { articulations }),
      ...(Object.keys(articulationPlacements).length === 0 ? {} : { articulationPlacements }),
      ...(ornaments.length === 0 ? {} : { ornaments }),
      ...(Object.keys(ornamentPlacements).length === 0 ? {} : { ornamentPlacements }),
      ...(wavyLines.length === 0 ? {} : { wavyLines }),
      ...(dynamics.length === 0 ? {} : { dynamics }),
      ...(existing.arpeggio ?? next.arpeggio) === undefined ? {} : { arpeggio: existing.arpeggio ?? next.arpeggio },
      ...(existing.nonArpeggiate ?? next.nonArpeggiate) === undefined ? {} : { nonArpeggiate: existing.nonArpeggiate ?? next.nonArpeggiate },
      ...(existing.tremolo ?? next.tremolo) === undefined ? {} : { tremolo: existing.tremolo ?? next.tremolo },
      ...(existing.glissando ?? next.glissando) === undefined ? {} : { glissando: existing.glissando ?? next.glissando },
      ...(existing.slur ?? next.slur) === undefined ? {} : { slur: existing.slur ?? next.slur },
      ...(existing.stem === undefined ? {} : { stem: existing.stem }),
      ...(existing.beam === undefined ? {} : { beam: existing.beam }),
      ...(existing.cue || next.cue ? { cue: true } : {}),
      ...(existing.noteSize ?? next.noteSize) === undefined ? {} : { noteSize: existing.noteSize ?? next.noteSize },
      ...(existing.grace || next.grace ? { grace: true } : {}),
      ...(existing.graceSlash || next.graceSlash ? { graceSlash: true } : {}),
    });
  }
  if (existing.kind === "chord") {
    return makeChord({
      id: existing.id, position: existing.position, writtenDuration: existing.writtenDuration,
      pitches: [...existing.tones.map((tone) => tone.pitch), next.pitch],
      soundingPitches: [...existing.tones.map((tone) => tone.soundingPitch), next.soundingPitch],
      toneTies: [...existing.tones.map((tone) => tone.tie), next.tie],
      toneNoteheads: [...existing.tones.map((tone) => tone.notehead), next.notehead],
      toneNoteheadParentheses: [...existing.tones.map((tone) => tone.noteheadParentheses), next.noteheadParentheses],
      toneStrings: [...existing.tones.map((tone) => tone.string), next.string],
      toneFrets: [...existing.tones.map((tone) => tone.fret), next.fret],
      toneAccidentalDisplays: [...existing.tones.map((tone) => tone.accidentalDisplay), next.accidentalDisplay],
      ...(fingering.length === 0 ? {} : { fingering }),
      ...(guitarTechniques.length === 0 ? {} : { guitarTechniques }),
      ...(lyrics.length === 0 ? {} : { lyrics }),
      ...(articulations.length === 0 ? {} : { articulations }),
      ...(Object.keys(articulationPlacements).length === 0 ? {} : { articulationPlacements }),
      ...(ornaments.length === 0 ? {} : { ornaments }),
      ...(Object.keys(ornamentPlacements).length === 0 ? {} : { ornamentPlacements }),
      ...(wavyLines.length === 0 ? {} : { wavyLines }),
      ...(dynamics.length === 0 ? {} : { dynamics }),
      ...(existing.arpeggio ?? next.arpeggio) === undefined ? {} : { arpeggio: existing.arpeggio ?? next.arpeggio },
      ...(existing.nonArpeggiate ?? next.nonArpeggiate) === undefined ? {} : { nonArpeggiate: existing.nonArpeggiate ?? next.nonArpeggiate },
      ...(existing.tremolo ?? next.tremolo) === undefined ? {} : { tremolo: existing.tremolo ?? next.tremolo },
      ...(existing.glissando ?? next.glissando) === undefined ? {} : { glissando: existing.glissando ?? next.glissando },
      ...(existing.slur ?? next.slur) === undefined ? {} : { slur: existing.slur ?? next.slur },
      ...(existing.stem === undefined ? {} : { stem: existing.stem }),
      ...(existing.beam === undefined ? {} : { beam: existing.beam }),
      ...(existing.cue || next.cue ? { cue: true } : {}),
      ...(existing.noteSize ?? next.noteSize) === undefined ? {} : { noteSize: existing.noteSize ?? next.noteSize },
      ...(existing.grace || next.grace ? { grace: true } : {}),
      ...(existing.graceSlash || next.graceSlash ? { graceSlash: true } : {}),
    });
  }
  diagnostics.push({ code: "CHORD_WITHOUT_NOTE", severity: "warning", message: "A MusicXML chord tone has no preceding note" });
  return existing;
}

function positionWithOffset(element: XmlElement, position: Fraction, divisions: number): Fraction {
  const offset = integer(textAt(element, "offset"), 0);
  if (offset === 0) return position;
  const shifted = addFractions(position, fraction(offset, divisions * 4));
  return shifted.numerator < 0 ? fraction(0, 1) : shifted;
}

function parseDirection(direction: XmlElement, measureIndex: number, position: Fraction, diagnostics: Diagnostic[]): { direction?: Direction; tempo?: Tempo; navigation?: NavigationControl } {
  const type = child(direction, "direction-type");
  const sound = child(direction, "sound");
  const statedPlacement = attribute(direction, "placement");
  const placement = statedPlacement === "above" || statedPlacement === "below" ? statedPlacement : undefined;
  const makeDirection = (kind: Direction["kind"], value: string): Direction => ({
    id: `direction-${measureIndex + 1}-${position.numerator}-${position.denominator}`,
    position,
    kind,
    value,
    ...(placement === undefined ? {} : { placement }),
  });
  const soundTempo = sound === undefined ? undefined : attribute(sound, "tempo");
  if (soundTempo !== undefined) {
    const value = Number(soundTempo);
    if (Number.isFinite(value) && value > 0) return { tempo: makeTempo(value, 4) };
  }
  if (sound !== undefined) {
    if (attribute(sound, "dacapo") === "yes") return { navigation: { kind: "da-capo", position } };
    if (attribute(sound, "dalsegno") !== undefined) return { navigation: { kind: "dal-segno", position } };
    if (attribute(sound, "fine") === "yes") return { navigation: { kind: "fine", position } };
    if (attribute(sound, "tocoda") !== undefined) return { navigation: { kind: "to-coda", position } };
  }
  const metronome = child(type, "metronome");
  if (metronome !== undefined) {
    const perMinute = textAt(metronome, "per-minute");
    const beatUnit = textAt(metronome, "beat-unit");
    if (perMinute !== undefined && beatUnit !== undefined) {
      const value = Number(perMinute);
      if (Number.isFinite(value) && value > 0) return { tempo: makeTempo(value, positive(beatUnit, 4)) };
    }
  }
  const octaveShift = child(type, "octave-shift");
  if (octaveShift !== undefined) {
    const shiftType = attribute(octaveShift, "type");
    if (shiftType === "up" || shiftType === "down" || shiftType === "stop" || shiftType === "continue") {
      const size = Math.max(8, positive(attribute(octaveShift, "size") ?? "8", 8));
      const number = attribute(octaveShift, "number");
      return {
        direction: {
          ...makeDirection("ottava", String(size)),
          octaveShift: { type: shiftType, size, ...(number === undefined ? {} : { number: positive(number, 1) }) },
        },
      };
    }
  }
  const pedal = child(type, "pedal");
  if (pedal !== undefined) {
    const pedalType = attribute(pedal, "type");
    if (pedalType === "start" || pedalType === "stop" || pedalType === "continue" || pedalType === "change") {
      const number = attribute(pedal, "number");
      return {
        direction: {
          ...makeDirection("pedal", pedalType),
          pedal: {
            type: pedalType,
            ...(number === undefined ? {} : { number: positive(number, 1) }),
            ...(attribute(pedal, "line") === "yes" ? { line: true } : {}),
            ...(attribute(pedal, "sign") === "yes" ? { sign: true } : {}),
          },
        },
      };
    }
  }
  const dynamics = child(type, "dynamics");
  if (dynamics !== undefined) {
    const value = dynamics.children.find((node): node is XmlElement => typeof node !== "string");
    if (value !== undefined) return { direction: makeDirection("dynamic", localName(value.name)) };
  }
  const wedge = child(type, "wedge");
  if (wedge !== undefined) {
    const wedgeType = attribute(wedge, "type");
    if (wedgeType === "crescendo" || wedgeType === "diminuendo" || wedgeType === "stop") {
      return { direction: makeDirection("hairpin", wedgeType) };
    }
  }
  const navigationTypes: readonly [string, NavigationControl["kind"]][] = [
    ["dacapo", "da-capo"], ["dalsegno", "dal-segno"], ["tocoda", "to-coda"],
    ["fine", "fine"], ["segno", "segno"], ["coda", "coda"],
  ];
  for (const [elementName, kind] of navigationTypes) {
    if (child(type, elementName) !== undefined) return { navigation: { kind, position } };
  }
  if (child(type, "dashes") !== undefined) return {};
  const words = child(type, "words");
  if (words !== undefined) return { direction: makeDirection("text", textOf(words)) };
  const rehearsal = child(type, "rehearsal");
  if (rehearsal !== undefined) return { direction: makeDirection("rehearsal", textOf(rehearsal)) };
  diagnostics.push({ code: "UNSUPPORTED_DIRECTION", severity: "info", message: "A MusicXML direction type is outside the bounded set" });
  return {};
}

const CHORD_KIND_TEXT: Readonly<Record<string, string>> = {
  major: "", minor: "m", augmented: "aug", diminished: "dim", dominant: "7",
  "major-seventh": "maj7", "minor-seventh": "m7", "diminished-seventh": "dim7",
  "half-diminished": "m7b5", "major-minor": "mMaj7", "major-sixth": "6", "minor-sixth": "m6",
  "dominant-seventh": "7", "dominant-ninth": "9", "major-ninth": "maj9", "minor-ninth": "m9",
  "dominant-11th": "11", "major-11th": "maj11", "minor-11th": "m11",
  "dominant-13th": "13", "major-13th": "maj13", "minor-13th": "m13",
  "suspended-second": "sus2", "suspended-fourth": "sus4", power: "5",
  "augmented-seventh": "aug7", "augmented-major-seventh": "augmaj7",
  Neapolitan: "N", French: "Fr", German: "Ger", Italian: "It", Tristan: "Tristan", none: "", other: "",
};

function alterText(alter: number): string {
  return alter > 0 ? "#".repeat(alter) : "b".repeat(-alter);
}

function parseChordFrame(harmony: XmlElement): ChordFrame | undefined {
  const frame = child(harmony, "frame");
  if (frame === undefined) return undefined;
  const strings = Math.max(1, Math.min(12, positive(textAt(frame, "frame-strings"), 6)));
  const frets = Math.max(1, Math.min(12, positive(textAt(frame, "frame-frets"), 4)));
  const firstFretText = textAt(frame, "first-fret");
  const firstFret = firstFretText === undefined ? undefined : Math.max(1, integer(firstFretText, 1));
  const notes = children(frame, "frame-note").flatMap((node) => {
    const string = textAt(node, "string");
    const fret = textAt(node, "fret");
    if (string === undefined || fret === undefined) return [];
    const stringNumber = Math.max(1, Math.min(strings, positive(string, 1)));
    const fretNumber = Math.max(0, integer(fret, 0));
    const fingering = textAt(node, "fingering");
    return [{ string: stringNumber, fret: fretNumber, ...(fingering === undefined ? {} : { fingering }) }];
  });
  if (notes.length === 0) return undefined;
  return { strings, frets, ...(firstFret === undefined ? {} : { firstFret }), notes };
}

function parseHarmony(harmony: XmlElement, measureIndex: number, position: Fraction): ChordSymbol | undefined {
  const root = child(harmony, "root");
  const step = textAt(root, "root-step");
  if (step === undefined) return undefined;
  const alter = integer(textAt(root, "root-alter"), 0);
  const kindElement = child(harmony, "kind");
  const kind = textAt(harmony, "kind") ?? "";
  const kindText = kindElement === undefined ? undefined : attribute(kindElement, "text");
  const suffix = kindText ?? CHORD_KIND_TEXT[kind] ?? kind;
  const bass = child(harmony, "bass");
  const bassStep = textAt(bass, "bass-step");
  const bassText = bassStep === undefined ? "" : `/${bassStep}${alterText(integer(textAt(bass, "bass-alter"), 0))}`;
  const degrees = children(harmony, "degree").map((degree) => {
    const value = textAt(degree, "degree-value");
    if (value === undefined) return undefined;
    const degreeAlter = integer(textAt(degree, "degree-alter"), 0);
    const type = textAt(degree, "degree-type") ?? "add";
    const prefix = type === "subtract" ? "no" : type === "alter" ? "" : "add";
    return `${prefix}${alterText(degreeAlter)}${value}`;
  }).filter((value): value is string => value !== undefined);
  const degreeText = degrees.length === 0 ? "" : `(${degrees.join(", ")})`;
  const statedPlacement = attribute(harmony, "placement");
  const placement = statedPlacement === "above" || statedPlacement === "below" ? statedPlacement : undefined;
  const frame = parseChordFrame(harmony);
  return {
    id: `harmony-${measureIndex + 1}-${position.numerator}-${position.denominator}`,
    position,
    value: `${step}${alterText(alter)}${suffix}${bassText}${degreeText}`,
    ...(placement === undefined ? {} : { placement }),
    ...(frame === undefined ? {} : { frame }),
  };
}

function parseFiguredBass(harmony: XmlElement, measureIndex: number, position: Fraction): FiguredBass | undefined {
  const figured = child(harmony, "figured-bass");
  if (figured === undefined) return undefined;
  const figures = children(figured, "figure").map((figure) => {
    const prefix = textAt(figure, "prefix") ?? "";
    const number = textAt(figure, "figure-number") ?? "";
    const suffix = textAt(figure, "suffix") ?? "";
    return `${prefix}${number}${suffix}`;
  }).filter((value) => value.length > 0);
  if (figures.length === 0) return undefined;
  return { id: `figured-bass-${measureIndex + 1}-${position.numerator}-${position.denominator}`, position, value: figures.join(" "), placement: "below" };
}

function parseBarline(barline: XmlElement): Barline | undefined {
  const location = attribute(barline, "location");
  if (location !== "left" && location !== "right") return undefined;
  const style = textAt(barline, "bar-style");
  const endings = children(barline, "ending").flatMap((element) => {
    const number = attribute(element, "number");
    const type = attribute(element, "type");
    return number === undefined || (type !== "start" && type !== "stop" && type !== "discontinue")
      ? []
      : [{ number, type: type as "start" | "stop" | "discontinue" }];
  });
  const repeatElement = child(barline, "repeat");
  const repeatDirection = attribute(repeatElement, "direction");
  const repeatTimes = attribute(repeatElement, "times");
  const repeat: Repeat | undefined = repeatDirection === "forward" || repeatDirection === "backward"
    ? { direction: repeatDirection, ...(repeatTimes === undefined ? {} : { times: Math.max(2, integer(repeatTimes, 2)) }) }
    : undefined;
  return { location, ...(style === undefined ? {} : { style }), ...(repeat === undefined ? {} : { repeat }), ...(endings.length === 0 ? {} : { endings }) };
}

function detectStaves(measureElements: readonly XmlElement[], fallback: number): number {
  let staves = fallback;
  for (const measure of measureElements) {
    for (const attributes of children(measure, "attributes")) {
      const value = textAt(attributes, "staves");
      if (value !== undefined) staves = Math.max(staves, Math.min(8, positive(value, 1)));
    }
  }
  return staves;
}

function parsePart(partElement: XmlElement, info: PartInfo, diagnostics: Diagnostic[]): Part {
  const measureElements = children(partElement, "measure");
  const staffCount = detectStaves(measureElements, info.staves);
  const percussion = info.percussion === true
    || measureElements.some((measure) => children(measure, "note").some((note) => child(note, "unpitched") !== undefined));
  const namedProfile = profileForInstrumentName(info.name)
    ?? (info.midiProgram === undefined ? undefined : profileForMidiProgram(info.midiProgram - 1));
  const defaultClef = namedProfile?.clef ?? makeClef("G", 2);
  const defaultClefs = new Map<number, Clef>([[1, percussion ? makeClef("percussion") : defaultClef]]);
  for (let staffNumber = 2; staffNumber <= staffCount; staffNumber += 1) {
    defaultClefs.set(staffNumber, percussion ? makeClef("percussion") : makeClef("F", 4));
  }
  const current: CurrentAttributes = {
    divisions: 1, staves: staffCount,
    clefs: defaultClefs,
    keys: new Map([[1, makeKey(0)]]), times: new Map([[1, makeTime(4, 4)]]), transposes: new Map(), staffLines: new Map(), staffSetups: new Map(),
  };
  const staffMeasures = new Map<number, Measure[]>();
  for (let staffNumber = 1; staffNumber <= staffCount; staffNumber += 1) staffMeasures.set(staffNumber, []);

  for (const [measureIndex, measureElement] of measureElements.entries()) {
    const voices = new Map<string, ScoreEvent[]>();
    const directions: Direction[] = [];
    const navigation: NavigationControl[] = [];
    const chordSymbols: ChordSymbol[] = [];
    const figuredBass: FiguredBass[] = [];
    const barlines: Barline[] = [];
    let cursor = fraction(0, 1);
    let measureTempo: Tempo | undefined;
    let layoutBreak: "system" | "page" | undefined;
    let multiMeasureRest: number | undefined;
    let spacing: LayoutSpacing | undefined;
    let eventCount = 0;
    const measureStartClefs = new Map(current.clefs);
    const clefChangesByStaff = new Map<number, ClefChange[]>();

    for (const node of measureElement.children) {
      if (typeof node === "string") continue;
      const name = localName(node.name);
      if (name === "attributes") {
        const multipleRest = child(child(node, "measure-style"), "multiple-rest");
        if (multipleRest !== undefined) {
          const count = positive(textOf(multipleRest), 1);
          if (count > 1) multiMeasureRest = count;
        }
        const parsedClefs = applyAttributes(node, current, diagnostics, percussion);
        for (const [staffNumber, clef] of parsedClefs) {
          if (compareFractions(cursor, fraction(0, 1)) === 0) {
            measureStartClefs.set(staffNumber, clef);
          } else {
            const changes = clefChangesByStaff.get(staffNumber) ?? [];
            changes.push({ position: cursor, clef });
            clefChangesByStaff.set(staffNumber, changes);
          }
        }
        continue;
      }
      if (name === "print") {
        if (attribute(node, "new-page") === "yes") layoutBreak = "page";
        else if (attribute(node, "new-system") === "yes") layoutBreak = "system";
        spacing = mergeSpacing(spacing, parseLayoutSpacing(node));
        continue;
      }
      if (name === "backup" || name === "forward") {
        const duration = Math.max(0, integer(textAt(node, "duration"), 0));
        const delta = fraction(duration, current.divisions * 4);
        cursor = name === "backup" ? subtractFractions(cursor, delta) : addFractions(cursor, delta);
        if (cursor.numerator < 0) cursor = fraction(0, 1);
        continue;
      }
      if (name === "direction") {
        const parsed = parseDirection(node, measureIndex, positionWithOffset(node, cursor, current.divisions), diagnostics);
        if (parsed.direction !== undefined) directions.push(parsed.direction);
        if (parsed.tempo !== undefined) measureTempo = parsed.tempo;
        if (parsed.navigation !== undefined) navigation.push(parsed.navigation);
        continue;
      }
      if (name === "harmony") {
        const position = positionWithOffset(node, cursor, current.divisions);
        const parsed = parseHarmony(node, measureIndex, position);
        if (parsed !== undefined) chordSymbols.push(parsed);
        const figured = parseFiguredBass(node, measureIndex, position);
        if (figured !== undefined) figuredBass.push(figured);
        continue;
      }
      if (name === "barline") {
        const parsed = parseBarline(node);
        if (parsed !== undefined) barlines.push(parsed);
        continue;
      }
      if (name !== "note") continue;
      const voiceNumber = positive(textAt(node, "voice"), 1);
      const staffNumber = Math.max(1, Math.min(staffCount, positive(textAt(node, "staff"), 1)));
      const isChord = child(node, "chord") !== undefined;
      const durationValue = Math.max(0, integer(textAt(node, "duration"), 0));
      const position = cursor;
      const voiceKey = `${staffNumber}:${voiceNumber}`;
      const list = voices.get(voiceKey) ?? [];
      if (isChord) {
        const previous = list[list.length - 1];
        if (previous !== undefined) {
          const next = noteToEvent(node, info.id, staffNumber, measureIndex, voiceNumber, eventCount, position, current.divisions, diagnostics, current.transposes.get(staffNumber), info.midiUnpitched, current.clefs.get(staffNumber));
          if (next !== undefined) list[list.length - 1] = addChordTone(previous, next, diagnostics);
        } else {
          diagnostics.push({ code: "CHORD_WITHOUT_NOTE", severity: "warning", message: "A MusicXML chord tone has no preceding note" });
        }
      } else {
        const next = noteToEvent(node, info.id, staffNumber, measureIndex, voiceNumber, eventCount, position, current.divisions, diagnostics, current.transposes.get(staffNumber), info.midiUnpitched, current.clefs.get(staffNumber));
        if (next !== undefined) {
          list.push(next);
          eventCount += 1;
          if (child(node, "grace") === undefined) cursor = addFractions(cursor, fraction(durationValue, current.divisions * 4));
        }
      }
      voices.set(voiceKey, list);
    }

    const time = current.times.get(1);
    const length = time === undefined ? undefined : fraction(time.beats, time.beatUnit);
    for (let staffNumber = 1; staffNumber <= staffCount; staffNumber += 1) {
      const staffVoices: Voice[] = [];
      const voiceNumbers = [...voices.keys()]
        .filter((key) => key.startsWith(`${staffNumber}:`))
        .map((key) => Number(key.slice(key.indexOf(":") + 1)))
        .sort((left, right) => left - right);
      for (const voiceNumber of voiceNumbers) {
        const events = voices.get(`${staffNumber}:${voiceNumber}`) ?? [];
        if (events.length === 0) continue;
        const sorted = [...events].sort((left, right) => left.position.numerator * right.position.denominator - right.position.numerator * left.position.denominator);
        staffVoices.push(makeVoice({ id: `${info.id}-s${staffNumber}-m${measureIndex + 1}-v${voiceNumber}`, number: voiceNumber, events: sorted }));
      }
      if (staffVoices.length === 0) staffVoices.push(makeVoice({ id: `${info.id}-s${staffNumber}-m${measureIndex + 1}-v1`, number: 1, events: [] }));
      const clef = measureStartClefs.get(staffNumber) ?? measureStartClefs.get(1) ?? current.clefs.get(staffNumber) ?? current.clefs.get(1) ?? makeClef("G", 2);
      const key = current.keys.get(staffNumber) ?? current.keys.get(1) ?? makeKey(0);
      const staffTime = current.times.get(staffNumber) ?? current.times.get(1) ?? makeTime(4, 4);
      const clefChanges = [...(clefChangesByStaff.get(staffNumber) ?? [])].sort((left, right) => compareFractions(left.position, right.position));
      const attributes = makeAttributes({ clef, ...(clefChanges.length === 0 ? {} : { clefChanges }), key, time: staffTime, ...(measureTempo === undefined ? {} : { tempo: measureTempo }) });
      const measure = makeMeasure({
        id: `${info.id}-s${staffNumber}-m${measureIndex + 1}`,
        number: attribute(measureElement, "number") ?? String(measureIndex + 1),
        ...(attribute(measureElement, "implicit") === "yes" ? { implicit: true } : {}),
        ...(length === undefined ? {} : { length }),
        ...(layoutBreak === undefined ? {} : { layoutBreak }),
        ...(multiMeasureRest === undefined ? {} : { multiMeasureRest }),
        ...(spacing === undefined ? {} : { spacing }),
        attributes,
        voices: staffVoices,
        ...(staffNumber !== 1 || directions.length === 0 ? {} : { directions }),
        ...(staffNumber !== 1 || navigation.length === 0 ? {} : { navigation }),
        ...(staffNumber !== 1 || chordSymbols.length === 0 ? {} : { chordSymbols }),
        ...(staffNumber !== 1 || figuredBass.length === 0 ? {} : { figuredBass }),
        ...(barlines.length === 0 ? {} : { barlines }),
      });
      staffMeasures.get(staffNumber)!.push(measure);
    }
  }

  const staffOneMeasures = staffMeasures.get(1) ?? [];
  const segnoTarget = staffOneMeasures.find((measure) => measure.navigation?.some((control) => control.kind === "segno"))?.id;
  const codaTarget = staffOneMeasures.find((measure) => measure.navigation?.some((control) => control.kind === "coda"))?.id;
  if (segnoTarget !== undefined || codaTarget !== undefined) {
    staffMeasures.set(1, staffOneMeasures.map((measure) => {
      if (measure.navigation === undefined) return measure;
      const resolved = measure.navigation.map((control) => {
        if (control.kind === "dal-segno" && segnoTarget !== undefined) return { ...control, targetId: segnoTarget };
        if (control.kind === "to-coda" && codaTarget !== undefined) return { ...control, targetId: codaTarget };
        return control;
      });
      return resolved.some((control, index) => control !== measure.navigation?.[index]) ? { ...measure, navigation: resolved } : measure;
    }));
  }

  const staves: Staff[] = [];
  for (let staffNumber = 1; staffNumber <= staffCount; staffNumber += 1) {
    const lines = current.staffLines.get(staffNumber);
    staves.push(makeStaff({ id: `${info.id}-s${staffNumber}`, number: staffNumber, ...(lines === undefined ? {} : { lines }), measures: staffMeasures.get(staffNumber) ?? [] }));
  }
  const staffLines = current.staffLines.get(1);
  const explicitSetup = current.staffSetups.get(1) ?? current.staffSetups.values().next().value;
  const inferredSetup = resolveStringSetup(
    info.name,
    info.midiProgram === undefined ? undefined : info.midiProgram - 1,
    staffLines === undefined ? {} : { count: staffLines },
  );
  const tablature = current.clefs.get(1)?.sign === "TAB";
  const stringSetup = explicitSetup ?? inferredSetup ?? (tablature ? resolveStringSetup("Guitar", undefined, staffLines === undefined ? {} : { count: staffLines }) : undefined);
  return makePart({ id: info.id, name: info.name, instrumentId: `instrument-${info.id}`, ...(stringSetup === undefined ? {} : { stringSetup }), staves });
}

function partwisePartElements(root: XmlElement): XmlElement[] {
  if (localName(root.name) === "score-partwise") return children(root, "part");
  const byPart = new Map<string, XmlElement[]>();
  for (const measure of children(root, "measure")) {
    for (const part of children(measure, "part")) {
      const id = attribute(part, "id") ?? "P1";
      const list = byPart.get(id) ?? [];
      list.push({
        name: "measure",
        attributes: measure.attributes,
        children: part.children,
        text: part.text,
      });
      byPart.set(id, list);
    }
  }
  return [...byPart.entries()].map(([id, measures]) => ({
    name: "part",
    attributes: { id },
    children: measures,
    text: "",
  }));
}

export function readMusicXml(source: string, options: ReadOptions = {}): ReadResult {
  const parsed = parseXml(source, {
    ...(options.maxElements === undefined ? {} : { maxElements: options.maxElements }),
    ...(options.maxDepth === undefined ? {} : { maxDepth: options.maxDepth }),
  });
  const diagnostics: Diagnostic[] = [...parsed.diagnostics];
  if (parsed.root === undefined) return { format: "musicxml", diagnostics };
  const root = parsed.root;
  const rootName = localName(root.name);
  if (rootName !== "score-partwise" && rootName !== "score-timewise") {
    diagnostics.push({ code: "UNSUPPORTED_MUSICXML_ROOT", severity: "error", message: `MusicXML root ${root.name} is outside the bounded partwise/timewise reader` });
    return { format: "musicxml", diagnostics };
  }
  const partList = child(root, "part-list");
  const partInfo = new Map<string, PartInfo>();
  const partGroups: PartGroup[] = [];
  const openGroups = new Map<string, { id: string; symbol?: PartGroup["symbol"]; barline?: boolean; name?: string; partIds: string[] }>();
  let groupSequence = 0;
  for (const node of partList?.children ?? []) {
    if (typeof node === "string") continue;
    const nodeName = localName(node.name);
    if (nodeName === "part-group") {
      const number = attribute(node, "number") ?? "1";
      const type = attribute(node, "type");
      if (type === "start") {
        groupSequence += 1;
        const symbolText = textAt(node, "group-symbol");
        const symbol = symbolText === "brace" || symbolText === "line" || symbolText === "bracket"
          ? symbolText
          : symbolText === "square" ? "bracket" : undefined;
        const barlineText = textAt(node, "barline");
        openGroups.set(number, {
          id: `part-group-${groupSequence}`,
          ...(symbol === undefined ? {} : { symbol }),
          ...(barlineText === undefined ? {} : { barline: barlineText === "yes" }),
          ...(textAt(node, "group-name") === undefined ? {} : { name: textAt(node, "group-name")! }),
          partIds: [],
        });
      } else if (type === "stop") {
        const group = openGroups.get(number);
        if (group === undefined) diagnostics.push({ code: "PART_GROUP_WITHOUT_START", severity: "warning", message: `MusicXML part-group ${number} stops without a start` });
        else {
          partGroups.push({ id: group.id, partIds: [...group.partIds], ...(group.symbol === undefined ? {} : { symbol: group.symbol }), ...(group.barline === undefined ? {} : { barline: group.barline }), ...(group.name === undefined ? {} : { name: group.name }) });
          openGroups.delete(number);
        }
      }
      continue;
    }
    if (nodeName !== "score-part") continue;
    const id = attribute(node, "id") ?? `P${partInfo.size + 1}`;
    const name = singleLineText(textAt(node, "part-name") ?? id);
    const staves = Math.max(1, integer(textAt(node, "staves"), 1));
    const midiUnpitched = new Map<string, number>();
    let midiProgram: number | undefined;
    let midiBank: number | undefined;
    let midiChannel: number | undefined;
    let midiVolume: number | undefined;
    let midiPan: number | undefined;
    for (const midi of children(node, "midi-instrument")) {
      const instrumentId = attribute(midi, "id");
      const value = textAt(midi, "midi-unpitched");
      if (instrumentId !== undefined && value !== undefined) midiUnpitched.set(instrumentId, integer(value, 0));
      const program = textAt(midi, "midi-program");
      if (midiProgram === undefined && program !== undefined) midiProgram = Math.max(1, Math.min(128, integer(program, 1)));
      const bank = textAt(midi, "midi-bank");
      if (midiBank === undefined && bank !== undefined) midiBank = Math.max(1, Math.min(16384, integer(bank, 1)));
      const channel = textAt(midi, "midi-channel");
      if (midiChannel === undefined && channel !== undefined) midiChannel = Math.max(1, Math.min(16, integer(channel, 1)));
      const volume = textAt(midi, "volume");
      if (midiVolume === undefined && volume !== undefined) midiVolume = Math.max(0, Math.min(100, integer(volume, 100))) / 100;
      const pan = textAt(midi, "pan");
      if (midiPan === undefined && pan !== undefined) midiPan = Math.max(-180, Math.min(180, integer(pan, 0))) / 180;
    }
    partInfo.set(id, {
      id, name, staves,
      ...(partLooksPercussion(node, name) ? { percussion: true } : {}),
      ...(midiProgram === undefined ? {} : { midiProgram }),
      ...(midiBank === undefined ? {} : { midiBank }),
      ...(midiChannel === undefined ? {} : { midiChannel }),
      ...(midiVolume === undefined ? {} : { midiVolume }),
      ...(midiPan === undefined ? {} : { midiPan }),
      ...(midiUnpitched.size === 0 ? {} : { midiUnpitched }),
    });
    for (const group of openGroups.values()) group.partIds.push(id);
  }
  for (const [number, group] of openGroups) {
    diagnostics.push({ code: "UNCLOSED_PART_GROUP", severity: "warning", message: `MusicXML part-group ${number} has no stop` });
    partGroups.push({ id: group.id, partIds: [...group.partIds], ...(group.symbol === undefined ? {} : { symbol: group.symbol }), ...(group.barline === undefined ? {} : { barline: group.barline }), ...(group.name === undefined ? {} : { name: group.name }) });
  }
  const identification = child(root, "identification");
  const creators = children(identification, "creator");
  const creator = (type: string): string | undefined => {
    const element = creators.find((candidate) => attribute(candidate, "type") === type);
    return element === undefined ? undefined : textOf(element);
  };
  const credits = children(root, "credit");
  const credit = (type: string): string | undefined => {
    for (const element of credits) {
      if (textAt(element, "credit-type") !== type) continue;
      const words = children(element, "credit-words").map(textOf).filter((value) => value.length > 0).join(" ");
      if (words.length > 0) return words;
    }
    return undefined;
  };
  const title = textAt(child(root, "work"), "work-title") ?? textAt(root, "movement-title") ?? credit("title") ?? "Untitled score";
  const subtitle = credit("subtitle");
  const composer = creator("composer") ?? credit("composer");
  const lyricist = creator("lyricist") ?? creator("poet") ?? credit("lyricist");
  const copyright = textAt(identification, "rights") ?? credit("rights");
  const layout = parseLayoutSpacing(child(root, "defaults"));
  const parts: Part[] = [];
  for (const partElement of partwisePartElements(root)) {
    const id = attribute(partElement, "id") ?? `P${parts.length + 1}`;
    const info = partInfo.get(id) ?? { id, name: id, staves: 1 };
    parts.push(parsePart(partElement, info, diagnostics));
  }
  if (parts.length === 0) diagnostics.push({ code: "MUSICXML_NO_PARTS", severity: "error", message: "MusicXML has no part elements" });
  const score = makeScore({
    id: "musicxml-score",
    title,
    ...(subtitle === undefined ? {} : { subtitle }),
    ...(composer === undefined ? {} : { composer }),
    ...(lyricist === undefined ? {} : { lyricist }),
    ...(copyright === undefined ? {} : { copyright }),
    ...(layout === undefined ? {} : { layout }),
    instruments: parts.map((part) => {
      const info = partInfo.get(part.id);
      return makeInstrument({
        id: `instrument-${part.id}`, name: part.name,
        ...(info?.percussion === true ? { percussion: true } : {}),
        ...(info?.midiProgram === undefined ? {} : { midiProgram: info.midiProgram - 1 }),
        ...(info?.midiBank === undefined ? {} : { midiBank: info.midiBank - 1 }),
        ...(info?.midiChannel === undefined ? {} : { midiChannel: info.midiChannel - 1 }),
        ...(info?.midiVolume === undefined ? {} : { midiVolume: info.midiVolume }),
        ...(info?.midiPan === undefined ? {} : { midiPan: info.midiPan }),
      });
    }),
    parts,
    ...(partGroups.length === 0 ? {} : { partGroups }),
  });
  diagnostics.push(...validateScore(score));
  const finalized = finalizeStringFrets(score, new Map(parts.map((part) => [part.id, (partInfo.get(part.id)?.midiProgram ?? 1) - 1])));
  diagnostics.push(...finalized.diagnostics);
  return { format: "musicxml", score: finalized.score, diagnostics };
}

function decodeText(bytes: Uint8Array): string {
  return new TextDecoder("utf-8", { fatal: false }).decode(bytes);
}

function readMxl(bytes: Uint8Array, options: ReadOptions): ReadResult {
  const archive = unzipBounded(bytes, {
    ...(options.maxArchiveEntries === undefined ? {} : { maxEntries: options.maxArchiveEntries }),
    ...(options.maxExpandedBytes === undefined ? {} : { maxExpandedBytes: options.maxExpandedBytes }),
  });
  if ("error" in archive) {
    return {
      format: "mxl",
      diagnostics: [{
        code: archive.error === "ZIP_TOO_LARGE" ? "MXL_TOO_LARGE" : "INVALID_MXL_ZIP",
        severity: "error",
        message: archive.error === "ZIP_TOO_LARGE" ? `The MXL archive is outside the reader limits: ${archive.message}` : "The MXL file is not a readable ZIP archive",
      }],
    };
  }
  const files = archive.files;
  const containerBytes = files["META-INF/container.xml"];
  let rootPath: string | undefined;
  if (containerBytes !== undefined) {
    const container = parseXml(decodeText(containerBytes));
    const rootFiles = container.root === undefined ? undefined : child(container.root, "rootfiles");
    const rootFile = children(rootFiles, "rootfile")[0];
    rootPath = rootFile === undefined ? undefined : attribute(rootFile, "full-path");
  }
  rootPath ??= Object.keys(files).find((name) => /\.(musicxml|xml)$/i.test(name) && !name.startsWith("META-INF/"));
  if (rootPath === undefined || files[rootPath] === undefined) {
    return { format: "mxl", diagnostics: [{ code: "MXL_WITHOUT_SCORE", severity: "error", message: "The MXL archive has no MusicXML score file" }] };
  }
  return { ...readMusicXml(decodeText(files[rootPath]!), options), format: "mxl" };
}

export function readMusicFile(bytes: Uint8Array | ArrayBuffer, options: ReadOptions = {}): ReadResult {
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
  const filename = options.filename?.toLowerCase() ?? "";
  if (data.byteLength > maxBytes) return { format: "unknown", diagnostics: [{ code: "FILE_TOO_LARGE", severity: "error", message: `File exceeds ${maxBytes} bytes` }] };
  if (data[0] === 0x4d && data[1] === 0x54 && data[2] === 0x68 && data[3] === 0x64) return readMidiFile(data, options);
  const header = new TextDecoder("utf-8", { fatal: false }).decode(data.subarray(0, Math.min(data.length, 31)));
  if (header.includes("FICHIER GUITAR PRO")) return readGuitarPro(data, options);
  if (data[0] === 0x50 && data[1] === 0x4b) {
    if (filename.endsWith(".gpx")) return readGuitarProPackage(data, options, "gpx");
    if (filename.endsWith(".gp")) return readGuitarProPackage(data, options, "gp");
    if (filename.endsWith(".mscz")) return readMscz(data, options);
    if (filename.endsWith(".mxl")) return readMxl(data, options);
    const archive = unzipBounded(data, {
      ...(options.maxArchiveEntries === undefined ? {} : { maxEntries: options.maxArchiveEntries }),
      ...(options.maxExpandedBytes === undefined ? {} : { maxExpandedBytes: options.maxExpandedBytes }),
    });
    if (!("error" in archive) && Object.keys(archive.files).some((name) => name.toLowerCase().endsWith(".gpif"))) {
      return readGuitarProPackage(data, options);
    }
    if (!("error" in archive) && Object.keys(archive.files).some((name) => name.toLowerCase().endsWith(".mscx"))) {
      return readMscz(data, options);
    }
    return readMxl(data, options);
  }
  if (filename.endsWith(".gp3") || filename.endsWith(".gp4") || filename.endsWith(".gp5")) return readGuitarPro(data, options);
  if (filename.endsWith(".gpx")) return readGuitarProPackage(data, options, "gpx");
  if (filename.endsWith(".gp")) return readGuitarProPackage(data, options, "gp");
  if (filename.endsWith(".mscz")) return readMscz(data, options);
  if (filename.endsWith(".mxl")) return readMxl(data, options);
  const text = decodeText(data).replace(/^\uFEFF/, "").trimStart();
  if (filename.endsWith(".abc") || (!text.startsWith("<") && /(^|\n)X:/.test(text))) return readAbc(text, options);
  if (filename.endsWith(".mei") || /<([A-Za-z0-9_]+:)?mei[\s>]/.test(text)) return readMei(text, options);
  if (filename.endsWith(".mscx") || /<([A-Za-z0-9_]+:)?museScore[\s>]/.test(text)) return readMuseScore(text, options);
  if (text.startsWith("<")) return readMusicXml(text, options);
  return { format: "unknown", diagnostics: [{ code: "UNSUPPORTED_FORMAT", severity: "error", message: "The file format is not in the supported reader set" }] };
}
