import type { Diagnostic } from "../diagnostics.js";
import type {
  ArticulationPlacement,
  BarlineMark,
  ChordEvent,
  DirectionMark,
  GraceNote,
  LyricSyllable,
  Measure,
  NoteEvent,
  NoteheadFill,
  NoteheadShapeName,
  Part,
  RestEvent,
  ScoreDocument,
  ScoreEvent,
  Staff,
  Voice,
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
  type TupletRatio,
  type WrittenDuration,
} from "../music/primitives.js";
import { parseSafeXml, type MusicXmlParseOptions, type XmlNode } from "./musicxml.js";

export interface MeiParseResult {
  readonly document: ScoreDocument | null;
  readonly diagnostics: readonly Diagnostic[];
}

const DEFAULT_METER: Meter = { beats: 4, beatUnit: 4 };
const DEFAULT_CLEF: Clef = { sign: "G", line: 2 };
const DEFAULT_KEY: KeySignature = { fifths: 0, mode: "major" };

interface MeiDefaults {
  readonly meter: Meter;
  readonly key: KeySignature;
  readonly clefs: ReadonlyMap<number, Clef>;
  readonly staffNames: ReadonlyMap<number, string>;
  readonly staffLines: ReadonlyMap<number, number>;
  readonly tempo?: Tempo;
}

interface MeasureDraft {
  meter: Meter;
  clef: Clef;
  keySignature: KeySignature;
  tempo?: Tempo;
  readonly directions: DirectionMark[];
  readonly barlines: BarlineMark[];
}

const DURATIONS: Readonly<Record<string, readonly [number, number]>> = {
  long: [4, 1],
  breve: [2, 1],
  "1": [1, 1],
  "2": [1, 2],
  "4": [1, 4],
  "8": [1, 8],
  "16": [1, 16],
  "32": [1, 32],
  "64": [1, 64],
  "128": [1, 128],
  "256": [1, 256],
};

const ACCIDENTALS: Readonly<Record<string, number>> = {
  s: 1,
  sharp: 1,
  f: -1,
  flat: -1,
  ss: 2,
  x: 2,
  ff: -2,
  n: 0,
  natural: 0,
};

const ARTICULATIONS: Readonly<Record<string, string>> = {
  stacc: "staccato",
  stacciss: "staccatissimo",
  acc: "accent",
  marc: "marcato",
  ten: "tenuto",
  "strong-accent": "strong-accent",
};

export function parseMei(source: string, options: MusicXmlParseOptions = {}): MeiParseResult {
  const parsed = parseSafeXml(source, options);
  const diagnostics = [...parsed.diagnostics];
  const root = parsed.root;
  if (root === null) return { document: null, diagnostics };
  if (localName(root.name) !== "mei") {
    diagnostics.push({ severity: "error", code: "UNSUPPORTED_MEI_ROOT", message: "Only MEI documents with a mei root are supported by the bounded adapter", ...location(root) });
    return { document: null, diagnostics };
  }
  const title = firstDescendant(root, "title")?.text.trim() || "Untitled score";
  const score = firstDescendant(root, "score");
  if (score === undefined) {
    diagnostics.push({ severity: "error", code: "MISSING_MEI_SCORE", message: "MEI must contain a score element", ...location(root) });
    return { document: null, diagnostics };
  }
  const defaults = parseScoreDef(firstDescendant(score, "scoreDef"), diagnostics);
  const partNodes = descendants(score, "part");
  const parts = partNodes.length > 0
    ? partNodes.map((partNode, index) => parsePart(partNode, index, defaults, diagnostics))
    : [parsePart(score, 0, defaults, diagnostics)];
  const document: ScoreDocument = { schemaVersion: 1, id: "mei-score", title, parts };
  diagnostics.push(...validateScore(document));
  if (diagnostics.some(({ severity }) => severity === "error")) return { document: null, diagnostics };
  return { document, diagnostics };
}

