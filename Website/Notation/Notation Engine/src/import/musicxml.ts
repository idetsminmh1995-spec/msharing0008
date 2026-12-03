import {
  addTimingPositions,
  compareTimingPositions,
  duration,
  effectiveTimingDuration,
  subtractTimingPositions,
  timingPosition,
  timingPositionValue,
  type Clef,
  type KeySignature,
  type Meter,
  type Pitch,
  type Tempo,
  type TimingPosition,
} from "../music/primitives.js";
import type { Diagnostic } from "../diagnostics.js";
import type {
  BarlineMark,
  BeamMark,
  ChordEvent,
  ChordSymbol,
  DirectionMark,
  GraceNote,
  Measure,
  LyricSyllable,
  NoteEvent,
  Part,
  RestEvent,
  ScoreDocument,
  ScoreEvent,
  Staff,
  Voice,
  PercussionInstrumentMapping,
} from "../document/model.js";

interface XmlNode {
  readonly name: string;
  readonly attributes: Readonly<Record<string, string>>;
  readonly children: readonly XmlNode[];
  readonly text: string;
  readonly offset: number;
  readonly source: string;
}

export interface MusicXmlParseResult {
  readonly document: ScoreDocument | null;
  readonly diagnostics: readonly Diagnostic[];
}

export interface MusicXmlParseOptions {
  readonly maxInputBytes?: number;
  readonly maxXmlDepth?: number;
  readonly maxXmlNodes?: number;
  readonly maxDiagnostics?: number;
}

interface MusicXmlParseLimits {
  readonly maxInputBytes: number;
  readonly maxXmlDepth: number;
  readonly maxXmlNodes: number;
  readonly maxDiagnostics: number;
}

const DEFAULT_PARSE_LIMITS: MusicXmlParseLimits = {
  maxInputBytes: 5 * 1024 * 1024,
  maxXmlDepth: 64,
  maxXmlNodes: 50_000,
  maxDiagnostics: 100,
};

const HARD_PARSE_LIMITS: MusicXmlParseLimits = {
  maxInputBytes: 16 * 1024 * 1024,
  maxXmlDepth: 256,
  maxXmlNodes: 100_000,
  maxDiagnostics: 1_000,
};

interface PartState {
  readonly divisions: number;
  readonly meter: Meter;
  readonly clef: Clef;
  readonly keySignature: KeySignature;
  readonly tempo?: Tempo;
}

const DEFAULT_STATE: PartState = {
  divisions: 1,
  meter: { beats: 4, beatUnit: 4 },
  clef: { sign: "G", line: 2 },
  keySignature: { fifths: 0, mode: "major" },
};

export function parseMusicXml(source: string, options: MusicXmlParseOptions = {}): MusicXmlParseResult {
  const requestedDiagnostics = options.maxDiagnostics ?? DEFAULT_PARSE_LIMITS.maxDiagnostics;
  const diagnostics = createBoundedDiagnostics(Number.isSafeInteger(requestedDiagnostics) && requestedDiagnostics >= 2 && requestedDiagnostics <= HARD_PARSE_LIMITS.maxDiagnostics
    ? requestedDiagnostics
    : DEFAULT_PARSE_LIMITS.maxDiagnostics);
  const limits = resolveParseLimits(options, diagnostics);
  if (limits === null) return { document: null, diagnostics };
  if (utf8ByteLengthExceeds(source, limits.maxInputBytes)) {
    diagnostics.push({ severity: "error", code: "MUSICXML_INPUT_LIMIT_EXCEEDED", message: `MusicXML input exceeds the ${limits.maxInputBytes}-byte limit` });
    return { document: null, diagnostics };
  }
  const root = parseXml(source, diagnostics, limits);
  if (root === null) {
    return { document: null, diagnostics };
  }
  if (root.name !== "score-partwise") {
    diagnostics.push(xmlDiagnostic("error", "UNSUPPORTED_MUSICXML_ROOT", "Only score-partwise MusicXML is supported", root));
    return { document: null, diagnostics };
  }
  warnUnsupportedChildren(root, ["work", "movement-title", "part-list", "part"], diagnostics, "UNSUPPORTED_SCORE_ELEMENT");
  const work = firstChild(root, "work");
  if (work !== undefined) warnUnsupportedChildren(work, ["work-title"], diagnostics, "UNSUPPORTED_WORK_ELEMENT");
  const partList = firstChild(root, "part-list");
  if (partList !== undefined) warnUnsupportedChildren(partList, ["score-part"], diagnostics, "UNSUPPORTED_PART_LIST_ELEMENT");
  const percussionByPart = new Map<string, PercussionInstrumentMapping[]>();
  for (const scorePart of children(partList, "score-part")) {
    warnUnsupportedChildren(scorePart, ["part-name", "score-instrument", "midi-instrument"], diagnostics, "UNSUPPORTED_PART_METADATA");
    const id = attr(scorePart, "id");
    const mappings = parsePercussionInstrumentMappings(scorePart, diagnostics);
    if (id !== undefined && mappings.length > 0) percussionByPart.set(id, mappings);
    for (const instrument of children(scorePart, "score-instrument")) warnUnsupportedChildren(instrument, ["instrument-name", "midi-instrument"], diagnostics, "UNSUPPORTED_INSTRUMENT_METADATA");
  }

  const title = firstChild(firstChild(root, "work"), "work-title")?.text.trim()
    || firstChild(root, "movement-title")?.text.trim()
    || "Untitled score";
  const partNodes = children(root, "part");
  if (partNodes.length === 0) {
    diagnostics.push(xmlDiagnostic("error", "MISSING_PART", "MusicXML score must contain at least one part", root));
    return { document: null, diagnostics };
  }

  const partNames = new Map<string, string>();
  const instrumentNames = new Map<string, string>();
  for (const scorePart of children(firstChild(root, "part-list"), "score-part")) {
    const id = attr(scorePart, "id");
    const name = childText(scorePart, "part-name");
    if (id !== undefined && name !== undefined && name.length > 0) partNames.set(id, name);
    const instrumentName = childText(children(scorePart, "score-instrument")[0], "instrument-name");
    if (id !== undefined && instrumentName !== undefined && instrumentName.length > 0) instrumentNames.set(id, instrumentName);
  }
  const parts: Part[] = [];
  for (let partIndex = 0; partIndex < partNodes.length; partIndex += 1) {
    const partNode = partNodes[partIndex];
    if (partNode === undefined) continue;
    parts.push(parsePart(partNode, partIndex, partNames, instrumentNames, percussionByPart.get(attr(partNode, "id") ?? "") ?? [], diagnostics));
  }
  const document: ScoreDocument = {
    schemaVersion: 1,
    id: "musicxml-score",
    title,
    parts,
  };
  return { document, diagnostics };
}

function parsePart(node: XmlNode, partIndex: number, partNames: ReadonlyMap<string, string>, instrumentNames: ReadonlyMap<string, string>, percussionInstruments: readonly PercussionInstrumentMapping[], diagnostics: Diagnostic[]): Part {
  warnUnsupportedChildren(node, ["measure"], diagnostics, "UNSUPPORTED_PART_ELEMENT");
  const partId = attr(node, "id") || `part-${partIndex + 1}`;
  const measureNodes = children(node, "measure");
  const staffNumbers = collectStaffNumbers(measureNodes, diagnostics);
  const staves: Staff[] = [];
  for (const staffNumber of staffNumbers) {
    const measures: Measure[] = [];
    let state = DEFAULT_STATE;
    const percussionById = new Map(percussionInstruments.map((mapping) => [mapping.id, mapping] as const));
    for (const [measureIndex, measureNode] of measureNodes.entries()) {
      const parsed = parseMeasure(measureNode, partIndex, measureIndex, state, diagnostics, staffNumber, true, percussionById);
      state = parsed.state;
      measures.push(parsed.measure);
    }
    staves.push({ id: `${partId}-staff-${staffNumber}`, name: `${partId} staff ${staffNumber}`, measures });
  }
  const transposition = parsePartTransposition(measureNodes, diagnostics);
  const instrumentName = instrumentNames.get(partId);
  const isPercussion = percussionInstruments.length > 0;
  return {
    id: partId,
    name: partNames.get(partId) ?? partName(partId),
    staves,
    ...(percussionInstruments.length === 0 ? {} : { percussionInstruments }),
    ...(instrumentName === undefined && transposition === undefined && !isPercussion ? {} : {
      instrument: {
        name: isPercussion ? (partNames.get(partId) ?? instrumentName ?? partName(partId)) : (instrumentName ?? partNames.get(partId) ?? partName(partId)),
        family: isPercussion ? "percussion" as const : "other" as const,
        ...(transposition === undefined ? {} : { transposition }),
      },
    }),
  };
}

