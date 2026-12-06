import type { Diagnostic } from "../diagnostics.js";
import type { NoteheadShapeName, Part, ScoreDocument, ScoreEvent, Staff, Measure, Voice } from "../document/model.js";
import { validateScore } from "../document/model.js";
import { addTimingPositions, duration, effectiveTimingDuration, timingPosition, type Clef, type KeySignature, type Meter, type Pitch, type TimingPosition, type TupletRatio } from "../music/primitives.js";
import { parseSafeXml, type MusicXmlParseOptions, type XmlNode } from "./musicxml.js";

export interface MuseScoreParseResult {
  readonly document: ScoreDocument | null;
  readonly diagnostics: readonly Diagnostic[];
}

const DEFAULT_METER: Meter = { beats: 4, beatUnit: 4 };
const DEFAULT_CLEF: Clef = { sign: "G", line: 2 };
const DEFAULT_KEY: KeySignature = { fifths: 0, mode: "major" };

export function parseMuseScore(source: string, options: MusicXmlParseOptions = {}): MuseScoreParseResult {
  const parsed = parseSafeXml(source, options);
  const diagnostics = [...parsed.diagnostics];
  const root = parsed.root;
  if (root === null) return { document: null, diagnostics };
  if (root.name !== "museScore") {
    diagnostics.push({ severity: "error", code: "UNSUPPORTED_MSCX_ROOT", message: "Only museScore XML is supported by the bounded MSCX adapter", ...location(root) });
    return { document: null, diagnostics };
  }
  const score = child(root, "Score");
  if (score === undefined) {
    diagnostics.push({ severity: "error", code: "MISSING_MSCX_SCORE", message: "MuseScore XML must contain a Score element", ...location(root) });
    return { document: null, diagnostics };
  }
  const parts = children(score, "Part");
  if (parts.length === 0) {
    diagnostics.push({ severity: "error", code: "MISSING_MSCX_PART", message: "MuseScore XML must contain at least one Part", ...location(score) });
    return { document: null, diagnostics };
  }
  const document: ScoreDocument = {
    schemaVersion: 1,
    id: "musescore-score",
    title: metaTitle(score) ?? "Untitled score",
    parts: parts.map((part, partIndex) => parsePart(part, partIndex, diagnostics)),
  };
  diagnostics.push(...validateScore(document));
  if (diagnostics.some(({ severity }) => severity === "error")) return { document: null, diagnostics };
  return { document, diagnostics };
}

function parsePart(node: XmlNode, partIndex: number, diagnostics: Diagnostic[]): Part {
  const partId = `part-${partIndex + 1}`;
  const name = childText(node, "trackName") ?? childText(child(node, "Instrument"), "longName") ?? `Part ${partIndex + 1}`;
  const staffNodes = children(node, "Staff");
  const effectiveStaffNodes = staffNodes.length === 0 ? [node] : staffNodes;
  const staves = effectiveStaffNodes.map((staffNode, staffIndex) => parseStaff(staffNode, partIndex, staffIndex, diagnostics));
  return { id: partId, name, staves };
}

function parseStaff(node: XmlNode, partIndex: number, staffIndex: number, diagnostics: Diagnostic[]): Staff {
  const measures = children(node, "Measure");
  if (measures.length === 0) diagnostics.push({ severity: "error", code: "MISSING_MSCX_MEASURE", message: `MSCX staff ${staffIndex + 1} has no measures`, ...location(node) });
  return {
    id: `part-${partIndex + 1}-staff-${staffIndex + 1}`,
    name: `Staff ${staffIndex + 1}`,
    measures: measures.map((measure, measureIndex) => parseMeasure(measure, partIndex, staffIndex, measureIndex, diagnostics)),
  };
}

function parseMeasure(node: XmlNode, partIndex: number, staffIndex: number, measureIndex: number, diagnostics: Diagnostic[]): Measure {
  const meterNode = child(node, "TimeSig");
  const meter = meterNode === undefined ? DEFAULT_METER : positiveMeter(numberText(meterNode, "sigN"), numberText(meterNode, "sigD"), meterNode, diagnostics);
  const clef = parseClef(child(node, "Clef"), diagnostics);
  const keySignature = parseKey(child(node, "KeySig"), diagnostics);
  const voiceNodes = children(node, "voice");
  const effectiveVoices = voiceNodes.length === 0 ? [node] : voiceNodes;
  return {
    id: `part-${partIndex + 1}-staff-${staffIndex + 1}-measure-${measureIndex + 1}`,
    number: numberText(node, "no") ?? measureIndex + 1,
    meter,
    clef,
    keySignature,
    voices: effectiveVoices.map((voice, voiceIndex) => parseVoice(voice, measureIndex, voiceIndex, diagnostics)),
  };
}