function parseScoreDef(node: XmlNode | undefined, diagnostics: Diagnostic[]): MeiDefaults {
  const clefs = new Map<number, Clef>();
  const staffNames = new Map<number, string>();
  const staffLines = new Map<number, number>();
  for (const staffDef of node === undefined ? [] : descendants(node, "staffDef")) {
    const staffNumber = positiveInteger(staffDef.attributes.n) ?? 1;
    clefs.set(staffNumber, parseClef(staffDef, DEFAULT_CLEF, diagnostics));
    const label = staffDef.attributes.label?.trim();
    if (label) staffNames.set(staffNumber, label);
    const lines = positiveInteger(staffDef.attributes.lines);
    if (lines !== undefined) staffLines.set(staffNumber, lines);
  }
  const tempo = parseTempo(node, diagnostics);
  return {
    meter: parseMeter(node, DEFAULT_METER, diagnostics),
    key: parseKey(node, DEFAULT_KEY, diagnostics),
    clefs,
    staffNames,
    staffLines,
    ...(tempo === undefined ? {} : { tempo }),
  };
}

function parsePart(node: XmlNode, partIndex: number, defaults: MeiDefaults, diagnostics: Diagnostic[]): Part {
  const staffNumbers = new Set<number>(defaults.clefs.keys());
  for (const staff of descendants(node, "staff")) {
    const number = positiveInteger(staff.attributes.n);
    if (number !== undefined) staffNumbers.add(number);
  }
  if (staffNumbers.size === 0) staffNumbers.add(1);
  const ordered = [...staffNumbers].sort((a, b) => a - b);
  const measureNodes = descendants(node, "measure");
  if (measureNodes.length === 0) {
    diagnostics.push({ severity: "error", code: "MISSING_MEI_MEASURE", message: `MEI part ${partIndex + 1} has no measures`, ...location(node) });
  }
  const partName = ordered.map((number) => defaults.staffNames.get(number)).find((name) => name !== undefined) ?? `Part ${partIndex + 1}`;
  const staves: Staff[] = ordered.map((staffNumber, staffIndex) => ({
    id: `part-${partIndex + 1}-staff-${staffIndex + 1}`,
    name: defaults.staffNames.get(staffNumber) ?? `Staff ${staffNumber}`,
    measures: parseStaffMeasures(measureNodes, staffNumber, partIndex, staffIndex, ordered.length, defaults, diagnostics),
  }));
  return { id: `part-${partIndex + 1}`, name: partName, staves };
}

function parseStaffMeasures(nodes: readonly XmlNode[], staffNumber: number, partIndex: number, staffIndex: number, staffCount: number, defaults: MeiDefaults, diagnostics: Diagnostic[]): Measure[] {
  const measures: Measure[] = [];
  let measureIndex = 0;
  for (const node of nodes) {
    const staffNode = children(node, "staff").find((candidate) => (positiveInteger(candidate.attributes.n) ?? 1) === staffNumber);
    const multiRest = staffNode === undefined ? undefined : firstDescendant(staffNode, "multiRest");
    if (multiRest !== undefined && staffCount === 1) {
      const count = Math.max(1, Math.min(100, positiveInteger(multiRest.attributes.num) ?? 1));
      const draft = createDraft(node, staffNumber, defaults, diagnostics);
      const baseNumber = positiveInteger(node.attributes.n) ?? measureIndex + 1;
      for (let offset = 0; offset < count; offset += 1) {
        measures.push(createMeasure(draft, partIndex, staffIndex, measureIndex, baseNumber + offset, [{ id: `part-${partIndex + 1}-staff-${staffIndex + 1}-measure-${measureIndex + 1}-voice-1`, events: [fullMeasureRest(draft.meter, partIndex, staffIndex, measureIndex)] }], diagnostics));
        measureIndex += 1;
      }
      continue;
    }
    if (multiRest !== undefined) {
      diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MEI_MULTI_REST", message: "MEI multiRest is bounded to a single-staff part; the measure is read as one full-measure rest", ...location(multiRest) });
    }
    const draft = createDraft(node, staffNumber, defaults, diagnostics);
    const layers = staffNode === undefined ? [] : children(staffNode, "layer");
    const voices = layers.length === 0
      ? [{ id: `part-${partIndex + 1}-staff-${staffIndex + 1}-measure-${measureIndex + 1}-voice-1`, events: [fullMeasureRest(draft.meter, partIndex, staffIndex, measureIndex)] }]
      : layers.map((layer, voiceIndex) => parseLayer(layer, voiceIndex, partIndex, staffIndex, measureIndex, draft, diagnostics));
    measures.push(createMeasure(draft, partIndex, staffIndex, measureIndex, measureNumber(node, measureIndex), voices, diagnostics));
    measureIndex += 1;
  }
  return measures;
}