function parsePercussionInstrumentMappings(scorePart: XmlNode, diagnostics: Diagnostic[]): PercussionInstrumentMapping[] {
  const names = new Map(children(scorePart, "score-instrument").flatMap((instrument) => {
    const id = attr(instrument, "id");
    return id === undefined ? [] : [[id, childText(instrument, "instrument-name")?.trim() || id] as const];
  }));
  const mappings: PercussionInstrumentMapping[] = [];
  for (const midiInstrument of children(scorePart, "midi-instrument")) {
    warnUnsupportedChildren(midiInstrument, ["midi-unpitched"], diagnostics, "UNSUPPORTED_MIDI_INSTRUMENT_METADATA");
    const id = attr(midiInstrument, "id");
    const value = childText(midiInstrument, "midi-unpitched");
    if (value === undefined) continue;
    const midiUnpitched = Number(value);
    if (id === undefined || !names.has(id) || !Number.isInteger(midiUnpitched) || ![36, 38, 42].includes(midiUnpitched)) {
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_PERCUSSION_INSTRUMENT_MAPPING", `MusicXML percussion mapping '${value}' is outside the supported kick/snare/closed-hi-hat subset`, midiInstrument));
      continue;
    }
    mappings.push({ id, name: names.get(id) ?? id, midiUnpitched: midiUnpitched as 36 | 38 | 42 });
  }
  return mappings;
}

function parsePartTransposition(measures: readonly XmlNode[], diagnostics: Diagnostic[]): { readonly chromaticSemitones: number; readonly diatonicSteps: number } | undefined {
  let selected: { readonly chromaticSemitones: number; readonly diatonicSteps: number } | undefined;
  for (const measure of measures) {
    const node = firstChild(firstChild(measure, "attributes"), "transpose");
    if (node === undefined) continue;
    warnUnsupportedChildren(node, ["diatonic", "chromatic", "octave-change"], diagnostics, "UNSUPPORTED_TRANSPOSITION_ELEMENT");
    const chromaticSemitones = parseInteger(childText(node, "chromatic") ?? "0", "INVALID_INSTRUMENT_TRANSPOSITION", "MusicXML chromatic transposition must be an integer", node, diagnostics);
    const diatonicSteps = parseInteger(childText(node, "diatonic") ?? "0", "INVALID_INSTRUMENT_TRANSPOSITION", "MusicXML diatonic transposition must be an integer", node, diagnostics);
    if (chromaticSemitones === undefined || diatonicSteps === undefined) return undefined;
    if (firstChild(node, "octave-change") !== undefined) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_INSTRUMENT_OCTAVE_DISPLACEMENT", "MusicXML octave-change transposition is not represented by the instrument metadata subset", node));
    if (selected !== undefined && (selected.chromaticSemitones !== chromaticSemitones || selected.diatonicSteps !== diatonicSteps)) {
      diagnostics.push(xmlDiagnostic("warning", "CONFLICTING_INSTRUMENT_TRANSPOSITION", "Part changes its instrument transposition across measures; the first declared interval is retained", node));
      continue;
    }
    selected ??= { chromaticSemitones, diatonicSteps };
  }
  return selected;
}

function collectStaffNumbers(measures: readonly XmlNode[], diagnostics: Diagnostic[]): number[] {
  const values = new Set<number>([1]);
  for (const measure of measures) {
    const attributes = firstChild(measure, "attributes");
    const countNode = firstChild(attributes, "staves");
    if (countNode !== undefined) {
      const count = parsePositiveInteger(countNode.text.trim(), "INVALID_STAFF_COUNT", "MusicXML staves count must be a positive integer", countNode, diagnostics);
      if (count !== undefined) {
        if (count > 64) diagnostics.push(xmlDiagnostic("warning", "STAFF_COUNT_LIMITED", "MusicXML staves count exceeds the supported limit of 64", countNode));
        for (let index = 1; index <= Math.min(count, 64); index += 1) values.add(index);
      }
    }
    for (const note of children(measure, "note")) {
      const value = Number(childText(note, "staff") ?? "1");
      if (Number.isInteger(value) && value > 1 && value <= 64) values.add(value);
    }
  }
  return [...values].sort((left, right) => left - right);
}

