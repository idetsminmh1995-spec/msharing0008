import { addFractions, fraction, subtractFractions, type Fraction } from "../fraction.js";
import { transposePitch, type Pitch, type Transposition } from "../pitch.js";
import { writtenDurationToFraction, type DurationBase, type WrittenDuration } from "../duration.js";
import type {
  Barline,
  ChordEvent,
  ChordSymbol,
  Clef,
  Diagnostic,
  Direction,
  GraceNote,
  Instrument,
  KeySignature,
  Lyric,
  Measure,
  MeasureAttributes,
  NavigationControl,
  NoteEvent,
  Part,
  ScoreDocument,
  ScoreEvent,
  Staff,
  Tempo,
  Tie,
  TimeSignature,
  UnpitchedEvent,
  Voice,
} from "../model.js";
import { child, children, numberText, textOf, type XmlNode } from "./xml.js";
import { diagnostic, loss, type LossReport, type ReadOptions, DEFAULT_LIMITS } from "./types.js";

export interface MusicXmlParseResult {
  readonly score?: ScoreDocument;
  readonly diagnostics: readonly Diagnostic[];
  readonly losses: readonly LossReport[];
}

interface PartInfo {
  readonly id: string;
  readonly name: string;
  readonly instrumentIds: readonly string[];
  readonly primaryInstrumentId: string;
}

interface PartState {
  readonly partId: string;
  readonly info: PartInfo;
  readonly staves: number;
  divisions: number;
  time?: TimeSignature;
  key?: KeySignature;
  readonly clefs: Map<number, Clef>;
  tempo?: Tempo;
  transposition?: Transposition;
  readonly measuresByStaff: Measure[][];
}

interface LastEvent {
  readonly event: ScoreEvent;
  readonly index: number;
}

const TYPE_BASES: Readonly<Record<string, DurationBase>> = {
  whole: 1,
  half: 2,
  quarter: 4,
  eighth: 8,
  "16th": 16,
  "32nd": 32,
  "64th": 64,
  "128th": 128,
};

const BEAT_UNITS = new Set([1, 2, 4, 8, 16, 32, 64, 128]);

function sameTransposition(left: Transposition | undefined, right: Transposition | undefined): boolean {
  if (left === undefined || right === undefined) return left === right;
  return left.chromatic === right.chromatic && left.diatonic === right.diatonic;
}

function parsePitchNode(node: XmlNode | undefined): Pitch | undefined {
  if (node === undefined) return undefined;
  const step = textOf(child(node, "step"));
  if (!["A", "B", "C", "D", "E", "F", "G"].includes(step)) return undefined;
  const alter = numberText(child(node, "alter")) ?? 0;
  const octave = numberText(child(node, "octave"));
  if (octave === undefined || !Number.isInteger(octave)) return undefined;
  return { step: step as Pitch["step"], alter, octave };
}

class Reader {
  private readonly limits: Required<Omit<ReadOptions, "filename">>;
  private readonly diagnostics: Diagnostic[] = [];
  private readonly losses: LossReport[] = [];
  private readonly instruments: Instrument[] = [];
  private readonly instrumentById = new Map<string, Instrument>();
  private readonly partInfos = new Map<string, PartInfo>();
  private readonly percussionInstrumentIds = new Set<string>();
  private readonly partIds = new Set<string>();
  private measureCount = 0;
  private eventCount = 0;
  private directionCount = 0;
  private harmonyCount = 0;

  constructor(options: ReadOptions | undefined) {
    this.limits = {
      maxInputBytes: options?.maxInputBytes ?? DEFAULT_LIMITS.maxInputBytes,
      maxXmlDepth: options?.maxXmlDepth ?? DEFAULT_LIMITS.maxXmlDepth,
      maxXmlNodes: options?.maxXmlNodes ?? DEFAULT_LIMITS.maxXmlNodes,
      maxXmlTextBytes: options?.maxXmlTextBytes ?? DEFAULT_LIMITS.maxXmlTextBytes,
      maxZipEntries: options?.maxZipEntries ?? DEFAULT_LIMITS.maxZipEntries,
      maxZipUncompressedBytes: options?.maxZipUncompressedBytes ?? DEFAULT_LIMITS.maxZipUncompressedBytes,
      maxMeasures: options?.maxMeasures ?? DEFAULT_LIMITS.maxMeasures,
      maxEvents: options?.maxEvents ?? DEFAULT_LIMITS.maxEvents,
      maxMidiTracks: options?.maxMidiTracks ?? DEFAULT_LIMITS.maxMidiTracks,
      maxMidiEvents: options?.maxMidiEvents ?? DEFAULT_LIMITS.maxMidiEvents,
      maxMidiTicks: options?.maxMidiTicks ?? DEFAULT_LIMITS.maxMidiTicks,
      maxAbcLines: options?.maxAbcLines ?? DEFAULT_LIMITS.maxAbcLines,
      maxAbcLineLength: options?.maxAbcLineLength ?? DEFAULT_LIMITS.maxAbcLineLength,
    };
  }

