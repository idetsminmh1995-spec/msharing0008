import { addFractions, fraction } from "../fraction.js";
import type { Arpeggio, Clef, Diagnostic, Direction, Glissando, KeySignature, Lyric, Measure, ScoreDocument, ScoreEvent, Slur, Tie, TimeSignature, Tremolo, Voice } from "../model.js";
import { makeAttributes, makeChord, makeClef, makeInstrument, makeKey, makeMeasure, makeNote, makePart, makePitch, makeRest, makeScore, makeStaff, makeTempo, makeTime, makeVoice, makeWrittenDuration } from "../build.js";
import { writtenDurationToFraction, type DurationBase, type WrittenDuration } from "../duration.js";
import type { Pitch, PitchStep } from "../pitch.js";
import { validateScore } from "../validate.js";
import { attribute, child, children, descendants, localName, parseXml, textOf, type XmlElement } from "./xml.js";
import type { ReadOptions, ReadResult } from "./types.js";

const DURATION: Readonly<Record<string, DurationBase>> = {
  "1": 1, "2": 2, "4": 4, "8": 8, "16": 16, "32": 32, "64": 64, "128": 128,
};
const ACCIDENTAL: Readonly<Record<string, number>> = { s: 1, sharp: 1, f: -1, flat: -1, ss: 2, x: 2, ff: -2, n: 0, natural: 0 };

function parseKey(value: string | undefined, mode: string | undefined): KeySignature {
  if (value === undefined || value === "0") return makeKey(0, mode === "minor" ? "minor" : "major");
  const match = /^([0-7])([sf])$/.exec(value);
  if (match === null) return makeKey(0, mode === "minor" ? "minor" : "major");
  return makeKey(Number(match[1]) * (match[2] === "s" ? 1 : -1), mode === "minor" ? "minor" : "major");
}

function parseClef(shape: string | undefined, line: string | undefined): Clef | undefined {
  if (shape === undefined) return undefined;
  const mapped = shape === "G" || shape === "F" || shape === "C" || shape === "perc" || shape === "TAB" ? shape : undefined;
  if (mapped === undefined) return undefined;
  return makeClef(mapped === "perc" ? "percussion" : mapped, line === undefined ? undefined : Number(line));
}

function parseDuration(element: XmlElement, tuplet?: WrittenDuration["tuplet"]): WrittenDuration | undefined {
  const dur = attribute(element, "dur");
  if (dur === undefined) return undefined;
  const base = DURATION[dur];
  if (base === undefined) return undefined;
  const dots = attribute(element, "dots");
  return makeWrittenDuration(base, { ...(dots === undefined ? {} : { dots: Math.max(0, Math.min(3, Number(dots))) }), ...(tuplet === undefined ? {} : { tuplet }) });
}

function parseTuplet(element: XmlElement): WrittenDuration["tuplet"] | undefined {
  const actual = Number(attribute(element, "num"));
  const normal = Number(attribute(element, "numbase"));
  if (!Number.isInteger(actual) || !Number.isInteger(normal) || actual <= 0 || normal <= 0) return undefined;
  return { actual, normal };
}

function parseLyrics(element: XmlElement): readonly Lyric[] {
  return children(element, "verse").flatMap((verse) => children(verse, "syl").flatMap((syl) => {
    const text = textOf(syl).trim();
    return text.length === 0 ? [] : [{ verse: attribute(verse, "n") ?? "1", text }];
  }));
}

function parseSlur(element: XmlElement): Slur | undefined {
  const value = attribute(element, "slur");
  if (value === undefined) return undefined;
  const start = value.includes("i");
  const stop = value.includes("t");
  return start || stop ? { start, stop } : undefined;
}

function mergeSlur(primary: Slur | undefined, secondary: Slur | undefined): Slur | undefined {
  if (primary === undefined) return secondary;
  if (secondary === undefined) return primary;
  return {
    ...(primary.start || secondary.start ? { start: true } : {}),
    ...(primary.stop || secondary.stop ? { stop: true } : {}),
    ...(primary.number ?? secondary.number) === undefined ? {} : { number: primary.number ?? secondary.number },
  };
}

function mergeTie(primary: Tie | undefined, secondary: Tie | undefined): Tie | undefined {
  if (primary === undefined) return secondary;
  if (secondary === undefined) return primary;
  return {
    ...(primary.start || secondary.start ? { start: true } : {}),
    ...(primary.stop || secondary.stop ? { stop: true } : {}),
  };
}

