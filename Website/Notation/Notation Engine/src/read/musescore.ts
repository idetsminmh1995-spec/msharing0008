import type { Diagnostic, ScoreDocument } from "../model.js";
import { child, children, numberText, parseXml, textOf, type XmlNode } from "./xml.js";
import { diagnostic, loss, READER_VERSION, resolveOptions, type LossReport, type ReadOptions, type ReadResult } from "./types.js";
import { buildReaderScore, type ReaderEvent, type ReaderMeasure } from "./reader-score.js";
import { makeClef, makeKey, makePitch, makeTempo, makeTime, makeWrittenDuration } from "../build.js";
import type { DurationBase } from "../duration.js";
import { readZip } from "./zip.js";

export interface MuseScoreParseResult {
  readonly score?: ScoreDocument;
  readonly diagnostics: readonly Diagnostic[];
  readonly losses: readonly LossReport[];
}

const DURATION_TYPES: Readonly<Record<string, DurationBase>> = {
  whole: 1,
  half: 2,
  quarter: 4,
  eighth: 8,
  "16th": 16,
  "32nd": 32,
  "64th": 64,
  "128th": 128,
  measure: 1,
};

const CLEFS: Readonly<Record<string, ReturnType<typeof makeClef>>> = {
  G: makeClef("G", 2),
  F: makeClef("F", 4),
  C: makeClef("C", 3),
  PERC: makeClef("percussion"),
  TAB: makeClef("TAB"),
};

function pitchFromMidi(midi: number): ReturnType<typeof makePitch> | undefined {
  if (!Number.isInteger(midi) || midi < 0 || midi > 127) return undefined;
  const steps = ["C", "C", "D", "D", "E", "F", "F", "G", "G", "A", "A", "B"] as const;
  const alters = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0] as const;
  const pitchClass = midi % 12;
  return makePitch(steps[pitchClass]!, alters[pitchClass]!, Math.floor(midi / 12) - 1);
}

function writtenDuration(node: XmlNode): ReturnType<typeof makeWrittenDuration> | undefined {
  const type = textOf(child(node, "durationType"));
  const base = DURATION_TYPES[type];
  if (base === undefined) return undefined;
  const dots = numberText(child(node, "dots"));
  return makeWrittenDuration(base, dots === undefined ? {} : { dots: Math.max(0, Math.min(3, Math.trunc(dots))) });
}

function articulationNames(node: XmlNode): string[] {
  return children(node, "Articulation")
    .map((entry) => textOf(child(entry, "subtype")))
    .filter((name) => name.length > 0);
}