function createDraft(node: XmlNode, staffNumber: number, defaults: MeiDefaults, diagnostics: Diagnostic[]): MeasureDraft {
  const meter = parseMeter(node, defaults.meter, diagnostics);
  const clef = parseClef(node, defaults.clefs.get(staffNumber) ?? DEFAULT_CLEF, diagnostics);
  const keySignature = parseKey(node, defaults.key, diagnostics);
  const tempo = parseTempo(node, diagnostics) ?? defaults.tempo;
  return { meter, clef, keySignature, ...(tempo === undefined ? {} : { tempo }), directions: [], barlines: [] };
}

function createMeasure(draft: MeasureDraft, partIndex: number, staffIndex: number, measureIndex: number, number: number, voices: readonly Voice[], _diagnostics: Diagnostic[]): Measure {
  return {
    id: `part-${partIndex + 1}-staff-${staffIndex + 1}-measure-${measureIndex + 1}`,
    number,
    meter: draft.meter,
    clef: draft.clef,
    keySignature: draft.keySignature,
    ...(draft.tempo === undefined ? {} : { tempo: draft.tempo }),
    ...(draft.directions.length === 0 ? {} : { directions: draft.directions }),
    ...(draft.barlines.length === 0 ? {} : { barlines: draft.barlines }),
    voices,
  };
}