  read(root: XmlNode): MusicXmlParseResult {
    if (root.name !== "score-partwise") {
      this.diagnostics.push(diagnostic("UNSUPPORTED_MUSICXML_ROOT", `MusicXML root ${root.name} is not supported`, root.name));
      return { diagnostics: this.diagnostics, losses: this.losses };
    }
    const partList = child(root, "part-list");
    if (partList === undefined) this.diagnostics.push(diagnostic("MISSING_PART_LIST", "MusicXML has no part-list", "part-list", "warning"));
    else this.parsePartList(partList);

    const partNodes = children(root, "part");
    if (partNodes.length === 0) {
      this.diagnostics.push(diagnostic("NO_PARTS", "MusicXML has no parts", "part"));
      return { diagnostics: this.diagnostics, losses: this.losses };
    }
    const parts: Part[] = [];
    for (const [index, partNode] of partNodes.entries()) {
      const part = this.parsePart(partNode, index);
      if (part !== undefined) parts.push(part);
    }
    const title = textOf(child(child(root, "work"), "work-title")) || textOf(child(root, "movement-title"));
    const identification = child(root, "identification");
    const composer = children(identification, "creator").find((creator) => creator.attributes.type === "composer");
    const score: ScoreDocument = {
      schemaVersion: 1,
      id: "musicxml-score",
      ...(title.length === 0 ? {} : { title }),
      ...(composer === undefined || textOf(composer).length === 0 ? {} : { composer: textOf(composer) }),
      instruments: this.instruments.map((instrument) => this.percussionInstrumentIds.has(instrument.id) ? { ...instrument, percussion: true } : instrument),
      parts,
    };
    return { score, diagnostics: this.diagnostics, losses: this.losses };
  }

  private parsePartList(node: XmlNode): void {
    for (const [index, scorePart] of children(node, "score-part").entries()) {
      const id = scorePart.attributes.id ?? `P${index + 1}`;
      if (scorePart.attributes.id === undefined) this.diagnostics.push(diagnostic("MISSING_PART_ID", "score-part has no id", `part-list[${index}]`, "warning"));
      const name = textOf(child(scorePart, "part-name")) || `Part ${id}`;
      const instrumentIds: string[] = [];
      for (const [instrumentIndex, scoreInstrument] of children(scorePart, "score-instrument").entries()) {
        const instrumentId = scoreInstrument.attributes.id ?? `${id}-I${instrumentIndex + 1}`;
        if (scoreInstrument.attributes.id === undefined) this.diagnostics.push(diagnostic("MISSING_INSTRUMENT_ID", "score-instrument has no id", `part-list[${index}]`, "warning"));
        const instrumentName = textOf(child(scoreInstrument, "instrument-name")) || instrumentId;
        const instrument: Instrument = { id: instrumentId, name: instrumentName };
        if (!this.instrumentById.has(instrumentId)) {
          this.instrumentById.set(instrumentId, instrument);
          this.instruments.push(instrument);
        }
        instrumentIds.push(instrumentId);
      }
      if (instrumentIds.length === 0) {
        const instrumentId = `inst-${id}`;
        if (!this.instrumentById.has(instrumentId)) {
          const instrument: Instrument = { id: instrumentId, name };
          this.instrumentById.set(instrumentId, instrument);
          this.instruments.push(instrument);
        }
        instrumentIds.push(instrumentId);
      }
      if (this.partInfos.has(id)) {
        this.diagnostics.push(diagnostic("DUPLICATE_PART_ID", `score-part id ${id} is duplicated`, `part-list[${index}]`));
        continue;
      }
      this.partInfos.set(id, { id, name, instrumentIds, primaryInstrumentId: instrumentIds[0]! });
    }
    if (children(node, "part-group").length > 0) this.losses.push(loss("PART_GROUP_NOT_SUPPORTED", "MusicXML part groups are not represented"));
  }

  private ensurePartInfo(rawId: string, index: number): PartInfo {
    const existing = this.partInfos.get(rawId);
    if (existing !== undefined) return existing;
    const instrumentId = `inst-${rawId}`;
    if (!this.instrumentById.has(instrumentId)) {
      const instrument: Instrument = { id: instrumentId, name: `Part ${index + 1}` };
      this.instrumentById.set(instrumentId, instrument);
      this.instruments.push(instrument);
    }
    const info: PartInfo = { id: rawId, name: `Part ${index + 1}`, instrumentIds: [instrumentId], primaryInstrumentId: instrumentId };
    this.partInfos.set(rawId, info);
    return info;
  }

  private findStaves(partNode: XmlNode): number {
    let staves = 1;
    for (const attributes of children(partNode, "measure").flatMap((measure) => children(measure, "attributes"))) {
      const value = numberText(child(attributes, "staves"));
      if (value !== undefined && Number.isInteger(value) && value > 0) staves = Math.max(staves, value);
    }
    return staves;
  }

  private findTransposition(partNode: XmlNode): Transposition | undefined {
    let found: Transposition | undefined;
    for (const attributes of children(partNode, "measure").flatMap((measure) => children(measure, "attributes"))) {
      const transpose = child(attributes, "transpose");
      if (transpose === undefined) continue;
      const chromatic = numberText(child(transpose, "chromatic")) ?? 0;
      const diatonic = numberText(child(transpose, "diatonic"));
      const octaveChange = numberText(child(transpose, "octave-change")) ?? 0;
      const candidate: Transposition = {
        chromatic: chromatic + octaveChange * 12,
        ...(diatonic === undefined ? {} : { diatonic: diatonic + octaveChange * 7 }),
      };
      if (found === undefined) found = candidate;
      else if (!sameTransposition(found, candidate)) this.losses.push(loss("TRANSPOSE_CHANGE_NOT_SUPPORTED", "A mid-part transpose change is not represented; the first transposition is used"));
    }
    return found;
  }