export function parseMuseScoreRoot(root: XmlNode, options?: ReadOptions): MuseScoreParseResult {
  const limits = resolveOptions(options);
  const diagnostics: Diagnostic[] = [];
  const losses: LossReport[] = [];
  const lost = new Set<string>();
  const addLoss = (code: string, message: string, path?: string): void => {
    const key = `${code}:${path ?? ""}`;
    if (lost.has(key)) return;
    lost.add(key);
    losses.push(loss(code, message, path));
  };
  const scoreNode = child(root, "Score");
  if (scoreNode === undefined) {
    return { diagnostics: [diagnostic("MUSESCORE_NO_SCORE", "The MuseScore document has no Score element")], losses };
  }
  let title: string | undefined;
  let composer: string | undefined;
  for (const meta of children(scoreNode, "metaTag")) {
    const name = meta.attributes["name"];
    const value = textOf(meta);
    if (name === "workTitle" && value.length > 0) title = value;
    if (name === "composer" && value.length > 0) composer = value;
  }
  if (title === undefined) {
    const workTitle = textOf(child(scoreNode, "workTitle"));
    if (workTitle.length > 0) title = workTitle;
  }
  const partNodes = children(scoreNode, "Part");
  if (partNodes.length === 0) {
    return { diagnostics: [diagnostic("MUSESCORE_NO_PART", "The MuseScore document has no Part element")], losses };
  }
  if (partNodes.length > 1) addLoss("MUSESCORE_UNSUPPORTED_MULTI_PART", "Only the first MuseScore part is read", "Part");
  const partNode = partNodes[0]!;
  const partName = textOf(child(partNode, "trackName")) || "Piano";
  const staffNodes = children(partNode, "Staff");
  if (staffNodes.length === 0) {
    return { diagnostics: [diagnostic("MUSESCORE_NO_STAFF", "The MuseScore part has no Staff element")], losses };
  }
  if (staffNodes.length > 1) addLoss("MUSESCORE_UNSUPPORTED_MULTI_STAFF", "Only the first MuseScore staff is read", "Staff");
  const staffNode = staffNodes[0]!;
  const measureNodes = children(staffNode, "Measure");
  if (measureNodes.length === 0) {
    return { diagnostics: [diagnostic("MUSESCORE_NO_MEASURES", "The MuseScore staff has no Measure elements")], losses };
  }
  if (measureNodes.length > limits.maxMeasures) {
    return { diagnostics: [diagnostic("READER_LIMIT_EXCEEDED", `MuseScore score has more than ${limits.maxMeasures} measures`)], losses };
  }
  let clef = makeClef("G", 2);
  let key = makeKey(0);
  let time = makeTime(4, 4);
  let tempo: ReturnType<typeof makeTempo> | undefined;
  const measures: ReaderMeasure[] = [];
  let eventCount = 0;
  for (let measureIndex = 0; measureIndex < measureNodes.length; measureIndex += 1) {
    const measureNode = measureNodes[measureIndex]!;
    const clefNode = child(measureNode, "Clef");
    const clefText = textOf(child(clefNode, "concertClefType")) || textOf(child(clefNode, "clefType"));
    if (clefText.length > 0) {
      const mapped = CLEFS[clefText.replace(/[0-9].*$/, "")];
      if (mapped === undefined) addLoss("MUSESCORE_UNSUPPORTED_CLEF", `Clef ${clefText} is not in the bounded set`, "Clef");
      else clef = mapped;
    }
    const keyNode = child(measureNode, "KeySig");
    const fifths = numberText(child(keyNode, "accidental"));
    if (fifths !== undefined) key = makeKey(Math.max(-7, Math.min(7, Math.trunc(fifths))));
    const timeNode = child(measureNode, "TimeSig");
    const beats = numberText(child(timeNode, "sigN"));
    const beatUnit = numberText(child(timeNode, "sigD"));
    if (beats !== undefined && beatUnit !== undefined) time = makeTime(Math.trunc(beats), Math.trunc(beatUnit));
    const tempoNode = child(measureNode, "Tempo");
    const tempoValue = numberText(child(tempoNode, "tempo"));
    if (tempoValue !== undefined && tempoValue > 0) tempo = makeTempo(Math.round(tempoValue * 60), 4);
    const voiceNodes = children(measureNode, "voice");
    if (voiceNodes.length === 0) {
      addLoss("MUSESCORE_UNSUPPORTED_MEASURE", "A MuseScore measure without a voice was skipped", measureNode.attributes["number"]);
      measures.push({ ...(measureNode.attributes["number"] === undefined ? {} : { number: measureNode.attributes["number"] }), events: [] });
      continue;
    }
    if (voiceNodes.length > 1) addLoss("MUSESCORE_UNSUPPORTED_MULTI_VOICE", "Only the first MuseScore voice is read", measureNode.attributes["number"]);
    const events: ReaderEvent[] = [];
    for (const eventNode of voiceNodes[0]!.children) {
      if (eventNode.name === "Rest") {
        const duration = writtenDuration(eventNode);
        if (duration === undefined) {
          addLoss("MUSESCORE_MISSING_DURATION", "A MuseScore rest has no supported durationType", "Rest");
          continue;
        }
        events.push({ kind: "rest", writtenDuration: duration });
        eventCount += 1;
        continue;
      }
      if (eventNode.name !== "Chord") {
        addLoss("MUSESCORE_UNSUPPORTED_ELEMENT", `MuseScore element ${eventNode.name} is not read`, eventNode.name);
        continue;
      }
      const duration = writtenDuration(eventNode);
      if (duration === undefined) {
        addLoss("MUSESCORE_MISSING_DURATION", "A MuseScore chord has no supported durationType", "Chord");
        continue;
      }
      const noteNodes = children(eventNode, "Note");
      const pitches = noteNodes
        .map((note) => pitchFromMidi(numberText(child(note, "pitch")) ?? Number.NaN))
        .filter((pitch): pitch is NonNullable<typeof pitch> => pitch !== undefined);
      if (pitches.length === 0) {
        addLoss("MUSESCORE_INVALID_PITCH", "A MuseScore chord has no readable pitch", "Chord");
        continue;
      }
      const articulations = articulationNames(eventNode);
      const lyricNode = child(eventNode, "Lyrics");
      const lyricText = textOf(child(lyricNode, "text"));
      const event: ReaderEvent = pitches.length === 1
        ? { kind: "note", writtenDuration: duration, pitch: pitches[0]!, ...(articulations.length === 0 ? {} : { articulations }), ...(lyricText.length === 0 ? {} : { lyrics: [{ verse: "1", text: lyricText }] }) }
        : { kind: "chord", writtenDuration: duration, pitches, ...(articulations.length === 0 ? {} : { articulations }), ...(lyricText.length === 0 ? {} : { lyrics: [{ verse: "1", text: lyricText }] }) };
      events.push(event);
      eventCount += 1;
      if (eventCount > limits.maxEvents) {
        diagnostics.push(diagnostic("READER_LIMIT_EXCEEDED", `MuseScore score has more than ${limits.maxEvents} events`));
        break;
      }
    }
    measures.push({ ...(measureNode.attributes["number"] === undefined ? {} : { number: measureNode.attributes["number"] }), events });
    if (eventCount > limits.maxEvents) break;
  }
  const score = buildReaderScore({
    ...(title === undefined ? {} : { title }),
    ...(composer === undefined ? {} : { composer }),
    partName,
    instrumentName: partName,
    clef,
    key,
    time,
    ...(tempo === undefined ? {} : { tempo }),
    measures,
  });
  return { score, diagnostics, losses };
}