function parseLayer(node: XmlNode, voiceIndex: number, partIndex: number, staffIndex: number, measureIndex: number, draft: MeasureDraft, diagnostics: Diagnostic[]): Voice {
  const events: ScoreEvent[] = [];
  let onset: TimingPosition = timingPosition(0, 1);
  let eventIndex = 0;
  let pendingGraces: GraceNote[] = [];
  const nextId = (): string => `part-${partIndex + 1}-staff-${staffIndex + 1}-measure-${measureIndex + 1}-voice-${voiceIndex + 1}-event-${++eventIndex}`;

  const addEvent = (event: ScoreEvent, effective: WrittenDuration | null, beam?: ScoreEvent[]): void => {
    events.push(event);
    beam?.push(event);
    onset = addTimingPositions(onset, effectiveTimingDuration(effective ?? event.duration, event.tuplet));
  };

  const walk = (childrenToWalk: readonly XmlNode[], tuplet?: TupletRatio, beam?: ScoreEvent[]): void => {
    for (const child of childrenToWalk) {
      const name = localName(child.name);
      if (name === "note") {
        const grace = child.attributes.grace;
        if (grace !== undefined) {
          const pitch = parsePitch(child, diagnostics);
          if (pitch !== null) pendingGraces.push({ pitch, ...(grace === "acc" ? { slash: true } : {}) });
          continue;
        }
        const event = parseNote(child, nextId(), onset, pendingGraces, tuplet, diagnostics);
        pendingGraces = [];
        if (event !== null) addEvent(event, event.duration, beam);
        continue;
      }
      if (name === "rest" || name === "space" || name === "mRest") {
        const event = parseRest(child, nextId(), onset, tuplet, draft, diagnostics);
        if (event !== null) addEvent(event, event.duration, beam);
        continue;
      }
      if (name === "chord") {
        const event = parseChord(child, nextId(), onset, pendingGraces, tuplet, diagnostics);
        pendingGraces = [];
        if (event !== null) addEvent(event, event.duration, beam);
        continue;
      }
      if (name === "beam") {
        const members: ScoreEvent[] = [];
        walk(child.children, tuplet, members);
        applyBeamMarkers(members);
        continue;
      }
      if (name === "tuplet") {
        const ratio = parseTuplet(child, diagnostics);
        walk(child.children, ratio ?? tuplet, beam);
        continue;
      }
      if (name === "dynam") {
        const value = textOf(child).trim();
        if (value.length > 0) draft.directions.push({ id: `part-${partIndex + 1}-staff-${staffIndex + 1}-measure-${measureIndex + 1}-direction-${draft.directions.length + 1}`, kind: "dynamic", value, ...(placement(child) === undefined ? {} : { placement: placement(child)! }) });
        continue;
      }
      if (name === "dir") {
        const value = textOf(child).trim();
        if (value.length > 0) {
          const tempo = parseTempoText(value);
          if (tempo !== undefined) draft.tempo = tempo;
          else draft.directions.push({ id: `part-${partIndex + 1}-staff-${staffIndex + 1}-measure-${measureIndex + 1}-direction-${draft.directions.length + 1}`, kind: "text", value, ...(placement(child) === undefined ? {} : { placement: placement(child)! }) });
        }
        continue;
      }
      if (name === "tempo") {
        const tempo = parseTempo(child, diagnostics);
        if (tempo !== undefined) draft.tempo = tempo;
        continue;
      }
      if (name === "clef" || name === "keySig" || name === "meterSig") {
        diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MEI_INLINE_CHANGE", message: `MEI ${name} inside a layer is applied at measure level only`, ...location(child) });
        continue;
      }
      if (name === "barLine") {
        const barline = parseBarline(child);
        if (barline !== undefined) draft.barlines.push(barline);
        continue;
      }
      if (name === "verse" || name === "artic" || name === "tie" || name === "slur") continue;
      diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MEI_ELEMENT", message: `MEI element ${name} is outside the bounded adapter`, ...location(child) });
    }
  };

  walk(node.children);
  if (pendingGraces.length > 0) diagnostics.push({ severity: "warning", code: "MEI_GRACE_WITHOUT_PRINCIPAL", message: "MEI grace notes at the end of a layer have no principal note", ...location(node) });
  return { id: `part-${partIndex + 1}-staff-${staffIndex + 1}-measure-${measureIndex + 1}-voice-${voiceIndex + 1}`, events };
}

const MEI_HEAD_SHAPES: Readonly<Record<string, NoteheadShapeName>> = {
  normal: "normal",
  x: "x",
  cross: "plus",
  diamond: "diamond",
  triangle: "triangle",
  "inverted-triangle": "inverted-triangle",
  square: "square",
  rectangle: "rectangle",
  slash: "slash",
  "circle-x": "circle-x",
  circled: "circled",
  slashed: "slashed",
  "back-slashed": "back-slashed",
  plus: "plus",
  cluster: "cluster",
  "arrow-up": "arrow-up",
  "arrow-down": "arrow-down",
  harmonic: "diamond",
  do: "shape-do",
  re: "shape-re",
  mi: "shape-mi",
  fa: "shape-fa",
  "fa-up": "shape-fa-up",
  so: "shape-so",
  la: "shape-la",
  ti: "shape-ti",
  none: "none",
};

function parseMeiNotehead(node: XmlNode, diagnostics: Diagnostic[]): { readonly shape?: NoteheadShapeName; readonly fill?: NoteheadFill } {
  let fill: NoteheadFill | undefined;
  const fillValue = node.attributes["head.fill"];
  if (fillValue !== undefined) {
    if (fillValue === "solid" || fillValue === "black") fill = "solid";
    else if (fillValue === "void" || fillValue === "white") fill = "void";
    else diagnostics.push({ severity: "warning", code: "INVALID_MEI_HEAD_FILL", message: `MEI head.fill ${fillValue} is not solid or void`, ...location(node) });
  }
  const value = node.attributes["head.shape"];
  if (value === undefined) return { ...(fill === undefined ? {} : { fill }) };
  const shape = MEI_HEAD_SHAPES[value];
  if (shape === undefined) {
    diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MEI_NOTEHEAD", message: `MEI head shape ${value} is outside the bounded SMuFL shape set`, ...location(node) });
    return { ...(fill === undefined ? {} : { fill }) };
  }
  return { shape, ...(fill === undefined ? {} : { fill }) };
}