  private parsePart(partNode: XmlNode, index: number): Part | undefined {
    const rawId = partNode.attributes.id ?? `P${index + 1}`;
    let partId = rawId;
    if (this.partIds.has(partId)) {
      this.diagnostics.push(diagnostic("DUPLICATE_PART_ID", `Part id ${partId} is duplicated; a suffix was added`, `part[${index}]`, "warning"));
      partId = `${rawId}-${index + 1}`;
    }
    this.partIds.add(partId);
    const info = this.ensurePartInfo(rawId, index);
    const staves = this.findStaves(partNode);
    const transposition = this.findTransposition(partNode);
    const state: PartState = {
      partId,
      info,
      staves,
      divisions: 1,
      clefs: new Map(),
      measuresByStaff: Array.from({ length: staves }, () => []),
      ...(transposition === undefined ? {} : { transposition }),
    };
    const measureNodes = children(partNode, "measure");
    for (const [measureIndex, measureNode] of measureNodes.entries()) {
      if (this.measureCount >= this.limits.maxMeasures) {
        this.diagnostics.push(diagnostic("READER_LIMIT_EXCEEDED", `More than ${this.limits.maxMeasures} measures`));
        break;
      }
      this.measureCount += 1;
      this.parseMeasure(measureNode, measureIndex, state);
    }
    const staffObjects: Staff[] = state.measuresByStaff.map((measures, staffIndex) => ({
      id: `${partId}-staff-${staffIndex + 1}`,
      number: staffIndex + 1,
      lines: 5,
      measures,
    }));
    if (state.transposition !== undefined) {
      const instrument = this.instrumentById.get(info.primaryInstrumentId);
      if (instrument !== undefined) {
        const updated: Instrument = { ...instrument, transposition: state.transposition };
        this.instrumentById.set(updated.id, updated);
        const index = this.instruments.findIndex((candidate) => candidate.id === updated.id);
        if (index >= 0) this.instruments[index] = updated;
      }
    }
    return { id: partId, name: info.name, instrumentId: info.primaryInstrumentId, staves: staffObjects };
  }

  private parseMeasure(node: XmlNode, measureIndex: number, state: PartState): void {
    const number = node.attributes.number ?? String(measureIndex + 1);
    const implicit = node.attributes.implicit === "yes";
    const eventsByStaff = new Map<number, Map<number, ScoreEvent[]>>();
    for (let staff = 1; staff <= state.staves; staff += 1) eventsByStaff.set(staff, new Map());
    const directionsByStaff = new Map<number, Direction[]>();
    const barlines: Barline[] = [];
    const chordSymbols: ChordSymbol[] = [];
    const navigation: NavigationControl[] = [];
    const lastEvent = new Map<string, LastEvent>();
    let cursor = fraction(0, 1);
    let eventIndex = 0;
    let sawEvents = false;

    for (const measureChild of node.children) {
      switch (measureChild.name) {
        case "attributes":
          this.parseAttributes(measureChild, state, sawEvents, measureIndex);
          break;
        case "note": {
          const result = this.parseNote(measureChild, state, measureIndex, eventIndex, eventsByStaff, lastEvent, cursor);
          if (result !== undefined) {
            cursor = result.cursor;
            eventIndex += 1;
            sawEvents = true;
          }
          break;
        }
        case "backup": {
          const duration = this.durationOf(measureChild, state, measureIndex);
          if (duration !== undefined) {
            const next = subtractFractions(cursor, duration);
            if (next.numerator < 0) {
              this.diagnostics.push(diagnostic("INVALID_BACKUP", "backup moves before the measure start", `part[${state.partId}]/measure[${measureIndex}]/backup`));
              cursor = fraction(0, 1);
            } else cursor = next;
          }
          break;
        }
        case "forward": {
          const duration = this.durationOf(measureChild, state, measureIndex);
          if (duration !== undefined) cursor = addFractions(cursor, duration);
          break;
        }
        case "direction":
          this.parseDirection(measureChild, state, measureIndex, cursor, directionsByStaff, navigation);
          break;
        case "harmony":
          this.parseHarmony(measureChild, state, measureIndex, cursor, chordSymbols);
          break;
        case "barline":
          this.parseBarline(measureChild, state, measureIndex, barlines);
          break;
        case "sound":
          this.parseSound(measureChild, state, measureIndex, cursor, directionsByStaff, navigation, true);
          break;
        case "print":
        case "layout":
        case "measure-style":
        case "figured-bass":
        case "link":
        case "bookmark":
          this.losses.push(loss("UNSUPPORTED_ELEMENT", `MusicXML element ${measureChild.name} is not represented`, `part[${state.partId}]/measure[${measureIndex}]/${measureChild.name}`));
          break;
        default:
          this.losses.push(loss("UNSUPPORTED_ELEMENT", `MusicXML element ${measureChild.name} is not represented`, `part[${state.partId}]/measure[${measureIndex}]/${measureChild.name}`));
          break;
      }
    }

    for (let staff = 1; staff <= state.staves; staff += 1) {
      const clef = state.clefs.get(staff);
      const attributes: MeasureAttributes = {
        ...(state.time === undefined ? {} : { time: state.time }),
        ...(state.key === undefined ? {} : { key: state.key }),
        ...(clef === undefined ? {} : { clef }),
        ...(state.tempo === undefined ? {} : { tempo: state.tempo }),
      };
      const voiceMap = eventsByStaff.get(staff) ?? new Map<number, ScoreEvent[]>();
      const voices: Voice[] = [...voiceMap.entries()]
        .sort(([left], [right]) => left - right)
        .map(([voiceNumber, events]) => ({
          id: `${state.partId}-m${measureIndex}-s${staff}-v${voiceNumber}`,
          number: voiceNumber,
          events,
        }));
      const measure: Measure = {
        id: `${state.partId}-m${measureIndex}-s${staff}`,
        number,
        ...(implicit ? { implicit: true } : {}),
        attributes,
        voices,
        ...(barlines.length === 0 ? {} : { barlines: barlines.map((barline) => ({ ...barline })) }),
        ...(directionsByStaff.get(staff) === undefined ? {} : { directions: directionsByStaff.get(staff)! }),
        ...(staff === 1 && chordSymbols.length > 0 ? { chordSymbols } : {}),
        ...(staff === 1 && navigation.length > 0 ? { navigation } : {}),
      };
      state.measuresByStaff[staff - 1]!.push(measure);
    }
  }

