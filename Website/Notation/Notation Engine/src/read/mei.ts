import type { Diagnostic } from "../model.js";
import { children, parseXml, textOf, type XmlNode } from "./xml.js";
import { diagnostic, loss, READER_VERSION, resolveOptions, type LossReport, type ReadOptions, type ReadResult } from "./types.js";
import { buildReaderScore, type ReaderEvent, type ReaderMeasure } from "./reader-score.js";
import { makeClef, makeKey, makePitch, makeTempo, makeTime, makeWrittenDuration } from "../build.js";
import type { DurationBase } from "../duration.js";

const DURATIONS: Readonly<Record<string, DurationBase>> = {
  "1": 1,
  "2": 2,
  "4": 4,
  "8": 8,
  "16": 16,
  "32": 32,
  "64": 64,
  "128": 128,
};

const ACCIDENTALS: Readonly<Record<string, number>> = {
  s: 1,
  f: -1,
  n: 0,
  ss: 2,
  ff: -2,
  x: 2,
  xs: 2,
  xf: -2,
};

const ARTICULATIONS: Readonly<Record<string, string>> = {
  stacc: "staccato",
  acc: "accent",
  ten: "tenuto",
  marc: "marcato",
  stacciss: "staccatissimo",
};

function findFirst(node: XmlNode | undefined, name: string): XmlNode | undefined {
  if (node === undefined) return undefined;
  if (node.name === name) return node;
  for (const entry of node.children) {
    const found = findFirst(entry, name);
    if (found !== undefined) return found;
  }
  return undefined;
}

function keyFifths(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const trimmed = value.trim();
  if (/^-?\d+$/.test(trimmed)) return Math.max(-7, Math.min(7, Number(trimmed)));
  const match = /^(-?)(\d+)([sf])$/.exec(trimmed);
  if (match === null) return undefined;
  const amount = Number(match[2]);
  const sign = match[1] === "-" || match[3] === "f" ? -1 : 1;
  return Math.max(-7, Math.min(7, sign * amount));
}

function durationFor(node: XmlNode): ReturnType<typeof makeWrittenDuration> | undefined {
  if (node.name === "mRest") return makeWrittenDuration(1);
  const raw = node.attributes["dur"];
  if (raw === undefined) return undefined;
  const base = DURATIONS[raw];
  if (base === undefined) return undefined;
  const dots = node.attributes["dots"];
  return makeWrittenDuration(base, dots === undefined ? {} : { dots: Math.max(0, Math.min(3, Number(dots) || 0)) });
}

function notePitch(node: XmlNode): ReturnType<typeof makePitch> | undefined {
  const pname = node.attributes["pname"]?.toLowerCase();
  if (pname === undefined || !["a", "b", "c", "d", "e", "f", "g"].includes(pname)) return undefined;
  const octave = Number(node.attributes["oct"]);
  if (!Number.isInteger(octave)) return undefined;
  const accidental = node.attributes["accid"];
  return makePitch(pname.toUpperCase() as "A" | "B" | "C" | "D" | "E" | "F" | "G", accidental === undefined ? 0 : ACCIDENTALS[accidental] ?? 0, octave);
}

function noteEvent(node: XmlNode): ReaderEvent | undefined {
  const writtenDuration = durationFor(node);
  if (writtenDuration === undefined) return undefined;
  const pitch = notePitch(node);
  if (pitch === undefined) return undefined;
  const tieValue = node.attributes["tie"];
  const tie = tieValue === "i" ? { start: true } : tieValue === "t" ? { stop: true } : tieValue === "m" ? { start: true, stop: true } : undefined;
  const articulation = node.attributes["artic"] === undefined ? undefined : ARTICULATIONS[node.attributes["artic"]];
  const syl = textOf(findFirst(node, "syl"));
  return {
    kind: "note",
    writtenDuration,
    pitch,
    ...(tie === undefined ? {} : { tie }),
    ...(articulation === undefined ? {} : { articulations: [articulation] }),
    ...(syl.length === 0 ? {} : { lyrics: [{ verse: "1", text: syl }] }),
  };
}