function parseNote(node: XmlNode, id: string, onset: TimingPosition, graces: readonly GraceNote[], tuplet: TupletRatio | undefined, diagnostics: Diagnostic[]): NoteEvent | null {
  const pitch = parsePitch(node, diagnostics);
  if (pitch === null) return null;
  const written = parseDuration(node, diagnostics);
  if (written === null) return null;
  const notehead = parseMeiNotehead(node, diagnostics);
  const articulations = parseArticulations(node, diagnostics);
  const lyrics = parseLyrics(node);
  const tie = (node.attributes.tie ?? "").split(/\s+/).filter(Boolean);
  const slur = (node.attributes.slur ?? "").split(/\s+/).filter(Boolean);
  return {
    kind: "note",
    id,
    duration: written,
    onsetPosition: onset,
    pitch,
    ...(notehead.shape === undefined ? {} : { notehead: notehead.shape }),
    ...(notehead.fill === undefined ? {} : { noteheadFill: notehead.fill }),
    ...(tuplet === undefined ? {} : { tuplet }),
    ...(graces.length === 0 ? {} : { graceNotes: graces }),
    ...(tie.some((value) => value.startsWith("i")) ? { tieStart: true } : {}),
    ...(tie.some((value) => value.startsWith("t") || value.startsWith("m")) ? { tieStop: true } : {}),
    ...(slur.some((value) => value.startsWith("i")) ? { slurStart: true } : {}),
    ...(slur.some((value) => value.startsWith("t")) ? { slurStop: true } : {}),
    ...(articulations.length === 0 ? {} : { articulations, articulationPlacement: parseArticulationPlacement(node) }),
    ...(lyrics.length === 0 ? {} : { lyricSyllables: lyrics, lyrics: lyrics.map((lyric) => lyric.text) }),
  };
}

function parseChord(node: XmlNode, id: string, onset: TimingPosition, graces: readonly GraceNote[], tuplet: TupletRatio | undefined, diagnostics: Diagnostic[]): ChordEvent | null {
  const notes = children(node, "note");
  const pitches: Pitch[] = [];
  const pitchTies: Array<{ tieStart?: boolean; tieStop?: boolean }> = [];
  for (const note of notes) {
    const pitch = parsePitch(note, diagnostics);
    if (pitch === null) continue;
    pitches.push(pitch);
    const tie = (note.attributes.tie ?? "").split(/\s+/).filter(Boolean);
    pitchTies.push({ ...(tie.some((value) => value.startsWith("i")) ? { tieStart: true } : {}), ...(tie.some((value) => value.startsWith("t") || value.startsWith("m")) ? { tieStop: true } : {}) });
  }
  if (pitches.length === 0) {
    diagnostics.push({ severity: "error", code: "EMPTY_MEI_CHORD", message: "MEI chord has no supported pitched note", ...location(node) });
    return null;
  }
  const written = parseDuration(node, diagnostics) ?? parseDuration(notes[0]!, diagnostics);
  if (written === null) return null;
  const notehead = { ...(notes[0] === undefined ? {} : parseMeiNotehead(notes[0], diagnostics)), ...parseMeiNotehead(node, diagnostics) };
  const articulations = parseArticulations(node, diagnostics);
  const lyrics = parseLyrics(node);
  const slur = (node.attributes.slur ?? "").split(/\s+/).filter(Boolean);
  return {
    kind: "chord",
    id,
    duration: written,
    onsetPosition: onset,
    pitches,
    ...(notehead.shape === undefined ? {} : { notehead: notehead.shape }),
    ...(notehead.fill === undefined ? {} : { noteheadFill: notehead.fill }),
    ...(tuplet === undefined ? {} : { tuplet }),
    ...(graces.length === 0 ? {} : { graceNotes: graces }),
    ...(pitchTies.some((ties) => ties.tieStart || ties.tieStop) ? { pitchTies } : {}),
    ...(slur.some((value) => value.startsWith("i")) ? { slurStart: true } : {}),
    ...(slur.some((value) => value.startsWith("t")) ? { slurStop: true } : {}),
    ...(articulations.length === 0 ? {} : { articulations, articulationPlacement: parseArticulationPlacement(node) }),
    ...(lyrics.length === 0 ? {} : { lyricSyllables: lyrics, lyrics: lyrics.map((lyric) => lyric.text) }),
  };
}