  private parseAttributes(node: XmlNode, state: PartState, sawEvents: boolean, measureIndex: number): void {
    if (sawEvents) this.losses.push(loss("MID_MEASURE_ATTRIBUTES", "Attributes after notes are applied to the whole measure", `part[${state.partId}]/measure[${measureIndex}]/attributes`));
    for (const attribute of node.children) {
      switch (attribute.name) {
        case "divisions": {
          const value = numberText(attribute);
          if (value !== undefined && Number.isInteger(value) && value > 0) state.divisions = value;
          else this.diagnostics.push(diagnostic("INVALID_DIVISIONS", "divisions must be a positive integer", `part[${state.partId}]/measure[${measureIndex}]/divisions`));
          break;
        }
        case "key": {
          const fifths = numberText(child(attribute, "fifths"));
          const modeText = textOf(child(attribute, "mode"));
          if (fifths !== undefined && Number.isInteger(fifths)) {
            state.key = { fifths, ...(modeText === "major" || modeText === "minor" ? { mode: modeText } : {}) };
          } else this.diagnostics.push(diagnostic("INVALID_KEY_SIGNATURE", "key needs an integer fifths value", `part[${state.partId}]/measure[${measureIndex}]/key`));
          break;
        }
        case "time": {
          if (child(attribute, "senza-misura") !== undefined) {
            this.losses.push(loss("SENZA_MISURA_NOT_SUPPORTED", "senza-misura is not represented", `part[${state.partId}]/measure[${measureIndex}]/time`));
            break;
          }
          const beats = numberText(child(attribute, "beats"));
          const beatUnit = numberText(child(attribute, "beat-type"));
          const symbolText = attribute.attributes.symbol;
          if (beats !== undefined && beatUnit !== undefined && Number.isInteger(beats) && Number.isInteger(beatUnit) && beats > 0 && BEAT_UNITS.has(beatUnit)) {
            state.time = { beats, beatUnit, ...(symbolText === "common" || symbolText === "cut" ? { symbol: symbolText } : {}) };
          } else this.diagnostics.push(diagnostic("INVALID_TIME_SIGNATURE", "time needs positive beats and a supported beat-type", `part[${state.partId}]/measure[${measureIndex}]/time`));
          break;
        }
        case "clef": {
          const staffValue = Number(attribute.attributes.number ?? "1");
          const staff = Number.isInteger(staffValue) && staffValue > 0 ? staffValue : 1;
          const sign = textOf(child(attribute, "sign"));
          if (!["G", "F", "C", "percussion", "TAB", "none"].includes(sign)) {
            this.diagnostics.push(diagnostic("INVALID_CLEF", `Clef sign ${sign} is not supported`, `part[${state.partId}]/measure[${measureIndex}]/clef`));
            break;
          }
          const line = numberText(child(attribute, "line"));
          const octaveChange = numberText(child(attribute, "clef-octave-change"));
          state.clefs.set(staff, {
            sign: sign as Clef["sign"],
            ...(line === undefined ? {} : { line }),
            ...(octaveChange === undefined ? {} : { octaveChange }),
          });
          break;
        }
        case "staves": {
          const value = numberText(attribute);
          if (value !== undefined && Number.isInteger(value) && value > state.staves) this.losses.push(loss("STAVES_CHANGE_NOT_SUPPORTED", "A later staves increase is not represented"));
          break;
        }
        case "transpose": {
          const chromatic = numberText(child(attribute, "chromatic")) ?? 0;
          const diatonic = numberText(child(attribute, "diatonic"));
          const octaveChange = numberText(child(attribute, "octave-change")) ?? 0;
          const candidate: Transposition = {
            chromatic: chromatic + octaveChange * 12,
            ...(diatonic === undefined ? {} : { diatonic: diatonic + octaveChange * 7 }),
          };
          if (state.transposition === undefined) state.transposition = candidate;
          else if (!sameTransposition(state.transposition, candidate)) this.losses.push(loss("TRANSPOSE_CHANGE_NOT_SUPPORTED", "A mid-part transpose change is not represented"));
          break;
        }
        case "tempo": {
          const beatsPerMinute = numberText(child(attribute, "per-minute"));
          const beatUnit = numberText(child(attribute, "beat-unit"));
          if (beatsPerMinute !== undefined && beatUnit !== undefined && BEAT_UNITS.has(beatUnit)) {
            state.tempo = { beatsPerMinute, beatUnit, ...(children(attribute, "beat-unit-dot").length > 0 ? { dots: children(attribute, "beat-unit-dot").length } : {}) };
          } else this.losses.push(loss("UNSUPPORTED_TEMPO", "An unreadable tempo is not represented"));
          break;
        }
        case "measure-style":
        case "staff-details":
        case "directive":
        case "part-symbol":
        case "instruments":
          this.losses.push(loss("UNSUPPORTED_ELEMENT", `MusicXML attribute ${attribute.name} is not represented`, `part[${state.partId}]/measure[${measureIndex}]/${attribute.name}`));
          break;
        default:
          this.losses.push(loss("UNSUPPORTED_ELEMENT", `MusicXML attribute ${attribute.name} is not represented`, `part[${state.partId}]/measure[${measureIndex}]/${attribute.name}`));
          break;
      }
    }
  }