function parseMeasure(
  node: XmlNode,
  partIndex: number,
  measureIndex: number,
  previousState: PartState,
  diagnostics: Diagnostic[],
  staffNumber = 1,
  parseAttributesNode = true,
  percussionById: ReadonlyMap<string, PercussionInstrumentMapping> = new Map(),
): { readonly state: PartState; readonly measure: Measure } {
  const attributeNodes = children(node, "attributes");
  const firstNoteOffset = children(node, "note")[0]?.offset;
  if (staffNumber === 1) {
    for (const attributes of attributeNodes) {
      if (attributes !== attributeNodes[0] || (firstNoteOffset !== undefined && attributes.offset > firstNoteOffset)) {
        diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_MID_MEASURE_ATTRIBUTES", "Attribute changes inside a measure cannot be represented by the measure-level model", attributes));
      }
    }
  }
  const state = parseAttributesNode ? parseAttributes(attributeNodes[0], previousState, diagnostics, staffNumber) : previousState;
  const measureId = `part-${partIndex + 1}-measure-${measureIndex + 1}`;
  const voices = new Map<string, ScoreEvent[]>();
  const directions: DirectionMark[] = [];
  const barlines: BarlineMark[] = [];
  const chordSymbols: ChordSymbol[] = [];
  const pendingGraceNotes = new Map<string, GraceNote[]>();
  let eventIndex = 0;
  let directionIndex = 0;
  let currentTempo = state.tempo;
  let cursor = timingPosition(0, 1);
  const measureEnd = timingPosition(state.meter.beats, state.meter.beatUnit);
  for (const child of node.children) {
    if (child.name === "direction") {
      if (staffNumber === 1) {
        warnUnsupportedChildren(child, ["direction-type", "sound", "staff", "voice"], diagnostics, "UNSUPPORTED_DIRECTION_ELEMENT");
        if (Object.keys(child.attributes).some((name) => name !== "placement")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_DIRECTION_ATTRIBUTE", "Unsupported <direction> attributes were ignored", child));
        if (firstChild(child, "voice") !== undefined) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_DIRECTION_VOICE", "Direction voice placement is not represented by the measure-owned direction model", firstChild(child, "voice") ?? child));
        for (const sound of children(child, "sound")) {
          if (Object.keys(sound.attributes).some((name) => name !== "tempo")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_SOUND_ATTRIBUTE", "Unsupported <sound> attributes were ignored", sound));
          if (attr(sound, "dalsegno") !== undefined || attr(sound, "tocoda") !== undefined || attr(sound, "fine") !== undefined || attr(sound, "segno") !== undefined || attr(sound, "coda") !== undefined) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_NAVIGATION_CONTROL", "MusicXML sound navigation controls are not modeled; visual segno/coda marks are retained", sound));
        }
      }
      const directionStaff = parseStaffNumber(child, diagnostics);
      if (directionStaff !== staffNumber) continue;
      const tempo = parseTempo(child, diagnostics);
      if (tempo !== undefined) currentTempo = tempo;
      const marks = parseDirectionMarks(child, `${measureId}-direction-${directionIndex + 1}`, tempo, diagnostics);
      directions.push(...marks);
      directionIndex += 1;
      continue;
    }
    if (child.name === "barline") {
      barlines.push(...parseBarline(child, diagnostics));
      continue;
    }
    if (child.name === "harmony") {
      const harmonyStaff = parseStaffNumber(child, diagnostics);
      if (harmonyStaff === staffNumber) {
        const symbol = parseHarmony(child, state.divisions, `${measureId}-harmony-${chordSymbols.length + 1}`, cursor, staffNumber, diagnostics);
        if (symbol !== undefined) chordSymbols.push(symbol);
      }
      continue;
    }
    if (child.name !== "note") {
      if (child.name === "backup" || child.name === "forward") {
        const shift = parseShiftDuration(child, state.divisions, staffNumber === 1 ? diagnostics : []);
        if (shift !== undefined) {
          const nextCursor = child.name === "backup" ? subtractTimingPositions(cursor, shift) : addTimingPositions(cursor, shift);
          if (nextCursor === null) {
            if (staffNumber === 1) diagnostics.push(xmlDiagnostic("warning", "NEGATIVE_TIME_CURSOR", `<${child.name}> moves the staff cursor before measure start`, child));
            cursor = timingPosition(0, 1);
          } else if (child.name === "forward" && compareTimingPositions(nextCursor, measureEnd) > 0) {
            if (staffNumber === 1) diagnostics.push(xmlDiagnostic("warning", "TIME_CURSOR_EXCEEDS_MEASURE", "<forward> moves the staff cursor beyond the measure boundary; cursor clamped", child));
            cursor = measureEnd;
          } else cursor = nextCursor;
        }
      } else if (child.name !== "attributes") {
        diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_MEASURE_ELEMENT", `Unsupported measure element <${child.name}>`, child));
      }
      continue;
    }
    const noteStaff = parseStaffNumber(child, diagnostics);
    const isTargetStaff = noteStaff === staffNumber;
    const voiceId = childText(child, "voice") || "1";
    if (hasChild(child, "grace")) {
      if (isTargetStaff) {
        const graceNote = parseGraceNote(child, diagnostics);
        if (graceNote !== undefined) pendingGraceNotes.set(voiceId, [...(pendingGraceNotes.get(voiceId) ?? []), graceNote]);
      }
      continue;
    }
    const eventId = `${measureId}${staffNumber === 1 ? "" : `-staff-${staffNumber}`}-event-${eventIndex + 1}`;
    let event = parseNote(child, state.divisions, eventId, cursor, isTargetStaff ? diagnostics : [], percussionById);
    if (!isTargetStaff) {
      if (event !== null && !hasChild(child, "chord")) cursor = addTimingPositions(cursor, effectiveTimingDuration(event.duration, event.tuplet));
      continue;
    }
    eventIndex += 1;
    if (event === null) continue;
    const attachedGraceNotes = pendingGraceNotes.get(voiceId) ?? [];
    if (attachedGraceNotes.length > 0) {
      pendingGraceNotes.delete(voiceId);
      if (event.kind === "rest") diagnostics.push(xmlDiagnostic("warning", "GRACE_NOTE_WITHOUT_PITCHED_PRINCIPAL", "Grace notes before a rest cannot be attached and were omitted", child));
      else event = { ...event, graceNotes: [...attachedGraceNotes, ...(event.graceNotes ?? [])] };
    }
    const events = voices.get(voiceId) ?? [];
    if (hasChild(child, "chord") && events.length > 0) {
      const previous = events[events.length - 1];
      if ((event.kind === "note" && event.unpitched !== undefined) || (previous?.kind === "note" && previous.unpitched !== undefined)) {
        diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_UNPITCHED_CHORD", "Unpitched percussion chord tones are not represented; the event is retained separately", child));
        events.push(event);
      } else {
        if (previous !== undefined && event.kind === "note" && chordToneMetadataDiffers(previous, event)) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_TONE_METADATA", "Chord-tone-specific articulation, lyric, or text metadata cannot be represented independently", child));
        const merged = previous === undefined ? null : mergeChord(previous, event);
        if (merged !== null) events[events.length - 1] = merged;
        else {
          diagnostics.push(xmlDiagnostic("warning", "CHORD_DURATION_MISMATCH", "Chord note does not match the preceding event's duration or tuplet; retained as a separate note", child));
          events.push(event);
        }
      }
    } else {
      events.push(event);
    }
    if (!hasChild(child, "chord")) {
      cursor = addTimingPositions(cursor, effectiveTimingDuration(event.duration, event.tuplet));
    }
    voices.set(voiceId, events);
  }
  for (const [voiceId, graceNotes] of pendingGraceNotes) if (graceNotes.length > 0) diagnostics.push(xmlDiagnostic("warning", "GRACE_NOTE_WITHOUT_PRINCIPAL", `Grace notes in voice ${voiceId} have no following principal note and were omitted`, node));
  const voiceEntries: Voice[] = [...voices.entries()].map(([voiceId, events]) => ({ id: `${measureId}-staff-${staffNumber}-${voiceId}`, events }));
  if (voiceEntries.length === 0) voiceEntries.push({ id: `${measureId}-staff-${staffNumber}-1`, events: [] });
  return {
    state: currentTempo === undefined ? { divisions: state.divisions, meter: state.meter, clef: state.clef, keySignature: state.keySignature } : { ...state, tempo: currentTempo },
    measure: {
      id: `${measureId}-staff-${staffNumber}`,
      number: parseMeasureNumber(node, measureIndex + 1, diagnostics),
      meter: state.meter,
      clef: state.clef,
      keySignature: state.keySignature,
      ...(currentTempo === undefined ? {} : { tempo: currentTempo }),
      ...(directions.length === 0 ? {} : { directions }),
      ...(barlines.length === 0 ? {} : { barlines }),
      ...(chordSymbols.length === 0 ? {} : { chordSymbols }),
      voices: voiceEntries,
    },
  };
}

function parseHarmony(node: XmlNode, divisions: number, id: string, cursor: TimingPosition, staffNumber: number, diagnostics: Diagnostic[]): ChordSymbol | undefined {
  warnUnsupportedChildren(node, ["root", "kind", "degree", "bass", "offset", "staff"], diagnostics, "UNSUPPORTED_CHORD_SYMBOL_ELEMENT");
  const root = firstChild(node, "root");
  const rootStep = childText(root, "root-step");
  const qualityNode = firstChild(node, "kind");
  const quality = qualityNode?.text.trim();
  const validStep = (step: string | undefined): step is Pitch["step"] => step !== undefined && "ABCDEFG".includes(step);
  if (!validStep(rootStep) || quality === undefined || quality.length === 0) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_CHORD_SYMBOL", "Harmony requires a valid root-step and non-empty kind", node));
    return undefined;
  }
  const rootAlter = numericAlter(childText(root, "root-alter"), root ?? node, diagnostics);
  const bassNode = firstChild(node, "bass");
  const bassStep = childText(bassNode, "bass-step");
  if (bassStep !== undefined && !validStep(bassStep)) diagnostics.push(xmlDiagnostic("warning", "INVALID_CHORD_SYMBOL_BASS", "Harmony bass-step must be A through G", bassNode ?? node));
  const bassAlter = bassNode === undefined ? 0 : numericAlter(childText(bassNode, "bass-alter"), bassNode, diagnostics);
  const alterations = children(node, "degree").flatMap((degree) => {
    const degreeValue = Number(childText(degree, "degree-value"));
    const alter = Number(childText(degree, "degree-alter"));
    if (!Number.isInteger(degreeValue) || degreeValue < 1 || degreeValue > 13 || !Number.isFinite(alter)) {
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_SYMBOL_DEGREE", "Harmony degree must have an integer value from 1 to 13 and a finite alteration", degree));
      return [];
    }
    const degreeType = childText(degree, "degree-type");
    if (degreeType !== undefined && !["alter", "add", "subtract"].includes(degreeType)) {
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_SYMBOL_DEGREE_TYPE", `Harmony degree type ${degreeType} is unsupported`, degree));
      return [];
    }
    return [{ degree: degreeValue, alter: degreeType === "subtract" ? -Math.abs(alter || 1) : alter }];
  });
  let onsetPosition = cursor;
  const offsetNode = firstChild(node, "offset");
  if (offsetNode !== undefined) {
    const offset = Number(offsetNode.text.trim());
    if (!Number.isSafeInteger(offset)) diagnostics.push(xmlDiagnostic("warning", "INVALID_CHORD_SYMBOL_OFFSET", "Harmony offset must be an integer MusicXML duration", offsetNode));
    else {
      const shift = duration(Math.abs(offset), divisions * 4);
      const position = timingPosition(shift.numerator, shift.denominator);
      onsetPosition = offset < 0 ? subtractTimingPositions(cursor, position) ?? timingPosition(0, 1) : addTimingPositions(cursor, position);
    }
  }
  if (rootAlter === undefined || bassAlter === undefined) return undefined;
  return {
    id,
    onsetPosition,
    staffNumber,
    root: { step: rootStep, alter: rootAlter },
    quality,
    ...(alterations.length === 0 ? {} : { alterations }),
    ...(validStep(bassStep) ? { bass: { step: bassStep, alter: bassAlter } } : {}),
  };
}

function numericAlter(text: string | undefined, node: XmlNode, diagnostics: Diagnostic[]): number | undefined {
  if (text === undefined) return 0;
  const value = Number(text);
  if (!Number.isFinite(value)) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_CHORD_SYMBOL_ALTER", "Chord-symbol alteration must be finite", node));
    return undefined;
  }
  return value;
}