function parseRest(node: XmlNode, id: string, onset: TimingPosition, tuplet: TupletRatio | undefined, draft: MeasureDraft, diagnostics: Diagnostic[]): RestEvent | null {
  const name = localName(node.name);
  const written = name === "mRest" ? duration(draft.meter.beats, draft.meter.beatUnit) : parseDuration(node, diagnostics);
  if (written === null) return null;
  if (name === "space") diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MEI_SPACE", message: "MEI space is read as a visible rest", ...location(node) });
  return { kind: "rest", id, duration: written, onsetPosition: onset, ...(tuplet === undefined ? {} : { tuplet }) };
}

function fullMeasureRest(meter: Meter, partIndex: number, staffIndex: number, measureIndex: number): RestEvent {
  return { kind: "rest", id: `part-${partIndex + 1}-staff-${staffIndex + 1}-measure-${measureIndex + 1}-voice-1-event-1`, duration: duration(meter.beats, meter.beatUnit), onsetPosition: timingPosition(0, 1) };
}

function applyBeamMarkers(events: readonly ScoreEvent[]): void {
  if (events.length < 2) return;
  for (const [index, event] of events.entries()) {
    const value = index === 0 ? "begin" : index === events.length - 1 ? "end" : "continue";
    const marker = { number: 1, value } as const;
    if (event.kind === "note" || event.kind === "chord" || event.kind === "rest") {
      (event as { beamMarkers?: readonly { number: number; value: "begin" | "continue" | "end" | "forward hook" | "backward hook" }[] }).beamMarkers = [...(event.beamMarkers ?? []), marker];
    }
  }
}

function parsePitch(node: XmlNode, diagnostics: Diagnostic[]): Pitch | null {
  const pname = node.attributes.pname?.trim().toLowerCase();
  const octave = integer(node.attributes.oct);
  if (pname === undefined || !"cdefgab".includes(pname) || octave === undefined) {
    diagnostics.push({ severity: "error", code: "INVALID_MEI_PITCH", message: "MEI note requires a pname from c through b and an integer oct", ...location(node) });
    return null;
  }
  const accidental = parseAccidental(node, diagnostics);
  return { step: pname.toUpperCase() as Pitch["step"], alter: accidental, octave };
}

function parseAccidental(node: XmlNode, diagnostics: Diagnostic[]): number {
  const value = node.attributes.accid ?? node.attributes["accid.ges"];
  if (value === undefined) return 0;
  const alter = ACCIDENTALS[value];
  if (alter === undefined) {
    diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MEI_ACCIDENTAL", message: `MEI accidental ${value} is outside the bounded integer subset; natural is used`, ...location(node) });
    return 0;
  }
  return alter;
}