  private durationOf(node: XmlNode, state: PartState, measureIndex: number): Fraction | undefined {
    const durationNode = child(node, "duration");
    if (durationNode === undefined) return undefined;
    const value = numberText(durationNode);
    if (value === undefined || !Number.isInteger(value) || value < 0 || state.divisions <= 0) {
      this.diagnostics.push(diagnostic("INVALID_DURATION", "duration must be a non-negative integer with positive divisions", `part[${state.partId}]/measure[${measureIndex}]/${node.name}`));
      return undefined;
    }
    return fraction(value, state.divisions * 4);
  }

  private parseNote(
    node: XmlNode,
    state: PartState,
    measureIndex: number,
    eventIndex: number,
    eventsByStaff: Map<number, Map<number, ScoreEvent[]>>,
    lastEvent: Map<string, LastEvent>,
    cursor: Fraction,
  ): { readonly cursor: Fraction } | undefined {
    if (this.eventCount >= this.limits.maxEvents) {
      this.diagnostics.push(diagnostic("READER_LIMIT_EXCEEDED", `More than ${this.limits.maxEvents} events`));
      return undefined;
    }
    const staff = Math.min(state.staves, Math.max(1, numberText(child(node, "staff")) ?? 1));
    const voice = Math.max(1, Math.round(numberText(child(node, "voice")) ?? 1));
    const key = `${staff}:${voice}`;
    const isChord = child(node, "chord") !== undefined;
    const isGrace = child(node, "grace") !== undefined;
    const isRest = child(node, "rest") !== undefined;
    const isUnpitched = child(node, "unpitched") !== undefined;
    const typeText = textOf(child(node, "type"));
    const base = TYPE_BASES[typeText];
    const dots = children(node, "dot").length;
    const timeModification = child(node, "time-modification");
    const actual = numberText(child(timeModification, "actual-notes"));
    const normal = numberText(child(timeModification, "normal-notes"));
    const tuplet = actual !== undefined && normal !== undefined && Number.isInteger(actual) && Number.isInteger(normal) && actual > 0 && normal > 0
      ? { actual, normal }
      : undefined;
    const duration = this.durationOf(node, state, measureIndex);
    let writtenDuration: WrittenDuration | undefined = base === undefined
      ? undefined
      : { base, ...(dots > 0 ? { dots } : {}), ...(tuplet === undefined ? {} : { tuplet }) };
    if (writtenDuration === undefined && duration !== undefined) writtenDuration = this.inferWrittenDuration(duration);
    if (writtenDuration === undefined) {
      this.diagnostics.push(diagnostic("MISSING_NOTE_TYPE", "Note has no readable type or inferable written duration", `part[${state.partId}]/measure[${measureIndex}]/note`));
      return undefined;
    }
    const effectiveDuration = duration ?? writtenDurationToFraction(writtenDuration);
    if (duration === undefined && !isGrace) this.losses.push(loss("MISSING_DURATION", "A note without duration uses its written duration", `part[${state.partId}]/measure[${measureIndex}]/note`));
    if (duration !== undefined) {
      const expected = writtenDurationToFraction(writtenDuration);
      if (expected.numerator !== effectiveDuration.numerator || expected.denominator !== effectiveDuration.denominator) {
        this.diagnostics.push(diagnostic("NOTE_DURATION_MISMATCH", "The note duration does not match its written duration", `part[${state.partId}]/measure[${measureIndex}]/note`));
      }
    }
    const ties = this.parseTies(node);
    const articulations = this.parseArticulations(node);
    const ornaments = this.parseOrnaments(node);
    const lyrics = this.parseLyrics(node);
    const stemText = textOf(child(node, "stem"));
    const stem = stemText === "up" || stemText === "down" || stemText === "auto" ? stemText : undefined;
    const notehead = textOf(child(node, "notehead")) || undefined;
    const beams = children(node, "beam").map((beam) => `${beam.attributes.number ?? "1"}:${textOf(beam)}`).join(" ");
    const grace: GraceNote | undefined = isGrace ? { slash: child(node, "grace")?.attributes.slash === "yes" } : undefined;
    const position = isChord ? (lastEvent.get(key)?.event.position ?? cursor) : cursor;
    const eventId = `${state.partId}-m${measureIndex}-s${staff}-v${voice}-e${eventIndex}`;

    if (isChord) {
      const previous = lastEvent.get(key);
      if (previous === undefined) {
        this.diagnostics.push(diagnostic("CHORD_WITHOUT_NOTE", "A chord note has no preceding note", `part[${state.partId}]/measure[${measureIndex}]/note`));
        return undefined;
      }
      const tonePitch = parsePitchNode(child(node, "pitch"));
      if (tonePitch === undefined) {
        this.diagnostics.push(diagnostic("INVALID_PITCH", "A chord tone has no valid pitch", `part[${state.partId}]/measure[${measureIndex}]/note`));
        return undefined;
      }
      const soundingPitch = state.transposition === undefined ? tonePitch : transposePitch(tonePitch, state.transposition);
      const tone = {
        id: `${previous.event.id}-${previous.event.kind === "chord" ? previous.event.tones.length + 1 : 2}`,
        pitch: tonePitch,
        soundingPitch,
        ...(ties === undefined ? {} : { tie: ties }),
      };
      if (previous.event.kind === "note") {
        const first = previous.event;
        const chord: ChordEvent = {
          kind: "chord",
          id: first.id,
          position: first.position,
          duration: first.duration,
          writtenDuration: first.writtenDuration,
          tones: [
            { id: `${first.id}-1`, pitch: first.pitch, ...(first.soundingPitch === undefined ? {} : { soundingPitch: first.soundingPitch }), ...(first.tie === undefined ? {} : { tie: first.tie }) },
            tone,
          ],
          ...(first.articulations === undefined ? {} : { articulations: first.articulations }),
          ...(first.ornaments === undefined ? {} : { ornaments: first.ornaments }),
          ...(first.dynamics === undefined ? {} : { dynamics: first.dynamics }),
          ...(first.lyrics === undefined ? {} : { lyrics: first.lyrics }),
          ...(first.stem === undefined ? {} : { stem: first.stem }),
          ...(first.beam === undefined ? {} : { beam: first.beam }),
        };
        const list = eventsByStaff.get(staff)?.get(voice);
        if (list !== undefined && list[previous.index] !== undefined) list[previous.index] = chord;
        lastEvent.set(key, { event: chord, index: previous.index });
      } else if (previous.event.kind === "chord") {
        const chord: ChordEvent = { ...previous.event, tones: [...previous.event.tones, tone] };
        const list = eventsByStaff.get(staff)?.get(voice);
        if (list !== undefined && list[previous.index] !== undefined) list[previous.index] = chord;
        lastEvent.set(key, { event: chord, index: previous.index });
      } else {
        this.diagnostics.push(diagnostic("CHORD_WITHOUT_NOTE", "A chord note follows a non-pitched event", `part[${state.partId}]/measure[${measureIndex}]/note`));
      }
      return { cursor };
    }

    let event: ScoreEvent | undefined;
    if (isRest) {
      event = { kind: "rest", id: eventId, position, duration: effectiveDuration, writtenDuration };
    } else if (isUnpitched) {
      const instrumentId = child(node, "instrument")?.attributes.id ?? state.info.primaryInstrumentId;
      if (!this.instrumentById.has(instrumentId)) {
        const instrument: Instrument = { id: instrumentId, name: instrumentId, percussion: true };
        this.instrumentById.set(instrumentId, instrument);
        this.instruments.push(instrument);
        this.diagnostics.push(diagnostic("UNKNOWN_INSTRUMENT", `Unpitched note references unknown instrument ${instrumentId}`, `part[${state.partId}]/measure[${measureIndex}]/note`, "warning"));
      }
      this.percussionInstrumentIds.add(instrumentId);
      const unpitched: UnpitchedEvent = {
        kind: "unpitched",
        id: eventId,
        position,
        duration: effectiveDuration,
        writtenDuration,
        instrumentId,
        ...(ties === undefined ? {} : { tie: ties }),
        ...(articulations === undefined ? {} : { articulations }),
        ...(ornaments === undefined ? {} : { ornaments }),
        ...(lyrics === undefined ? {} : { lyrics }),
        ...(stem === undefined ? {} : { stem }),
        ...(notehead === undefined ? {} : { notehead }),
      };
      event = unpitched;
    } else {
      const writtenPitch = parsePitchNode(child(node, "pitch"));
      if (writtenPitch === undefined) {
        this.diagnostics.push(diagnostic("INVALID_PITCH", "A pitched note has no valid pitch", `part[${state.partId}]/measure[${measureIndex}]/note`));
        return undefined;
      }
      const soundingPitch = state.transposition === undefined ? writtenPitch : transposePitch(writtenPitch, state.transposition);
      const note: NoteEvent = {
        kind: "note",
        id: eventId,
        position,
        duration: effectiveDuration,
        writtenDuration,
        pitch: writtenPitch,
        soundingPitch,
        ...(ties === undefined ? {} : { tie: ties }),
        ...(grace === undefined ? {} : { grace }),
        ...(articulations === undefined ? {} : { articulations }),
        ...(ornaments === undefined ? {} : { ornaments }),
        ...(lyrics === undefined ? {} : { lyrics }),
        ...(stem === undefined ? {} : { stem }),
        ...(notehead === undefined ? {} : { notehead }),
        ...(beams.length === 0 ? {} : { beam: beams }),
      };
      event = note;
    }
    const list = eventsByStaff.get(staff)?.get(voice) ?? [];
    eventsByStaff.get(staff)?.set(voice, list);
    list.push(event);
    lastEvent.set(key, { event, index: list.length - 1 });
    this.eventCount += 1;
    if (isGrace) return { cursor };
    return { cursor: addFractions(cursor, effectiveDuration) };
  }