function parseBarline(node: XmlNode, diagnostics: Diagnostic[]): BarlineMark[] {
  warnUnsupportedChildren(node, ["repeat", "ending"], diagnostics, "UNSUPPORTED_BARLINE_ELEMENT");
  if (Object.keys(node.attributes).some((name) => name !== "location")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_BARLINE_ATTRIBUTE", "Unsupported barline attributes were ignored", node));
  const locationValue = attr(node, "location") ?? "right";
  const location = locationValue === "left" || locationValue === "middle" || locationValue === "right" ? locationValue : "right";
  if (location !== locationValue) diagnostics.push(xmlDiagnostic("warning", "INVALID_BARLINE_LOCATION", "Barline location must be left, middle, or right; right used", node));
  const marks: BarlineMark[] = [];
  for (const repeat of children(node, "repeat")) {
    if (Object.keys(repeat.attributes).some((name) => name !== "direction" && name !== "times")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_REPEAT_ATTRIBUTE", "Unsupported repeat attributes were ignored", repeat));
    const direction = attr(repeat, "direction");
    if (direction !== "forward" && direction !== "backward") {
      diagnostics.push(xmlDiagnostic("warning", "INVALID_REPEAT_DIRECTION", "Repeat direction must be forward or backward", repeat));
      continue;
    }
    const timesText = attr(repeat, "times");
    const times = timesText === undefined ? undefined : parsePositiveInteger(timesText, "INVALID_REPEAT_TIMES", "Repeat times must be a positive integer", repeat, diagnostics);
    marks.push({ location, repeat: { direction, ...(times === undefined ? {} : { times }) } });
  }
  for (const ending of children(node, "ending")) {
    if (Object.keys(ending.attributes).some((name) => name !== "number" && name !== "type")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_ENDING_ATTRIBUTE", "Unsupported ending attributes were ignored", ending));
    const number = attr(ending, "number");
    const type = attr(ending, "type");
    if (number === undefined || number.trim().length === 0 || (type !== "start" && type !== "stop" && type !== "discontinue")) {
      diagnostics.push(xmlDiagnostic("warning", "INVALID_ENDING_MARK", "Ending requires a number and start, stop, or discontinue type", ending));
      continue;
    }
    marks.push({ location, ending: { number, type } });
  }
  return marks;
}

function parseStaffNumber(node: XmlNode, diagnostics: Diagnostic[]): number {
  const value = childText(node, "staff");
  if (value === undefined) return 1;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_STAFF", "Note staff must be a positive integer; staff 1 used", node));
    return 1;
  }
  return parsed;
}

function parseShiftDuration(node: XmlNode, divisions: number, diagnostics: Diagnostic[]): TimingPosition | undefined {
  const ticks = parsePositiveInteger(childText(node, "duration") ?? "", "INVALID_TIME_SHIFT", "Time-shift duration must be a positive integer", node, diagnostics);
  if (ticks === undefined) return undefined;
  try {
    const shift = duration(ticks, divisions * 4);
    return timingPosition(shift.numerator, shift.denominator);
  } catch (error: unknown) {
    diagnostics.push(xmlDiagnostic("error", "INVALID_TIME_SHIFT", errorMessage(error), node));
    return undefined;
  }
}

function staffAttribute(node: XmlNode, name: string, staffNumber: number): XmlNode | undefined {
  const candidates = children(node, name);
  const numbered = candidates.find((candidate) => attr(candidate, "number") === String(staffNumber));
  if (numbered !== undefined) return numbered;
  if (candidates.length === 1 && attr(candidates[0] as XmlNode, "number") === undefined) return candidates[0];
  if (staffNumber === 1) return candidates.find((candidate) => attr(candidate, "number") === undefined);
  return undefined;
}

function parseAttributes(node: XmlNode | undefined, previous: PartState, diagnostics: Diagnostic[], staffNumber: number): PartState {
  if (node === undefined) return previous;
  let divisions = previous.divisions;
  const divisionsText = childText(node, "divisions");
  if (divisionsText !== undefined) {
    const parsed = parsePositiveInteger(divisionsText, "INVALID_DIVISIONS", "MusicXML divisions must be a positive integer", node, diagnostics);
    if (parsed !== undefined) divisions = parsed;
  }
  let meter = previous.meter;
  const time = staffAttribute(node, "time", staffNumber);
  if (time !== undefined) {
    warnUnsupportedChildren(time, ["beats", "beat-type"], diagnostics, "UNSUPPORTED_TIME_ELEMENT");
    const beats = parsePositiveInteger(childText(time, "beats") ?? "", "INVALID_METER", "Time beats must be a positive integer", time, diagnostics);
    const beatUnit = parsePositiveInteger(childText(time, "beat-type") ?? "", "INVALID_METER", "Time beat-type must be a positive integer", time, diagnostics);
    if (beats !== undefined && beatUnit !== undefined) meter = { beats, beatUnit };
  }
  let keySignature = previous.keySignature;
  const key = staffAttribute(node, "key", staffNumber);
  if (key !== undefined) {
    warnUnsupportedChildren(key, ["fifths", "mode"], diagnostics, "UNSUPPORTED_KEY_ELEMENT");
    const fifths = parseInteger(childText(key, "fifths") ?? "", "INVALID_KEY_SIGNATURE", "Key fifths must be an integer", key, diagnostics);
    const mode = childText(key, "mode") ?? "major";
    if (fifths !== undefined && (mode === "major" || mode === "minor")) keySignature = { fifths, mode };
    else if (mode !== "major" && mode !== "minor") diagnostics.push(xmlDiagnostic("error", "INVALID_KEY_SIGNATURE", "Key mode must be major or minor", key));
  }
  let clef = previous.clef;
  warnUnsupportedChildren(node, ["divisions", "key", "time", "clef", "staves", "transpose"], diagnostics, "UNSUPPORTED_ATTRIBUTE_ELEMENT");
  const clefNode = staffAttribute(node, "clef", staffNumber);
  if (clefNode !== undefined) {
    warnUnsupportedChildren(clefNode, ["sign", "line", "clef-octave-change"], diagnostics, "UNSUPPORTED_CLEF_ELEMENT");
    const sign = childText(clefNode, "sign");
    const line = childText(clefNode, "line");
    const mapped = mapClef(sign, line, clefNode, diagnostics);
    if (mapped !== undefined) clef = mapped;
  }
  return previous.tempo === undefined ? { divisions, meter, clef, keySignature } : { divisions, meter, clef, keySignature, tempo: previous.tempo };
}

function parseGraceNote(node: XmlNode, diagnostics: Diagnostic[]): GraceNote | undefined {
  if (Object.keys(node.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_GRACE_NOTE_ATTRIBUTE", "Grace-note event attributes are not represented", node));
  warnUnsupportedChildren(node, ["grace", "pitch", "voice", "staff"], diagnostics, "UNSUPPORTED_GRACE_NOTE_ELEMENT");
  const grace = firstChild(node, "grace");
  if (grace === undefined) return undefined;
  if (Object.keys(grace.attributes).some((name) => name !== "slash")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_GRACE_TIMING_ATTRIBUTE", "Grace-note steal-time and make-time attributes are not represented", grace));
  const slashValue = attr(grace, "slash");
  const slash = slashValue === "yes" ? true : slashValue === "no" ? false : undefined;
  if (slashValue !== undefined && slash === undefined) diagnostics.push(xmlDiagnostic("warning", "INVALID_GRACE_NOTE_SLASH", "Grace-note slash must be yes or no", grace));
  const pitchNode = firstChild(node, "pitch");
  if (pitchNode === undefined) {
    diagnostics.push(xmlDiagnostic("error", "MISSING_GRACE_NOTE_PITCH", "Grace note must contain pitch", node));
    return undefined;
  }
  const pitch = parsePitch(pitchNode, diagnostics);
  return pitch === null ? undefined : { pitch, ...(slash === undefined ? {} : { slash }) };
}

function parseNote(node: XmlNode, divisions: number, id: string, onsetPosition: TimingPosition, diagnostics: Diagnostic[], percussionById: ReadonlyMap<string, PercussionInstrumentMapping>): ScoreEvent | null {
  if (Object.keys(node.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_NOTE_ATTRIBUTE", "MusicXML note attributes are not represented by the semantic event model", node));
  warnUnsupportedChildren(node, ["chord", "pitch", "unpitched", "instrument", "notehead", "rest", "duration", "voice", "staff", "tie", "beam", "notations", "lyric", "text", "type", "dot"], diagnostics, "UNSUPPORTED_NOTE_ELEMENT");
  const tieNodes = children(node, "tie");
  for (const tie of tieNodes) {
    const type = attr(tie, "type");
    if (type !== "start" && type !== "stop") diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TIE_TYPE", `Tie type ${type ?? "(missing)"} is not represented`, tie));
    if (Object.keys(tie.attributes).some((name) => name !== "type")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TIE_ATTRIBUTE", "Unsupported <tie> attributes were ignored", tie));
  }
  const visualTies = children(node, "notations").flatMap((notations) => {
    warnUnsupportedChildren(notations, ["tuplet", "articulations", "tied"], diagnostics, "UNSUPPORTED_NOTATION");
    return children(notations, "tied");
  });
  for (const tied of visualTies) {
    const type = attr(tied, "type");
    if (type !== "start" && type !== "stop") diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TIE_TYPE", `Visual tie type ${type ?? "(missing)"} is not represented`, tied));
    if (Object.keys(tied.attributes).some((name) => name !== "type")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TIE_ATTRIBUTE", "Unsupported <tied> attributes were ignored", tied));
    if ((type === "start" || type === "stop") && !tieNodes.some((tie) => attr(tie, "type") === type)) diagnostics.push(xmlDiagnostic("warning", "UNMATCHED_VISUAL_TIE", `Visual tie ${type} has no matching sound tie and cannot be represented independently`, tied));
  }
  const durationText = childText(node, "duration");
  const ticks = parsePositiveInteger(durationText ?? "", "INVALID_NOTE_DURATION", "Note duration must be a positive integer", node, diagnostics);
  if (ticks === undefined) return null;
  let writtenDuration;
  try {
    writtenDuration = duration(ticks, divisions * 4);
  } catch (error: unknown) {
    diagnostics.push(xmlDiagnostic("error", "INVALID_NOTE_DURATION", errorMessage(error), node));
    return null;
  }
  const typeNode = firstChild(node, "type");
  const typeDuration = typeDurationValue(typeNode?.text.trim());
  const displayFields = [
    ...(children(node, "dot").length === 0 ? [] : ["dot"]),
    ...(firstChild(node, "accidental") === undefined ? [] : ["accidental"]),
    ...(firstChild(node, "notehead") === undefined || firstChild(node, "unpitched") !== undefined ? [] : ["notehead"]),
    ...(typeNode !== undefined && (typeDuration === undefined || typeDuration.numerator !== writtenDuration.numerator || typeDuration.denominator !== writtenDuration.denominator) ? ["type"] : []),
  ];
  if (displayFields.length > 0) {
    diagnostics.push(xmlDiagnostic(
      "warning",
      "UNSUPPORTED_NOTE_DISPLAY",
      `MusicXML note display fields are not represented by the semantic event model: ${displayFields.join(", ")}`,
      firstChild(node, displayFields[0] ?? "type") ?? node,
    ));
  }
  const tuplet = parseTuplet(node, diagnostics);
  const tieStart = children(node, "tie").some((tie) => attr(tie, "type") === "start");
  const tieStop = children(node, "tie").some((tie) => attr(tie, "type") === "stop");
  const beams = children(node, "beam").flatMap((beam): BeamMark[] => {
    if (Object.keys(beam.attributes).some((name) => name !== "number")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_BEAM_ATTRIBUTE", "Unsupported MusicXML beam attributes were ignored", beam));
    const numberText = attr(beam, "number") ?? "1";
    const number = parsePositiveInteger(numberText, "INVALID_BEAM_NUMBER", "Beam number must be a positive integer", beam, diagnostics);
    const value = beam.text.trim();
    if (number === undefined) return [];
    if (value !== "begin" && value !== "continue" && value !== "end") {
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_BEAM_VALUE", `MusicXML beam value ${value || "(empty)"} is not represented`, beam));
      return [];
    }
    return [{ number, value }];
  });
  const common = {
    id,
    duration: writtenDuration,
    onset: timingPositionValue(onsetPosition),
    onsetPosition,
    ...(beams.length === 0 ? {} : { beams }),
    ...(tuplet === undefined ? {} : { tuplet }),
  };
  const articulations = parseArticulations(node);
  const lyrics = children(node, "lyric").flatMap((lyric) => children(lyric, "text").map((textNode) => textNode.text.trim())).filter((value) => value.length > 0);
  const lyricSyllables = parseLyricSyllables(node, diagnostics);
  const text = childText(node, "text");
  const rest = firstChild(node, "rest");
  if (rest !== undefined) {
    warnUnsupportedChildren(rest, [], diagnostics, "UNSUPPORTED_REST_ELEMENT");
    if (beams.length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_REST_BEAM", "MusicXML beam relationships on rests are not modeled", node));
    if (Object.keys(rest.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_REST_ATTRIBUTE", "MusicXML rest attributes are not represented by the semantic rest model", rest));
    if (articulations.length > 0 || lyrics.length > 0 || (text !== undefined && text.length > 0)) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_REST_METADATA", "Articulation, lyric, or text metadata on rests is not represented by the semantic rest model", node));
    if (tieStart || tieStop) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_REST_TIE", "Tie markers on a rest are unsupported and were ignored", node));
    const { beams: _beams, ...restCommon } = common;
    return { kind: "rest", ...restCommon } satisfies RestEvent;
  }
  const pitchNode = firstChild(node, "pitch");
  const unpitchedNode = firstChild(node, "unpitched");
  if (pitchNode !== undefined && unpitchedNode !== undefined) diagnostics.push(xmlDiagnostic("warning", "AMBIGUOUS_PERCUSSION_PITCH", "A note containing both pitch and unpitched uses its unpitched display position", unpitchedNode));
  if (pitchNode === undefined && unpitchedNode === undefined) {
    diagnostics.push(xmlDiagnostic("error", "MISSING_NOTE_PITCH", "A non-rest note must contain pitch or unpitched display position", node));
    return null;
  }
  const pitch = unpitchedNode === undefined ? parsePitch(pitchNode as XmlNode, diagnostics) : parseUnpitchedDisplayPitch(unpitchedNode, diagnostics);
  if (pitch === null) return null;
  const instrumentNode = firstChild(node, "instrument");
  const instrumentId = attr(instrumentNode, "id");
  let unpitched: NoteEvent["unpitched"];
  if (unpitchedNode !== undefined) {
    const mapping = instrumentId === undefined ? undefined : percussionById.get(instrumentId);
    if (mapping === undefined) {
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_PERCUSSION_INSTRUMENT_REFERENCE", `Unpitched note references unmapped percussion instrument '${instrumentId ?? "(missing)"}'`, instrumentNode ?? unpitchedNode));
    } else {
      const requestedHead = childText(node, "notehead") ?? "normal";
      const notehead = requestedHead === "x" || requestedHead === "normal" ? requestedHead : "normal";
      if (notehead !== requestedHead) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_PERCUSSION_NOTEHEAD", `Percussion notehead '${requestedHead}' is not supported; normal used`, firstChild(node, "notehead") ?? node));
      unpitched = { instrumentId: mapping.id, ...(notehead === "normal" ? {} : { notehead }) };
    }
  } else if (instrumentNode !== undefined) {
    diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_PERCUSSION_INSTRUMENT_REFERENCE", "Instrument identity on a pitched note is not represented by the percussion subset", instrumentNode));
  }
  return {
    kind: "note",
    ...common,
    pitch,
    ...(unpitched === undefined ? {} : { unpitched }),
    ...(tieStart ? { tieStart: true } : {}),
    ...(tieStop ? { tieStop: true } : {}),
    ...(articulations.length === 0 ? {} : { articulations }),
    ...(lyrics.length === 0 ? {} : { lyrics }),
    ...(lyricSyllables.length === 0 ? {} : { lyricSyllables }),
    ...(text === undefined || text.length === 0 ? {} : { text }),
  } satisfies NoteEvent;
}

function parseLyricSyllables(node: XmlNode, diagnostics: Diagnostic[]): LyricSyllable[] {
  const result: LyricSyllable[] = [];
  for (const lyric of children(node, "lyric")) {
    warnUnsupportedChildren(lyric, ["syllabic", "text", "elision", "extend"], diagnostics, "UNSUPPORTED_LYRIC_ELEMENT");
    if (Object.keys(lyric.attributes).some((name) => name !== "number")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_LYRIC_ATTRIBUTE", "Unsupported MusicXML lyric attributes were ignored", lyric));
    const verse = attr(lyric, "number") ?? "1";
    const text = children(lyric, "text").map((textNode) => textNode.text.trim()).join("");
    if (text.length === 0) {
      diagnostics.push(xmlDiagnostic("warning", "EMPTY_LYRIC_TEXT", "Lyric text is empty and was not represented", lyric));
      continue;
    }
    const syllabicValue = childText(lyric, "syllabic");
    const syllabic = syllabicValue === "single" || syllabicValue === "begin" || syllabicValue === "middle" || syllabicValue === "end" ? syllabicValue : undefined;
    if (syllabicValue !== undefined && syllabic === undefined) diagnostics.push(xmlDiagnostic("warning", "INVALID_LYRIC_SYLLABIC", `Unsupported syllabic value ${syllabicValue}`, firstChild(lyric, "syllabic") ?? lyric));
    const elision = childText(lyric, "elision");
    const extendNode = firstChild(lyric, "extend");
    const extendValue = attr(extendNode, "type");
    const extend = extendValue === "start" || extendValue === "continue" || extendValue === "stop" ? extendValue : undefined;
    if (extendNode !== undefined && extendValue !== undefined && extend === undefined) diagnostics.push(xmlDiagnostic("warning", "INVALID_LYRIC_EXTEND", `Unsupported lyric extension type ${extendValue}`, extendNode));
    if (extendNode !== undefined && Object.keys(extendNode.attributes).some((name) => name !== "type")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_LYRIC_EXTEND_ATTRIBUTE", "Unsupported lyric extension attributes were ignored", extendNode));
    result.push({ verse, text, ...(syllabic === undefined ? {} : { syllabic }), ...(elision === undefined ? {} : { elision }), ...(extend === undefined ? {} : { extend }) });
  }
  return result;
}

function parseDirectionMarks(node: XmlNode, idPrefix: string, tempo: Tempo | undefined, diagnostics: Diagnostic[]): DirectionMark[] {
  const marks: DirectionMark[] = [];
  const placement = attr(node, "placement");
  const normalizedPlacement = placement === "above" || placement === "below" ? placement : undefined;
  if (placement !== undefined && normalizedPlacement === undefined) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_DIRECTION_PLACEMENT", `Direction placement ${placement} is not represented`, node));
  if (tempo !== undefined) marks.push({ id: `${idPrefix}-tempo`, kind: "tempo", value: String(tempo.beatsPerMinute), ...(normalizedPlacement === undefined ? {} : { placement: normalizedPlacement }) });
  for (const directionType of children(node, "direction-type")) {
    warnUnsupportedChildren(directionType, ["dynamics", "words", "metronome", "segno", "coda"], diagnostics, "UNSUPPORTED_DIRECTION_TYPE");
    for (const name of ["segno", "coda"] as const) for (const [index, symbol] of children(directionType, name).entries()) {
      if (symbol.children.length > 0 || symbol.text.trim().length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_NAVIGATION_MARK_CONTENT", `MusicXML ${name} mark content is not represented`, symbol));
      marks.push({ id: `${idPrefix}-${name}-${index + 1}`, kind: "navigation", value: name, ...(normalizedPlacement === undefined ? {} : { placement: normalizedPlacement }) });
    }
    for (const dynamics of children(directionType, "dynamics")) {
      if (Object.keys(dynamics.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_DYNAMICS_ATTRIBUTE", "MusicXML dynamics formatting attributes are not represented by the semantic dynamic model", dynamics));
      for (const dynamic of dynamics.children) {
        if (dynamic.name.trim().length === 0) {
          diagnostics.push(xmlDiagnostic("warning", "EMPTY_DYNAMIC", `Dynamic <${dynamic.name}> is empty`, dynamic));
          continue;
        }
        const value = dynamic.name === "other-dynamics" ? dynamic.text.trim() : dynamic.name;
        if (value.length === 0) {
          diagnostics.push(xmlDiagnostic("warning", "EMPTY_DYNAMIC", "MusicXML other-dynamics must contain text", dynamic));
          continue;
        }
        marks.push({ id: `${idPrefix}-dynamic-${marks.length + 1}`, kind: "dynamic", value, ...(normalizedPlacement === undefined ? {} : { placement: normalizedPlacement }) });
      }
    }
    for (const wordsNode of children(directionType, "words")) {
      if (Object.keys(wordsNode.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_WORDS_ATTRIBUTE", "MusicXML words formatting attributes are not represented by the semantic text direction model", wordsNode));
      const words = wordsNode.text.trim();
      if (words.length > 0) marks.push({ id: `${idPrefix}-text-${marks.length + 1}`, kind: "text", value: words, ...(normalizedPlacement === undefined ? {} : { placement: normalizedPlacement }) });
    }
  }
  return marks;
}

function parseArticulations(node: XmlNode): string[] {
  return children(node, "notations").flatMap((notations) => children(notations, "articulations").flatMap((articulations) => articulations.children
    .map((child) => child.name === "other-articulation" ? child.text.trim() : child.name)
    .filter((value) => value.length > 0)));
}

function typeDurationValue(value: string | undefined): { readonly numerator: number; readonly denominator: number } | undefined {
  const durations: Readonly<Record<string, { readonly numerator: number; readonly denominator: number }>> = {
    breve: { numerator: 2, denominator: 1 },
    whole: { numerator: 1, denominator: 1 },
    half: { numerator: 1, denominator: 2 },
    quarter: { numerator: 1, denominator: 4 },
    eighth: { numerator: 1, denominator: 8 },
    "16th": { numerator: 1, denominator: 16 },
    "32nd": { numerator: 1, denominator: 32 },
    "64th": { numerator: 1, denominator: 64 },
    "128th": { numerator: 1, denominator: 128 },
  };
  return value === undefined ? undefined : durations[value];
}

function parsePitch(node: XmlNode, diagnostics: Diagnostic[]): Pitch | null {
  warnUnsupportedChildren(node, ["step", "alter", "octave"], diagnostics, "UNSUPPORTED_PITCH_ELEMENT");
  const step = childText(node, "step");
  const octaveText = childText(node, "octave");
  if (step !== "A" && step !== "B" && step !== "C" && step !== "D" && step !== "E" && step !== "F" && step !== "G") {
    diagnostics.push(xmlDiagnostic("error", "INVALID_PITCH_STEP", "Pitch step must be A through G", node));
    return null;
  }
  const octave = parseInteger(octaveText ?? "", "INVALID_PITCH_OCTAVE", "Pitch octave must be an integer", node, diagnostics);
  const alterText = childText(node, "alter");
  const alter = alterText === undefined ? 0 : Number(alterText);
  if (octave === undefined || !Number.isFinite(alter)) {
    diagnostics.push(xmlDiagnostic("error", "INVALID_PITCH", "Pitch octave and alter must be finite numbers", node));
    return null;
  }
  return { step, alter, octave };
}

function parseUnpitchedDisplayPitch(node: XmlNode, diagnostics: Diagnostic[]): Pitch | null {
  warnUnsupportedChildren(node, ["display-step", "display-octave"], diagnostics, "UNSUPPORTED_UNPITCHED_ELEMENT");
  const step = childText(node, "display-step");
  const octaveText = childText(node, "display-octave");
  if (step !== "A" && step !== "B" && step !== "C" && step !== "D" && step !== "E" && step !== "F" && step !== "G") {
    diagnostics.push(xmlDiagnostic("error", "INVALID_UNPITCHED_DISPLAY_POSITION", "Unpitched display-step must be A through G", node));
    return null;
  }
  const octave = parseInteger(octaveText ?? "", "INVALID_UNPITCHED_DISPLAY_POSITION", "Unpitched display-octave must be an integer", node, diagnostics);
  return octave === undefined ? null : { step, alter: 0, octave };
}

function parseTuplet(node: XmlNode, diagnostics: Diagnostic[]): { readonly actual: number; readonly normal: number } | undefined {
  const tuplets = children(node, "notations").flatMap((notations) => children(notations, "tuplet"));
  if (tuplets.length === 0) return undefined;
  if (tuplets.length > 1) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_NESTED_TUPLETS", "Nested tuplet ratios are not represented; the first tuplet ratio is used", tuplets[1] as XmlNode));
  const tupletNode = tuplets[0];
  if (tupletNode === undefined) return undefined;
  const actualNode = firstChild(tupletNode, "tuplet-actual");
  const normalNode = firstChild(tupletNode, "tuplet-normal");
  const actualText = childText(actualNode, "tuplet-number") ?? attr(actualNode, "number");
  const normalText = childText(normalNode, "tuplet-number") ?? attr(normalNode, "number");
  const actual = actualText === undefined ? undefined : Number(actualText);
  const normal = normalText === undefined ? undefined : Number(normalText);
  if (actual === undefined || normal === undefined || !Number.isInteger(actual) || actual <= 0 || !Number.isInteger(normal) || normal <= 0) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_TUPLET_RATIO", "Tuplet actual and normal numbers must be positive integers; tuplet timing ignored", tupletNode));
    return undefined;
  }
  return { actual, normal };
}

function mergeChord(previous: ScoreEvent, next: ScoreEvent): ChordEvent | null {
  if (previous.duration.numerator !== next.duration.numerator || previous.duration.denominator !== next.duration.denominator || next.kind !== "note" || !sameTuplet(previous.tuplet, next.tuplet)) return null;
  const pitch = next.pitch;
  const flags = (event: NoteEvent): Readonly<{ readonly tieStart?: boolean; readonly tieStop?: boolean }> => ({ ...(event.tieStart ? { tieStart: true } : {}), ...(event.tieStop ? { tieStop: true } : {}) });
  const hasAnyTie = (ties: readonly Readonly<{ readonly tieStart?: boolean; readonly tieStop?: boolean }>[]): boolean => ties.some((tie) => tie.tieStart === true || tie.tieStop === true);
  if (previous.kind === "chord") {
    const pitchTies = [...(previous.pitchTies ?? previous.pitches.map(() => ({}))), flags(next)];
    return { ...previous, pitches: [...previous.pitches, pitch], ...(hasAnyTie(pitchTies) ? { pitchTies } : {}) };
  }
  if (previous.kind === "note") {
    const pitchTies = [flags(previous), flags(next)];
    return {
    kind: "chord",
    id: previous.id,
    duration: previous.duration,
    ...(previous.onset === undefined ? {} : { onset: previous.onset }),
    ...(previous.onsetPosition === undefined ? {} : { onsetPosition: previous.onsetPosition }),
    pitches: [previous.pitch, pitch],
    ...(hasAnyTie(pitchTies) ? { pitchTies } : {}),
    ...(previous.tuplet === undefined ? {} : { tuplet: previous.tuplet }),
    ...(previous.articulations === undefined ? {} : { articulations: previous.articulations }),
    ...(previous.lyrics === undefined ? {} : { lyrics: previous.lyrics }),
    ...(previous.lyricSyllables === undefined ? {} : { lyricSyllables: previous.lyricSyllables }),
    ...(previous.text === undefined ? {} : { text: previous.text }),
  };
  }
  return null;
}

function sameTuplet(left: ScoreEvent["tuplet"], right: ScoreEvent["tuplet"]): boolean {
  return left?.actual === right?.actual && left?.normal === right?.normal;
}
function chordToneMetadataDiffers(previous: ScoreEvent, next: NoteEvent): boolean {
  if (next.articulations !== undefined && next.articulations.length > 0) {
    const prior = "articulations" in previous ? previous.articulations ?? [] : [];
    if (JSON.stringify(prior) !== JSON.stringify(next.articulations)) return true;
  }
  if (next.lyrics !== undefined && next.lyrics.length > 0) {
    const prior = "lyrics" in previous ? previous.lyrics ?? [] : [];
    if (JSON.stringify(prior) !== JSON.stringify(next.lyrics)) return true;
  }
  if (next.lyricSyllables !== undefined && next.lyricSyllables.length > 0) {
    const prior = "lyricSyllables" in previous ? previous.lyricSyllables ?? [] : [];
    if (JSON.stringify(prior) !== JSON.stringify(next.lyricSyllables)) return true;
  }
  return next.text !== undefined && next.text.length > 0 && (! ("text" in previous) || previous.text !== next.text);
}

function parseTempo(node: XmlNode, diagnostics: Diagnostic[]): Tempo | undefined {
  const sound = firstChild(node, "sound");
  const metronome = children(node, "direction-type").map((directionType) => firstChild(directionType, "metronome")).find((item) => item !== undefined);
  if (metronome !== undefined) {
    warnUnsupportedChildren(metronome, ["beat-unit", "per-minute"], diagnostics, "UNSUPPORTED_METRONOME_ELEMENT");
    if (Object.keys(metronome.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_METRONOME_ATTRIBUTE", "Metronome attributes are not represented by the semantic tempo model", metronome));
  }
  const value = attr(sound, "tempo") ?? childText(metronome, "per-minute");
  if (value === undefined) return undefined;
  const beatsPerMinute = Number(value);
  if (!Number.isFinite(beatsPerMinute) || beatsPerMinute <= 0) {
    diagnostics.push(xmlDiagnostic("error", "INVALID_TEMPO", "Tempo must be finite and positive", node));
    return undefined;
  }
  const beatUnitText = childText(metronome, "beat-unit");
  const supportedBeatUnits = new Set(["whole", "half", "quarter", "eighth", "16th", "32nd"]);
  if (beatUnitText !== undefined && !supportedBeatUnits.has(beatUnitText)) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TEMPO_BEAT_UNIT", `Tempo beat unit ${beatUnitText} is unsupported; quarter note assumed`, metronome ?? node));
  const beatUnit = metronome === undefined ? 4 : beatUnitValue(beatUnitText);
  return { beatsPerMinute, beatUnit };
}

function beatUnitValue(value: string | undefined): number {
  if (value === "whole") return 1;
  if (value === "half") return 2;
  if (value === "quarter" || value === undefined) return 4;
  if (value === "eighth") return 8;
  if (value === "16th") return 16;
  return 4;
}

function mapClef(sign: string | undefined, line: string | undefined, node: XmlNode, diagnostics: Diagnostic[]): Clef | undefined {
  if (sign !== "G" && sign !== "F" && sign !== "C" && sign !== "percussion" && sign !== "TAB") {
    diagnostics.push(xmlDiagnostic("error", "INVALID_CLEF", "Clef sign must be G, F, C, percussion, or TAB", node));
    return undefined;
  }
  const parsedLine = line === undefined ? undefined : Number(line);
  if (parsedLine !== undefined && (!Number.isInteger(parsedLine) || parsedLine <= 0)) {
    diagnostics.push(xmlDiagnostic("error", "INVALID_CLEF", "Clef line must be a positive integer", node));
    return undefined;
  }
  const octaveText = childText(node, "clef-octave-change");
  const octaveChange = octaveText === undefined ? undefined : Number(octaveText);
  if (octaveChange !== undefined && !Number.isInteger(octaveChange)) {
    diagnostics.push(xmlDiagnostic("error", "INVALID_CLEF", "Clef octave-change must be an integer", node));
    return undefined;
  }
  return { sign, ...(parsedLine === undefined ? {} : { line: parsedLine }), ...(octaveChange === undefined ? {} : { octaveChange }) };
}

function parseMeasureNumber(node: XmlNode, fallback: number, diagnostics: Diagnostic[]): number {
  const value = attr(node, "number");
  if (value === undefined) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_MEASURE_NUMBER", "Measure number is invalid; sequential number used", node));
    return fallback;
  }
  return parsed;
}

function parsePositiveInteger(value: string, code: string, message: string, node: XmlNode, diagnostics: Diagnostic[]): number | undefined {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    diagnostics.push(xmlDiagnostic("error", code, message, node));
    return undefined;
  }
  return parsed;
}

function parseInteger(value: string, code: string, message: string, node: XmlNode, diagnostics: Diagnostic[]): number | undefined {
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    diagnostics.push(xmlDiagnostic("error", code, message, node));
    return undefined;
  }
  return parsed;
}

function createBoundedDiagnostics(limit: number): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  let truncated = false;
  Object.defineProperty(diagnostics, "push", {
    value: (...items: Diagnostic[]) => {
      for (const item of items) {
        if (diagnostics.length < limit - 1) {
          Array.prototype.push.call(diagnostics, item);
        } else if (!truncated) {
          Array.prototype.push.call(diagnostics, { severity: "warning", code: "MUSICXML_DIAGNOSTICS_TRUNCATED", message: "Additional MusicXML diagnostics were omitted after reaching the configured limit" });
          truncated = true;
          break;
        } else {
          break;
        }
      }
      return diagnostics.length;
    },
  });
  return diagnostics;
}

function resolveParseLimits(options: MusicXmlParseOptions, diagnostics: Diagnostic[]): MusicXmlParseLimits | null {
  const limits = { ...DEFAULT_PARSE_LIMITS };
  for (const key of ["maxInputBytes", "maxXmlDepth", "maxXmlNodes", "maxDiagnostics"] as const) {
    const value = options[key];
    if (value === undefined) continue;
    if (!Number.isSafeInteger(value) || value < 1 || value > HARD_PARSE_LIMITS[key] || (key === "maxDiagnostics" && value < 2)) {
      diagnostics.push({ severity: "error", code: "INVALID_MUSICXML_PARSE_LIMIT", message: `${key} must be a positive integer within the supported hard limit${key === "maxDiagnostics" ? " and at least 2" : ""}` });
      return null;
    }
    limits[key] = value;
  }
  return limits;
}

function utf8ByteLengthExceeds(source: string, limit: number): boolean {
  let bytes = 0;
  for (let index = 0; index < source.length; index += 1) {
    const code = source.charCodeAt(index);
    if (code <= 0x7f) bytes += 1;
    else if (code <= 0x7ff) bytes += 2;
    else if (code >= 0xd800 && code <= 0xdbff && index + 1 < source.length) {
      const next = source.charCodeAt(index + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        bytes += 4;
        index += 1;
      } else bytes += 3;
    } else bytes += 3;
    if (bytes > limit) return true;
  }
  return false;
}

function parseXml(source: string, diagnostics: Diagnostic[], limits: MusicXmlParseLimits): XmlNode | null {
  const roots: XmlNode[] = [];
  const stack: Array<{ name: string; attributes: Record<string, string>; children: XmlNode[]; text: string; offset: number }> = [];
  const tokenPattern = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<![^>]*>|<\/?[^>]+>|[^<]+/g;
  let nodeCount = 0;
  for (const match of source.matchAll(tokenPattern)) {
    const token = match[0];
    const offset = match.index ?? 0;
    if (token.startsWith("<!--") || token.startsWith("<?") || token.startsWith("<!")) continue;
    if (!token.startsWith("<")) {
      const parent = stack[stack.length - 1];
      if (parent !== undefined) parent.text += token;
      continue;
    }
    if (token.startsWith("</")) {
      const name = token.slice(2, -1).trim();
      const current = stack.pop();
      if (current === undefined || current.name !== name) {
        diagnostics.push(xmlDiagnosticAt("error", "MALFORMED_XML", `Unexpected closing tag </${name}>`, source, offset));
        return null;
      }
      const node: XmlNode = { name: current.name, attributes: current.attributes, children: current.children, text: current.text, offset: current.offset, source };
      const parent = stack[stack.length - 1];
      if (parent !== undefined) parent.children.push(node);
      else roots.push(node);
      continue;
    }
    const selfClosing = token.endsWith("/>");
    const inside = token.slice(1, selfClosing ? -2 : -1).trim();
    const nameMatch = /^([^\s/>]+)/.exec(inside);
    if (nameMatch === null) {
      diagnostics.push(xmlDiagnosticAt("error", "MALFORMED_XML", "Malformed XML start tag", source, offset));
      return null;
    }
    const name = nameMatch[1];
    if (name === undefined) {
      diagnostics.push(xmlDiagnosticAt("error", "MALFORMED_XML", "Malformed XML element name", source, offset));
      return null;
    }
    nodeCount += 1;
    if (nodeCount > limits.maxXmlNodes) {
      diagnostics.push(xmlDiagnosticAt("error", "MUSICXML_NODE_LIMIT_EXCEEDED", `MusicXML exceeds the ${limits.maxXmlNodes}-element limit`, source, offset));
      return null;
    }
    if (stack.length + 1 > limits.maxXmlDepth) {
      diagnostics.push(xmlDiagnosticAt("error", "MUSICXML_DEPTH_LIMIT_EXCEEDED", `MusicXML exceeds the ${limits.maxXmlDepth}-level XML depth limit`, source, offset));
      return null;
    }
    const attributes: Record<string, string> = {};
    const attrText = inside.slice(name.length);
    const attrPattern = /([^\s=]+)\s*=\s*(["'])(.*?)\2/g;
    for (const attrMatch of attrText.matchAll(attrPattern)) {
      const key = attrMatch[1];
      const value = attrMatch[3];
      if (key !== undefined && value !== undefined) attributes[key] = decodeXml(value);
    }
    const current = { name, attributes, children: [] as XmlNode[], text: "", offset };
    if (selfClosing) {
      const node: XmlNode = { name, attributes, children: [], text: "", offset, source };
      const parent = stack[stack.length - 1];
      if (parent !== undefined) parent.children.push(node);
      else roots.push(node);
    } else stack.push(current);
  }
  if (stack.length > 0 || roots.length !== 1) {
    diagnostics.push(xmlDiagnosticAt("error", "MALFORMED_XML", "MusicXML must contain one well-formed root element", source, source.length));
    return null;
  }
  return roots[0] ?? null;
}

function warnUnsupportedChildren(node: XmlNode, supported: readonly string[], diagnostics: Diagnostic[], code: string): void {
  for (const child of node.children) {
    if (!supported.includes(child.name)) diagnostics.push(xmlDiagnostic("warning", code, `Unsupported <${child.name}> was ignored`, child));
  }
}

function children(node: XmlNode | undefined, name: string): XmlNode[] {
  return node === undefined ? [] : node.children.filter((child) => child.name === name);
}

function firstChild(node: XmlNode | undefined, name: string): XmlNode | undefined {
  return children(node, name)[0];
}

function childText(node: XmlNode | undefined, name: string): string | undefined {
  const child = firstChild(node, name);
  return child?.text.trim();
}

function hasChild(node: XmlNode, name: string): boolean {
  return firstChild(node, name) !== undefined;
}

function attr(node: XmlNode | undefined, name: string): string | undefined {
  return node?.attributes[name];
}

function partName(id: string): string {
  return id.startsWith("P") ? id : `Part ${id}`;
}

function decodeXml(value: string): string {
  return value.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function xmlDiagnostic(severity: Diagnostic["severity"], code: string, message: string, node: XmlNode): Diagnostic {
  return { severity, code, message, ...locationForOffset(node.source, node.offset) };
}

function xmlDiagnosticAt(severity: Diagnostic["severity"], code: string, message: string, source: string, offset: number): Diagnostic {
  return { severity, code, message, ...locationForOffset(source, offset) };
}

function locationForOffset(source: string, offset: number): { readonly line?: number; readonly column?: number } {
  if (source.length === 0) return {};
  const prefix = source.slice(0, offset);
  return { line: prefix.split("\n").length, column: offset - prefix.lastIndexOf("\n") };
}