function parseDuration(node: XmlNode, diagnostics: Diagnostic[]): WrittenDuration | null {
  const value = node.attributes.dur;
  const base = value === undefined ? undefined : DURATIONS[value];
  if (base === undefined) {
    diagnostics.push({ severity: "error", code: "UNSUPPORTED_MEI_DURATION", message: `MEI duration ${value ?? "missing"} is outside the bounded adapter`, ...location(node) });
    return null;
  }
  const dots = Math.max(0, Math.min(3, integer(node.attributes.dots) ?? 0));
  let numerator = base[0];
  let denominator = base[1];
  for (let index = 0; index < dots; index += 1) {
    numerator = numerator * 2 + base[0];
    denominator *= 2;
  }
  return duration(numerator, denominator);
}

function parseMeter(node: XmlNode | undefined, fallback: Meter, _diagnostics: Diagnostic[]): Meter {
  if (node === undefined) return fallback;
  const count = node.attributes["meter.count"];
  const unit = positiveInteger(node.attributes["meter.unit"]);
  if (count !== undefined && unit !== undefined) {
    const beats = count.split("+").reduce((sum, part) => sum + (positiveInteger(part) ?? 0), 0);
    if (beats > 0) return { beats, beatUnit: unit };
  }
  const symbol = node.attributes["meter.sym"];
  if (symbol === "common") return { beats: 4, beatUnit: 4 };
  if (symbol === "cut") return { beats: 2, beatUnit: 2 };
  return fallback;
}

function parseKey(node: XmlNode | undefined, fallback: KeySignature, diagnostics: Diagnostic[]): KeySignature {
  if (node === undefined) return fallback;
  const value = node.attributes["key.sig"];
  if (value === undefined) return fallback;
  const mode = keyMode(node.attributes["key.mode"], node, diagnostics);
  if (value === "0") return { fifths: 0, mode };
  const match = /^([0-7])([sf])$/.exec(value);
  if (match !== null) return { fifths: Number(match[1]) * (match[2] === "s" ? 1 : -1), mode };
  diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MEI_KEY", message: `MEI key signature ${value} is outside the bounded -7..7 subset; the part default is used`, ...location(node) });
  return fallback;
}

function keyMode(value: string | undefined, node: XmlNode, diagnostics: Diagnostic[]): "major" | "minor" {
  if (value === "minor" || value === "aeolian") return "minor";
  if (value !== undefined && value !== "major" && value !== "ionian") diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MEI_KEY_MODE", message: `MEI key mode ${value} is outside the engine's major/minor model; major is used`, ...location(node) });
  return "major";
}

function parseClef(node: XmlNode | undefined, fallback: Clef, diagnostics: Diagnostic[]): Clef {
  if (node === undefined) return fallback;
  const shape = node.attributes["clef.shape"];
  if (shape === undefined) return fallback;
  const sign = shape === "perc" ? "percussion" : shape === "TAB" ? "TAB" : shape;
  if (sign !== "G" && sign !== "F" && sign !== "C" && sign !== "percussion" && sign !== "TAB") {
    diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MEI_CLEF", message: `MEI clef shape ${shape} falls back to the part default`, ...location(node) });
    return fallback;
  }
  const line = positiveInteger(node.attributes["clef.line"]);
  const octaveChange = clefOctaveChange(node);
  return { sign, ...(line === undefined ? {} : { line }), ...(octaveChange === undefined ? {} : { octaveChange }) };
}

function clefOctaveChange(node: XmlNode): number | undefined {
  const distance = positiveInteger(node.attributes["clef.dis"]);
  const place = node.attributes["clef.dis.place"];
  if (distance === undefined || (place !== "above" && place !== "below")) return undefined;
  const octaves = distance === 8 ? 1 : distance === 15 ? 2 : distance === 22 ? 3 : undefined;
  if (octaves === undefined) return undefined;
  return place === "above" ? octaves : -octaves;
}

function parseTempo(node: XmlNode | undefined, _diagnostics: Diagnostic[]): Tempo | undefined {
  if (node === undefined) return undefined;
  const bpm = numberValue(node.attributes["midi.bpm"]) ?? parseTempoText(textOf(node))?.beatsPerMinute;
  if (bpm === undefined || !Number.isFinite(bpm) || bpm <= 0) return undefined;
  const beatUnit = positiveInteger(node.attributes["beat.unit"]) ?? 4;
  return { beatsPerMinute: bpm, beatUnit };
}