  private inferWrittenDuration(duration: Fraction): WrittenDuration | undefined {
    for (const base of [1, 2, 4, 8, 16, 32, 64, 128] as const) {
      for (let dots = 0; dots <= 3; dots += 1) {
        const candidate: WrittenDuration = { base, ...(dots === 0 ? {} : { dots }) };
        const value = writtenDurationToFraction(candidate);
        if (value.numerator === duration.numerator && value.denominator === duration.denominator) return candidate;
      }
    }
    return undefined;
  }

  private parseTies(node: XmlNode): Tie | undefined {
    let start = false;
    let stop = false;
    for (const tie of children(node, "tie")) {
      if (tie.attributes.type === "start") start = true;
      if (tie.attributes.type === "stop") stop = true;
    }
    for (const tied of children(child(node, "notations"), "tied")) {
      if (tied.attributes.type === "start") start = true;
      if (tied.attributes.type === "stop") stop = true;
    }
    return start || stop ? { ...(start ? { start: true } : {}), ...(stop ? { stop: true } : {}) } : undefined;
  }

  private parseArticulations(node: XmlNode): readonly string[] | undefined {
    const container = child(child(node, "notations"), "articulations");
    if (container === undefined) return undefined;
    const names = container.children.map((childNode) => childNode.name);
    return names.length === 0 ? undefined : names;
  }