function toBytes(input: Uint8Array | string): Uint8Array {
  return typeof input === "string" ? new TextEncoder().encode(input) : input;
}

function decode(bytes: Uint8Array): string | undefined {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

export function readMuseScoreText(text: string, options?: ReadOptions): ReadResult {
  const limits = resolveOptions(options);
  const parsed = parseXml(text, { maxDepth: limits.maxXmlDepth, maxNodes: limits.maxXmlNodes, maxTextBytes: limits.maxXmlTextBytes });
  if (parsed.root === undefined) return { format: "musescore", container: "xml", readerVersion: READER_VERSION, fidelity: "semantic", diagnostics: parsed.diagnostics, losses: [] };
  const result = parseMuseScoreRoot(parsed.root, options);
  return {
    format: "musescore",
    container: "xml",
    readerVersion: READER_VERSION,
    fidelity: "semantic",
    ...(result.score === undefined ? {} : { score: result.score }),
    diagnostics: [...parsed.diagnostics, ...result.diagnostics],
    losses: result.losses,
  };
}

export function readMuseScoreArchive(input: Uint8Array, options?: ReadOptions): ReadResult {
  const limits = resolveOptions(options);
  const bytes = toBytes(input);
  if (bytes.length > limits.maxInputBytes) return { format: "unknown", container: "zip", readerVersion: READER_VERSION, fidelity: "lossy", diagnostics: [diagnostic("INPUT_TOO_LARGE", `Input is larger than ${limits.maxInputBytes} bytes`)], losses: [] };
  const zip = readZip(bytes, { maxEntries: limits.maxZipEntries, maxUncompressedBytes: limits.maxZipUncompressedBytes });
  const errors = zip.diagnostics.filter((entry) => entry.severity === "error");
  if (errors.length > 0) return { format: "unknown", container: "zip", readerVersion: READER_VERSION, fidelity: "lossy", diagnostics: zip.diagnostics, losses: zip.losses };
  const candidates = [...zip.entries.keys()].filter((name) => !name.startsWith("META-INF/") && /\.mscx$/i.test(name)).sort();
  if (candidates.length === 0) return { format: "unknown", container: "zip", readerVersion: READER_VERSION, fidelity: "lossy", diagnostics: [diagnostic("MISSING_MSCX", "The archive contains no .mscx score")], losses: zip.losses };
  if (candidates.length > 1) return { format: "unknown", container: "zip", readerVersion: READER_VERSION, fidelity: "lossy", diagnostics: [diagnostic("FORMAT_DETECTION_AMBIGUOUS", "The archive contains multiple .mscx scores")], losses: zip.losses };
  const entry = zip.entries.get(candidates[0]!);
  if (entry === undefined) return { format: "unknown", container: "zip", readerVersion: READER_VERSION, fidelity: "lossy", diagnostics: [diagnostic("MISSING_MSCX", "The .mscx entry is missing")], losses: zip.losses };
  const text = decode(entry.data);
  if (text === undefined) return { format: "unknown", container: "zip", readerVersion: READER_VERSION, fidelity: "lossy", diagnostics: [diagnostic("INVALID_ENCODING", "The .mscx entry is not valid UTF-8")], losses: zip.losses };
  const parsed = parseXml(text, { maxDepth: limits.maxXmlDepth, maxNodes: limits.maxXmlNodes, maxTextBytes: limits.maxXmlTextBytes });
  if (parsed.root === undefined) return { format: "musescore", container: "zip", readerVersion: READER_VERSION, fidelity: "semantic", diagnostics: [...zip.diagnostics, ...parsed.diagnostics], losses: zip.losses };
  const result = parseMuseScoreRoot(parsed.root, options);
  return {
    format: "musescore",
    container: "zip",
    readerVersion: READER_VERSION,
    fidelity: "semantic",
    ...(result.score === undefined ? {} : { score: result.score }),
    diagnostics: [...zip.diagnostics, ...parsed.diagnostics, ...result.diagnostics],
    losses: [...zip.losses, ...result.losses],
  };
}