function parseTempoText(value: string): Tempo | undefined {
  const match = /(\d+(?:\.\d+)?)/.exec(value);
  if (match === null) return undefined;
  const bpm = Number(match[1]);
  return Number.isFinite(bpm) && bpm > 0 ? { beatsPerMinute: bpm, beatUnit: 4 } : undefined;
}

function parseTuplet(node: XmlNode, diagnostics: Diagnostic[]): TupletRatio | undefined {
  const actual = positiveInteger(node.attributes.num);
  const normal = positiveInteger(node.attributes.numbase);
  if (actual === undefined || normal === undefined) {
    diagnostics.push({ severity: "warning", code: "INVALID_MEI_TUPLET", message: "MEI tuplet requires positive num and numbase values", ...location(node) });
    return undefined;
  }
  return { actual, normal };
}

function parseArticulations(node: XmlNode, diagnostics: Diagnostic[]): string[] {
  const result: string[] = [];
  for (const artic of children(node, "artic")) {
    const value = artic.attributes.artic;
    if (value === undefined) continue;
    const mapped = ARTICULATIONS[value];
    if (mapped === undefined) {
      diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MEI_ARTICULATION", message: `MEI articulation ${value} is outside the bounded adapter`, ...location(artic) });
      continue;
    }
    result.push(mapped);
  }
  return result;
}

function parseArticulationPlacement(node: XmlNode): ArticulationPlacement {
  return node.attributes.place === "below" ? "below" : "above";
}

function parseLyrics(node: XmlNode): LyricSyllable[] {
  const syllables: LyricSyllable[] = [];
  for (const verse of children(node, "verse")) {
    const verseNumber = verse.attributes.n ?? "1";
    for (const syl of children(verse, "syl")) {
      const text = syl.text.trim();
      if (text.length === 0) continue;
      const con = syl.attributes.con;
      const syllabic = con === "d" ? "begin" : con === "m" ? "middle" : con === "t" ? "end" : "single";
      syllables.push({ verse: verseNumber, text, syllabic });
    }
  }
  return syllables;
}

function parseBarline(node: XmlNode): BarlineMark | undefined {
  const repeat = node.attributes["bar.repeat"];
  if (repeat === undefined) return undefined;
  return { location: "right", repeat: { direction: repeat === "start" ? "forward" : "backward" } };
}

function placement(node: XmlNode): "above" | "below" | undefined {
  return node.attributes.place === "above" || node.attributes.place === "below" ? node.attributes.place : undefined;
}

function measureNumber(node: XmlNode, index: number): number {
  return positiveInteger(node.attributes.n) ?? index + 1;
}

function textOf(node: XmlNode): string {
  return `${node.text}${node.children.map((child) => textOf(child)).join("")}`;
}

function localName(name: string): string {
  const index = name.indexOf(":");
  return index === -1 ? name : name.slice(index + 1);
}

function children(node: XmlNode | undefined, name: string): XmlNode[] {
  return node?.children.filter((candidate) => localName(candidate.name) === name) ?? [];
}

function descendants(node: XmlNode | undefined, name: string): XmlNode[] {
  if (node === undefined) return [];
  const result: XmlNode[] = [];
  for (const candidate of node.children) {
    if (localName(candidate.name) === name) result.push(candidate);
    result.push(...descendants(candidate, name));
  }
  return result;
}

function firstDescendant(node: XmlNode | undefined, name: string): XmlNode | undefined {
  return descendants(node, name)[0];
}

function positiveInteger(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : undefined;
}

function integer(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : undefined;
}

function numberValue(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

function location(node: XmlNode | undefined): { readonly line?: number; readonly column?: number } {
  if (node === undefined) return {};
  const prefix = node.source.slice(0, node.offset);
  const line = prefix.split("\n").length;
  const lastBreak = prefix.lastIndexOf("\n");
  return { line, column: node.offset - lastBreak };
}