  private parseOrnaments(node: XmlNode): readonly string[] | undefined {
    const container = child(child(node, "notations"), "ornaments");
    if (container === undefined) return undefined;
    const names = container.children.map((childNode) => childNode.name);
    return names.length === 0 ? undefined : names;
  }

  private parseLyrics(node: XmlNode): readonly Lyric[] | undefined {
    const lyrics: Lyric[] = [];
    for (const lyric of children(node, "lyric")) {
      const text = textOf(child(lyric, "text"));
      if (text.length === 0) continue;
      const verse = lyric.attributes.number ?? textOf(child(lyric, "verse")) ?? "1";
      const syllabicText = textOf(child(lyric, "syllabic"));
      const syllabic = syllabicText === "single" || syllabicText === "begin" || syllabicText === "middle" || syllabicText === "end" ? syllabicText : undefined;
      lyrics.push({ verse, text, ...(syllabic === undefined ? {} : { syllabic }), ...(child(lyric, "extend") === undefined ? {} : { extend: true }) });
    }
    return lyrics.length === 0 ? undefined : lyrics;
  }

  private parseDirection(
    node: XmlNode,
    state: PartState,
    measureIndex: number,
    cursor: Fraction,
    directionsByStaff: Map<number, Direction[]>,
    navigation: NavigationControl[],
  ): void {
    const offset = numberText(child(node, "offset"));
    const position = offset === undefined || state.divisions <= 0
      ? cursor
      : addFractions(cursor, fraction(Math.round(offset), state.divisions * 4));
    const staff = Math.max(1, Math.round(numberText(child(node, "staff")) ?? 1));
    const placement = node.attributes.placement === "above" || node.attributes.placement === "below" ? node.attributes.placement : undefined;
    const sound = child(node, "sound");
    const soundSegno = sound?.attributes.segno;
    const soundCoda = sound?.attributes.coda;
    let recognized = false;
    for (const directionType of children(node, "direction-type")) {
      for (const mark of directionType.children) {
        let direction: Direction | undefined;
        switch (mark.name) {
          case "dynamics": {
            const value = mark.children[0]?.name;
            if (value !== undefined) direction = this.direction(state, measureIndex, position, "dynamic", value, placement);
            break;
          }
          case "words":
            direction = this.direction(state, measureIndex, position, "text", textOf(mark), placement);
            break;
          case "metronome": {
            const beatUnit = TYPE_BASES[textOf(child(mark, "beat-unit"))];
            const perMinute = textOf(child(mark, "per-minute"));
            if (beatUnit !== undefined && perMinute.length > 0) {
              direction = {
                ...this.direction(state, measureIndex, position, "tempo", perMinute, placement),
                beatUnit,
                ...(children(mark, "beat-unit-dot").length > 0 ? { beatUnitDots: children(mark, "beat-unit-dot").length } : {}),
              };
            }
            break;
          }
          case "segno":
            direction = { ...this.direction(state, measureIndex, position, "navigation", "segno", placement), ...(soundSegno === undefined ? {} : { targetId: soundSegno }) };
            break;
          case "coda":
            direction = { ...this.direction(state, measureIndex, position, "navigation", "coda", placement), ...(soundCoda === undefined ? {} : { targetId: soundCoda }) };
            break;
          case "pedal": {
            const pedalType = (mark.attributes.type ?? "start") as NonNullable<Direction["pedalType"]>;
            direction = {
              ...this.direction(state, measureIndex, position, "pedal", pedalType, placement),
              pedalType,
            };
            break;
          }
          case "octave-shift": {
            const size = Number(mark.attributes.size ?? "8");
            if (size === 8 || size === 15 || size === 22) {
              const octaveSize = size as 8 | 15 | 22;
              direction = {
                ...this.direction(state, measureIndex, position, "ottava", String(size), placement),
                octaveShift: { size: octaveSize, direction: mark.attributes.type === "down" ? "down" : "up" },
              };
            }
            break;
          }
          case "wedge":
            direction = {
              ...this.direction(state, measureIndex, position, "wedge", mark.attributes.type ?? "crescendo", placement),
              wedge: { type: (mark.attributes.type ?? "crescendo") as "crescendo" | "diminuendo" | "stop" },
            };
            break;
          case "rehearsal":
            direction = this.direction(state, measureIndex, position, "rehearsal", textOf(mark), placement);
            break;
          case "dashes":
          case "bracket":
            this.losses.push(loss("UNSUPPORTED_DIRECTION", `Direction mark ${mark.name} is not represented`));
            break;
          default:
            this.losses.push(loss("UNSUPPORTED_DIRECTION", `Direction mark ${mark.name} is not represented`));
            break;
        }
        if (direction !== undefined) {
          const list = directionsByStaff.get(staff) ?? [];
          directionsByStaff.set(staff, list);
          list.push(direction);
          recognized = true;
        }
      }
    }
    if (sound !== undefined) {
      this.parseSound(sound, state, measureIndex, position, directionsByStaff, navigation, false);
      recognized = true;
    }
    if (!recognized) this.losses.push(loss("UNSUPPORTED_DIRECTION", "A direction has no represented mark", `part[${state.partId}]/measure[${measureIndex}]/direction`));
  }