const HEAD_TYPES: Readonly<Record<string, NoteheadShapeName>> = {
  "0": "normal",
  "1": "x",
  "2": "diamond",
  "3": "triangle",
  "6": "square",
};

function parseHeadType(node: XmlNode, diagnostics: Diagnostic[]): NoteheadShapeName | undefined {
  const value = childText(node, "headType");
  if (value === undefined) return undefined;
  const shape = HEAD_TYPES[value];
  if (shape === undefined) {
    diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MSCX_NOTEHEAD", message: `MSCX headType ${value} is outside the bounded SMuFL shape set`, ...location(node) });
    return undefined;
  }
  return shape;
}

function parseVoice(node: XmlNode, measureIndex: number, voiceIndex: number, diagnostics: Diagnostic[]): Voice {
  const eventNodes: readonly { readonly node: XmlNode; readonly tuplet?: TupletRatio }[] = node.children.flatMap((candidate) => {
    if (candidate.name === "Chord" || candidate.name === "Rest") return [{ node: candidate }];
    if (candidate.name !== "Tuplet") return [];
    const ratio = parseTuplet(candidate, diagnostics);
    const members = candidate.children.filter((childNode) => childNode.name === "Chord" || childNode.name === "Rest");
    if (members.length === 0) diagnostics.push({ severity: "error", code: "EMPTY_MSCX_TUPLET", message: "MSCX Tuplet must contain at least one Chord or Rest", ...location(candidate) });
    return ratio === null ? [] : members.map((member) => ({ node: member, tuplet: ratio }));
  });
  let onset: TimingPosition = timingPosition(0, 1);
  const events: ScoreEvent[] = [];
  for (let eventIndex = 0; eventIndex < eventNodes.length; eventIndex += 1) {
    const entry = eventNodes[eventIndex];
    if (entry === undefined) continue;
    const eventNode = entry.node;
    const eventDuration = parseDuration(eventNode, diagnostics);
    if (eventDuration === null) continue;
    const tuplet = entry.tuplet;
    const common = { duration: eventDuration, onsetPosition: onset, ...(tuplet === undefined ? {} : { tuplet }) };
    if (eventNode.name === "Rest") {
      events.push({ kind: "rest", id: `measure-${measureIndex + 1}-voice-${voiceIndex + 1}-event-${eventIndex + 1}`, ...common });
    } else {
      const notes = children(eventNode, "Note");
      const pitches = notes.map((note) => parsePitch(childText(note, "pitch"), note, diagnostics)).filter((pitch): pitch is Pitch => pitch !== null);
      const notehead = notes[0] === undefined ? undefined : parseHeadType(notes[0], diagnostics);
      if (pitches.length === 0) diagnostics.push({ severity: "error", code: "MISSING_MSCX_PITCH", message: "MSCX Chord has no supported pitched Note", ...location(eventNode) });
      else if (pitches.length === 1) events.push({ kind: "note", id: `measure-${measureIndex + 1}-voice-${voiceIndex + 1}-event-${eventIndex + 1}`, ...common, pitch: pitches[0]!, ...(notehead === undefined ? {} : { notehead }) });
      else events.push({ kind: "chord", id: `measure-${measureIndex + 1}-voice-${voiceIndex + 1}-event-${eventIndex + 1}`, ...common, pitches, ...(notehead === undefined ? {} : { notehead }) });
    }
    const effective = effectiveTimingDuration(eventDuration, tuplet);
    onset = addTimingPositions(onset, effective);
  }
  return { id: `voice-${voiceIndex + 1}`, events };
}

function parseTuplet(node: XmlNode, diagnostics: Diagnostic[]): TupletRatio | null {
  const ratioText = childText(node, "ratio");
  const ratioParts = ratioText?.split("/").map((value) => Number(value.trim()));
  const actual = numberText(node, "actualNotes") ?? ratioParts?.[0];
  const normal = numberText(node, "normalNotes") ?? ratioParts?.[1];
  if (actual === undefined || normal === undefined || actual <= 0 || normal <= 0) {
    diagnostics.push({ severity: "error", code: "INVALID_MSCX_TUPLET", message: "MSCX Tuplet requires positive actualNotes and normalNotes values", ...location(node) });
    return null;
  }
  return { actual, normal };
}