function parseTie(element: XmlElement): Tie | undefined {
  const value = attribute(element, "tie");
  if (value === undefined) return undefined;
  const start = value.includes("i");
  const stop = value.includes("t");
  return start || stop ? { start, stop } : undefined;
}

function parsePitch(element: XmlElement): Pitch | undefined {
  const pname = attribute(element, "pname");
  const oct = attribute(element, "oct");
  if (pname === undefined || oct === undefined) return undefined;
  const step = pname.toUpperCase() as PitchStep;
  if (!"ABCDEFG".includes(step)) return undefined;
  return makePitch(step, ACCIDENTAL[attribute(element, "accid") ?? ""] ?? 0, Number(oct));
}

function parseMeasure(measure: XmlElement, index: number, meter: TimeSignature, key: KeySignature, clefs: Map<number, Clef>, staffCount: number, diagnostics: Diagnostic[], controlSlurs: ReadonlyMap<string, Slur>, controlTies: ReadonlyMap<string, Tie>, controlArpeggios: ReadonlyMap<string, Arpeggio>, controlGlissandi: ReadonlyMap<string, Glissando>, controlTremolos: ReadonlyMap<string, Tremolo>, controlHairpins: ReadonlyMap<string, string>, controlOctaves: ReadonlyMap<string, { type: "up" | "down" | "stop"; size: number }>, controlPedals: ReadonlyMap<string, { type: "start" | "stop" }>): Measure[] {
  const result: Measure[] = [];
  const staffElements = children(measure, "staff");
  for (let staffNumber = 1; staffNumber <= staffCount; staffNumber += 1) {
    const staffElement = staffElements.find((staff) => Number(attribute(staff, "n") ?? 1) === staffNumber);
    const voices: Voice[] = [];
    const directions: Direction[] = [];
    const addControlDirections = (ids: readonly string[], position: ReturnType<typeof fraction>): void => {
      for (const id of new Set(ids)) {
        const hairpin = controlHairpins.get(id);
        if (hairpin !== undefined) directions.push({ id: `mei-m${index + 1}-s${staffNumber}-h${directions.length + 1}`, position, kind: "hairpin", value: hairpin });
        const octave = controlOctaves.get(id);
        if (octave !== undefined) directions.push({ id: `mei-m${index + 1}-s${staffNumber}-o${directions.length + 1}`, position, kind: "ottava", value: octave.type === "stop" ? String(octave.size) : `${octave.size}${octave.type === "down" ? "vb" : "va"}`, octaveShift: octave });
        const pedal = controlPedals.get(id);
        if (pedal !== undefined) directions.push({ id: `mei-m${index + 1}-s${staffNumber}-p${directions.length + 1}`, position, kind: "pedal", value: pedal.type === "start" ? "Ped." : "*", pedal });
      }
    };
    let multiMeasureRest: number | undefined;
    const layers = children(staffElement, "layer");
    for (const [layerIndex, layer] of layers.entries()) {
      const events: ScoreEvent[] = [];
      let cursor = fraction(0, 1);
      let eventIndex = 0;
      let beamCounter = 0;
      const visit = (container: XmlElement, beam?: string, tuplet?: WrittenDuration["tuplet"]): void => {
        for (const node of container.children) {
          if (typeof node === "string") continue;
          const name = localName(node.name);
          if (name === "beam") { beamCounter += 1; visit(node, `mei-beam-${beamCounter}`, tuplet); continue; }
          if (name === "tuplet") { visit(node, beam, parseTuplet(node) ?? tuplet); continue; }
          if (name === "chord") {
            const duration = parseDuration(node, tuplet);
            const pitches = children(node, "note").map(parsePitch).filter((value): value is Pitch => value !== undefined);
            if (duration !== undefined && pitches.length > 0) {
              const lyrics = parseLyrics(node);
              const xmlId = attribute(node, "xml:id");
              const slur = mergeSlur(parseSlur(node), xmlId === undefined ? undefined : controlSlurs.get(xmlId));
              const ids = [xmlId, ...children(node, "note").map((note) => attribute(note, "xml:id"))].filter((id): id is string => id !== undefined);
              const arpeggio = ids.map((id) => controlArpeggios.get(id)).find((value) => value !== undefined);
              const glissando = ids.map((id) => controlGlissandi.get(id)).find((value) => value !== undefined);
              const tremolo = ids.map((id) => controlTremolos.get(id)).find((value) => value !== undefined);
              events.push(makeChord({
                id: `mei-m${index + 1}-s${staffNumber}-v${layerIndex + 1}-e${++eventIndex}`, position: cursor, writtenDuration: duration, pitches,
                ...(lyrics.length === 0 ? {} : { lyrics }),
                ...(slur === undefined ? {} : { slur }),
                ...(beam === undefined ? {} : { beam: `${beam}:middle` }),
                ...(arpeggio === undefined ? {} : { arpeggio }),
                ...(glissando === undefined ? {} : { glissando }),
                ...(tremolo === undefined ? {} : { tremolo }),
              }));
              addControlDirections(ids, cursor);
              cursor = addFractions(cursor, writtenDurationToFractionSafe(duration));
            }
            continue;
          }
          if (name === "note") {
            const duration = parseDuration(node, tuplet);
            const pitch = parsePitch(node);
            if (duration !== undefined && pitch !== undefined) {
              const xmlId = attribute(node, "xml:id");
              const tie = mergeTie(parseTie(node), xmlId === undefined ? undefined : controlTies.get(xmlId));
              const slur = mergeSlur(parseSlur(node), xmlId === undefined ? undefined : controlSlurs.get(xmlId));
              const lyrics = parseLyrics(node);
              const arpeggio = xmlId === undefined ? undefined : controlArpeggios.get(xmlId);
              const glissando = xmlId === undefined ? undefined : controlGlissandi.get(xmlId);
              const tremolo = xmlId === undefined ? undefined : controlTremolos.get(xmlId);
              events.push(makeNote({
                id: `mei-m${index + 1}-s${staffNumber}-v${layerIndex + 1}-e${++eventIndex}`, position: cursor, writtenDuration: duration, pitch,
                ...(tie === undefined ? {} : { tie }),
                ...(slur === undefined ? {} : { slur }),
                ...(lyrics.length === 0 ? {} : { lyrics }),
                ...(beam === undefined ? {} : { beam: `${beam}:middle` }),
                ...(arpeggio === undefined ? {} : { arpeggio }),
                ...(glissando === undefined ? {} : { glissando }),
                ...(tremolo === undefined ? {} : { tremolo }),
              }));
              if (xmlId !== undefined) addControlDirections([xmlId], cursor);
              cursor = addFractions(cursor, writtenDurationToFractionSafe(duration));
            } else if (duration === undefined) diagnostics.push({ code: "UNSUPPORTED_MEI_NOTE", severity: "warning", message: "An MEI note has no supported dur attribute" });
            continue;
          }
          if (name === "multiRest") {
            const count = Number(attribute(node, "num") ?? 1);
            if (Number.isInteger(count) && count > 1) multiMeasureRest = count;
            continue;
          }
          if (name === "rest" || name === "mRest" || name === "space") {
            const duration = name === "mRest" ? makeWrittenDuration(1) : parseDuration(node, tuplet);
            if (duration !== undefined) {
              const restDuration = name === "mRest" ? fraction(meter.beats, meter.beatUnit) : writtenDurationToFractionSafe(duration);
              events.push({ kind: "rest", id: `mei-m${index + 1}-s${staffNumber}-v${layerIndex + 1}-e${++eventIndex}`, position: cursor, duration: restDuration, writtenDuration: duration });
              cursor = addFractions(cursor, restDuration);
            }
            continue;
          }
        }
      };
      visit(layer);
      if (events.length > 0) voices.push(makeVoice({ id: `mei-m${index + 1}-s${staffNumber}-v${layerIndex + 1}`, number: layerIndex + 1, events }));
    }
    if (voices.length === 0) voices.push(makeVoice({ id: `mei-m${index + 1}-s${staffNumber}-v1`, number: 1, events: [] }));
    result.push(makeMeasure({
      id: `mei-m${index + 1}-s${staffNumber}`, number: attribute(measure, "n") ?? String(index + 1),
      length: fraction(meter.beats, meter.beatUnit),
      ...(multiMeasureRest === undefined ? {} : { multiMeasureRest }),
      attributes: makeAttributes({ clef: clefs.get(staffNumber) ?? makeClef("G", 2), key, time: meter }),
      voices,
      ...(directions.length === 0 ? {} : { directions }),
    }));
  }
  return result;
}