  private direction(state: PartState, measureIndex: number, position: Fraction, kind: Direction["kind"], value: string, placement: Direction["placement"] | undefined): Direction {
    this.directionCount += 1;
    return {
      id: `${state.partId}-m${measureIndex}-d${this.directionCount}`,
      position,
      kind,
      value,
      ...(placement === undefined ? {} : { placement }),
    };
  }

  private parseSound(
    node: XmlNode,
    state: PartState,
    measureIndex: number,
    position: Fraction,
    directionsByStaff: Map<number, Direction[]>,
    navigation: NavigationControl[],
    includeVisualMarks: boolean,
  ): void {
    const tempo = node.attributes.tempo;
    if (tempo !== undefined && Number.isFinite(Number(tempo)) && Number(tempo) > 0) {
      const list = directionsByStaff.get(1) ?? [];
      directionsByStaff.set(1, list);
      list.push(this.direction(state, measureIndex, position, "tempo", tempo, undefined));
    }
    if (node.attributes.dacapo !== undefined) navigation.push({ kind: "da-capo" });
    if (node.attributes.dalsegno !== undefined) navigation.push({ kind: "dal-segno", targetId: node.attributes.dalsegno });
    if (node.attributes.tocoda !== undefined) navigation.push({ kind: "to-coda", targetId: node.attributes.tocoda });
    if (node.attributes.fine !== undefined) navigation.push({ kind: "fine" });
    if (includeVisualMarks && node.attributes.segno !== undefined) {
      const list = directionsByStaff.get(1) ?? [];
      directionsByStaff.set(1, list);
      list.push({ ...this.direction(state, measureIndex, position, "navigation", "segno", undefined), targetId: node.attributes.segno });
    }
    if (includeVisualMarks && node.attributes.coda !== undefined) {
      const list = directionsByStaff.get(1) ?? [];
      directionsByStaff.set(1, list);
      list.push({ ...this.direction(state, measureIndex, position, "navigation", "coda", undefined), targetId: node.attributes.coda });
    }
  }

  private parseHarmony(node: XmlNode, state: PartState, measureIndex: number, position: Fraction, chordSymbols: ChordSymbol[]): void {
    const rootStep = textOf(child(child(node, "root"), "root-step"));
    const rootAlter = numberText(child(child(node, "root"), "root-alter")) ?? 0;
    const kind = textOf(child(node, "kind"));
    const accidental = rootAlter > 0 ? "#".repeat(rootAlter) : rootAlter < 0 ? "b".repeat(-rootAlter) : "";
    const value = `${rootStep}${accidental}${kind}`.trim();
    if (value.length === 0) {
      this.losses.push(loss("UNSUPPORTED_HARMONY", "A harmony without a root or kind is not represented", `part[${state.partId}]/measure[${measureIndex}]/harmony`));
      return;
    }
    this.harmonyCount += 1;
    const degrees = children(node, "degree").map((degree) => `${textOf(child(degree, "degree-value"))}${textOf(child(degree, "degree-type"))}`);
    chordSymbols.push({
      id: `${state.partId}-m${measureIndex}-h${this.harmonyCount}`,
      position,
      value,
      ...(kind.length === 0 ? {} : { kind }),
      ...(degrees.length === 0 ? {} : { degrees }),
    });
  }

  private parseBarline(node: XmlNode, state: PartState, measureIndex: number, barlines: Barline[]): void {
    const location = node.attributes.location;
    if (location !== "left" && location !== "right" && location !== "middle") {
      this.diagnostics.push(diagnostic("INVALID_BARLINE", "barline location must be left, right or middle", `part[${state.partId}]/measure[${measureIndex}]/barline`));
      return;
    }
    const style = textOf(child(node, "bar-style")) || undefined;
    const repeatNode = child(node, "repeat");
    const repeat = repeatNode === undefined
      ? undefined
      : {
        direction: repeatNode.attributes.direction === "backward" ? "backward" as const : "forward" as const,
        ...(repeatNode.attributes.times === undefined ? {} : { times: Number(repeatNode.attributes.times) }),
      };
    const endingNode = child(node, "ending");
    const ending = endingNode === undefined
      ? undefined
      : {
        number: endingNode.attributes.number ?? "1",
        type: endingNode.attributes.type === "stop" ? "stop" as const : endingNode.attributes.type === "discontinue" ? "discontinue" as const : "start" as const,
      };
    barlines.push({
      location,
      ...(style === undefined ? {} : { style }),
      ...(repeat === undefined ? {} : { repeat }),
      ...(ending === undefined ? {} : { ending }),
    });
  }
}

export function parseMusicXmlRoot(root: XmlNode, options?: ReadOptions): MusicXmlParseResult {
  return new Reader(options).read(root);
}