function parseDuration(node: XmlNode, diagnostics: Diagnostic[]): ReturnType<typeof duration> | null {
  const type = childText(node, "durationType");
  const values: Record<string, [number, number]> = { longa: [4, 1], breve: [2, 1], whole: [1, 1], half: [1, 2], quarter: [1, 4], eighth: [1, 8], "16th": [1, 16], "32nd": [1, 32], "64th": [1, 64], "128th": [1, 128], "256th": [1, 256] };
  const base = type === undefined ? undefined : values[type];
  if (base === undefined) {
    diagnostics.push({ severity: "error", code: "UNSUPPORTED_MSCX_DURATION", message: `MSCX duration type ${type ?? "missing"} is outside the bounded adapter`, ...location(node) });
    return null;
  }
  const dotNode = child(node, "dots");
  const dots = dotNode === undefined ? 0 : Math.max(0, Math.min(3, Number(dotNode.text.trim()) || children(dotNode, "dot").length || 1));
  let numerator = base[0];
  let denominator = base[1];
  for (let index = 0; index < dots; index += 1) {
    numerator = numerator * 2 + base[0];
    denominator *= 2;
  }
  return duration(numerator, denominator);
}

function parsePitch(value: string | undefined, node: XmlNode, diagnostics: Diagnostic[]): Pitch | null {
  const midi = value === undefined ? NaN : Number(value);
  if (!Number.isInteger(midi) || midi < 0 || midi > 127) {
    diagnostics.push({ severity: "error", code: "INVALID_MSCX_PITCH", message: `MSCX pitch ${value ?? "missing"} is not a MIDI pitch from 0 through 127`, ...location(node) });
    return null;
  }
  const names: Array<[Pitch["step"], number]> = [["C", 0], ["C", 1], ["D", 0], ["D", 1], ["E", 0], ["F", 0], ["F", 1], ["G", 0], ["G", 1], ["A", 0], ["A", 1], ["B", 0]];
  const [step, alter] = names[midi % 12]!;
  return { step, alter, octave: Math.floor(midi / 12) - 1 };
}

function parseClef(node: XmlNode | undefined, diagnostics: Diagnostic[]): Clef {
  const value = childText(node, "concertClef") ?? childText(node, "subtype") ?? "G";
  if (value === "G" || value === "F" || value === "C" || value === "TAB" || value === "percussion") return { sign: value, ...(value === "G" ? { line: 2 } : value === "F" ? { line: 4 } : value === "C" ? { line: 3 } : {}) };
  if (node !== undefined) diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MSCX_CLEF", message: `MSCX clef ${value} falls back to treble`, ...location(node) });
  return DEFAULT_CLEF;
}

function parseKey(node: XmlNode | undefined, diagnostics: Diagnostic[]): KeySignature {
  if (node === undefined) return DEFAULT_KEY;
  const fifths = Number(childText(node, "accidental"));
  if (Number.isInteger(fifths) && fifths >= -7 && fifths <= 7) return { fifths, mode: "major" };
  diagnostics.push({ severity: "warning", code: "UNSUPPORTED_MSCX_KEY", message: "MSCX key signature is outside the bounded -7..7 accidental range; C major is used", ...location(node) });
  return DEFAULT_KEY;
}

function positiveMeter(beats: number | undefined, beatUnit: number | undefined, node: XmlNode, diagnostics: Diagnostic[]): Meter {
  if (beats !== undefined && beatUnit !== undefined && beats > 0 && beatUnit > 0) return { beats, beatUnit };
  diagnostics.push({ severity: "warning", code: "INVALID_MSCX_METER", message: "MSCX time signature is invalid; 4/4 is used", ...location(node) });
  return DEFAULT_METER;
}

function metaTitle(score: XmlNode): string | undefined {
  return children(score, "metaTag").find((node) => node.attributes.name === "workTitle")?.text.trim() || children(score, "metaTag").find((node) => node.attributes.name === "movementTitle")?.text.trim();
}

function child(node: XmlNode | undefined, name: string): XmlNode | undefined { return node?.children.find((candidate) => candidate.name === name); }
function children(node: XmlNode | undefined, name: string): XmlNode[] { return node?.children.filter((candidate) => candidate.name === name) ?? []; }
function childText(node: XmlNode | undefined, name: string): string | undefined { return child(node, name)?.text.trim() || undefined; }
function numberText(node: XmlNode, name: string): number | undefined { const value = childText(node, name); const number = value === undefined ? NaN : Number(value); return Number.isInteger(number) ? number : undefined; }
function location(node: XmlNode): { readonly line: number; readonly column: number } { const prefix = node.source.slice(0, node.offset); const line = prefix.split("\n").length; const lastBreak = prefix.lastIndexOf("\n"); return { line, column: node.offset - lastBreak }; }