function writtenDurationToFractionSafe(duration: WrittenDuration) {
  return writtenDurationToFraction(duration);
}

export function readMei(source: string, options: ReadOptions = {}): ReadResult {
  const parsed = parseXml(source, {
    ...(options.maxElements === undefined ? {} : { maxElements: options.maxElements }),
    ...(options.maxDepth === undefined ? {} : { maxDepth: options.maxDepth }),
  });
  const diagnostics: Diagnostic[] = [...parsed.diagnostics];
  if (parsed.root === undefined) return { format: "mei", diagnostics };
  const root = parsed.root;
  if (localName(root.name) !== "mei") {
    diagnostics.push({ code: "UNSUPPORTED_MEI_ROOT", severity: "error", message: `MEI root ${root.name} is outside the bounded reader` });
    return { format: "mei", diagnostics };
  }
  const score = descendants(root, "score")[0];
  if (score === undefined) {
    diagnostics.push({ code: "MISSING_MEI_SCORE", severity: "error", message: "MEI has no score element" });
    return { format: "mei", diagnostics };
  }
  const scoreDef = child(score, "scoreDef");
  const meterCount = scoreDef === undefined ? "4" : attribute(scoreDef, "meter.count") ?? "4";
  const meterUnit = scoreDef === undefined ? "4" : attribute(scoreDef, "meter.unit") ?? "4";
  const meterGroups = meterCount.split("+").map(Number).filter((value) => Number.isFinite(value) && value > 0);
  const meter = makeTime(meterGroups.reduce((sum, value) => sum + value, 0), Number(meterUnit), undefined, meterGroups.length > 1 ? meterGroups : undefined);
  const key = parseKey(scoreDef === undefined ? undefined : attribute(scoreDef, "key.sig"), scoreDef === undefined ? undefined : attribute(scoreDef, "key.mode"));
  const clefs = new Map<number, Clef>();
  const staffDefs = scoreDef === undefined ? [] : descendants(scoreDef, "staffDef");
  for (const staffDef of staffDefs) {
    const number = Number(attribute(staffDef, "n") ?? 1);
    const clef = parseClef(attribute(staffDef, "clef.shape"), attribute(staffDef, "clef.line"));
    if (clef !== undefined) clefs.set(number, clef);
  }
  const staffCount = Math.max(1, ...staffDefs.map((staffDef) => Number(attribute(staffDef, "n") ?? 1)));
  const unsupportedControls = ["fermata", "dynam", "dir", "breath", "trill", "mordent", "turn", "ornam", "artic", "repeatMark", "expansion"];
  for (const tag of unsupportedControls) {
    const first = descendants(root, tag)[0];
    if (first !== undefined) {
      diagnostics.push({
        code: "MEI_UNSUPPORTED_CONTROL", severity: "warning",
        message: `MEI <${tag}> is outside the score model and is not drawn or played`,
        ...(attribute(first, "xml:id") === undefined ? {} : { path: attribute(first, "xml:id")! }),
      });
    }
  }
  const controlTies = new Map<string, Tie>();
  for (const tie of descendants(root, "tie")) {
    const start = attribute(tie, "startid");
    const end = attribute(tie, "endid");
    if (start !== undefined) {
      const id = start.replace(/^#/, "");
      controlTies.set(id, mergeTie(controlTies.get(id), { start: true })!);
    }
    if (end !== undefined) {
      const id = end.replace(/^#/, "");
      controlTies.set(id, mergeTie(controlTies.get(id), { stop: true })!);
    }
  }
  const controlSlurs = new Map<string, Slur>();
  for (const slur of descendants(root, "slur")) {
    const start = attribute(slur, "startid");
    const end = attribute(slur, "endid");
    if (start !== undefined) {
      const id = start.replace(/^#/, "");
      controlSlurs.set(id, mergeSlur(controlSlurs.get(id), { start: true })!);
    }
    if (end !== undefined) {
      const id = end.replace(/^#/, "");
      controlSlurs.set(id, mergeSlur(controlSlurs.get(id), { stop: true })!);
    }
  }
  const controlGlissandi = new Map<string, Glissando>();
  for (const gliss of descendants(root, "gliss")) {
    const start = attribute(gliss, "startid");
    const end = attribute(gliss, "endid");
    if (start !== undefined) controlGlissandi.set(start.replace(/^#/, ""), { type: "start", lineType: "solid" });
    if (end !== undefined) controlGlissandi.set(end.replace(/^#/, ""), { type: "stop" });
  }
  const controlArpeggios = new Map<string, Arpeggio>();
  for (const arpeg of descendants(root, "arpeg")) {
    const plist = attribute(arpeg, "plist") ?? attribute(arpeg, "startid") ?? "";
    const direction = attribute(arpeg, "dir") === "down" ? "down" as const : "up" as const;
    for (const ref of plist.split(/\s+/).filter((value) => value.length > 0)) {
      controlArpeggios.set(ref.replace(/^#/, ""), { direction });
    }
  }
  const controlTremolos = new Map<string, Tremolo>();
  for (const trem of descendants(root, "trem")) {
    const start = attribute(trem, "startid");
    const end = attribute(trem, "endid");
    if (start !== undefined && end !== undefined) {
      controlTremolos.set(start.replace(/^#/, ""), { marks: 3, type: "start" });
      controlTremolos.set(end.replace(/^#/, ""), { marks: 3, type: "stop" });
    } else if (start !== undefined) {
      controlTremolos.set(start.replace(/^#/, ""), { marks: 3, type: "single" });
    }
  }
  const controlHairpins = new Map<string, string>();
  for (const hairpin of descendants(root, "hairpin")) {
    const form = attribute(hairpin, "form");
    const kind = form === "dim" ? "diminuendo" : form === "cres" ? "crescendo" : form === "stop" ? "stop" : undefined;
    if (kind === undefined) continue;
    const start = attribute(hairpin, "startid");
    const end = attribute(hairpin, "endid");
    if (start !== undefined) controlHairpins.set(start.replace(/^#/, ""), kind);
    if (end !== undefined) controlHairpins.set(end.replace(/^#/, ""), "stop");
  }
  const controlOctaves = new Map<string, { type: "up" | "down" | "stop"; size: number }>();
  for (const octave of descendants(root, "octave")) {
    const start = attribute(octave, "startid");
    const end = attribute(octave, "endid");
    const size = Number(attribute(octave, "dis") ?? "8");
    if (start !== undefined) controlOctaves.set(start.replace(/^#/, ""), { type: attribute(octave, "dis.place") === "below" ? "down" : "up", size: Number.isFinite(size) ? size : 8 });
    if (end !== undefined) controlOctaves.set(end.replace(/^#/, ""), { type: "stop", size: Number.isFinite(size) ? size : 8 });
  }
  const controlPedals = new Map<string, { type: "start" | "stop" }>();
  for (const pedal of descendants(root, "pedal")) {
    const start = attribute(pedal, "startid");
    const end = attribute(pedal, "endid");
    if (start !== undefined) controlPedals.set(start.replace(/^#/, ""), { type: "start" });
    if (end !== undefined) controlPedals.set(end.replace(/^#/, ""), { type: "stop" });
  }
  const measureElements = descendants(score, "measure");
  const staffMeasures = new Map<number, Measure[]>();
  for (let staff = 1; staff <= staffCount; staff += 1) staffMeasures.set(staff, []);
  for (const [index, measure] of measureElements.entries()) {
    const parsedMeasures = parseMeasure(measure, index, meter, key, clefs, staffCount, diagnostics, controlSlurs, controlTies, controlArpeggios, controlGlissandi, controlTremolos, controlHairpins, controlOctaves, controlPedals);
    for (const parsedMeasure of parsedMeasures) {
      const staffNumber = Number(parsedMeasure.id.split("-s")[1]);
      staffMeasures.get(staffNumber)!.push(parsedMeasure);
    }
  }
  const title = descendants(root, "title")[0];
  const composer = descendants(root, "persName").find((person) => attribute(person, "role") === "composer");
  const part = makePart({
    id: "mei-part", name: "MEI part", instrumentId: "instrument-mei",
    staves: [...staffMeasures.entries()].sort(([left], [right]) => left - right).map(([number, measures]) => makeStaff({ id: `mei-staff-${number}`, number, measures })),
  });
  const scoreDocument: ScoreDocument = makeScore({
    id: "mei-score", title: title === undefined ? "Untitled MEI" : textOf(title),
    ...(composer === undefined ? {} : { composer: textOf(composer) }),
    instruments: [makeInstrument({ id: "instrument-mei", name: "MEI part" })], parts: [part],
  });
  diagnostics.push(...validateScore(scoreDocument));
  return { format: "mei", score: scoreDocument, diagnostics };
}
