import { unzipBounded } from "./zip.js";
import { singleLineText } from "../text.js";
import { addFractions, compareFractions, fraction } from "../fraction.js";
import type { Barline, ChordSymbol, Clef, ClefChange, Diagnostic, Direction, FiguredBass, Glissando, GuitarTechnique, GuitarTechniqueKind, InstrumentChange, KeySignature, Measure, NavigationControl, ScoreDocument, ScoreEvent, TimeSignature, VerticalPlacement, Voice } from "../model.js";
import { makeAttributes, makeBarline, makeChord, makeClef, makeInstrument, makeKey, makeMeasure, makeNote, makePart, makePitch, makeRest, makeScore, makeStaff, makeTempo, makeTime, makeVoice, makeWrittenDuration } from "../build.js";
import { writtenDurationToFraction, type DurationBase, type WrittenDuration } from "../duration.js";
import type { Pitch, PitchStep } from "../pitch.js";
import { validateScore } from "../validate.js";
import { attribute, child, children, descendants, localName, parseXml, textOf, type XmlElement } from "./xml.js";
import type { ReadOptions, ReadResult } from "./types.js";
import { staffStep } from "../layout/pitch.js";

const DURATION: Readonly<Record<string, DurationBase>> = {
  measure: 1, whole: 1, half: 2, quarter: 4, eighth: 8, "16th": 16, "32nd": 32, "64th": 64, "128th": 128,
};
const STEP_BY_TPC: readonly PitchStep[] = ["C", "G", "D", "A", "E", "B", "F"];
const MUSESCORE_SPANNER_TYPES = new Set(["HairPin", "Ottava", "Pedal", "TextLine", "Slur", "Tie", "Trill", "Glissando", "Volta"]);
const NATURAL_TPC: Readonly<Record<PitchStep, number>> = { C: 14, G: 15, D: 16, A: 17, E: 18, B: 19, F: 13 };

function midiToPitch(midi: number): Pitch {
  const steps: readonly PitchStep[] = ["C", "C", "D", "D", "E", "F", "F", "G", "G", "A", "A", "B"];
  const alters = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
  const octave = Math.floor(midi / 12) - 1;
  const pitchClass = ((midi % 12) + 12) % 12;
  return makePitch(steps[pitchClass]!, alters[pitchClass]!, octave);
}

function tpcToPitch(tpc: number, midi: number): Pitch | undefined {
  if (!Number.isInteger(tpc) || tpc < 0 || tpc > 33) return undefined;
  const step = STEP_BY_TPC[(((tpc - 7) % 7) + 7) % 7]!;
  const alter = (tpc - NATURAL_TPC[step]) / 7;
  if (!Number.isInteger(alter) || alter < -2 || alter > 2) return undefined;
  // tpc names the written pitch; midi is its sounding pitch. Removing the
  // alteration first keeps Cb4 (midi 59) at octave 4 instead of Cb3.
  const octave = Math.floor((midi - alter) / 12) - 1;
  return makePitch(step, alter, octave);
}

function durationOf(element: XmlElement, tuplet?: WrittenDuration["tuplet"]): ReturnType<typeof makeWrittenDuration> | undefined {
  const type = textOf(child(element, "durationType"));
  const base = DURATION[type];
  if (base === undefined) return undefined;
  const dots = Number(textOf(child(element, "dots")) || "0");
  return makeWrittenDuration(base, { ...(Number.isInteger(dots) && dots > 0 ? { dots: Math.min(3, dots) } : {}), ...(tuplet === undefined ? {} : { tuplet }) });
}

function durationFractionOf(element: XmlElement): ReturnType<typeof fraction> | undefined {
  const text = textOf(child(element, "duration"));
  const match = /^(-?\d+)\/(\d+)$/.exec(text);
  if (match === null) return undefined;
  const numerator = Number(match[1]);
  const denominator = Number(match[2]);
  if (!Number.isInteger(numerator) || !Number.isInteger(denominator) || denominator <= 0) return undefined;
  return fraction(numerator, denominator);
}

function tupletOf(element: XmlElement): WrittenDuration["tuplet"] | undefined {
  const actual = Number(textOf(child(element, "actualNotes")));
  const normal = Number(textOf(child(element, "normalNotes")));
  if (!Number.isInteger(actual) || !Number.isInteger(normal) || actual <= 0 || normal <= 0) return undefined;
  return { actual, normal };
}

function isGrace(element: XmlElement): boolean {
  return element.children.some((child) => typeof child !== "string" && (/^grace(4|8|16|32|64|128)(after|before)?$/.test(localName(child.name)) || localName(child.name) === "acciaccatura" || localName(child.name) === "appoggiatura"));
}

function notePitch(note: XmlElement): Pitch | undefined {
  const midi = Number(textOf(child(note, "pitch")));
  if (!Number.isFinite(midi)) return undefined;
  const tpc = Number(textOf(child(note, "tpc")));
  return Number.isFinite(tpc) ? tpcToPitch(tpc, midi) ?? midiToPitch(midi) : midiToPitch(midi);
}

