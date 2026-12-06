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
  type TupletRatio,
} from "../music/primitives.js";
import type { Diagnostic } from "../diagnostics.js";
import type {
  BarlineMark,
  ArticulationPlacement,
  ChordEvent,
  ChordSymbol,
  ChordSymbolDegree,
  DirectionMark,
  DynamicHairpinSpan,
  FermataMark,
  GraceNote,
  OrnamentName,
  Measure,
  NavigationControl,
  LyricSyllable,
  NoteEvent,
  NoteheadFill,
  NoteheadShapeName,
  Part,
  RestEvent,
  UnpitchedEvent,
  ScoreDocument,
  ScoreEvent,
  Staff,
  StringTechnique,
  TremoloMark,
  Voice,
} from "../document/model.js";
import { percussionInstrumentMapping } from "../music/percussion.js";
import { linkTablature } from "../music/tablature.js";

export interface XmlNode {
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

export interface SafeXmlParseResult {
  readonly root: XmlNode | null;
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

interface OpenHairpin {
  readonly type: "crescendo" | "diminuendo";
  readonly startPosition: TimingPosition;
  readonly placement?: "above" | "below";
  readonly id: string;
  readonly measureId: string;
  readonly node: XmlNode;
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
  for (const scorePart of children(partList, "score-part")) {
    warnUnsupportedChildren(scorePart, ["part-name", "score-instrument"], diagnostics, "UNSUPPORTED_PART_METADATA");
    for (const instrument of children(scorePart, "score-instrument")) warnUnsupportedChildren(instrument, ["instrument-name"], diagnostics, "UNSUPPORTED_INSTRUMENT_METADATA");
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
  const instrumentDeclarationsByPart = new Map<string, NonNullable<Part["instrumentDeclarations"]>>();
  for (const scorePart of children(firstChild(root, "part-list"), "score-part")) {
    const id = attr(scorePart, "id");
    const name = childText(scorePart, "part-name");
    if (id !== undefined && name !== undefined && name.length > 0) partNames.set(id, name);
    const scoreInstruments = children(scorePart, "score-instrument");
    const instrumentDeclarations = scoreInstruments.flatMap((instrument) => {
      const instrumentId = attr(instrument, "id");
      const instrumentName = childText(instrument, "instrument-name");
      return instrumentId === undefined || instrumentId.trim().length === 0 || instrumentName === undefined || instrumentName.trim().length === 0
        ? []
        : [{ id: instrumentId, name: instrumentName }];
    });
    if (id !== undefined) instrumentDeclarationsByPart.set(id, instrumentDeclarations);
    const instrumentName = childText(scoreInstruments[0], "instrument-name");
    if (id !== undefined && instrumentName !== undefined && instrumentName.length > 0) instrumentNames.set(id, instrumentName);
  }
  const parts: Part[] = [];
  for (let partIndex = 0; partIndex < partNodes.length; partIndex += 1) {
    const partNode = partNodes[partIndex];
    if (partNode === undefined) continue;
    const partId = attr(partNode, "id") || `part-${partIndex + 1}`;
    parts.push(parsePart(partNode, partIndex, partNames, instrumentNames, instrumentDeclarationsByPart.get(partId) ?? [], diagnostics));
  }
  const document: ScoreDocument = {
    schemaVersion: 1,
    id: "musicxml-score",
    title,
    parts,
  };
  const linked = linkTablature(document);
  diagnostics.push(...linked.diagnostics);
  return { document: linked.document, diagnostics };
}

/** Shared bounded XML tree intake for format adapters that have their own semantics. */
export function parseSafeXml(source: string, options: MusicXmlParseOptions = {}): SafeXmlParseResult {
  const requestedDiagnostics = options.maxDiagnostics ?? DEFAULT_PARSE_LIMITS.maxDiagnostics;
  const diagnostics = createBoundedDiagnostics(Number.isSafeInteger(requestedDiagnostics) && requestedDiagnostics >= 2 && requestedDiagnostics <= HARD_PARSE_LIMITS.maxDiagnostics
    ? requestedDiagnostics
    : DEFAULT_PARSE_LIMITS.maxDiagnostics);
  const limits = resolveParseLimits(options, diagnostics);
  if (limits === null) return { root: null, diagnostics };
  if (utf8ByteLengthExceeds(source, limits.maxInputBytes)) {
    diagnostics.push({ severity: "error", code: "XML_INPUT_LIMIT_EXCEEDED", message: `XML input exceeds the ${limits.maxInputBytes}-byte limit` });
    return { root: null, diagnostics };
  }
  return { root: parseXml(source, diagnostics, limits), diagnostics };
}

function parsePart(node: XmlNode, partIndex: number, partNames: ReadonlyMap<string, string>, instrumentNames: ReadonlyMap<string, string>, instrumentDeclarations: NonNullable<Part["instrumentDeclarations"]>, diagnostics: Diagnostic[]): Part {
  warnUnsupportedChildren(node, ["measure"], diagnostics, "UNSUPPORTED_PART_ELEMENT");
  const partId = attr(node, "id") || `part-${partIndex + 1}`;
  const measureNodes = children(node, "measure");
  const staffNumbers = collectStaffNumbers(measureNodes, diagnostics);
  const declaredInstrumentNames = new Map(instrumentDeclarations.map(({ id, name }) => [id, name] as const));
  measureNodes.forEach((measure) => diagnosePercussionInstrumentReferences(measure, declaredInstrumentNames, diagnostics));
  const staves: Staff[] = [];
  for (const staffNumber of staffNumbers) {
    const measures: Measure[] = [];
    let state = DEFAULT_STATE;
    const openHairpins = new Map<number, OpenHairpin>();
    for (const [measureIndex, measureNode] of measureNodes.entries()) {
      const voiceHomeStaffNumbers = new Map<string, number>();
      for (const note of children(measureNode, "note")) {
        const voiceId = childText(note, "voice") || "1";
        const staffValue = Number(childText(note, "staff") ?? "1");
        if (Number.isInteger(staffValue) && staffValue > 0 && staffValue <= 64 && !voiceHomeStaffNumbers.has(voiceId)) voiceHomeStaffNumbers.set(voiceId, staffValue);
      }
      const parsed = parseMeasure(measureNode, partIndex, measureIndex, state, diagnostics, staffNumber, true, voiceHomeStaffNumbers, openHairpins);
      state = parsed.state;
      measures.push(parsed.measure);
    }
    for (const [number, start] of [...openHairpins].sort(([left], [right]) => left - right)) diagnostics.push(xmlDiagnostic("warning", "UNMATCHED_WEDGE_START", `Wedge start number ${number} (${start.type}) has no matching stop`, start.node));
    const metadata = parseStaffMetadata(measureNodes, staffNumber, diagnostics);
    staves.push({ id: `${partId}-staff-${staffNumber}`, name: `${partId} staff ${staffNumber}`, measures, ...metadata });
  }
  const transposition = parsePartTransposition(measureNodes, diagnostics);
  const instrumentName = instrumentNames.get(partId);
  const resolvedInstrumentName = instrumentName ?? partNames.get(partId) ?? partName(partId);
  const convention = instrumentConventionForName(resolvedInstrumentName);
  return {
    id: partId,
    name: partNames.get(partId) ?? partName(partId),
    staves,
    ...(instrumentDeclarations.length === 0 ? {} : { instrumentDeclarations }),
    ...(instrumentName === undefined && transposition === undefined ? {} : {
      instrument: {
        name: resolvedInstrumentName,
        family: instrumentFamilyForName(resolvedInstrumentName),
        ...(convention === undefined ? {} : { convention }),
        ...(transposition === undefined ? {} : { transposition }),
      },
    }),
  };
}

function diagnosePercussionInstrumentReferences(measure: XmlNode, declaredInstruments: ReadonlyMap<string, string>, diagnostics: Diagnostic[]): void {
  for (const note of children(measure, "note")) {
    if (firstChild(note, "unpitched") === undefined) continue;
    const instrument = firstChild(note, "instrument");
    if (instrument === undefined || attr(instrument, "id") === undefined) {
      diagnostics.push(xmlDiagnostic("warning", "MISSING_PERCUSSION_INSTRUMENT_REFERENCE", "Unpitched note has no instrument id reference", instrument ?? note));
      continue;
    }
    const instrumentId = attr(instrument, "id")!.trim();
    const instrumentName = declaredInstruments.get(instrumentId);
    if (instrumentId.length > 0 && instrumentName === undefined) {
      diagnostics.push(xmlDiagnostic("warning", "UNKNOWN_PERCUSSION_INSTRUMENT_REFERENCE", `Unpitched note references undeclared score-instrument id ${instrumentId}`, instrument));
    } else if (instrumentId.length > 0 && percussionInstrumentMapping(instrumentId, instrumentName) === undefined) {
      diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_PERCUSSION_INSTRUMENT_MAPPING", `No owned percussion mapping exists for declared instrument ${instrumentName}; display position is retained`, instrument));
    }
  }
}

function parsePartTransposition(measures: readonly XmlNode[], diagnostics: Diagnostic[]): { readonly chromaticSemitones: number; readonly diatonicSteps: number; readonly octaveChange?: number } | undefined {
  let selected: { readonly chromaticSemitones: number; readonly diatonicSteps: number; readonly octaveChange?: number } | undefined;
  for (const measure of measures) {
    const node = firstChild(firstChild(measure, "attributes"), "transpose");
    if (node === undefined) continue;
    warnUnsupportedChildren(node, ["diatonic", "chromatic", "octave-change"], diagnostics, "UNSUPPORTED_TRANSPOSITION_ELEMENT");
    const chromaticSemitones = parseInteger(childText(node, "chromatic") ?? "0", "INVALID_INSTRUMENT_TRANSPOSITION", "MusicXML chromatic transposition must be an integer", node, diagnostics);
    const diatonicSteps = parseInteger(childText(node, "diatonic") ?? "0", "INVALID_INSTRUMENT_TRANSPOSITION", "MusicXML diatonic transposition must be an integer", node, diagnostics);
    if (chromaticSemitones === undefined || diatonicSteps === undefined) return undefined;
    const octaveChangeText = childText(node, "octave-change");
    const octaveChange = octaveChangeText === undefined ? undefined : parseInteger(octaveChangeText, "INVALID_INSTRUMENT_TRANSPOSITION", "MusicXML octave-change transposition must be an integer", node, diagnostics);
    if (octaveChangeText !== undefined && octaveChange === undefined) return undefined;
    if (selected !== undefined && (selected.chromaticSemitones !== chromaticSemitones || selected.diatonicSteps !== diatonicSteps || (selected.octaveChange ?? 0) !== (octaveChange ?? 0))) {
      diagnostics.push(xmlDiagnostic("warning", "CONFLICTING_INSTRUMENT_TRANSPOSITION", "Part changes its instrument transposition across measures; the first declared interval is retained", node));
      continue;
    }
    selected ??= { chromaticSemitones, diatonicSteps, ...(octaveChange === undefined ? {} : { octaveChange }) };
  }
  return selected;
}

function parseStaffMetadata(measures: readonly XmlNode[], staffNumber: number, diagnostics: Diagnostic[]): Pick<Staff, "notationKind" | "tuning"> {
  for (const measure of measures) {
    const attributes = firstChild(measure, "attributes");
    const details = staffAttribute(attributes ?? measure, "staff-details", staffNumber);
    if (details === undefined) continue;
    warnUnsupportedChildren(details, ["staff-lines", "staff-tuning"], diagnostics, "UNSUPPORTED_STAFF_DETAILS_ELEMENT");
    const linesText = childText(details, "staff-lines");
    const lines = linesText === undefined ? undefined : parsePositiveInteger(linesText, "INVALID_TAB_STRING_COUNT", "MusicXML staff-lines must be a positive integer", details, diagnostics);
    const tuning = children(details, "staff-tuning").flatMap((node) => {
      const line = parsePositiveInteger(attr(node, "line") ?? "", "INVALID_TAB_TUNING_LINE", "MusicXML staff-tuning line must be a positive integer", node, diagnostics);
      const step = childText(node, "tuning-step");
      const octave = parseInteger(childText(node, "tuning-octave") ?? "", "INVALID_TAB_TUNING_OCTAVE", "MusicXML tuning-octave must be an integer", node, diagnostics);
      const alterText = childText(node, "tuning-alter");
      const alter = alterText === undefined ? 0 : Number(alterText);
      if (line === undefined || octave === undefined || step === undefined || !"ABCDEFG".includes(step) || !Number.isInteger(alter)) {
        diagnostics.push(xmlDiagnostic("warning", "INVALID_TAB_TUNING", "MusicXML staff-tuning requires a valid line, step, octave, and integer alter", node));
        return [];
      }
      return [{ line, pitch: { step: step as Pitch["step"], alter, octave } }];
    }).sort((left, right) => left.line - right.line);
    if ((lines ?? 0) >= 6 || tuning.length > 0) return { notationKind: "tablature", ...(tuning.length === 0 ? {} : { tuning: tuning.map(({ pitch }) => pitch) }) };
    return { notationKind: "standard" };
  }
  return {};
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
  voiceHomeStaffNumbers: ReadonlyMap<string, number> = new Map(),
  openHairpins: Map<number, OpenHairpin> = new Map(),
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
  const navigationControls: NavigationControl[] = [];
  const hairpins: DynamicHairpinSpan[] = [];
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
        warnUnsupportedChildren(child, ["direction-type", "sound", "staff", "voice", "offset"], diagnostics, "UNSUPPORTED_DIRECTION_ELEMENT");
        if (Object.keys(child.attributes).some((name) => name !== "placement")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_DIRECTION_ATTRIBUTE", "Unsupported <direction> attributes were ignored", child));
        if (firstChild(child, "voice") !== undefined) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_DIRECTION_VOICE", "Direction voice placement is not represented by the measure-owned direction model", firstChild(child, "voice") ?? child));
      }
      const directionStaff = parseStaffNumber(child, diagnostics);
      if (directionStaff !== staffNumber) continue;
      if (staffNumber === 1) for (const sound of children(child, "sound")) {
        const allowed = new Set(["tempo", "dacapo", "dalsegno", "tocoda", "fine", "segno", "coda"]);
        if (Object.keys(sound.attributes).some((name) => !allowed.has(name))) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_SOUND_ATTRIBUTE", "Unsupported <sound> attributes were ignored", sound));
        const parseTargetControl = (name: "dalsegno" | "tocoda", kind: "dal-segno" | "to-coda"): void => {
          const value = attr(sound, name);
          if (value === undefined) return;
          if (value.trim().length === 0) diagnostics.push(xmlDiagnostic("warning", "INVALID_NAVIGATION_CONTROL", `MusicXML sound ${name} target must not be empty`, sound));
          else navigationControls.push({ kind, targetId: value.trim() });
        };
        const yesNo = (name: "dacapo" | "fine", kind: "da-capo" | "fine"): void => {
          const value = attr(sound, name);
          if (value === undefined) return;
          if (value === "yes" || value === "true") navigationControls.push({ kind });
          else if (value !== "no" && value !== "false") diagnostics.push(xmlDiagnostic("warning", "INVALID_NAVIGATION_CONTROL", `MusicXML sound ${name} must be yes or no`, sound));
        };
        yesNo("dacapo", "da-capo");
        parseTargetControl("dalsegno", "dal-segno");
        parseTargetControl("tocoda", "to-coda");
        yesNo("fine", "fine");
      }
      const tempo = parseTempo(child, diagnostics);
      if (tempo !== undefined) currentTempo = tempo;
      const marks = parseDirectionMarks(child, `${measureId}-direction-${directionIndex + 1}`, tempo, diagnostics, cursor, state.divisions);
      const sounds = children(child, "sound");
      const targetLabels = { segno: sounds.map((sound) => attr(sound, "segno")).find((value) => value !== undefined), coda: sounds.map((sound) => attr(sound, "coda")).find((value) => value !== undefined) };
      for (let markIndex = 0; markIndex < marks.length; markIndex += 1) {
        const mark = marks[markIndex];
        if (mark?.kind === "navigation" && (mark.value === "segno" || mark.value === "coda")) {
          const targetId = targetLabels[mark.value];
          if (targetId !== undefined) marks[markIndex] = { ...mark, targetId };
        }
      }
      directions.push(...marks);
      const wedgeNodes = children(child, "direction-type").flatMap((directionType) => children(directionType, "wedge"));
      if (wedgeNodes.length > 0) {
        let wedgePosition: TimingPosition | undefined = cursor;
        const offsetNode = firstChild(child, "offset");
        if (offsetNode !== undefined) {
          if (Object.keys(offsetNode.attributes).some((name) => name !== "sound")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_WEDGE_OFFSET_ATTRIBUTE", "Unsupported MusicXML wedge offset attributes were ignored", offsetNode));
          if (attr(offsetNode, "sound") === "yes") diagnostics.push(xmlDiagnostic("warning", "WEDGE_PLAYBACK_OFFSET_IGNORED", "Hairpin offsets are retained as visual positions only; playback offsets are not modeled", offsetNode));
          const offsetText = offsetNode.text.trim();
          const offsetTicks = Number(offsetText);
          const offsetDenominator = state.divisions * 4;
          const targetNumerator = cursor.numerator * offsetDenominator + offsetTicks * cursor.denominator;
          const targetDenominator = cursor.denominator * offsetDenominator;
          if (offsetText.length === 0 || !Number.isSafeInteger(offsetTicks) || !Number.isSafeInteger(targetNumerator) || !Number.isSafeInteger(targetDenominator)) {
            diagnostics.push(xmlDiagnostic("warning", "INVALID_WEDGE_OFFSET", "MusicXML wedge offset must resolve to a safe integer division count", offsetNode));
            wedgePosition = undefined;
          } else if (targetNumerator < 0) {
            diagnostics.push(xmlDiagnostic("warning", "WEDGE_POSITION_OUTSIDE_MEASURE", "MusicXML wedge offset places a hairpin endpoint before its measure; wedge ignored", offsetNode));
            wedgePosition = undefined;
          } else {
            const candidate = timingPosition(targetNumerator, targetDenominator);
            if (compareTimingPositions(candidate, measureEnd) > 0) {
              diagnostics.push(xmlDiagnostic("warning", "WEDGE_POSITION_OUTSIDE_MEASURE", "MusicXML wedge offset places a hairpin endpoint after its measure; wedge ignored", offsetNode));
              wedgePosition = undefined;
            } else wedgePosition = candidate;
          }
        }
        if (wedgePosition !== undefined) for (const wedge of wedgeNodes) {
          if (Object.keys(wedge.attributes).some((name) => name !== "type" && name !== "number")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_WEDGE_ATTRIBUTE", "MusicXML wedge formatting attributes are not represented by the hairpin model", wedge));
          const type = attr(wedge, "type");
          const numberText = attr(wedge, "number");
          const number = numberText === undefined ? 1 : Number(numberText);
          if (!Number.isSafeInteger(number) || number < 1) {
            diagnostics.push(xmlDiagnostic("warning", "INVALID_WEDGE_NUMBER", "MusicXML wedge number must be a positive integer; wedge ignored", wedge));
            continue;
          }
          const placementValue = attr(child, "placement");
          const placement = placementValue === "above" || placementValue === "below" ? placementValue : undefined;
          if (type === "crescendo" || type === "diminuendo") {
            if (openHairpins.has(number)) {
              diagnostics.push(xmlDiagnostic("warning", "DUPLICATE_WEDGE_START", `Wedge number ${number} already has an open start; later start ignored`, wedge));
              continue;
            }
            const id = `${measureId}-hairpin-${hairpins.length + openHairpins.size + 1}`;
            openHairpins.set(number, { type, startPosition: wedgePosition, ...(placement === undefined ? {} : { placement }), id, measureId, node: wedge });
          } else if (type === "stop") {
            const start = openHairpins.get(number);
            if (start === undefined) {
              diagnostics.push(xmlDiagnostic("warning", "UNMATCHED_WEDGE_STOP", `Wedge stop number ${number} has no matching start in measure ${measureId}`, wedge));
              continue;
            }
            openHairpins.delete(number);
            if (start.measureId === measureId && compareTimingPositions(wedgePosition, start.startPosition) <= 0) {
              diagnostics.push(xmlDiagnostic("warning", "INVALID_WEDGE_SPAN", `Wedge number ${number} stop must follow its start`, wedge));
              continue;
            }
            hairpins.push({ id: start.id, number, type: start.type, startPosition: start.startPosition, endPosition: wedgePosition, ...(start.measureId === measureId ? {} : { startMeasureId: `${start.measureId}-staff-${staffNumber}` }), ...(start.placement === undefined ? {} : { placement: start.placement }) });
          } else {
            diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_WEDGE_TYPE", `MusicXML wedge type '${type ?? "missing"}' is not supported; expected crescendo, diminuendo, or stop`, wedge));
          }
          if (wedge.children.length > 0 || wedge.text.trim().length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_WEDGE_CONTENT", "MusicXML wedge content is not represented", wedge));
        }
      }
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
        const graceNote = parseGraceNote(child, state.divisions, diagnostics);
        if (graceNote !== undefined) pendingGraceNotes.set(voiceId, [...(pendingGraceNotes.get(voiceId) ?? []), graceNote]);
      }
      continue;
    }
    const parsedEvent = parseNote(child, state.divisions, `${measureId}-staff-${staffNumber}-event-${eventIndex + 1}`, cursor, isTargetStaff ? diagnostics : []);
    if (!isTargetStaff) {
      if (parsedEvent !== null && !hasChild(child, "chord")) cursor = addTimingPositions(cursor, effectiveTimingDuration(parsedEvent.duration, parsedEvent.tuplet));
      continue;
    }
    eventIndex += 1;
    if (parsedEvent === null) continue;
    let event: ScoreEvent = parsedEvent;
    const voiceHomeStaffNumber = voiceHomeStaffNumbers.get(voiceId) ?? staffNumber;
    if ((event.kind === "note" || event.kind === "chord") && staffNumber !== voiceHomeStaffNumber) {
      event = { ...event, crossStaffFrom: voiceHomeStaffNumber };
    }
    const attachedGraceNotes = pendingGraceNotes.get(voiceId) ?? [];
    if (attachedGraceNotes.length > 0) {
      pendingGraceNotes.delete(voiceId);
      if (event.kind === "rest") diagnostics.push(xmlDiagnostic("warning", "GRACE_NOTE_WITHOUT_PITCHED_PRINCIPAL", "Grace notes before a rest cannot be attached and were omitted", child));
      else if (event.kind === "note" || event.kind === "chord") event = { ...event, graceNotes: [...attachedGraceNotes, ...(event.graceNotes ?? [])] };
      else diagnostics.push(xmlDiagnostic("warning", "GRACE_NOTE_WITHOUT_PITCHED_PRINCIPAL", "Grace notes before an unpitched percussion event cannot be attached and were omitted", child));
    }
    const events = voices.get(voiceId) ?? [];
    if (hasChild(child, "chord") && events.length > 0) {
      const previous = events[events.length - 1];
      if (previous !== undefined && event.kind === "note" && chordToneMetadataDiffers(previous, event)) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_TONE_METADATA", "Chord-tone-specific articulation, lyric, or text metadata cannot be represented independently", child));
      const merged = previous === undefined ? null : mergeChord(previous, event);
      if (merged !== null) events[events.length - 1] = merged;
      else {
        diagnostics.push(xmlDiagnostic("warning", "CHORD_DURATION_MISMATCH", "Chord note does not match the preceding event's duration or tuplet; retained as a separate note", child));
        events.push(event);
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
      ...(navigationControls.length === 0 ? {} : { navigationControls }),
      ...(hairpins.length === 0 ? {} : { hairpins }),
      ...(barlines.length === 0 ? {} : { barlines }),
      ...(chordSymbols.length === 0 ? {} : { chordSymbols }),
      voices: voiceEntries,
    },
  };
}

function parseHarmony(node: XmlNode, divisions: number, id: string, cursor: TimingPosition, staffNumber: number, diagnostics: Diagnostic[]): ChordSymbol | undefined {
  warnUnsupportedChildren(node, ["root", "kind", "degree", "bass", "offset", "staff"], diagnostics, "UNSUPPORTED_CHORD_SYMBOL_ELEMENT");
  if (Object.keys(node.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_SYMBOL_ATTRIBUTE", "Harmony attributes are not represented by the semantic chord-symbol model", node));
  const root = firstChild(node, "root");
  const rootStep = childText(root, "root-step");
  const qualityNode = firstChild(node, "kind");
  const quality = qualityNode?.text.trim();
  if (qualityNode !== undefined && Object.keys(qualityNode.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_SYMBOL_KIND_ATTRIBUTE", "Harmony kind formatting attributes are not represented by the semantic chord-symbol model", qualityNode));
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
  const alterations = children(node, "degree").flatMap((degree): ChordSymbolDegree[] => {
    if (Object.keys(degree.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_SYMBOL_DEGREE_ATTRIBUTE", "Harmony degree attributes are not represented by the semantic chord-symbol model", degree));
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
    return [{ degree: degreeValue, alter, ...(degreeType === undefined || degreeType === "alter" ? {} : { type: degreeType as "add" | "subtract" }) }];
  });
  let onsetPosition = cursor;
  const offsetNode = firstChild(node, "offset");
  if (offsetNode !== undefined) {
    if (Object.keys(offsetNode.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_CHORD_SYMBOL_OFFSET_ATTRIBUTE", "Harmony offset attributes are not represented by the semantic chord-symbol model", offsetNode));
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
    const symbolText = attr(time, "symbol");
    const symbol = symbolText === "common" || symbolText === "cut" ? symbolText : undefined;
    if (symbolText !== undefined && symbol === undefined) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TIME_SYMBOL", `Time symbol ${symbolText} is not represented; numeric time signature used`, time));
    const unsupportedTimeAttributes = Object.keys(time.attributes).filter((name) => name !== "symbol" && name !== "number");
    if (unsupportedTimeAttributes.length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TIME_ATTRIBUTE", "Unsupported time attributes were ignored", time));
    const beatsText = childText(time, "beats");
    const beatUnitText = childText(time, "beat-type");
    const beats = beatsText === undefined && symbol !== undefined
      ? (symbol === "common" ? 4 : 2)
      : parsePositiveInteger(beatsText ?? "", "INVALID_METER", "Time beats must be a positive integer", time, diagnostics);
    const beatUnit = beatUnitText === undefined && symbol !== undefined
      ? (symbol === "common" ? 4 : 2)
      : parsePositiveInteger(beatUnitText ?? "", "INVALID_METER", "Time beat-type must be a positive integer", time, diagnostics);
    if (beats !== undefined && beatUnit !== undefined) meter = { beats, beatUnit, ...(symbol === undefined ? {} : { symbol }) };
  }
  let keySignature = previous.keySignature;
  const key = staffAttribute(node, "key", staffNumber);
  if (key !== undefined) {
    warnUnsupportedChildren(key, ["fifths", "mode"], diagnostics, "UNSUPPORTED_KEY_ELEMENT");
    const fifths = parseInteger(childText(key, "fifths") ?? "", "INVALID_KEY_SIGNATURE", "Key fifths must be an integer", key, diagnostics);
    const mode = childText(key, "mode") ?? "major";
    const percussionClef = previous.clef.sign === "percussion" || childText(staffAttribute(node, "clef", staffNumber), "sign") === "percussion";
    if (fifths !== undefined && (mode === "major" || mode === "minor" || (mode === "none" && percussionClef))) keySignature = { fifths, mode };
    else if (mode !== "major" && mode !== "minor") diagnostics.push(xmlDiagnostic("error", "INVALID_KEY_SIGNATURE", percussionClef ? "Key mode must be major, minor, or none for percussion" : "Key mode must be major or minor", key));
  }
  let clef = previous.clef;
  warnUnsupportedChildren(node, ["divisions", "key", "time", "clef", "staves", "transpose", "staff-details"], diagnostics, "UNSUPPORTED_ATTRIBUTE_ELEMENT");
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

function parseGraceNote(node: XmlNode, divisions: number, diagnostics: Diagnostic[]): GraceNote | undefined {
  if (Object.keys(node.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_GRACE_NOTE_ATTRIBUTE", "Grace-note event attributes are not represented", node));
  warnUnsupportedChildren(node, ["grace", "pitch", "voice", "staff"], diagnostics, "UNSUPPORTED_GRACE_NOTE_ELEMENT");
  const grace = firstChild(node, "grace");
  if (grace === undefined) return undefined;
  const supportedAttributes = new Set(["slash", "steal-time-previous", "steal-time-following", "make-time"]);
  if (Object.keys(grace.attributes).some((name) => !supportedAttributes.has(name))) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_GRACE_TIMING_ATTRIBUTE", "Grace-note attributes other than slash, steal-time-previous, steal-time-following and make-time are not represented", grace));
  const slashValue = attr(grace, "slash");
  const slash = slashValue === "yes" ? true : slashValue === "no" ? false : undefined;
  if (slashValue !== undefined && slash === undefined) diagnostics.push(xmlDiagnostic("warning", "INVALID_GRACE_NOTE_SLASH", "Grace-note slash must be yes or no", grace));
  const stealTimePrevious = parseGracePercentage(attr(grace, "steal-time-previous"), "steal-time-previous", grace, diagnostics);
  const stealTimeFollowing = parseGracePercentage(attr(grace, "steal-time-following"), "steal-time-following", grace, diagnostics);
  const makeTimeText = attr(grace, "make-time");
  const makeTimeTicks = makeTimeText === undefined ? undefined : parseInteger(makeTimeText, "INVALID_GRACE_MAKE_TIME", "Grace-note make-time must be a positive integer duration", grace, diagnostics);
  if (makeTimeTicks !== undefined && makeTimeTicks <= 0) diagnostics.push(xmlDiagnostic("warning", "INVALID_GRACE_MAKE_TIME", "Grace-note make-time must be a positive integer duration", grace));
  const makeTime = makeTimeTicks === undefined || makeTimeTicks <= 0 ? undefined : duration(makeTimeTicks, divisions * 4);
  const pitchNode = firstChild(node, "pitch");
  if (pitchNode === undefined) {
    diagnostics.push(xmlDiagnostic("error", "MISSING_GRACE_NOTE_PITCH", "Grace note must contain pitch", node));
    return undefined;
  }
  const pitch = parsePitch(pitchNode, diagnostics);
  return pitch === null ? undefined : {
    pitch,
    ...(slash === undefined ? {} : { slash }),
    ...(stealTimePrevious === undefined ? {} : { stealTimePrevious }),
    ...(stealTimeFollowing === undefined ? {} : { stealTimeFollowing }),
    ...(makeTime === undefined ? {} : { makeTime }),
  };
}

function parseGracePercentage(value: string | undefined, attribute: string, node: XmlNode, diagnostics: Diagnostic[]): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 100) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_GRACE_STEAL_PERCENTAGE", `Grace-note ${attribute} must be a finite percentage from 0 to 100`, node));
    return undefined;
  }
  return parsed;
}

const NOTEHEAD_SHAPES: Readonly<Record<string, NoteheadShapeName>> = {
  normal: "normal",
  x: "x",
  cross: "plus",
  diamond: "diamond",
  triangle: "triangle",
  "inverted triangle": "inverted-triangle",
  square: "square",
  rectangle: "rectangle",
  slash: "slash",
  "circle-x": "circle-x",
  circled: "circled",
  slashed: "slashed",
  "back slashed": "back-slashed",
  plus: "plus",
  cluster: "cluster",
  "arrow up": "arrow-up",
  "arrow down": "arrow-down",
  harmonic: "diamond",
  do: "shape-do",
  re: "shape-re",
  mi: "shape-mi",
  fa: "shape-fa",
  "fa up": "shape-fa-up",
  so: "shape-so",
  la: "shape-la",
  ti: "shape-ti",
  none: "none",
};

function parseNotehead(node: XmlNode, diagnostics: Diagnostic[]): { readonly shape?: NoteheadShapeName; readonly fill?: NoteheadFill } {
  const notehead = firstChild(node, "notehead");
  if (notehead === undefined) return {};
  if (notehead.children.length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_NOTEHEAD_ELEMENT", "MusicXML notehead child elements are not represented; the shape text is used", notehead));
  let fill: NoteheadFill | undefined;
  const filled = notehead.attributes.filled;
  if (filled !== undefined) {
    if (filled === "yes" || filled === "true") fill = "solid";
    else if (filled === "no" || filled === "false") fill = "void";
    else diagnostics.push(xmlDiagnostic("warning", "INVALID_NOTEHEAD_FILL", `MusicXML notehead filled must be yes or no, not ${filled}`, notehead));
  }
  const unsupportedAttributes = Object.keys(notehead.attributes).filter((name) => name !== "filled");
  if (unsupportedAttributes.length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_NOTEHEAD_ATTRIBUTE", "MusicXML notehead attributes other than filled are not represented; the shape text is used", notehead));
  const value = notehead.text.trim().toLowerCase();
  const shape = NOTEHEAD_SHAPES[value];
  if (shape === undefined) {
    diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_NOTEHEAD", `MusicXML notehead ${value.length === 0 ? "(empty)" : value} is outside the bounded SMuFL shape set`, notehead));
    return { ...(fill === undefined ? {} : { fill }) };
  }
  return { shape, ...(fill === undefined ? {} : { fill }) };
}

function parseNote(node: XmlNode, divisions: number, id: string, onsetPosition: TimingPosition, diagnostics: Diagnostic[]): ScoreEvent | null {
  if (Object.keys(node.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_NOTE_ATTRIBUTE", "MusicXML note attributes are not represented by the semantic event model", node));
  warnUnsupportedChildren(node, ["chord", "pitch", "unpitched", "instrument", "rest", "duration", "voice", "staff", "tie", "beam", "notations", "lyric", "text", "type", "dot", "time-modification"], diagnostics, "UNSUPPORTED_NOTE_ELEMENT");
  const tieNodes = children(node, "tie");
  for (const tie of tieNodes) {
    const type = attr(tie, "type");
    if (type !== "start" && type !== "stop") diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TIE_TYPE", `Tie type ${type ?? "(missing)"} is not represented`, tie));
    if (Object.keys(tie.attributes).some((name) => name !== "type")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TIE_ATTRIBUTE", "Unsupported <tie> attributes were ignored", tie));
  }
  const visualTies = children(node, "notations").flatMap((notations) => {
    warnUnsupportedChildren(notations, ["tuplet", "articulations", "tied", "technical", "fermata", "ornaments", "tremolo"], diagnostics, "UNSUPPORTED_NOTATION");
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
  const notehead = parseNotehead(node, diagnostics);
  const displayFields = [
    ...(children(node, "dot").length === 0 ? [] : ["dot"]),
    ...(firstChild(node, "accidental") === undefined ? [] : ["accidental"]),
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
  const tuplet = parseTuplet(node, diagnostics) ?? parseTimeModification(node, diagnostics);
  const tieStart = children(node, "tie").some((tie) => attr(tie, "type") === "start");
  const tieStop = children(node, "tie").some((tie) => attr(tie, "type") === "stop");
  const fermatas = parseFermatas(node, diagnostics);
  const ornaments = parseOrnaments(node, diagnostics);
  const tremolo = parseTremolo(node, diagnostics);
  const wavyLine = parseWavyLine(node, diagnostics);
  const common = {
    id,
    duration: writtenDuration,
    onset: timingPositionValue(onsetPosition),
    onsetPosition,
    ...(tuplet === undefined ? {} : { tuplet }),
    ...(fermatas.length === 0 ? {} : { fermatas }),
  };
  const articulationData = parseArticulations(node, diagnostics);
  const articulations = articulationData.values;
  const stringTechniques = parseStringTechniques(node, diagnostics);
  const tablature = parseTablaturePosition(node, diagnostics);
  const lyrics = children(node, "lyric").flatMap((lyric) => children(lyric, "text").map((textNode) => textNode.text.trim())).filter((value) => value.length > 0);
  const lyricSyllables = parseLyricSyllables(node, diagnostics);
  const beamMarkers = parseBeamMarkers(node, diagnostics);
  const text = childText(node, "text");
  const rest = firstChild(node, "rest");
  if (rest !== undefined) {
    warnUnsupportedChildren(rest, [], diagnostics, "UNSUPPORTED_REST_ELEMENT");
    if (Object.keys(rest.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_REST_ATTRIBUTE", "MusicXML rest attributes are not represented by the semantic rest model", rest));
    if (articulations.length > 0 || stringTechniques.length > 0 || articulationData.placement !== undefined || ornaments.length > 0 || tremolo !== undefined || wavyLine !== undefined || lyrics.length > 0 || (text !== undefined && text.length > 0)) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_REST_METADATA", "Articulation, ornament, tremolo, wavy-line, string-technique, lyric, or text metadata on rests is not represented by the semantic rest model", node));
    if (tieStart || tieStop) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_REST_TIE", "Tie markers on a rest are unsupported and were ignored", node));
    return { kind: "rest", ...common, ...(beamMarkers.length === 0 ? {} : { beamMarkers }) } satisfies RestEvent;
  }
  const unpitched = firstChild(node, "unpitched");
  if (unpitched !== undefined) {
    warnUnsupportedChildren(unpitched, ["display-step", "display-octave"], diagnostics, "UNSUPPORTED_UNPITCHED_ELEMENT");
    const displayStep = childText(unpitched, "display-step");
    const displayOctaveText = childText(unpitched, "display-octave");
    const displayOctave = displayOctaveText === undefined ? undefined : parseInteger(displayOctaveText, "INVALID_UNPITCHED_DISPLAY_OCTAVE", "Unpitched display octave must be an integer", unpitched, diagnostics);
    if (displayStep !== "A" && displayStep !== "B" && displayStep !== "C" && displayStep !== "D" && displayStep !== "E" && displayStep !== "F" && displayStep !== "G") {
      diagnostics.push(xmlDiagnostic("error", "INVALID_UNPITCHED_DISPLAY_STEP", "Unpitched display-step must be A through G", unpitched));
      return null;
    }
    if (displayOctave === undefined) {
      diagnostics.push(xmlDiagnostic("error", "MISSING_UNPITCHED_DISPLAY_OCTAVE", "Unpitched note requires display-octave", unpitched));
      return null;
    }
    if (lyrics.length > 0 || lyricSyllables.length > 0 || text !== undefined || stringTechniques.length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_UNPITCHED_NOTE_METADATA", "Lyrics, text, and string techniques on unpitched notes are not represented", node));
    const instrumentId = attr(firstChild(node, "instrument"), "id");
    if (instrumentId !== undefined && instrumentId.trim().length === 0) diagnostics.push(xmlDiagnostic("warning", "INVALID_PERCUSSION_INSTRUMENT_ID", "Instrument id must not be empty", firstChild(node, "instrument") ?? node));
    return {
      kind: "unpitched", ...common, displayStep, displayOctave,
      ...(notehead.shape === undefined ? {} : { notehead: notehead.shape }),
      ...(notehead.fill === undefined ? {} : { noteheadFill: notehead.fill }),
      ...(instrumentId === undefined || instrumentId.trim().length === 0 ? {} : { instrumentId }),
      ...(articulations.length === 0 ? {} : { articulations }),
      ...(articulationData.placement === undefined ? {} : { articulationPlacement: articulationData.placement }),
      ...(ornaments.length === 0 ? {} : { ornaments }),
      ...(tremolo === undefined ? {} : { tremolo }),
      ...(wavyLine === undefined ? {} : { wavyLine }),
    } satisfies UnpitchedEvent;
  }
  const pitchNode = firstChild(node, "pitch");
  if (pitchNode === undefined) {
    diagnostics.push(xmlDiagnostic("error", "MISSING_NOTE_PITCH", "A non-rest note must contain pitch", node));
    return null;
  }
  const pitch = parsePitch(pitchNode, diagnostics);
  if (pitch === null) return null;
  return {
    kind: "note",
    ...common,
    pitch,
    ...(notehead.shape === undefined ? {} : { notehead: notehead.shape }),
    ...(notehead.fill === undefined ? {} : { noteheadFill: notehead.fill }),
    ...(beamMarkers.length === 0 ? {} : { beamMarkers }),
    ...(tieStart ? { tieStart: true } : {}),
    ...(tieStop ? { tieStop: true } : {}),
    ...(articulations.length === 0 ? {} : { articulations }),
    ...(articulationData.placement === undefined ? {} : { articulationPlacement: articulationData.placement }),
    ...(ornaments.length === 0 ? {} : { ornaments }),
    ...(tremolo === undefined ? {} : { tremolo }),
    ...(wavyLine === undefined ? {} : { wavyLine }),
    ...(stringTechniques.length === 0 ? {} : { stringTechniques }),
    ...(lyrics.length === 0 ? {} : { lyrics }),
    ...(lyricSyllables.length === 0 ? {} : { lyricSyllables }),
    ...(text === undefined || text.length === 0 ? {} : { text }),
    ...(tablature === undefined ? {} : { tablature }),
  } satisfies NoteEvent;
}

function parseTablaturePosition(node: XmlNode, diagnostics: Diagnostic[]): { readonly string: number; readonly fret: number } | undefined {
  const technical = children(node, "notations").flatMap((notations) => children(notations, "technical"))[0];
  if (technical === undefined) return undefined;
  warnUnsupportedChildren(technical, ["string", "fret", "hammer-on", "pull-off", "slide", "bend", "up-bow", "down-bow", "harmonic", "snap-pizzicato", "open-string"], diagnostics, "UNSUPPORTED_TAB_TECHNICAL");
  const stringText = childText(technical, "string");
  const fretText = childText(technical, "fret");
  if (stringText === undefined && fretText === undefined) return undefined;
  const string = stringText === undefined ? undefined : Number(stringText);
  const fret = fretText === undefined ? undefined : Number(fretText);
  if (string === undefined || fret === undefined || !Number.isInteger(string) || string < 1 || !Number.isInteger(fret) || fret < 0) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_TAB_POSITION", "Tablature technical data requires a positive string and non-negative fret", technical));
    return undefined;
  }
  const techniques = (["hammer-on", "pull-off", "slide", "bend"] as const).filter((name) => firstChild(technical, name) !== undefined);
  return { string, fret, ...(techniques.length === 0 ? {} : { techniques }) };
}

function parseBeamMarkers(node: XmlNode, diagnostics: Diagnostic[]): NonNullable<Extract<ScoreEvent, { readonly kind: "note" }>['beamMarkers']> {
  return children(node, "beam").flatMap((beam) => {
    if (Object.keys(beam.attributes).some((name) => name !== "number")) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_BEAM_ATTRIBUTE", "Unsupported MusicXML beam attributes were ignored", beam));
    const numberText = attr(beam, "number") ?? "1";
    const number = Number(numberText);
    const value = beam.text.trim();
    if (!Number.isInteger(number) || number <= 0 || !["begin", "continue", "end", "forward hook", "backward hook"].includes(value)) {
      diagnostics.push(xmlDiagnostic("warning", "INVALID_BEAM_MARKER", "MusicXML beam requires a positive number and a supported beam value", beam));
      return [];
    }
    return [{ number, value: value as "begin" | "continue" | "end" | "forward hook" | "backward hook" }];
  });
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

function parseDirectionMarks(node: XmlNode, idPrefix: string, tempo: Tempo | undefined, diagnostics: Diagnostic[], cursor?: TimingPosition, divisions?: number): DirectionMark[] {
  const offsetNode = firstChild(node, "offset");
  const offsetText = offsetNode?.text.trim();
  let onset = cursor;
  if (offsetText !== undefined && offsetText.length > 0 && divisions !== undefined && cursor !== undefined) {
    const offset = Number(offsetText);
    if (Number.isFinite(offset) && Math.abs(offset - Math.round(offset)) < 1e-9) {
      const ticks = Math.round(Math.abs(offset));
      if (ticks > 0) {
        const shifted = offset >= 0
          ? addTimingPositions(cursor, duration(ticks, divisions * 4))
          : subtractTimingPositions(cursor, duration(ticks, divisions * 4));
        if (shifted !== null) onset = shifted;
        else diagnostics.push(xmlDiagnostic("warning", "INVALID_DIRECTION_OFFSET", "Direction offset moves before the measure start", offsetNode ?? node));
      }
    } else {
      diagnostics.push(xmlDiagnostic("warning", "INVALID_DIRECTION_OFFSET", "Direction offset must be a whole number of divisions", offsetNode ?? node));
    }
  }
  const marks: DirectionMark[] = [];
  const placement = attr(node, "placement");
  const normalizedPlacement = placement === "above" || placement === "below" ? placement : undefined;
  if (placement !== undefined && normalizedPlacement === undefined) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_DIRECTION_PLACEMENT", `Direction placement ${placement} is not represented`, node));
  if (tempo !== undefined) marks.push({ id: `${idPrefix}-tempo`, kind: "tempo", value: String(tempo.beatsPerMinute), beatUnit: tempo.beatUnit, ...(tempo.beatUnitDots === undefined ? {} : { beatUnitDots: tempo.beatUnitDots }), ...(normalizedPlacement === undefined ? {} : { placement: normalizedPlacement }) });
  for (const directionType of children(node, "direction-type")) {
    warnUnsupportedChildren(directionType, ["dynamics", "words", "metronome", "segno", "coda", "wedge", "pedal", "octave-shift"], diagnostics, "UNSUPPORTED_DIRECTION_TYPE");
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
    for (const pedal of children(directionType, "pedal")) {
      const type = attr(pedal, "type");
      if (type !== "start" && type !== "stop" && type !== "change" && type !== "continue") {
        diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_PEDAL_TYPE", `Pedal type ${type ?? "(missing)"} is not represented`, pedal));
        continue;
      }
      const unsupported = Object.keys(pedal.attributes).filter((name) => name !== "type" && name !== "line" && name !== "sign" && name !== "number");
      if (unsupported.length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_PEDAL_ATTRIBUTE", "Unsupported pedal attributes were ignored", pedal));
      if (pedal.children.length > 0 || pedal.text.trim().length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_PEDAL_CONTENT", "Pedal content is not represented", pedal));
      marks.push({ id: `${idPrefix}-pedal-${marks.length + 1}`, kind: "pedal", value: type, placement: normalizedPlacement ?? "below" });
    }
    for (const shift of children(directionType, "octave-shift")) {
      const type = attr(shift, "type");
      const size = attr(shift, "size") ?? "8";
      if (type === "stop") continue;
      if (type !== "up" && type !== "down") {
        diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_OCTAVE_SHIFT_TYPE", `Octave-shift type ${type ?? "(missing)"} is not represented`, shift));
        continue;
      }
      if (size !== "8" && size !== "15" && size !== "22") {
        diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_OCTAVE_SHIFT_SIZE", `Octave-shift size ${size} is not represented`, shift));
        continue;
      }
      const unsupported = Object.keys(shift.attributes).filter((name) => name !== "type" && name !== "size" && name !== "number");
      if (unsupported.length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_OCTAVE_SHIFT_ATTRIBUTE", "Unsupported octave-shift attributes were ignored", shift));
      if (shift.children.length > 0 || shift.text.trim().length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_OCTAVE_SHIFT_CONTENT", "Octave-shift content is not represented", shift));
      marks.push({ id: `${idPrefix}-ottava-${marks.length + 1}`, kind: "ottava", value: size, placement: type === "up" ? "above" : "below" });
    }
    for (const wordsNode of children(directionType, "words")) {
      if (Object.keys(wordsNode.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_WORDS_ATTRIBUTE", "MusicXML words formatting attributes are not represented by the semantic text direction model", wordsNode));
      const words = wordsNode.text.trim();
      if (words.length > 0) marks.push({ id: `${idPrefix}-text-${marks.length + 1}`, kind: "text", value: words, ...(normalizedPlacement === undefined ? {} : { placement: normalizedPlacement }) });
    }
  }
  return onset === undefined ? marks : marks.map((mark) => ({ ...mark, onsetPosition: onset }));
}

function parseFermatas(node: XmlNode, diagnostics: Diagnostic[]): FermataMark[] {
  const allowed = new Set(["normal", "angled", "square", "double-angled", "double-square", "double-dot", "half-curve", "curlew"]);
  return children(node, "notations").flatMap((notations) => children(notations, "fermata")).map((fermata) => {
    const typeText = attr(fermata, "type");
    const type = typeText !== undefined && allowed.has(typeText) ? typeText as FermataMark["type"] : "normal";
    if (typeText !== undefined && !allowed.has(typeText)) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_FERMATA_TYPE", `Fermata type ${typeText} is not represented; normal fermata used`, fermata));
    const placementText = attr(fermata, "placement");
    const placement = placementText === "above" || placementText === "below" ? placementText : undefined;
    if (placementText !== undefined && placement === undefined) diagnostics.push(xmlDiagnostic("warning", "INVALID_FERMATA_PLACEMENT", "Fermata placement must be above or below; default placement used", fermata));
    const unsupported = Object.keys(fermata.attributes).filter((name) => name !== "type" && name !== "placement");
    if (unsupported.length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_FERMATA_ATTRIBUTE", "Unsupported fermata attributes were ignored", fermata));
    if (fermata.children.length > 0 || fermata.text.trim().length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_FERMATA_CONTENT", "Fermata content is not represented", fermata));
    return { type, ...(placement === undefined ? {} : { placement }) };
  });
}

function parseWavyLine(node: XmlNode, diagnostics: Diagnostic[]): "start" | "stop" | "continue" | undefined {
  const wavyLine = children(node, "notations").flatMap((notations) => children(notations, "ornaments")).flatMap((ornaments) => children(ornaments, "wavy-line"))[0];
  if (wavyLine === undefined) return undefined;
  const type = attr(wavyLine, "type");
  if (type !== "start" && type !== "stop" && type !== "continue") {
    diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_WAVY_LINE_TYPE", `Wavy-line type ${type ?? "(missing)"} is not represented`, wavyLine));
    return undefined;
  }
  const unsupported = Object.keys(wavyLine.attributes).filter((name) => name !== "type" && name !== "number");
  if (unsupported.length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_WAVY_LINE_ATTRIBUTE", "Unsupported wavy-line attributes were ignored", wavyLine));
  if (wavyLine.children.length > 0 || wavyLine.text.trim().length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_WAVY_LINE_CONTENT", "Wavy-line content is not represented", wavyLine));
  return type;
}

function parseTremolo(node: XmlNode, diagnostics: Diagnostic[]): TremoloMark | undefined {
  const tremolo = children(node, "notations").flatMap((notations) => children(notations, "tremolo"))[0];
  if (tremolo === undefined) return undefined;
  const typeText = attr(tremolo, "type");
  const type = typeText === "start" || typeText === "stop" ? typeText : "single";
  if (typeText !== undefined && typeText !== "single" && typeText !== "start" && typeText !== "stop") diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TREMOLO_TYPE", `Tremolo type ${typeText} is not represented; single used`, tremolo));
  const text = tremolo.text.trim();
  const marks = text.length === 0 ? 3 : Number(text);
  if (!Number.isInteger(marks) || marks < 1 || marks > 5) {
    diagnostics.push(xmlDiagnostic("warning", "INVALID_TREMOLO_MARKS", "Tremolo marks must be an integer from 1 to 5", tremolo));
    return undefined;
  }
  if (tremolo.children.length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_TREMOLO_CONTENT", "Tremolo child content is not represented", tremolo));
  return { marks: marks as 1 | 2 | 3 | 4 | 5, type };
}

function parseOrnaments(node: XmlNode, diagnostics: Diagnostic[]): OrnamentName[] {
  const names: Readonly<Record<string, OrnamentName>> = {
    "trill-mark": "trill",
    mordent: "mordent",
    "inverted-mordent": "inverted-mordent",
    turn: "turn",
    "inverted-turn": "inverted-turn",
    "delayed-turn": "delayed-turn",
    "delayed-inverted-turn": "delayed-inverted-turn",
    "vertical-turn": "vertical-turn",
    shake: "shake",
    haydn: "haydn",
  };
  const result: OrnamentName[] = [];
  for (const ornaments of children(node, "notations").flatMap((notations) => children(notations, "ornaments"))) {
    if (Object.keys(ornaments.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_ORNAMENTS_ATTRIBUTE", "Ornament container attributes are not represented", ornaments));
    for (const child of ornaments.children) {
      if (child.name === "wavy-line") continue;
      const name = names[child.name];
      if (name === undefined) {
        diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_ORNAMENT", `Ornament ${child.name} is not represented`, child));
        continue;
      }
      if (Object.keys(child.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_ORNAMENT_ATTRIBUTE", `Ornament ${child.name} attributes are not represented`, child));
      if (child.children.length > 0 || child.text.trim().length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_ORNAMENT_CONTENT", `Ornament ${child.name} content is not represented`, child));
      result.push(name);
    }
  }
  return result;
}

function parseArticulations(node: XmlNode, diagnostics: Diagnostic[]): { readonly values: string[]; readonly placement?: ArticulationPlacement } {
  const containers = children(node, "notations").flatMap((notations) => children(notations, "articulations"));
  const values = containers.flatMap((container) => container.children
    .map((child) => child.name === "other-articulation" ? child.text.trim() : child.name)
    .filter((value) => value.length > 0));
  const placements: ArticulationPlacement[] = [];
  for (const container of containers) {
    const unsupportedAttributes = Object.keys(container.attributes).filter((name) => name !== "placement");
    if (unsupportedAttributes.length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_ARTICULATION_ATTRIBUTE", "Articulation attributes other than placement are not represented by the semantic model", container));
    const placement = attr(container, "placement");
    if (placement === undefined) continue;
    if (placement !== "above" && placement !== "below") {
      diagnostics.push(xmlDiagnostic("warning", "INVALID_ARTICULATION_PLACEMENT", "Articulation placement must be above or below; default placement used", container));
      continue;
    }
    placements.push(placement);
  }
  const distinctPlacements = [...new Set(placements)];
  if (distinctPlacements.length > 1) {
    const source = containers.find((container) => attr(container, "placement") === placements[0]) ?? node;
    diagnostics.push(xmlDiagnostic("warning", "CONFLICTING_ARTICULATION_PLACEMENT", "Conflicting articulation placements were found; the first valid placement was used", source));
  }
  const placement = placements[0];
  return { values, ...(placement === undefined ? {} : { placement }) };
}

function parseStringTechniques(node: XmlNode, diagnostics: Diagnostic[]): StringTechnique[] {
  const result: StringTechnique[] = [];
  for (const technical of children(node, "notations").flatMap((notations) => children(notations, "technical"))) {
    if (Object.keys(technical.attributes).length > 0) diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_STRING_TECHNIQUE_ATTRIBUTE", "String technical attributes are not represented by the bounded convention model", technical));
    for (const child of technical.children) {
      if ((child.name === "up-bow" || child.name === "down-bow" || child.name === "snap-pizzicato" || child.name === "open-string" || child.name === "harmonic") && Object.keys(child.attributes).length > 0) {
        diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_STRING_TECHNIQUE_ATTRIBUTE", "String technique element attributes are not represented by the bounded convention model", child));
      }
      if (child.name === "up-bow" || child.name === "down-bow") result.push(child.name);
      else if (child.name === "snap-pizzicato") result.push("snap-pizzicato");
      else if (child.name === "open-string") result.push("open-string");
      else if (child.name === "harmonic") {
        const natural = firstChild(child, "natural");
        if (natural === undefined || child.children.some((item) => item.name !== "natural")) {
          diagnostics.push(xmlDiagnostic("warning", "UNSUPPORTED_STRING_HARMONIC_TYPE", "Only natural string harmonics are represented; artificial or untyped harmonics were not retained", child));
        } else result.push("natural-harmonic");
      }
    }
  }
  return [...new Set(result)];
}

function typeDurationValue(value: string | undefined): { readonly numerator: number; readonly denominator: number } | undefined {
  const durations: Readonly<Record<string, { readonly numerator: number; readonly denominator: number }>> = {
    maxima: { numerator: 8, denominator: 1 },
    long: { numerator: 4, denominator: 1 },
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

function parseTimeModification(node: XmlNode, diagnostics: Diagnostic[]): TupletRatio | undefined {
  const timeModification = firstChild(node, "time-modification");
  if (timeModification === undefined) return undefined;
  warnUnsupportedChildren(timeModification, ["actual-notes", "normal-notes"], diagnostics, "UNSUPPORTED_TIME_MODIFICATION_ELEMENT");
  const actual = parsePositiveInteger(childText(timeModification, "actual-notes") ?? "", "INVALID_TUPLET_RATIO", "Time-modification actual-notes must be a positive integer", timeModification, diagnostics);
  const normal = parsePositiveInteger(childText(timeModification, "normal-notes") ?? "", "INVALID_TUPLET_RATIO", "Time-modification normal-notes must be a positive integer", timeModification, diagnostics);
  if (actual === undefined || normal === undefined) return undefined;
  return { actual, normal };
}

function mergeChord(previous: ScoreEvent, next: ScoreEvent): ChordEvent | null {
  if (previous.duration.numerator !== next.duration.numerator || previous.duration.denominator !== next.duration.denominator || next.kind !== "note" || !sameTuplet(previous.tuplet, next.tuplet)) return null;
  if (JSON.stringify(previous.fermatas ?? []) !== JSON.stringify(next.fermatas ?? [])) return null;
  if (JSON.stringify("ornaments" in previous ? previous.ornaments ?? [] : []) !== JSON.stringify("ornaments" in next ? next.ornaments ?? [] : [])) return null;
  if (JSON.stringify("tremolo" in previous ? previous.tremolo : undefined) !== JSON.stringify("tremolo" in next ? next.tremolo : undefined)) return null;
  if (("wavyLine" in previous ? previous.wavyLine : undefined) !== ("wavyLine" in next ? next.wavyLine : undefined)) return null;
  const pitch = next.pitch;
  const flags = (event: NoteEvent): Readonly<{ readonly tieStart?: boolean; readonly tieStop?: boolean }> => ({ ...(event.tieStart ? { tieStart: true } : {}), ...(event.tieStop ? { tieStop: true } : {}) });
  const hasAnyTie = (ties: readonly Readonly<{ readonly tieStart?: boolean; readonly tieStop?: boolean }>[]): boolean => ties.some((tie) => tie.tieStart === true || tie.tieStop === true);
  if (previous.kind === "chord") {
    const pitchTies = [...(previous.pitchTies ?? previous.pitches.map(() => ({}))), flags(next)];
    const positions = [...(previous.tablaturePositions ?? previous.pitches.map(() => undefined)), next.tablature];
    return { ...previous, pitches: [...previous.pitches, pitch], ...(previous.notehead === undefined && next.notehead !== undefined ? { notehead: next.notehead } : {}), ...(previous.noteheadFill === undefined && next.noteheadFill !== undefined ? { noteheadFill: next.noteheadFill } : {}), ...(hasAnyTie(pitchTies) ? { pitchTies } : {}), ...(positions.some((position) => position !== undefined) ? { tablaturePositions: positions.map((position) => position ?? { string: 1, fret: 0 }) } : {}) };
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
    ...(previous.notehead === undefined && next.notehead === undefined ? {} : { notehead: previous.notehead ?? next.notehead }),
    ...(previous.noteheadFill === undefined && next.noteheadFill === undefined ? {} : { noteheadFill: previous.noteheadFill ?? next.noteheadFill }),
    ...(previous.beamMarkers === undefined ? {} : { beamMarkers: previous.beamMarkers }),
    ...(previous.crossStaffFrom === undefined ? {} : { crossStaffFrom: previous.crossStaffFrom }),
    ...(hasAnyTie(pitchTies) ? { pitchTies } : {}),
    ...(previous.tuplet === undefined ? {} : { tuplet: previous.tuplet }),
    ...(previous.fermatas === undefined ? {} : { fermatas: previous.fermatas }),
    ...(previous.ornaments === undefined ? {} : { ornaments: previous.ornaments }),
    ...(previous.tremolo === undefined ? {} : { tremolo: previous.tremolo }),
    ...(previous.wavyLine === undefined ? {} : { wavyLine: previous.wavyLine }),
    ...(previous.articulations === undefined ? {} : { articulations: previous.articulations }),
    ...(previous.articulationPlacement === undefined ? {} : { articulationPlacement: previous.articulationPlacement }),
    ...(previous.stringTechniques === undefined ? {} : { stringTechniques: previous.stringTechniques }),
    ...(previous.lyrics === undefined ? {} : { lyrics: previous.lyrics }),
    ...(previous.lyricSyllables === undefined ? {} : { lyricSyllables: previous.lyricSyllables }),
    ...(previous.text === undefined ? {} : { text: previous.text }),
    ...((previous.tablature === undefined && next.tablature === undefined) ? {} : { tablaturePositions: [previous.tablature ?? { string: 1, fret: 0 }, next.tablature ?? { string: 1, fret: 0 }] }),
  };
  }
  return null;
}

function sameTuplet(left: ScoreEvent["tuplet"], right: ScoreEvent["tuplet"]): boolean {
  return left?.actual === right?.actual && left?.normal === right?.normal;
}
function chordToneMetadataDiffers(previous: ScoreEvent, next: NoteEvent): boolean {
  if (next.notehead !== undefined && previous.kind === "note" && previous.notehead !== undefined && previous.notehead !== next.notehead) return true;
  if (next.noteheadFill !== undefined && previous.kind === "note" && previous.noteheadFill !== undefined && previous.noteheadFill !== next.noteheadFill) return true;
  if (next.stringTechniques !== undefined && next.stringTechniques.length > 0) {
    const prior = "stringTechniques" in previous ? previous.stringTechniques ?? [] : [];
    if (JSON.stringify(prior) !== JSON.stringify(next.stringTechniques)) return true;
  }
  if (next.articulations !== undefined && next.articulations.length > 0) {
    const prior = "articulations" in previous ? previous.articulations ?? [] : [];
    if (JSON.stringify(prior) !== JSON.stringify(next.articulations)) return true;
  }
  if (next.articulationPlacement !== undefined && (! ("articulationPlacement" in previous) || previous.articulationPlacement !== next.articulationPlacement)) return true;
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
    warnUnsupportedChildren(metronome, ["beat-unit", "beat-unit-dot", "per-minute"], diagnostics, "UNSUPPORTED_METRONOME_ELEMENT");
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
  const beatUnitDots = metronome === undefined ? 0 : children(metronome, "beat-unit-dot").length;
  return { beatsPerMinute, beatUnit, ...(beatUnitDots === 0 ? {} : { beatUnitDots }) };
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

function instrumentConventionForName(name: string): "violin" | "viola" | "cello" | "double-bass" | "orchestral-strings" | undefined {
  const normalized = name.trim().toLowerCase();
  if (normalized.includes("orchestra") || normalized.includes("string ensemble")) return "orchestral-strings";
  if (normalized.includes("violin")) return "violin";
  if (normalized.includes("viola")) return "viola";
  if (normalized.includes("cello") || normalized.includes("violoncello")) return "cello";
  if (normalized.includes("double bass") || normalized.includes("contrabass")) return "double-bass";
  return undefined;
}

function instrumentFamilyForName(name: string): "plucked" | "strings" | "percussion" | "other" {
  const normalized = name.trim().toLowerCase();
  if (normalized.includes("bass drum") || normalized.includes("percussion") || normalized.includes("drum kit")) return "percussion";
  if (normalized.includes("guitar") || normalized.includes("banjo") || normalized.includes("mandolin") || normalized.includes("ukulele") || normalized === "bass" || normalized.includes("bass guitar") || normalized.includes("electric bass")) return "plucked";
  if (normalized.includes("violin") || normalized.includes("viola") || normalized.includes("cello") || normalized.includes("double bass") || normalized.includes("contrabass") || normalized.includes("orchestra") || normalized.includes("string ensemble")) return "strings";
  return "other";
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