export function readMei(text: string, options?: ReadOptions): ReadResult {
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
  const parsed = parseXml(text, { maxDepth: limits.maxXmlDepth, maxNodes: limits.maxXmlNodes, maxTextBytes: limits.maxXmlTextBytes });
  if (parsed.root === undefined) return { format: "mei", container: "xml", readerVersion: READER_VERSION, fidelity: "semantic", diagnostics: parsed.diagnostics, losses };
  const root = parsed.root;
  const scoreNode = findFirst(root, "score");
  if (scoreNode === undefined) return { format: "mei", container: "xml", readerVersion: READER_VERSION, fidelity: "semantic", diagnostics: [...parsed.diagnostics, diagnostic("MEI_NO_SCORE", "The MEI document has no score element")], losses };
  const title = textOf(findFirst(findFirst(root, "titleStmt"), "title"));
  const composer = textOf(findFirst(findFirst(root, "titleStmt"), "persName"));
  const scoreDef = findFirst(scoreNode, "scoreDef");
  const staffDef = findFirst(scoreDef, "staffDef");
  const clefShape = staffDef?.attributes["clef.shape"];
  const clefLine = staffDef?.attributes["clef.line"] === undefined ? undefined : Number(staffDef.attributes["clef.line"]);
  let clef = makeClef("G", 2);
  if (clefShape === "F") clef = makeClef("F", clefLine ?? 4);
  else if (clefShape === "C") clef = makeClef("C", clefLine ?? 3);
  else if (clefShape === "perc") clef = makeClef("percussion");
  else if (clefShape === "TAB") clef = makeClef("TAB");
  const fifths = keyFifths(scoreDef?.attributes["key.sig"]);
  const key = makeKey(fifths ?? 0);
  const beats = Number(scoreDef?.attributes["meter.count"] ?? 4);
  const beatUnit = Number(scoreDef?.attributes["meter.unit"] ?? 4);
  const time = makeTime(Number.isInteger(beats) ? beats : 4, Number.isInteger(beatUnit) ? beatUnit : 4);
  const tempoNode = findFirst(scoreDef, "tempo");
  const tempoValue = Number(tempoNode?.attributes["mm"] ?? tempoNode?.attributes["midi.bpm"] ?? textOf(tempoNode));
  const tempo = Number.isFinite(tempoValue) && tempoValue > 0 ? makeTempo(Math.round(tempoValue), 4) : undefined;
  const section = findFirst(scoreNode, "section");
  const measureNodes = section === undefined ? [] : children(section, "measure");
  if (measureNodes.length === 0) diagnostics.push(diagnostic("MEI_NO_MEASURES", "The MEI score has no measures"));
  if (measureNodes.length > limits.maxMeasures) diagnostics.push(diagnostic("READER_LIMIT_EXCEEDED", `MEI score has more than ${limits.maxMeasures} measures`));
  const measures: ReaderMeasure[] = [];
  let eventCount = 0;
  for (const measureNode of measureNodes.slice(0, limits.maxMeasures)) {
    const staffNodes = children(measureNode, "staff");
    if (staffNodes.length > 1) addLoss("MEI_UNSUPPORTED_MULTI_STAFF", "Only the first MEI staff is read", measureNode.attributes["n"]);
    const layer = findFirst(staffNodes[0], "layer");
    if (layer === undefined) {
      addLoss("MEI_UNSUPPORTED_MEASURE", "An MEI measure without a layer was skipped", measureNode.attributes["n"]);
      measures.push({ ...(measureNode.attributes["n"] === undefined ? {} : { number: measureNode.attributes["n"] }), events: [] });
      continue;
    }
    const events: ReaderEvent[] = [];
    for (const node of layer.children) {
      if (node.name === "note") {
        const event = noteEvent(node);
        if (event === undefined) addLoss("MEI_INVALID_NOTE", "An MEI note has no supported pitch or duration", "note");
        else { events.push(event); eventCount += 1; }
      } else if (node.name === "rest" || node.name === "mRest" || node.name === "space") {
        const writtenDuration = durationFor(node) ?? makeWrittenDuration(4);
        events.push({ kind: "rest", writtenDuration });
        eventCount += 1;
      } else if (node.name === "chord") {
        const writtenDuration = durationFor(node) ?? makeWrittenDuration(4);
        const pitches = children(node, "note").map(notePitch).filter((pitch): pitch is NonNullable<typeof pitch> => pitch !== undefined);
        if (pitches.length === 0) addLoss("MEI_INVALID_CHORD", "An MEI chord has no readable notes", "chord");
        else { events.push({ kind: "chord", writtenDuration, pitches }); eventCount += 1; }
      } else if (node.name === "beam" || node.name === "tuplet") {
        addLoss("MEI_UNSUPPORTED_GROUP", `MEI ${node.name} grouping is not read`, node.name);
        for (const childNode of node.children) {
          if (childNode.name === "note") {
            const event = noteEvent(childNode);
            if (event !== undefined) { events.push(event); eventCount += 1; }
          }
        }
      } else if (node.name !== "clef" && node.name !== "keySig" && node.name !== "meterSig" && node.name !== "dynam" && node.name !== "dir") {
        addLoss("MEI_UNSUPPORTED_ELEMENT", `MEI element ${node.name} is not read`, node.name);
      }
      if (eventCount > limits.maxEvents) {
        diagnostics.push(diagnostic("READER_LIMIT_EXCEEDED", `MEI score has more than ${limits.maxEvents} events`));
        break;
      }
    }
    measures.push({ ...(measureNode.attributes["n"] === undefined ? {} : { number: measureNode.attributes["n"] }), events });
    if (eventCount > limits.maxEvents) break;
  }
  const score = buildReaderScore({
    ...(title.length === 0 ? {} : { title }),
    ...(composer.length === 0 ? {} : { composer }),
    partName: "Piano",
    instrumentName: "Piano",
    clef,
    key,
    time,
    ...(tempo === undefined ? {} : { tempo }),
    measures,
  });
  return {
    format: "mei",
    container: "xml",
    readerVersion: READER_VERSION,
    fidelity: "semantic",
    score,
    diagnostics: [...parsed.diagnostics, ...diagnostics],
    losses,
  };
}