function parseClefText(value: string | undefined): Clef | undefined {
  if (value === undefined) return undefined;
  const type = value.trim().toUpperCase();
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

function parseClef(element: XmlElement | undefined): Clef | undefined {
  if (element === undefined) return undefined;
  return parseClefText(textOf(child(element, "clefType")) || textOf(child(element, "concertClefType")));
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

const ARTICULATION_NAMES: Readonly<Record<string, readonly string[]>> = {
  articMarcatoStaccato: ["marcato", "staccato"],
  articAccentStaccato: ["accent", "staccato"],
  articTenutoStaccato: ["detached-legato"],
  articStaccatissimoStroke: ["spiccato"],
  articStaccatissimo: ["staccatissimo"],
  articStaccato: ["staccato"],
  staccato: ["staccato"],
  accent: ["accent"],
  tenuto: ["tenuto"],
  marcato: ["marcato"],
  articTenuto: ["tenuto"],
  articAccent: ["accent"],
  articMarcato: ["marcato"],
  articStress: ["stress"],
  articUnstress: ["unstress"],
  articSoftAccent: ["soft-accent"],
  fermata: ["fermata"],
  fermataShort: ["fermata-short"],
  fermataLong: ["fermata-long"],
  fermataVeryShort: ["fermata-very-short"],
  fermataVeryLong: ["fermata-very-long"],
  stringsDownBow: ["down-bow"],
  stringsUpBow: ["up-bow"],
};

const MUSESCORE_GUITAR_TECHNIQUES: Readonly<Record<string, GuitarTechniqueKind>> = {
  hammeron: "hammer-on", hammer: "hammer-on", pulloff: "pull-off", pull: "pull-off",
  palmmute: "palm-mute", pm: "palm-mute", letring: "let-ring", vibrato: "vibrato",
  harmonic: "harmonic", harmonics: "harmonic", tap: "tap", deadnote: "dead-note",
  ghostnote: "ghost-note", slide: "slide", bend: "bend", whammy: "whammy-bar", whammybar: "whammy-bar",
};

function parseGuitarTechniques(element: XmlElement, diagnostics: Diagnostic[]): GuitarTechnique[] {
  return children(element, "Articulation").flatMap((articulation) => {
    const rawSubtype = textOf(child(articulation, "subtype")).replace(/(Above|Below)$/i, "");
    const subtype = rawSubtype.replace(/[^a-z]/gi, "").toLowerCase();
    const kind = MUSESCORE_GUITAR_TECHNIQUES[subtype];
    if (kind === undefined && subtype.length > 0 && ARTICULATION_NAMES[rawSubtype] === undefined) {
      diagnostics.push({ code: "MUSESCORE_UNSUPPORTED_GUITAR_TECHNIQUE", severity: "warning", message: `MuseScore guitar articulation ${textOf(child(articulation, "subtype"))} is outside the drawn set`, ...(attribute(articulation, "id") === undefined ? {} : { path: attribute(articulation, "id")! }) });
    }
    return kind === undefined ? [] : [{ kind }];
  });
}

function parseArticulations(element: XmlElement, diagnostics: Diagnostic[]): readonly { readonly name: string; readonly placement?: VerticalPlacement }[] {
  return children(element, "Articulation").flatMap((articulation) => {
    const subtype = textOf(child(articulation, "subtype"));
    if (subtype.length === 0) return [];
    const placement: VerticalPlacement | undefined = subtype.endsWith("Below") ? "below" : subtype.endsWith("Above") ? "above" : undefined;
    const base = subtype.replace(/(Above|Below)$/, "");
    const names = ARTICULATION_NAMES[base] ?? [];
    if (names.length === 0 && base.length > 0) {
      diagnostics.push({ code: "MUSESCORE_UNSUPPORTED_ARTICULATION", severity: "warning", message: `MuseScore articulation ${subtype} is outside the drawn set`, ...(attribute(articulation, "id") === undefined ? {} : { path: attribute(articulation, "id")! }) });
    }
    return names.map((name) => ({ name, ...(placement === undefined ? {} : { placement }) }));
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

function parseTie(note: XmlElement, tieIds: Set<string>): { start?: boolean; stop?: boolean } | undefined {
  const tie = child(note, "Tie");
  if (tie !== undefined) {
    const id = attribute(tie, "id");
    if (id !== undefined) tieIds.add(id);
    const type = attribute(tie, "type");
    const hasStart = type === "start" || child(tie, "startNote") !== undefined || child(tie, "start") !== undefined;
    const hasStop = type === "stop" || child(tie, "endNote") !== undefined || child(tie, "end") !== undefined;
    if (!hasStart && !hasStop) return { start: true };
    return { ...(hasStart ? { start: true } : {}), ...(hasStop ? { stop: true } : {}) };
  }
  const end = child(note, "endSpanner");
  const id = end === undefined ? undefined : attribute(end, "id");
  if (id !== undefined && tieIds.has(id)) {
    tieIds.delete(id);
    return { stop: true };
  }
  return undefined;
}

function staffMoveOf(element: XmlElement): number | undefined {
  const text = textOf(child(element, "staffMove")).trim();
  const value = text === "" ? Number.NaN : Number(text);
  return Number.isInteger(value) && value !== 0 ? Math.max(-7, Math.min(7, value)) : undefined;
}

function parseMarker(element: XmlElement, position: ReturnType<typeof fraction>): NavigationControl | undefined {
  const label = textOf(child(element, "label")).trim().toLowerCase();
  const text = textOf(child(element, "text")).trim().toLowerCase();
  const value = `${label} ${text}`;
  if (value.includes("segno")) return { kind: "segno", position };
  if (value.includes("coda")) return { kind: "coda", position };
  if (value.includes("fine")) return { kind: "fine", position };
  return undefined;
}

function parseJump(element: XmlElement, position: ReturnType<typeof fraction>): NavigationControl | undefined {
  const text = textOf(child(element, "text")).trim().toLowerCase();
  const jumpTo = textOf(child(element, "jumpTo")).trim().toLowerCase();
  const playUntil = textOf(child(element, "playUntil")).trim().toLowerCase();
  if (/\b(d\.?\s*c\.?|da\s+capo)\b/.test(text) || jumpTo === "start") return { kind: "da-capo", position };
  if (/\b(d\.?\s*s\.?|dal\s+segno)\b/.test(text) || jumpTo === "segno") return { kind: "dal-segno", position };
  if (text.includes("fine")) return { kind: "fine", position };
  if (text.includes("coda") || jumpTo === "coda" || playUntil === "coda") return { kind: "to-coda", position };
  return undefined;
}

function parseNavigationElement(element: XmlElement, position: ReturnType<typeof fraction>): NavigationControl | undefined {
  const name = localName(element.name);
  if (name === "Marker") return parseMarker(element, position);
  if (name === "Jump") return parseJump(element, position);
  return undefined;
}

function parseInstrumentChange(element: XmlElement, position: ReturnType<typeof fraction>, id: string): InstrumentChange | undefined {
  const instrument = child(element, "Instrument");
  const name = singleLineText(textOf(child(instrument, "trackName")) || textOf(child(instrument, "longName")) || textOf(child(instrument, "shortName")) || textOf(child(instrument, "instrumentId")) || textOf(child(element, "text")) || textOf(child(element, "name")));
  if (name.length === 0) return undefined;
  const text = textOf(child(element, "text")).trim() || name;
  const programValue = attribute(child(instrument, "program"), "value") ?? attribute(child(child(instrument, "Channel"), "program"), "value");
  const program = programValue === undefined ? Number.NaN : Number(programValue);
  const channelText = textOf(child(child(instrument, "Channel"), "channel")).trim();
  const channel = channelText === "" ? Number.NaN : Number(channelText);
  const instrumentId = `mscx-instrument-change-${id}`;
  return {
    id, position, instrumentId, name, text,
    ...(Number.isInteger(program) && program >= 0 && program <= 127 ? { midiProgram: program } : {}),
    ...(Number.isInteger(channel) && channel >= 0 && channel <= 15 ? { midiChannel: channel } : {}),
    ...(/drum|percussion|kit|snare|cymbal/i.test(name) || channel === 9 ? { percussion: true } : {}),
  };
}

function parseChord(element: XmlElement, id: string, position: ReturnType<typeof fraction>, writtenDuration: ReturnType<typeof makeWrittenDuration>, diagnostics: Diagnostic[], grace = false, tieIds: Set<string> = new Set(), slurIds: Set<string> = new Set()): ScoreEvent | undefined {
  const notes = children(element, "Note");
  const pitches = notes.map(notePitch).filter((value): value is Pitch => value !== undefined);
  if (pitches.length === 0) {
    diagnostics.push({ code: "MUSESCORE_CHORD_WITHOUT_PITCH", severity: "warning", message: "A MuseScore chord has no readable pitch" });
    return undefined;
  }
  const staffMove = staffMoveOf(element);
  const lyrics = [...parseLyrics(element), ...notes.flatMap(parseLyrics)];
  const articulationData = [...parseArticulations(element, diagnostics), ...notes.flatMap((note) => parseArticulations(note, diagnostics))];
  const guitarTechniques = [...parseGuitarTechniques(element, diagnostics), ...notes.flatMap((note) => parseGuitarTechniques(note, diagnostics))];
  const trillSpanner = children(element, "Spanner").some((spanner) => attribute(spanner, "type") === "Trill" && (child(spanner, "next") !== undefined || child(spanner, "prev") !== undefined));
  const ornaments = [...parseOrnaments(element, diagnostics), ...notes.flatMap((note) => parseOrnaments(note, diagnostics)), ...(trillSpanner ? ["trill"] : [])].filter((name, index, values) => values.indexOf(name) === index);
  const articulations = articulationData.map((articulation) => articulation.name);
  const articulationPlacements = Object.fromEntries(articulationData.flatMap((articulation) => articulation.placement === undefined ? [] : [[articulation.name, articulation.placement]]));
  const toneTies = notes.map((note) => parseTie(note, tieIds));
  const tie = toneTies.find((value) => value !== undefined);
  const slur = child(element, "Slur");
  const slurSpanner = children(element, "Spanner").find((spanner) => attribute(spanner, "type") === "Slur");
  const endSpanner = child(element, "endSpanner");
  const endSpannerId = endSpanner === undefined ? undefined : attribute(endSpanner, "id");
  let slurValue = slur === undefined
    ? (slurSpanner === undefined ? undefined : {
      start: child(slurSpanner, "next") !== undefined || child(slurSpanner, "prev") === undefined,
      stop: child(slurSpanner, "prev") !== undefined,
    })
    : { start: attribute(slur, "type") === "start", stop: attribute(slur, "type") === "stop", ...(attribute(slur, "number") === undefined ? {} : { number: Number(attribute(slur, "number")) }) };
  if (slurSpanner !== undefined) {
    const id = attribute(slurSpanner, "id");
    if (id !== undefined) {
      if (child(slurSpanner, "next") !== undefined) slurIds.add(id);
      if (child(slurSpanner, "prev") !== undefined) slurIds.delete(id);
    }
  }
  if (slur !== undefined) {
    const id = attribute(slur, "id");
    if (id !== undefined) {
      if (attribute(slur, "type") === "start") slurIds.add(id);
      if (attribute(slur, "type") === "stop") slurIds.delete(id);
    }
  }
  const noteSlurStop = notes.some((note) => {
    const end = child(note, "endSpanner");
    const id = end === undefined ? undefined : attribute(end, "id");
    if (id !== undefined && slurIds.has(id)) { slurIds.delete(id); return true; }
    return false;
  });
  if (noteSlurStop) slurValue = { start: false, stop: true };
  if (endSpannerId !== undefined && slurIds.has(endSpannerId)) {
    slurIds.delete(endSpannerId);
    slurValue = { start: false, stop: true };
  }
  const beam = textOf(child(element, "Beam"));
  const arpeggio = child(element, "Arpeggio");
  const arpeggioSubtype = textOf(child(arpeggio, "subtype"));
  const arpeggioValue = arpeggio === undefined ? undefined : { direction: arpeggioSubtype === "2" || arpeggioSubtype === "5" ? "down" as const : "up" as const };
  const tremolo = child(element, "Tremolo");
  const tremoloSubtypeText = textOf(child(tremolo, "subtype"));
  const tremoloSubtype = tremoloSubtypeText.length === 0 ? Number.NaN : Number(tremoloSubtypeText);
  const tremoloMarks = tremoloSubtype === 6 ? 3 : tremoloSubtype + 1;
  const tremoloValue = tremolo !== undefined && Number.isInteger(tremoloSubtype) && tremoloSubtype >= 0 && tremoloSubtype <= 6
    ? { marks: tremoloMarks, type: "single" as const }
    : undefined;
  const glissando = notes.map(parseGlissando).find((value) => value !== undefined);
  if (pitches.length === 1) {
    return makeNote({
      id, position, writtenDuration, pitch: pitches[0]!,
      ...(tie === undefined ? {} : { tie }),
      ...(slurValue === undefined ? {} : { slur: slurValue }),
      ...(lyrics.length === 0 ? {} : { lyrics }),
      ...(articulations.length === 0 ? {} : { articulations }),
      ...(Object.keys(articulationPlacements).length === 0 ? {} : { articulationPlacements }),
      ...(ornaments.length === 0 ? {} : { ornaments }),
      ...(beam.length === 0 ? {} : { beam: `1:${beam}` }),
      ...(arpeggioValue === undefined ? {} : { arpeggio: arpeggioValue }),
      ...(tremoloValue === undefined ? {} : { tremolo: tremoloValue }),
      ...(glissando === undefined ? {} : { glissando }),
      ...(guitarTechniques.length === 0 ? {} : { guitarTechniques }),
      ...(grace ? { grace: true } : {}),
      ...(staffMove === undefined ? {} : { staffMove }),
    });
  }
  return makeChord({
    id, position, writtenDuration, pitches,
    ...(toneTies.some((value) => value !== undefined) ? { toneTies } : {}),
    ...(slurValue === undefined ? {} : { slur: slurValue }),
    ...(lyrics.length === 0 ? {} : { lyrics }),
    ...(articulations.length === 0 ? {} : { articulations }),
    ...(Object.keys(articulationPlacements).length === 0 ? {} : { articulationPlacements }),
    ...(ornaments.length === 0 ? {} : { ornaments }),
    ...(beam.length === 0 ? {} : { beam: `1:${beam}` }),
    ...(arpeggioValue === undefined ? {} : { arpeggio: arpeggioValue }),
    ...(tremoloValue === undefined ? {} : { tremolo: tremoloValue }),
    ...(glissando === undefined ? {} : { glissando }),
    ...(guitarTechniques.length === 0 ? {} : { guitarTechniques }),
    ...(grace ? { grace: true } : {}),
    ...(staffMove === undefined ? {} : { staffMove }),
  });
}

function parseSpannerDirection(node: XmlElement, position: ReturnType<typeof fraction>, id: string): Direction | undefined {
  const kind = attribute(node, "type");
  if (kind !== "Ottava" && kind !== "Pedal" && kind !== "HairPin" && kind !== "TextLine") return undefined;
  const starts = child(node, "next") !== undefined;
  const stops = child(node, "prev") !== undefined;
  if (!starts && !stops) return undefined;
  if (kind === "TextLine") {
    if (stops) return undefined;
    const detail = child(node, "TextLine");
    const value = (textOf(child(detail, "beginText")) || textOf(child(detail, "text"))).trim();
    if (value.length === 0) return undefined;
    const placement = textOf(child(detail, "placement"));
    return { id, position, kind: "text", value, ...(placement === "above" || placement === "below" ? { placement } : {}) };
  }
  if (kind === "HairPin") {
    if (stops) return { id, position, kind: "hairpin", value: "stop" };
    const detail = child(node, "HairPin");
    if (detail === undefined) return undefined;
    const placement = textOf(child(detail, "placement"));
    const vertical = placement === "above" || placement === "below" ? placement : undefined;
    const beginText = textOf(child(detail, "beginText"))?.trim();
    if (textOf(child(detail, "lineVisible")) === "0" && beginText !== undefined && beginText.length > 0) {
      return { id, position, kind: "text", value: beginText, ...(vertical === undefined ? {} : { placement: vertical }) };
    }
    const subtype = textOf(child(detail, "subtype"));
    const value = subtype === "1" || subtype === "3" ? "diminuendo" : "crescendo";
    return { id, position, kind: "hairpin", value, ...(vertical === undefined ? {} : { placement: vertical }) };
  }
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


const ORNAMENT_NAMES: Readonly<Record<string, string>> = {
  trill: "trill", turn: "turn", "turn-inverted": "inverted-turn", turninverted: "inverted-turn",
  mordent: "mordent", "mordent-inverted": "inverted-mordent", mordentinverted: "inverted-mordent",
  "turn-slash": "turn-slash", "mordent-slash": "mordent-slash",
};

function parseOrnaments(element: XmlElement, diagnostics: Diagnostic[]): readonly string[] {
  return children(element, "Ornament").flatMap((ornament) => {
    const subtype = textOf(child(ornament, "subtype")).replace(/[^a-z-]/gi, "").toLowerCase();
    const name = ORNAMENT_NAMES[subtype];
    if (name === undefined && subtype.length > 0) {
      diagnostics.push({ code: "MUSESCORE_UNSUPPORTED_ORNAMENT", severity: "warning", message: `MuseScore ornament ${textOf(child(ornament, "subtype"))} is outside the drawn set`, ...(attribute(ornament, "id") === undefined ? {} : { path: attribute(ornament, "id")! }) });
    }
    return name === undefined ? [] : [name];
  });
}

function barlineStyle(subtype: string): string | undefined {
  if (subtype === "double") return "light-light";
  if (subtype === "final") return "light-heavy";
  if (subtype === "dashed") return "dashed";
  if (subtype === "dotted") return "dotted";
  if (subtype === "heavy") return "heavy";
  return undefined;
}

function barlineFromElement(element: XmlElement): readonly Barline[] {
  const subtype = textOf(child(element, "subtype")).trim().toLowerCase();
  if (subtype.length === 0) return [];
  const repeatCount = Number(textOf(child(element, "repeatCount")));
  const times = Number.isInteger(repeatCount) && repeatCount >= 2 ? repeatCount : undefined;
  const style = barlineStyle(subtype);
  if (subtype === "start-repeat" || subtype === "startrepeat") return [makeBarline({ location: "left", repeat: { direction: "forward", ...(times === undefined ? {} : { times }) }, ...(style === undefined ? {} : { style }) })];
  if (subtype === "end-repeat" || subtype === "endrepeat") return [makeBarline({ location: "right", repeat: { direction: "backward", ...(times === undefined ? {} : { times }) }, ...(style === undefined ? {} : { style }) })];
  if (subtype === "end-start-repeat" || subtype === "endstartrepeat") {
    return [
      makeBarline({ location: "left", repeat: { direction: "forward" }, ...(style === undefined ? {} : { style }) }),
      makeBarline({ location: "right", repeat: { direction: "backward", ...(times === undefined ? {} : { times }) }, ...(style === undefined ? {} : { style }) }),
    ];
  }
  return [makeBarline({ location: "right", ...(style === undefined ? {} : { style }) })];
}

function voltaBarlines(node: XmlElement): readonly Barline[] {
  if (attribute(node, "type") !== "Volta") return [];
  const starts = child(node, "next") !== undefined;
  const stops = child(node, "prev") !== undefined;
  const detail = child(node, "Volta");
  const text = (textOf(child(detail, "beginText")) || textOf(child(detail, "text")) || textOf(child(detail, "ending"))).trim();
  const number = text.replace(/[^0-9,]/g, "") || "1";
  const type = starts ? "start" : stops ? "stop" : undefined;
  if (type === undefined) return [];
  return [makeBarline({ location: type === "start" ? "left" : "right", endings: [{ number, type }] })];
}

function sameClef(left: Clef, right: Clef): boolean {
  return left.sign === right.sign && (left.line ?? 0) === (right.line ?? 0) && (left.octaveChange ?? 0) === (right.octaveChange ?? 0);
}

function ledgerLinesFor(pitch: Pitch, clef: Clef): number {
  const step = staffStep(pitch, clef);
  if (step > 4) return Math.floor(step - 4);
  if (step < 0) return Math.floor(-step);
  return 0;
}

/** MuseScore writes no bar-1 clef when the staff opens on its default. The notes before the first
 *  explicit clef are the only source evidence for that default, so the reader scores each candidate
 *  by the ledger lines it would force and keeps the declared clef when it ties. */
function inferInitialClef(staff: XmlElement, declared: Clef | undefined, diagnostics: Diagnostic[], staffNumber: number): Clef {
  const measures = children(staff, "Measure");
  const firstClefMeasure = measures.findIndex((measure) => descendants(measure, "Clef").length > 0);
  if (firstClefMeasure === 0) return declared ?? makeClef("G", 2);
  const limit = firstClefMeasure < 0 ? measures.length : firstClefMeasure;
  const pitches: Pitch[] = [];
  for (let index = 0; index < limit; index += 1) {
    for (const note of descendants(measures[index], "Note")) {
      const midi = Number(textOf(child(note, "pitch")));
      if (Number.isInteger(midi) && midi >= 0 && midi <= 127) pitches.push(midiToPitch(midi));
    }
  }
  const candidates: Clef[] = [];
  for (const clef of [declared, makeClef("G", 2), makeClef("F", 4)]) {
    if (clef !== undefined && !candidates.some((candidate) => sameClef(candidate, clef))) candidates.push(clef);
  }
  if (pitches.length === 0) {
    if (declared === undefined) {
      diagnostics.push({ code: "MSCX_CLEF_AMBIGUOUS", severity: "warning", message: `MuseScore staff ${staffNumber} has no clef and no notes before its first clef change; treble is used` });
    }
    return declared ?? makeClef("G", 2);
  }
  const scored = candidates.map((clef) => ({ clef, cost: pitches.reduce((total, pitch) => total + ledgerLinesFor(pitch, clef), 0) }));
  const best = Math.min(...scored.map((entry) => entry.cost));
  const winners = scored.filter((entry) => entry.cost === best);
  if (declared !== undefined && winners.some((entry) => sameClef(entry.clef, declared))) return declared;
  if (winners.length > 1) {
    diagnostics.push({ code: "MSCX_CLEF_AMBIGUOUS", severity: "warning", message: `MuseScore staff ${staffNumber} has no clef and its notes do not decide the initial clef; ${winners[0]!.clef.sign}${winners[0]!.clef.line ?? ""} is used` });
  }
  return winners[0]!.clef;
}

function parseStaff(staff: XmlElement, staffNumber: number, division: number, diagnostics: Diagnostic[], defaultClef?: Clef): Measure[] {
  const measures: Measure[] = [];
  const tieIds = new Set<string>();
  const slurIds = new Set<string>();
  let absoluteTick = 0;
  let clef: Clef = defaultClef ?? makeClef("G", 2);
  let key = makeKey(0);
  let time = makeTime(4, 4);
  for (const [measureIndex, measureElement] of children(staff, "Measure").entries()) {
    const measureStartTick = absoluteTick;
    const firstVoice = children(measureElement, "voice")[0];
    const attributeContainer = firstVoice ?? measureElement;
    let measureStartClef = clef;
    const directClef = children(measureElement, "voice").length === 0 ? undefined : parseClef(child(measureElement, "Clef"));
    if (directClef !== undefined) {
      clef = directClef;
      measureStartClef = directClef;
    }
    const keyChange = parseKey(child(attributeContainer, "KeySig")) ?? parseKey(child(measureElement, "KeySig"));
    if (keyChange !== undefined) key = keyChange;
    const timeChange = parseTime(child(attributeContainer, "TimeSig")) ?? parseTime(child(measureElement, "TimeSig"));
    if (timeChange !== undefined) time = timeChange;
    const measureLength = fraction(time.beats, time.beatUnit);
    const breakElement = child(measureElement, "LayoutBreak");
    const breakSubtype = breakElement === undefined ? undefined : textOf(child(breakElement, "subtype"));
    const layoutBreak = breakSubtype === "page" ? "page" : breakSubtype === "line" ? "system" : undefined;
    const multiRestText = textOf(child(measureElement, "multiMeasureRest"));
    const multiRestCount = multiRestText === undefined ? undefined : Number(multiRestText);
    const multiMeasureRest = multiRestCount !== undefined && Number.isInteger(multiRestCount) && multiRestCount > 1 ? multiRestCount : undefined;
    const voices: Voice[] = [];
    const directions: Direction[] = [];
    const chordSymbols: ChordSymbol[] = [];
    const figuredBass: FiguredBass[] = [];
    const navigation: NavigationControl[] = [];
    const instrumentChanges: InstrumentChange[] = [];
    const barlines: Barline[] = [];
    const clefChanges: ClefChange[] = [];
    let measureTempo: ReturnType<typeof makeTempo> | undefined;
    const voiceElements = children(measureElement, "voice");
    const tracked = voiceElements.length === 0;
    const voiceContainers = tracked ? [measureElement] : voiceElements;
    const addNavigation = (node: XmlElement, position: ReturnType<typeof fraction>): void => {
      if (staffNumber !== 1) return;
      const parsed = parseNavigationElement(node, position);
      if (parsed !== undefined) navigation.push(parsed);
    };
    const addInstrumentChange = (node: XmlElement, position: ReturnType<typeof fraction>): void => {
      if (staffNumber !== 1) return;
      const id = `mscx-s${staffNumber}-m${measureIndex + 1}-ic${instrumentChanges.length + 1}`;
      const change = parseInstrumentChange(node, position, id);
      if (change === undefined) return;
      instrumentChanges.push(change);
      directions.push({ id: `${id}-text`, position, kind: "text", value: change.text ?? change.name, placement: "above" });
    };
    if (!tracked) {
      for (const node of measureElement.children) {
        if (typeof node === "string") continue;
        const name = localName(node.name);
        if (name === "Marker" || name === "Jump") addNavigation(node, fraction(0, 1));
        else if (name === "InstrumentChange") addInstrumentChange(node, fraction(0, 1));
      }
    }
    for (const container of [measureElement, ...voiceElements]) {
      for (const barlineElement of [...children(container, "BarLine"), ...children(container, "Barline")]) barlines.push(...barlineFromElement(barlineElement));
      for (const spanner of children(container, "Spanner")) barlines.push(...voltaBarlines(spanner));
    }
    const buckets = new Map<number, ScoreEvent[]>();
    const cursors = new Map<number, ReturnType<typeof fraction>>();
    let currentTrack = 0;
    let trackedEventIndex = 0;
    for (const [voiceIndex, voiceElement] of voiceContainers.entries()) {
      const events: ScoreEvent[] = [];
      let cursor = fraction(0, 1);
      let eventIndex = 0;
      const visit = (container: XmlElement, tuplet?: WrittenDuration["tuplet"]): void => {
        let activeTuplet = tuplet;
        for (const node of container.children) {
          if (typeof node === "string") continue;
          const name = localName(node.name);
          if (tracked && name === "track") {
            const track = Number(textOf(node));
            if (Number.isInteger(track) && track >= 0) currentTrack = track;
            continue;
          }
          if (tracked && name === "tick") {
            const tick = Number(textOf(node));
            if (Number.isFinite(tick)) cursors.set(currentTrack, fraction(tick - measureStartTick, division * 4));
            continue;
          }
          if (name === "Marker" || name === "Jump") {
            const track = tracked ? currentTrack : voiceIndex;
            addNavigation(node, tracked ? (cursors.get(track) ?? fraction(0, 1)) : cursor);
            continue;
          }
          if (name === "InstrumentChange") {
            const track = tracked ? currentTrack : voiceIndex;
            addInstrumentChange(node, tracked ? (cursors.get(track) ?? fraction(0, 1)) : cursor);
            continue;
          }
          if (name === "Spanner") {
            const track = tracked ? currentTrack : voiceIndex;
            const position = tracked ? (cursors.get(track) ?? fraction(0, 1)) : cursor;
            const direction = parseSpannerDirection(node, position, `mscx-s${staffNumber}-m${measureIndex + 1}-v${track + 1}-d${directions.length + 1}`);
            if (direction !== undefined) directions.push(direction);
            else {
              const type = attribute(node, "type") ?? "(missing)";
              if (!MUSESCORE_SPANNER_TYPES.has(type)) {
                diagnostics.push({ code: "MUSESCORE_UNSUPPORTED_SPANNER", severity: "warning", message: `MuseScore spanner ${type} is outside the score model`, ...(attribute(node, "id") === undefined ? {} : { path: attribute(node, "id")! }) });
              }
            }
            continue;
          }
          if (name === "Dynamic") {
            const subtype = textOf(child(node, "subtype"))?.trim();
            const value = subtype === "other-dynamics" ? textOf(child(node, "text"))?.trim() : subtype;
            if (value !== undefined && value.length > 0) {
              const track = tracked ? currentTrack : voiceIndex;
              const position = tracked ? (cursors.get(track) ?? fraction(0, 1)) : cursor;
              const placement = textOf(child(node, "placement"));
              directions.push({
                id: `mscx-s${staffNumber}-m${measureIndex + 1}-v${track + 1}-d${directions.length + 1}`,
                position, kind: "dynamic", value,
                ...(placement === "above" || placement === "below" ? { placement } : {}),
              });
            }
            continue;
          }
          if (name === "Tempo") {
            const value = Number(textOf(child(node, "tempo")));
            if (Number.isFinite(value) && value > 0) measureTempo = makeTempo(value * 60, 4);
            continue;
          }
          if (name === "Harmony") {
            const value = textOf(child(node, "name")) || textOf(child(node, "text")) || textOf(node);
            if (value.length > 0) {
              const track = tracked ? currentTrack : voiceIndex;
              const position = tracked ? (cursors.get(track) ?? fraction(0, 1)) : cursor;
              chordSymbols.push({ id: `mscx-s${staffNumber}-m${measureIndex + 1}-h${chordSymbols.length + 1}`, position, value: value.trim() });
            }
            continue;
          }
          if (name === "FiguredBass") {
            const value = textOf(child(node, "text")) || textOf(node);
            if (value.length > 0) {
              const track = tracked ? currentTrack : voiceIndex;
              const position = tracked ? (cursors.get(track) ?? fraction(0, 1)) : cursor;
              figuredBass.push({ id: `mscx-s${staffNumber}-m${measureIndex + 1}-fb${figuredBass.length + 1}`, position, value: value.trim(), placement: "below" });
            }
            continue;
          }
          if (name === "StaffText" || name === "SystemText" || name === "RehearsalMark") {
            const value = textOf(child(node, "text"))?.trim();
            if (value !== undefined && value.length > 0) {
              const track = tracked ? currentTrack : voiceIndex;
              const position = tracked ? (cursors.get(track) ?? fraction(0, 1)) : cursor;
              const placement = textOf(child(node, "placement"));
              directions.push({
                id: `mscx-s${staffNumber}-m${measureIndex + 1}-v${track + 1}-d${directions.length + 1}`,
                position, kind: name === "RehearsalMark" ? "rehearsal" : "text", value,
                ...(placement === "above" || placement === "below" ? { placement } : {}),
              });
            }
            continue;
          }
          if (name === "Clef") {
            const parsed = parseClef(node);
            if (parsed === undefined) {
              diagnostics.push({ code: "MUSESCORE_UNSUPPORTED_CLEF", severity: "warning", message: `MuseScore clef ${textOf(child(node, "clefType")) || textOf(child(node, "concertClefType")) || "(missing)"} is not supported` });
            } else {
              const track = tracked ? currentTrack : voiceIndex;
              const position = tracked ? (cursors.get(track) ?? fraction(0, 1)) : cursor;
              const changed = clef.sign !== parsed.sign || clef.line !== parsed.line || clef.octaveChange !== parsed.octaveChange;
              if (changed) {
                if (compareFractions(position, fraction(0, 1)) === 0) measureStartClef = parsed;
                else if (!(tracked && compareFractions(position, measureLength) === 0)) clefChanges.push({ position, clef: parsed });
                clef = parsed;
              }
            }
            continue;
          }
          if (name === "Tuplet") {
            const ratio = tupletOf(node) ?? tuplet;
            if (children(node, "Chord").length > 0 || children(node, "Rest").length > 0) visit(node, ratio);
            else activeTuplet = ratio;
            continue;
          }
          if (name === "endTuplet") { activeTuplet = tuplet; continue; }
          if (name === "Chord" || name === "Rest") {
            const writtenDuration = durationOf(node, activeTuplet);
            const measureRest = name === "Rest" && textOf(child(node, "durationType")) === "measure";
            if (writtenDuration === undefined) {
              diagnostics.push({ code: "UNSUPPORTED_MUSESCORE_DURATION", severity: "warning", message: `MuseScore ${name} has an unsupported durationType` });
              continue;
            }
            const trackText = tracked ? textOf(child(node, "track")) : "";
            const explicitTrack = trackText === "" ? Number.NaN : Number(trackText);
            const track = Number.isInteger(explicitTrack) && explicitTrack >= 0 ? explicitTrack : currentTrack;
            if (tracked && Number.isInteger(explicitTrack) && explicitTrack >= 0) currentTrack = track;
            const tickText = tracked ? textOf(child(node, "tick")) : "";
            const explicitTick = tickText === "" ? Number.NaN : Number(tickText);
            const position = tracked
              ? (Number.isFinite(explicitTick) ? fraction(explicitTick - measureStartTick, division * 4) : (cursors.get(track) ?? fraction(0, 1)))
              : cursor;
            const statedDuration = durationFractionOf(node);
            const eventDuration = measureRest ? fraction(time.beats, time.beatUnit) : statedDuration ?? writtenDurationToFraction(writtenDuration);
            for (const childNode of node.children) {
              if (typeof childNode !== "string" && localName(childNode.name) === "InstrumentChange") addInstrumentChange(childNode, position);
            }
            const grace = name === "Chord" && isGrace(node);
            const voiceNumber = tracked ? (track % 4) + 1 : voiceIndex + 1;
            const sequence = tracked ? ++trackedEventIndex : ++eventIndex;
            const id = `mscx-s${staffNumber}-m${measureIndex + 1}-v${voiceNumber}-e${sequence}`;
            const staffMove = staffMoveOf(node);
            let event = name === "Rest"
              ? makeRest({ id, position, writtenDuration, ...(staffMove === undefined ? {} : { staffMove }) })
              : parseChord(node, id, position, writtenDuration, diagnostics, grace, tieIds, slurIds);
            if (event !== undefined && (measureRest || statedDuration !== undefined)) event = { ...event, duration: eventDuration, durationStated: true };
            if (event !== undefined) {
              if (tracked) {
                const bucket = buckets.get(track) ?? [];
                bucket.push(event);
                buckets.set(track, bucket);
              } else {
                events.push(event);
              }
            }
            if (!grace) {
              const next = addFractions(position, eventDuration);
              if (tracked) cursors.set(track, next);
              else cursor = next;
            }
          }
        }
      };
      visit(voiceElement);
      if (!tracked && events.length > 0) voices.push(makeVoice({ id: `mscx-s${staffNumber}-m${measureIndex + 1}-v${voiceIndex + 1}`, number: voiceIndex + 1, events }));
    }
    if (tracked) {
      for (const [track, events] of [...buckets.entries()].sort(([a], [b]) => a - b)) {
        const voiceNumber = (track % 4) + 1;
        voices.push(makeVoice({ id: `mscx-s${staffNumber}-m${measureIndex + 1}-v${voiceNumber}`, number: voiceNumber, events }));
      }
    }
    if (voices.length === 0) voices.push(makeVoice({ id: `mscx-s${staffNumber}-m${measureIndex + 1}-v1`, number: 1, events: [] }));
    const sortedClefChanges = [...clefChanges].sort((left, right) => left.position.numerator * right.position.denominator - right.position.numerator * left.position.denominator);
    measures.push(makeMeasure({
      id: `mscx-s${staffNumber}-m${measureIndex + 1}`, number: attribute(measureElement, "number") ?? String(measureIndex + 1),
      length: measureLength,
      ...(layoutBreak === undefined ? {} : { layoutBreak }),
      ...(multiMeasureRest === undefined ? {} : { multiMeasureRest }),
      attributes: makeAttributes({ clef: measureStartClef, ...(sortedClefChanges.length === 0 ? {} : { clefChanges: sortedClefChanges }), key, time, ...(measureTempo === undefined ? {} : { tempo: measureTempo }) }),
      voices,
      ...(directions.length === 0 ? {} : { directions }),
      ...(chordSymbols.length === 0 ? {} : { chordSymbols }),
      ...(figuredBass.length === 0 ? {} : { figuredBass }),
      ...(barlines.length === 0 ? {} : { barlines }),
      ...(navigation.length === 0 ? {} : { navigation }),
      ...(instrumentChanges.length === 0 ? {} : { instrumentChanges }),
    }));
    absoluteTick += Math.round((time.beats / time.beatUnit) * division * 4);
  }
  return measures;
}

function applyStaffMoves(stavesById: ReadonlyMap<number, ReturnType<typeof makeStaff>>, diagnostics: Diagnostic[]): Map<number, ReturnType<typeof makeStaff>> {
  const moves: { targetStaff: number; measureIndex: number; voiceNumber: number; event: ScoreEvent }[] = [];
  const cleaned = new Map<number, ReturnType<typeof makeStaff>>();
  for (const [staffNumber, staff] of stavesById) {
    const measures = staff.measures.map((measure, measureIndex) => {
      let changed = false;
      const voices = measure.voices.map((voice) => {
        const events = voice.events.filter((event) => {
          const move = event.staffMove;
          if (move === undefined || move === 0) return true;
          const targetStaff = staffNumber + move;
          if (!stavesById.has(targetStaff) || stavesById.get(targetStaff)?.measures[measureIndex] === undefined) {
            diagnostics.push({ code: "MUSESCORE_STAFF_MOVE_TARGET_MISSING", severity: "warning", message: `MuseScore staffMove ${move} from staff ${staffNumber} has no target staff` });
            return true;
          }
          moves.push({ targetStaff, measureIndex, voiceNumber: voice.number, event: { ...event, beamVoice: event.beamVoice ?? voice.number, beamStaff: event.beamStaff ?? staffNumber } });
          changed = true;
          return false;
        });
        return events.length === voice.events.length ? voice : makeVoice({ ...voice, events });
      });
      return changed ? { ...measure, voices } : measure;
    });
    cleaned.set(staffNumber, measures.every((measure, index) => measure === staff.measures[index]) ? staff : { ...staff, measures });
  }
  const assignedVoices = new Map<string, number>();
  for (const move of moves) {
    const target = cleaned.get(move.targetStaff);
    const measure = target?.measures[move.measureIndex];
    if (target === undefined || measure === undefined) continue;
    const voiceKey = `${move.targetStaff}:${move.measureIndex}:${move.voiceNumber}`;
    let targetVoice = assignedVoices.get(voiceKey);
    if (targetVoice === undefined) {
      targetVoice = Math.max(0, ...measure.voices.map((voice) => voice.number)) + 1;
      assignedVoices.set(voiceKey, targetVoice);
    }
    const voiceIndex = measure.voices.findIndex((voice) => voice.number === targetVoice);
    const voices = voiceIndex < 0
      ? [...measure.voices, makeVoice({ id: `mscx-moved-s${move.targetStaff}-m${move.measureIndex + 1}-v${targetVoice}`, number: targetVoice, events: [move.event] })]
      : measure.voices.map((voice) => voice.number === targetVoice
        ? { ...voice, events: [...voice.events, move.event].sort((left, right) => compareFractions(left.position, right.position)) }
        : voice);
    cleaned.set(move.targetStaff, { ...target, measures: target.measures.map((candidate, index) => index === move.measureIndex ? { ...candidate, voices } : candidate) });
  }
  return cleaned;
}

function resolveNavigationTargets(parts: readonly ReturnType<typeof makePart>[]): readonly ReturnType<typeof makePart>[] {
  const staffOneMeasures = parts[0]?.staves.find((staff) => staff.number === 1)?.measures ?? parts[0]?.staves[0]?.measures ?? [];
  const segnoTarget = staffOneMeasures.find((measure) => measure.navigation?.some((control) => control.kind === "segno"))?.id;
  const codaTarget = staffOneMeasures.find((measure) => measure.navigation?.some((control) => control.kind === "coda"))?.id;
  return parts.map((part) => ({
    ...part,
    staves: part.staves.map((staff) => ({
      ...staff,
      measures: staff.measures.map((measure) => {
        if (measure.navigation === undefined) return measure;
        const resolved = measure.navigation.map((control) => {
          const targetId = control.kind === "dal-segno" ? segnoTarget : control.kind === "to-coda" ? codaTarget : undefined;
          return targetId === undefined || control.targetId !== undefined ? control : { ...control, targetId };
        });
        return resolved.some((control, index) => control !== measure.navigation?.[index]) ? { ...measure, navigation: resolved } : measure;
      }),
    })),
  }));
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
  const defaultClefs = new Map<number, Clef>();
  for (const partElement of children(scoreElement, "Part")) {
    const partStaffIds = children(partElement, "Staff")
      .map((staffMeta) => Number(attribute(staffMeta, "id")))
      .filter((id) => Number.isInteger(id));
    for (const staffMeta of children(partElement, "Staff")) {
      const id = Number(attribute(staffMeta, "id"));
      if (!Number.isInteger(id) || defaultClefs.has(id)) continue;
      const text = textOf(child(staffMeta, "defaultClef")).trim();
      if (text.length === 0) continue;
      const clef = parseClefText(text);
      if (clef === undefined) {
        diagnostics.push({ code: "MUSESCORE_UNSUPPORTED_DEFAULT_CLEF", severity: "warning", message: `MuseScore defaultClef ${text} on staff ${id} is not supported; treble is used` });
      } else {
        defaultClefs.set(id, clef);
      }
    }
    for (const instrument of children(partElement, "Instrument")) {
      for (const clefElement of children(instrument, "clef")) {
        const staffIndex = Number(attribute(clefElement, "staff") ?? "1");
        const id = partStaffIds[staffIndex - 1];
        const text = textOf(clefElement).trim();
        if (!Number.isInteger(staffIndex) || id === undefined) {
          diagnostics.push({ code: "MUSESCORE_UNSUPPORTED_INSTRUMENT_CLEF", severity: "warning", message: `MuseScore instrument clef staff ${attribute(clefElement, "staff") ?? "(missing)"} does not name a staff in this part` });
          continue;
        }
        if (text.length === 0 || defaultClefs.has(id)) continue;
        const clef = parseClefText(text);
        if (clef === undefined) {
          diagnostics.push({ code: "MUSESCORE_UNSUPPORTED_INSTRUMENT_CLEF", severity: "warning", message: `MuseScore instrument clef ${text} on staff ${id} is not supported; treble is used` });
        } else {
          defaultClefs.set(id, clef);
        }
      }
    }
  }
  const staffElements = children(scoreElement, "Staff");
  if (staffElements.length === 0) {
    diagnostics.push({ code: "MUSESCORE_NO_STAVES", severity: "error", message: "MuseScore score has no Staff elements" });
    return { format: "mscx", diagnostics };
  }
  const divisionText = Number(textOf(child(scoreElement, "Division")));
  const division = Number.isFinite(divisionText) && divisionText > 0 ? divisionText : 480;
  const stavesById = new Map<number, ReturnType<typeof makeStaff>>();
  for (const [index, staff] of staffElements.entries()) {
    const number = Number(attribute(staff, "id") ?? index + 1);
    if (!Number.isInteger(number) || number < 1 || stavesById.has(number)) {
      diagnostics.push({ code: "INVALID_MUSESCORE_STAFF_ID", severity: "warning", message: `MuseScore Staff id ${attribute(staff, "id") ?? "(missing)"} is invalid or repeated` });
      continue;
    }
    const initialClef = inferInitialClef(staff, defaultClefs.get(number), diagnostics, number);
    stavesById.set(number, makeStaff({ id: `mscx-staff-${number}`, number, measures: parseStaff(staff, number, division, diagnostics, initialClef) }));
  }
  if (stavesById.size === 0) {
    diagnostics.push({ code: "MUSESCORE_NO_READABLE_STAVES", severity: "error", message: "MuseScore has no readable Staff element" });
    return { format: "mscx", diagnostics };
  }
  const movedStaves = applyStaffMoves(stavesById, diagnostics);
  const partElements = children(scoreElement, "Part");
  const assigned = new Set<number>();
  const partInfos: { name: string; instrumentId: string; program?: number; channel?: number; percussion?: boolean; staves: ReturnType<typeof makeStaff>[]; additionalInstruments?: ReturnType<typeof makeInstrument>[] }[] = [];
  const instrumentNameOf = (partElement: XmlElement): string => {
    const direct = singleLineText(textOf(child(partElement, "trackName")));
    if (direct.length > 0) return direct;
    const instrument = child(partElement, "Instrument");
    return singleLineText(textOf(child(instrument, "trackName")) || textOf(child(instrument, "longName")) || textOf(child(instrument, "shortName")) || textOf(child(instrument, "instrumentId")));
  };
  const programOf = (partElement: XmlElement): number | undefined => {
    const instrument = child(partElement, "Instrument");
    const channel = child(instrument, "Channel");
    const value = attribute(child(instrument, "program"), "value") ?? attribute(child(channel, "program"), "value");
    const program = value === undefined ? Number.NaN : Number(value);
    return Number.isInteger(program) && program >= 0 && program <= 127 ? program : undefined;
  };
  const channelOf = (partElement: XmlElement): number | undefined => {
    const channelElement = child(child(partElement, "Instrument"), "Channel");
    const channelText = textOf(child(channelElement, "channel")).trim();
    const channel = channelText === "" ? Number.NaN : Number(channelText);
    return Number.isInteger(channel) && channel >= 0 && channel <= 15 ? channel : undefined;
  };
  const percussionOf = (name: string, channel: number | undefined): boolean => /drum|percussion|kit|snare|cymbal/i.test(name) || channel === 9;
  for (const [index, partElement] of partElements.entries()) {
    const ids = children(partElement, "Staff").flatMap((staff) => {
      const id = Number(attribute(staff, "id"));
      return Number.isInteger(id) ? [id] : [];
    });
    const staves = ids.flatMap((id) => {
      const staff = movedStaves.get(id);
      if (staff === undefined || assigned.has(id)) return [];
      assigned.add(id);
      return [staff];
    });
    if (staves.length === 0) {
      diagnostics.push({ code: "MUSESCORE_PART_WITHOUT_STAVES", severity: "warning", message: `MuseScore Part ${index + 1} does not name a readable staff` });
      continue;
    }
    const name = instrumentNameOf(partElement) || `MuseScore part ${index + 1}`;
    const program = programOf(partElement);
    const channel = channelOf(partElement);
    const instrumentNumber = partInfos.length + 1;
    const additionalInstruments = children(partElement, "Instrument").slice(1).map((instrument, extraIndex) => {
      const instrumentName = singleLineText(textOf(child(instrument, "trackName")) || textOf(child(instrument, "longName")) || textOf(child(instrument, "shortName")) || textOf(child(instrument, "instrumentId"))) || `${name} ${extraIndex + 2}`;
      const programValue = attribute(child(instrument, "program"), "value") ?? attribute(child(child(instrument, "Channel"), "program"), "value");
      const extraProgram = programValue === undefined ? Number.NaN : Number(programValue);
      const channelText = textOf(child(child(instrument, "Channel"), "channel")).trim();
      const extraChannel = channelText === "" ? Number.NaN : Number(channelText);
      return makeInstrument({
        id: `mscx-instrument-${instrumentNumber}-${extraIndex + 2}`, name: instrumentName,
        ...(percussionOf(instrumentName, Number.isInteger(extraChannel) ? extraChannel : undefined) ? { percussion: true } : {}),
        ...(Number.isInteger(extraProgram) && extraProgram >= 0 && extraProgram <= 127 ? { midiProgram: extraProgram } : {}),
        ...(Number.isInteger(extraChannel) && extraChannel >= 0 && extraChannel <= 15 ? { midiChannel: extraChannel } : {}),
      });
    });
    partInfos.push({
      name, instrumentId: `mscx-instrument-${instrumentNumber}`,
      ...(program === undefined ? {} : { program }),
      ...(channel === undefined ? {} : { channel }),
      ...(percussionOf(name, channel) ? { percussion: true } : {}),
      staves,
      ...(additionalInstruments.length === 0 ? {} : { additionalInstruments }),
    });
  }
  for (const [number, staff] of movedStaves) {
    if (assigned.has(number)) continue;
    partInfos.push({
      name: `MuseScore staff ${number}`,
      instrumentId: `mscx-instrument-${partInfos.length + 1}`,
      staves: [staff],
    });
  }
  if (partInfos.length === 0) {
    partInfos.push({ name: "MuseScore part", instrumentId: "mscx-instrument-1", staves: [...movedStaves.values()] });
  }
  const parts = resolveNavigationTargets(partInfos.map((info, index) => makePart({
    id: `mscx-part-${index + 1}`, name: info.name, instrumentId: info.instrumentId, staves: info.staves,
  })));
  const changedInstruments = new Map<string, ReturnType<typeof makeInstrument>>();
  for (const staff of movedStaves.values()) {
    for (const measure of staff.measures) {
      for (const change of measure.instrumentChanges ?? []) {
        if (changedInstruments.has(change.instrumentId)) continue;
        changedInstruments.set(change.instrumentId, makeInstrument({
          id: change.instrumentId, name: change.name,
          ...(change.percussion === true ? { percussion: true } : {}),
          ...(change.midiProgram === undefined ? {} : { midiProgram: change.midiProgram }),
          ...(change.midiChannel === undefined ? {} : { midiChannel: change.midiChannel }),
        }));
      }
    }
  }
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
    instruments: [
      ...partInfos.flatMap((info) => [
        makeInstrument({
          id: info.instrumentId, name: info.name,
          ...(info.percussion === true ? { percussion: true } : {}),
          ...(info.program === undefined ? {} : { midiProgram: info.program }),
          ...(info.channel === undefined ? {} : { midiChannel: info.channel }),
        }),
        ...(info.additionalInstruments ?? []),
      ]),
      ...changedInstruments.values(),
    ],
    parts,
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
