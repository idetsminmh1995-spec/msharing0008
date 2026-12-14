import type { Fraction } from "../fraction.js";
import { pitchToMidi, type Pitch } from "../pitch.js";
import type { DurationBase } from "../duration.js";
import type {
  Barline, ChordFrame, ChordTone, Clef, Diagnostic, Direction, Instrument, KeySignature, Lyric, Measure,
  NoteEvent, Part, PartGroup, ScoreDocument, ScoreEvent, Staff, Tempo, TimeSignature,
} from "../model.js";
import { validateScore } from "../validate.js";

export interface MusicXmlExportOptions {
  /** MusicXML divisions per quarter note. Derived from the score when omitted. */
  readonly divisions?: number;
}

export interface MusicXmlExportResult {
  readonly text?: string;
  readonly diagnostics: readonly Diagnostic[];
}

const TYPE_NAMES: Readonly<Record<DurationBase, string>> = {
  1: "whole", 2: "half", 4: "quarter", 8: "eighth", 16: "16th", 32: "32nd", 64: "64th", 128: "128th",
};
const STEP_INDEX: Readonly<Record<string, number>> = { C: 0, D: 1, E: 2, F: 3, G: 4, A: 5, B: 6 };

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function attr(name: string, value: string | number | undefined): string {
  return value === undefined ? "" : ` ${name}="${escapeXml(String(value))}"`;
}

function element(name: string, children = "", attributes = ""): string {
  return children.length === 0 ? `<${name}${attributes}/>` : `<${name}${attributes}>${children}</${name}>`;
}

function numberText(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return Math.abs(value - Math.round(value)) < 1e-9 ? String(Math.round(value)) : String(value);
}

function gcd(left: number, right: number): number {
  let a = Math.abs(left);
  let b = Math.abs(right);
  while (b !== 0) [a, b] = [b, a % b];
  return a === 0 ? 1 : a;
}

function lcm(left: number, right: number): number {
  return Math.abs(left * right) / gcd(left, right);
}

function fractionTicks(value: Fraction, divisions: number, path: string, diagnostics: Diagnostic[]): number {
  const numerator = value.numerator * divisions * 4;
  const rounded = Math.round(numerator / value.denominator);
  if (Math.abs(numerator / value.denominator - rounded) > 1e-9) {
    diagnostics.push({ code: "MUSICXML_EXPORT_DURATION_ROUNDED", severity: "warning", message: `Fraction ${value.numerator}/${value.denominator} does not land on the divisions grid`, path });
  }
  return rounded;
}

function computeDivisions(score: ScoreDocument, requested: number | undefined, diagnostics: Diagnostic[]): number {
  if (requested !== undefined) {
    if (Number.isInteger(requested) && requested > 0 && requested <= 16384) return requested;
    diagnostics.push({ code: "MUSICXML_EXPORT_INVALID_DIVISIONS", severity: "warning", message: "divisions must be an integer from 1 to 16384; the score-derived value is used" });
  }
  let result = 1;
  for (const part of score.parts) {
    for (const staff of part.staves) {
      for (const measure of staff.measures) {
        for (const voice of measure.voices) {
          for (const event of voice.events) {
            result = lcm(result, event.position.denominator);
            result = lcm(result, event.duration.denominator);
            if (result > 16384) {
              diagnostics.push({ code: "MUSICXML_EXPORT_DIVISIONS_LIMITED", severity: "warning", message: "Exact durations require more than 16384 divisions; 16384 is used and values may be rounded" });
              return 16384;
            }
          }
        }
      }
    }
  }
  return Math.max(1, result);
}

function instrumentFor(score: ScoreDocument, part: Part): Instrument | undefined {
  return score.instruments.find((instrument) => instrument.id === part.instrumentId);
}

function partIsPercussion(score: ScoreDocument, part: Part): boolean {
  return instrumentFor(score, part)?.percussion === true
    || /drum|drums|kit|percussion|cymbal|snare|hi.?hat/i.test(part.name)
    || part.staves.some((staff) => staff.measures.some((measure) => measure.attributes?.clef?.sign === "percussion"));
}

interface TransposeInfo { readonly chromatic: number; readonly diatonic: number }

function transposeForStaff(staff: Staff, diagnostics: Diagnostic[]): TransposeInfo | undefined {
  let found: TransposeInfo | undefined;
  let mixed = false;
  for (const measure of staff.measures) {
    for (const voice of measure.voices) {
      for (const event of voice.events) {
        if (event.kind === "rest") continue;
        const tones = event.kind === "note" ? [event] : event.tones;
        for (const tone of tones) {
          const chromatic = pitchToMidi(tone.soundingPitch) - pitchToMidi(tone.pitch);
          const diatonic = (tone.soundingPitch.octave * 7 + (STEP_INDEX[tone.soundingPitch.step] ?? 0))
            - (tone.pitch.octave * 7 + (STEP_INDEX[tone.pitch.step] ?? 0));
          if (chromatic === 0 && diatonic === 0) continue;
          if (found === undefined) found = { chromatic, diatonic };
          else if (found.chromatic !== chromatic || found.diatonic !== diatonic) mixed = true;
        }
      }
    }
  }
  if (mixed) {
    diagnostics.push({ code: "MUSICXML_EXPORT_TRANSPOSE_MIXED", severity: "warning", message: `Staff ${staff.id} has several written/sounding intervals; no <transpose> is written` });
    return undefined;
  }
  return found;
}

function clefXml(clef: Clef, number: number): string {
  return element("clef", [
    element("sign", escapeXml(clef.sign)),
    clef.line === undefined ? "" : element("line", String(clef.line)),
    clef.octaveChange === undefined ? "" : element("clef-octave-change", String(clef.octaveChange)),
  ].join(""), attr("number", number));
}

function keyXml(key: KeySignature, number: number): string {
  return element("key", [
    element("fifths", String(key.fifths)),
    key.mode === undefined ? "" : element("mode", key.mode),
  ].join(""), attr("number", number));
}

function timeXml(time: TimeSignature, number: number): string {
  const beats = time.beatsDisplay === undefined || time.beatsDisplay.length === 0 ? String(time.beats) : time.beatsDisplay.join("+");
  return element("time", [element("beats", beats), element("beat-type", String(time.beatUnit))].join(""), `${attr("number", number)}${attr("symbol", time.symbol)}`);
}

function staffDetailsXml(staff: Staff, part: Part, number: number): string {
  const lines = staff.lines;
  const setup = part.stringSetup;
  const tuning = setup === undefined ? "" : setup.tuning.map((tone, index) => element("staff-tuning", [
    element("tuning-step", tone.step),
    tone.alter === 0 ? "" : element("tuning-alter", String(tone.alter)),
    element("tuning-octave", String(tone.octave)),
  ].join(""), attr("line", index + 1))).join("");
  const capo = setup?.capo === undefined || setup.capo === 0 ? "" : element("capo", String(setup.capo));
  if (lines === undefined && tuning.length === 0) return "";
  return element("staff-details", [
    lines === undefined ? "" : element("staff-lines", String(lines)),
    tuning,
    capo,
  ].join(""), attr("number", number));
}

function tempoDirectionXml(tempo: Tempo): string {
  const unit = TYPE_NAMES[tempo.beatUnit as DurationBase] ?? "quarter";
  const dots = Array.from({ length: Math.max(0, tempo.dots ?? 0) }, () => element("beat-unit-dot")).join("");
  return element("direction", element("direction-type", element("metronome", [
    element("beat-unit", unit), dots, element("per-minute", String(tempo.beatsPerMinute)),
  ].join(""))), attr("placement", "above"));
}

function pitchXml(tonePitch: Pitch): string {
  return element("pitch", [
    element("step", tonePitch.step),
    tonePitch.alter === 0 ? "" : element("alter", String(tonePitch.alter)),
    element("octave", String(tonePitch.octave)),
  ].join(""));
}

function unpitchedXml(tonePitch: Pitch): string {
  return element("unpitched", [element("display-step", tonePitch.step), element("display-octave", String(tonePitch.octave))].join(""));
}

function accidentalXml(value: "normal" | "cautionary" | "editorial" | "parentheses", alter: number): string {
  const text = alter > 0 ? "#".repeat(alter) : alter < 0 ? "b".repeat(-alter) : "natural";
  return element("accidental", escapeXml(text), `${attr("parentheses", value === "parentheses" ? "yes" : undefined)}${attr("cautionary", value === "cautionary" ? "yes" : undefined)}${attr("editorial", value === "editorial" ? "yes" : undefined)}`);
}

function durationXml(event: ScoreEvent, divisions: number, diagnostics: Diagnostic[]): string {
  if (event.grace === true) return "";
  return element("duration", String(fractionTicks(event.duration, divisions, `event ${event.id}`, diagnostics)));
}

function writtenDurationXml(event: ScoreEvent): string {
  const written = event.writtenDuration;
  const body = [element("type", TYPE_NAMES[written.base]), ...Array.from({ length: Math.max(0, written.dots ?? 0) }, () => element("dot"))];
  if (written.tuplet !== undefined) {
    body.push(element("time-modification", [element("actual-notes", String(written.tuplet.actual)), element("normal-notes", String(written.tuplet.normal))].join("")));
  }
  return body.join("");
}

function lyricXml(lyrics: readonly Lyric[] | undefined): string {
  return (lyrics ?? []).map((lyric) => element("lyric", [
    lyric.syllabic === undefined ? "" : element("syllabic", lyric.syllabic),
    element("text", escapeXml(lyric.text)),
    lyric.extend === undefined ? "" : element("extend", "", attr("type", lyric.extend)),
  ].join(""), `${attr("number", lyric.verse)}${attr("placement", lyric.placement)}`)).join("");
}

function articulationXml(name: string, placement: string | undefined): string {
  if (name.startsWith("fermata-")) {
    return element("fermata", "", `${attr("type", name.slice("fermata-".length))}${attr("placement", placement)}`);
  }
  if (name === "fermata") return element("fermata", "", attr("placement", placement));
  if (name.startsWith("breath-mark-")) return element("breath-mark", "", `${attr("value", name.slice("breath-mark-".length))}${attr("placement", placement)}`);
  return element(name, "", attr("placement", placement));
}

function ornamentsXml(event: ScoreEvent): string {
  if (event.kind === "rest") return "";
  const children = (event.ornaments ?? []).map((name) => {
    const placement = event.ornamentPlacements?.[name];
    const elementName = name === "trill" ? "trill-mark" : name === "turn-slash" ? "turn" : name;
    return elementName === "turn"
      ? element("turn", "", `${attr("slash", "yes")}${attr("placement", placement)}`)
      : element(elementName, "", attr("placement", placement));
  });
  for (const line of event.wavyLines ?? []) children.push(element("wavy-line", "", `${attr("type", line.type)}${attr("number", line.number)}`));
  return children.length === 0 ? "" : element("ornaments", children.join(""));
}

function technicalXml(event: ScoreEvent, tone: ChordTone | NoteEvent | undefined): string {
  if (event.kind === "rest" || tone === undefined) return "";
  const stringNumber = tone.string ?? event.string;
  const fret = tone.fret ?? event.fret;
  const values: string[] = [];
  if (stringNumber !== undefined) values.push(element("string", String(stringNumber)));
  if (fret !== undefined) values.push(element("fret", String(fret)));
  for (const fingering of event.fingering ?? []) values.push(element("fingering", escapeXml(fingering)));
  for (const technique of event.guitarTechniques ?? []) {
    if (technique.kind === "bend") values.push(element("bend", technique.alter === undefined ? "" : element("bend-alter", numberText(technique.alter)), `${attr("type", technique.type)}${attr("number", technique.number)}`));
    else if (technique.kind === "whammy-bar") values.push(element("whammy", technique.alter === undefined ? "" : element("whammy-bar", numberText(technique.alter)), `${attr("type", technique.type)}${attr("number", technique.number)}`));
    else values.push(element(technique.kind, escapeXml(technique.text ?? ""), `${attr("type", technique.type)}${attr("number", technique.number)}${attr("direction", technique.direction)}${attr("hand", technique.hand)}${attr("placement", technique.placement)}`));
  }
  return values.length === 0 ? "" : element("technical", values.join(""));
}

function notationXml(event: ScoreEvent, tone: ChordTone | NoteEvent | undefined, first: boolean): string {
  if (event.kind === "rest") return "";
  const children: string[] = [];
  const tie = tone?.tie;
  if (tie?.start === true) children.push(element("tied", "", attr("type", "start")));
  if (tie?.stop === true) children.push(element("tied", "", attr("type", "stop")));
  if (first && event.slur !== undefined) {
    if (event.slur.start === true) children.push(element("slur", "", `${attr("type", "start")}${attr("number", event.slur.number)}${attr("placement", event.slur.placement)}`));
    if (event.slur.stop === true) children.push(element("slur", "", `${attr("type", "stop")}${attr("number", event.slur.number)}${attr("placement", event.slur.placement)}`));
  }
  if (first) {
    const articulations = (event.articulations ?? []).map((name) => articulationXml(name, event.articulationPlacements?.[name]));
    const fermatas = articulations.filter((value) => value.startsWith("<fermata"));
    const rest = articulations.filter((value) => !value.startsWith("<fermata"));
    if (rest.length > 0) children.push(element("articulations", rest.join("")));
    children.push(...fermatas);
    children.push(ornamentsXml(event));
    if ((event.dynamics ?? []).length > 0) {
      const values = (event.dynamics ?? []).map((dynamic) => element(dynamic.value, "", attr("placement", dynamic.placement)));
      children.push(element("dynamics", values.join("")));
    }
    if (event.arpeggio !== undefined) children.push(element("arpeggiate", "", `${attr("direction", event.arpeggio.direction)}${attr("number", event.arpeggio.number)}`));
    if (event.nonArpeggiate !== undefined) children.push(element("non-arpeggiate", "", `${attr("direction", event.nonArpeggiate.direction)}${attr("number", event.nonArpeggiate.number)}`));
    if (event.tremolo !== undefined) children.push(element("tremolo", String(event.tremolo.marks), attr("type", event.tremolo.type)));
    if (event.glissando !== undefined) children.push(element("glissando", escapeXml(event.glissando.text ?? ""), `${attr("type", event.glissando.type)}${attr("line-type", event.glissando.lineType)}${attr("number", event.glissando.number)}`));
  }
  const technical = technicalXml(event, tone);
  if (technical.length > 0) children.push(technical);
  return children.length === 0 ? "" : element("notations", children.join(""));
}

interface PartWriteContext {
  readonly part: Part;
  readonly partId: string;
  readonly scoreInstrumentId: string;
  readonly percussion: boolean;
  readonly percussionByMidi: ReadonlyMap<number, string>;
  readonly transposeByStaff: ReadonlyMap<number, TransposeInfo>;
  readonly instrument?: Instrument;
}

function toneXml(
  event: ScoreEvent,
  tone: ChordTone | NoteEvent | undefined,
  toneIndex: number,
  staffNumber: number,
  voiceNumber: number,
  divisions: number,
  context: PartWriteContext,
  diagnostics: Diagnostic[],
): string {
  if (event.kind === "rest") {
    const display = event.displayPitch === undefined
      ? element("rest")
      : element("rest", [element("display-step", event.displayPitch.step), element("display-octave", String(event.displayPitch.octave))].join(""));
    return element("note", [
      event.grace === true ? element("grace", "", attr("slash", event.graceSlash === true ? "yes" : undefined)) : "",
      display,
      durationXml(event, divisions, diagnostics),
      element("voice", String(voiceNumber)),
      writtenDurationXml(event),
      element("staff", String(staffNumber)),
    ].join(""));
  }
  const tonePitch = tone?.pitch;
  if (tonePitch === undefined) return "";
  const soundingPitch = tone?.soundingPitch ?? tonePitch;
  const midi = Math.max(0, Math.min(127, pitchToMidi(soundingPitch)));
  const instrumentId = context.percussion ? context.percussionByMidi.get(midi) : context.scoreInstrumentId;
  const tie = tone?.tie;
  const notehead = tone?.notehead ?? (event.kind === "note" ? event.notehead : undefined);
  const headParentheses = tone?.noteheadParentheses === true || (event.kind === "note" && event.noteheadParentheses === true);
  const displayNotehead = notehead === undefined && headParentheses ? "normal" : notehead;
  const accidental = tone?.accidentalDisplay ?? (event.kind === "note" ? event.accidentalDisplay : undefined);
  const beam = event.beam === undefined ? "" : (() => {
    const separator = event.beam.indexOf(":");
    const numberPart = separator < 0 ? "1" : event.beam.slice(0, separator);
    const state = separator < 0 ? event.beam : event.beam.slice(separator + 1);
    return element("beam", escapeXml(state), attr("number", numberPart));
  })();
  return element("note", [
    toneIndex > 0 ? element("chord") : "",
    event.grace === true ? element("grace", "", attr("slash", event.graceSlash === true ? "yes" : undefined)) : "",
    event.cue === true ? element("cue") : "",
    context.percussion ? unpitchedXml(tonePitch) : pitchXml(tonePitch),
    durationXml(event, divisions, diagnostics),
    tie?.start === true ? element("tie", "", attr("type", "start")) : "",
    tie?.stop === true ? element("tie", "", attr("type", "stop")) : "",
    instrumentId === undefined ? "" : element("instrument", "", attr("id", instrumentId)),
    element("voice", String(voiceNumber)),
    writtenDurationXml(event),
    event.stem === undefined ? "" : element("stem", event.stem),
    beam,
    displayNotehead === undefined ? "" : element("notehead", escapeXml(displayNotehead), attr("parentheses", headParentheses ? "yes" : undefined)),
    accidental === undefined ? "" : accidentalXml(accidental, tonePitch.alter),
    event.noteSize === undefined ? "" : element("note-size", String(Math.round(event.noteSize * 100))),
    element("staff", String(staffNumber)),
    notationXml(event, tone, toneIndex === 0),
    toneIndex === 0 ? lyricXml(event.lyrics) : "",
  ].join(""));
}

function barlineXml(barline: Barline): string {
  const children: string[] = [];
  if (barline.style !== undefined) children.push(element("bar-style", escapeXml(barline.style)));
  for (const ending of barline.endings ?? []) children.push(element("ending", "", `${attr("number", ending.number)}${attr("type", ending.type)}`));
  if (barline.repeat !== undefined) children.push(element("repeat", "", `${attr("direction", barline.repeat.direction)}${attr("times", barline.repeat.times)}`));
  return element("barline", children.join(""), attr("location", barline.location));
}

function directionXml(direction: Direction, divisions: number, diagnostics: Diagnostic[]): string {
  const offset = fractionTicks(direction.position, divisions, `direction ${direction.id}`, diagnostics);
  let type = "";
  if (direction.kind === "tempo") {
    const bpm = Number(direction.value);
    if (Number.isFinite(bpm) && bpm > 0) type = element("metronome", [element("beat-unit", "quarter"), element("per-minute", String(bpm))].join(""));
  } else if (direction.kind === "dynamic") {
    type = element("dynamics", /^[A-Za-z][A-Za-z0-9-]*$/.test(direction.value) ? element(direction.value) : element("other-dynamics", escapeXml(direction.value)));
  } else if (direction.kind === "text") {
    type = element("words", escapeXml(direction.value));
  } else if (direction.kind === "rehearsal") {
    type = element("rehearsal", escapeXml(direction.value));
  } else if (direction.kind === "hairpin") {
    type = element("wedge", "", attr("type", direction.value));
  } else if (direction.kind === "ottava") {
    const shift = direction.octaveShift;
    const size = shift?.size ?? Math.max(8, Number(direction.value) || 8);
    type = element("octave-shift", "", `${attr("type", shift?.type ?? "up")}${attr("size", size)}${attr("number", shift?.number)}`);
  } else if (direction.kind === "pedal") {
    type = element("pedal", "", `${attr("type", direction.pedal?.type ?? direction.value)}${attr("number", direction.pedal?.number)}${attr("line", direction.pedal?.line === true ? "yes" : undefined)}${attr("sign", direction.pedal?.sign === true ? "yes" : undefined)}`);
  }
  if (type.length === 0) return "";
  return element("direction", [element("direction-type", type), offset === 0 ? "" : element("offset", String(offset))].join(""), attr("placement", direction.placement));
}

function chordValueParts(value: string): { root: string; alter: number; suffix: string; bass?: string } | undefined {
  const match = /^([A-G])([#b]{0,2})(.*?)(?:\/([A-G])([#b]{0,2}))?$/.exec(value.trim());
  if (match === null) return undefined;
  const alterText = match[2] ?? "";
  const alter = alterText.startsWith("b") ? -alterText.length : alterText.length;
  const bass = match[4] === undefined ? undefined : `${match[4]}${match[5] ?? ""}`;
  return { root: match[1]!, alter, suffix: match[3] ?? "", ...(bass === undefined ? {} : { bass }) };
}

const CHORD_KINDS: Readonly<Record<string, string>> = {
  "": "major", m: "minor", "7": "dominant", maj7: "major-seventh", m7: "minor-seventh", dim7: "diminished-seventh",
  dim: "diminished", aug: "augmented", "6": "major-sixth", m6: "minor-sixth", sus2: "suspended-second", sus4: "suspended-fourth",
  "9": "dominant-ninth", maj9: "major-ninth", m9: "minor-ninth", "11": "dominant-11th", m11: "minor-11th", "13": "dominant-13th", m13: "minor-13th",
};

function harmonyXml(value: string, frame: ChordFrame | undefined, placement: "above" | "below" | undefined): string {
  const parsed = chordValueParts(value);
  if (parsed === undefined) return "";
  const kind = CHORD_KINDS[parsed.suffix];
  const body = [
    element("root", [element("root-step", parsed.root), parsed.alter === 0 ? "" : element("root-alter", String(parsed.alter))].join("")),
    kind === undefined ? element("kind", "other", attr("text", parsed.suffix)) : element("kind", kind),
    parsed.bass === undefined ? "" : element("bass", [element("bass-step", parsed.bass.slice(0, 1)), parsed.bass.length > 1 ? element("bass-alter", parsed.bass.slice(1).startsWith("b") ? String(-parsed.bass.slice(1).length) : String(parsed.bass.slice(1).length)) : ""].join("")),
    frame === undefined ? "" : element("frame", [
      element("frame-strings", String(frame.strings)),
      element("frame-frets", String(frame.frets)),
      frame.firstFret === undefined ? "" : element("first-fret", String(frame.firstFret)),
      ...frame.notes.map((note) => element("frame-note", [
        element("string", String(note.string)),
        element("fret", String(note.fret)),
        note.fingering === undefined ? "" : element("fingering", escapeXml(note.fingering)),
      ].join(""))),
    ].join("")),
  ].join("");
  return element("harmony", body, attr("placement", placement));
}

function measureXml(
  part: Part,
  measureIndex: number,
  divisions: number,
  context: PartWriteContext,
  diagnostics: Diagnostic[],
  previousTempo: Tempo | undefined,
): string {
  const staffMeasures = part.staves.map((staff) => staff.measures[measureIndex]);
  const primary = staffMeasures.find((measure) => measure !== undefined);
  if (primary === undefined) return "";
  const parts: string[] = [];
  const attributes: string[] = [element("divisions", String(divisions))];
  if (part.staves.length > 1) attributes.push(element("staves", String(part.staves.length)));
  for (const [staffIndex, staff] of part.staves.entries()) {
    const staffNumber = staffIndex + 1;
    const attributesValue = staff.measures[measureIndex]?.attributes;
    if (attributesValue?.key !== undefined) attributes.push(keyXml(attributesValue.key, staffNumber));
    if (attributesValue?.time !== undefined) attributes.push(timeXml(attributesValue.time, staffNumber));
    if (attributesValue?.clef !== undefined) attributes.push(clefXml(attributesValue.clef, staffNumber));
    const details = staffDetailsXml(staff, part, staffNumber);
    if (details.length > 0) attributes.push(details);
    const transpose = context.transposeByStaff.get(staffNumber);
    if (transpose !== undefined) attributes.push(element("transpose", [element("diatonic", String(transpose.diatonic)), element("chromatic", String(transpose.chromatic))].join(""), attr("number", staffNumber)));
  }
  if (primary.multiMeasureRest !== undefined) attributes.push(element("measure-style", element("multiple-rest", String(primary.multiMeasureRest))));
  parts.push(element("attributes", attributes.join("")));
  if (primary.layoutBreak !== undefined || primary.spacing !== undefined) {
    const printChildren: string[] = [];
    if (primary.spacing !== undefined) {
      printChildren.push(element("system-layout", [
        primary.spacing.systemDistance === undefined ? "" : element("system-distance", numberText(primary.spacing.systemDistance * 10)),
        primary.spacing.topSystemDistance === undefined ? "" : element("top-system-distance", numberText(primary.spacing.topSystemDistance * 10)),
      ].join("")));
      for (const [number, distance] of Object.entries(primary.spacing.staffDistances ?? {})) {
        printChildren.push(element("staff-layout", element("staff-distance", numberText(distance * 10)), attr("number", number)));
      }
    }
    parts.push(element("print", printChildren.join(""), `${attr("new-page", primary.layoutBreak === "page" ? "yes" : undefined)}${attr("new-system", primary.layoutBreak === "system" ? "yes" : undefined)}`));
  }
  const tempo = primary.attributes?.tempo;
  if (tempo !== undefined && (previousTempo === undefined || previousTempo.beatsPerMinute !== tempo.beatsPerMinute || previousTempo.beatUnit !== tempo.beatUnit)) parts.push(tempoDirectionXml(tempo));
  for (const direction of primary.directions ?? []) parts.push(directionXml(direction, divisions, diagnostics));
  for (const harmony of primary.chordSymbols ?? []) {
    const offset = fractionTicks(harmony.position, divisions, `harmony ${harmony.id}`, diagnostics);
    const value = harmonyXml(harmony.value, harmony.frame, harmony.placement);
    if (value.length > 0) parts.push(value.replace("</harmony>", `${offset === 0 ? "" : element("offset", String(offset))}</harmony>`));
  }
  for (const figured of primary.figuredBass ?? []) {
    const offset = fractionTicks(figured.position, divisions, `figured bass ${figured.id}`, diagnostics);
    parts.push(element("harmony", [element("figured-bass", figured.value.split(/\s+/).map((value) => element("figure", element("figure-number", escapeXml(value)))).join("")), offset === 0 ? "" : element("offset", String(offset))].join(""), attr("placement", figured.placement)));
  }
  let cursor = 0;
  for (const [staffIndex, staff] of part.staves.entries()) {
    const staffNumber = staffIndex + 1;
    const measure = staff.measures[measureIndex];
    if (measure === undefined) continue;
    const clefChanges = [...(measure.attributes?.clefChanges ?? [])]
      .sort((left, right) => left.position.numerator * right.position.denominator - right.position.numerator * left.position.denominator);
    let clefChangeIndex = 0;
    const emitClefChangesThrough = (target: number): void => {
      while (clefChangeIndex < clefChanges.length) {
        const change = clefChanges[clefChangeIndex]!;
        const tick = fractionTicks(change.position, divisions, `clef change ${staffNumber}`, diagnostics);
        if (tick > target) break;
        if (tick > cursor) {
          parts.push(element("forward", element("duration", String(tick - cursor))));
          cursor = tick;
        }
        parts.push(element("attributes", clefXml(change.clef, staffNumber)));
        clefChangeIndex += 1;
      }
    };
    const voices = [...measure.voices].sort((left, right) => left.number - right.number);
    for (const [voiceIndex, voice] of voices.entries()) {
      if (cursor > 0) parts.push(element("backup", element("duration", String(cursor))));
      cursor = 0;
      if (voiceIndex > 0) clefChangeIndex = clefChanges.length;
      const events = [...voice.events].sort((left, right) => left.position.numerator * right.position.denominator - right.position.numerator * left.position.denominator);
      for (const event of events) {
        const start = fractionTicks(event.position, divisions, `event ${event.id}`, diagnostics);
        emitClefChangesThrough(start);
        if (start > cursor) {
          parts.push(element("forward", element("duration", String(start - cursor))));
          cursor = start;
        } else if (start < cursor) {
          parts.push(element("backup", element("duration", String(cursor - start))));
          cursor = start;
        }
        if (event.kind === "rest") {
          parts.push(toneXml(event, undefined, 0, staffNumber, voice.number, divisions, context, diagnostics));
        } else {
          const tones: readonly (ChordTone | NoteEvent)[] = event.kind === "note" ? [event] : event.tones;
          for (const [toneIndex, tone] of tones.entries()) parts.push(toneXml(event, tone, toneIndex, staffNumber, voice.number, divisions, context, diagnostics));
        }
        if (event.grace !== true) cursor += fractionTicks(event.duration, divisions, `event ${event.id}`, diagnostics);
      }
      if (voiceIndex === 0) {
        for (; clefChangeIndex < clefChanges.length; clefChangeIndex += 1) {
          const change = clefChanges[clefChangeIndex]!;
          const tick = fractionTicks(change.position, divisions, `clef change ${staffNumber}`, diagnostics);
          if (tick > cursor) {
            parts.push(element("forward", element("duration", String(tick - cursor))));
            cursor = tick;
          }
          parts.push(element("attributes", clefXml(change.clef, staffNumber)));
        }
      }
    }
  }
  for (const barline of primary.barlines ?? []) parts.push(barlineXml(barline));
  return element("measure", parts.join(""), `${attr("number", primary.number)}${attr("implicit", primary.implicit === true ? "yes" : undefined)}`);
}

function partListXml(score: ScoreDocument, diagnostics: Diagnostic[]): { readonly xml: string; readonly contexts: readonly PartWriteContext[] } {
  const contexts: PartWriteContext[] = score.parts.map((part, partIndex) => {
    const partId = `P${partIndex + 1}`;
    const percussion = partIsPercussion(score, part);
    const percussionByMidi = new Map<number, string>();
    if (percussion) {
      for (const staff of part.staves) {
        for (const measure of staff.measures) {
          for (const voice of measure.voices) {
            for (const event of voice.events) {
              if (event.kind === "rest") continue;
              const tones = event.kind === "note" ? [event] : event.tones;
              for (const tone of tones) {
                const midi = Math.max(0, Math.min(127, pitchToMidi(tone.soundingPitch)));
                if (!percussionByMidi.has(midi)) percussionByMidi.set(midi, `${partId}-I${percussionByMidi.size + 1}`);
              }
            }
          }
        }
      }
      if (percussionByMidi.size === 0) percussionByMidi.set(0, `${partId}-I1`);
    }
    const transposeByStaff = new Map<number, TransposeInfo>();
    for (const [staffIndex, staff] of part.staves.entries()) {
      const transpose = transposeForStaff(staff, diagnostics);
      if (transpose !== undefined) transposeByStaff.set(staffIndex + 1, transpose);
    }
    const instrument = instrumentFor(score, part);
    return { part, partId, scoreInstrumentId: `${partId}-I1`, percussion, percussionByMidi, transposeByStaff, ...(instrument === undefined ? {} : { instrument }) };
  });
  const groupStarts = new Map<number, PartGroup[]>();
  const groupEnds = new Map<number, PartGroup[]>();
  const groupNumbers = new Map<string, number>();
  let groupNumber = 0;
  for (const group of score.partGroups ?? []) {
    const indexes = group.partIds.map((id) => score.parts.findIndex((part) => part.id === id)).filter((index) => index >= 0);
    if (indexes.length === 0) continue;
    groupNumber += 1;
    groupNumbers.set(group.id, groupNumber);
    const first = Math.min(...indexes);
    const last = Math.max(...indexes);
    groupStarts.set(first, [...(groupStarts.get(first) ?? []), group]);
    groupEnds.set(last, [...(groupEnds.get(last) ?? []), group]);
  }
  const entries: string[] = [];
  for (const [partIndex, context] of contexts.entries()) {
    for (const group of groupStarts.get(partIndex) ?? []) {
      entries.push(element("part-group", [
        group.symbol === undefined ? "" : element("group-symbol", group.symbol),
        group.barline === undefined ? "" : element("barline", group.barline ? "yes" : "no"),
        group.name === undefined ? "" : element("group-name", escapeXml(group.name)),
      ].join(""), `${attr("type", "start")}${attr("number", String(groupNumbers.get(group.id) ?? 1))}`));
    }
    const part = context.part;
    const instrument = instrumentFor(score, part);
    const midiEntries: string[] = [];
    const channelNumber = instrument?.midiChannel === undefined
      ? (context.percussion ? 10 : undefined)
      : instrument.midiChannel + 1;
    const channelXml = channelNumber === undefined ? "" : element("midi-channel", String(channelNumber));
    if (context.percussion) {
      for (const [midi, id] of context.percussionByMidi) {
        midiEntries.push(element("midi-instrument", [
          channelXml,
          element("midi-unpitched", String(midi + 1)),
          instrument?.midiProgram === undefined ? "" : element("midi-program", String(instrument.midiProgram + 1)),
          instrument?.midiBank === undefined ? "" : element("midi-bank", String(instrument.midiBank + 1)),
          instrument?.midiVolume === undefined ? "" : element("volume", String(Math.round(instrument.midiVolume * 100))),
          instrument?.midiPan === undefined ? "" : element("pan", String(Math.round(instrument.midiPan * 180))),
        ].join(""), attr("id", id)));
      }
    } else {
      midiEntries.push(element("midi-instrument", [
        channelXml,
        instrument?.midiProgram === undefined ? "" : element("midi-program", String(instrument.midiProgram + 1)),
        instrument?.midiBank === undefined ? "" : element("midi-bank", String(instrument.midiBank + 1)),
        instrument?.midiVolume === undefined ? "" : element("volume", String(Math.round(instrument.midiVolume * 100))),
        instrument?.midiPan === undefined ? "" : element("pan", String(Math.round(instrument.midiPan * 180))),
      ].join(""), attr("id", context.scoreInstrumentId)));
    }
    const scoreInstrumentIds = context.percussion ? [...context.percussionByMidi.values()] : [context.scoreInstrumentId];
    entries.push(element("score-part", [
      element("part-name", escapeXml(part.name)),
      ...scoreInstrumentIds.map((id) => element("score-instrument", element("instrument-name", escapeXml(instrument?.name ?? part.name)), attr("id", id))),
      ...midiEntries,
    ].join(""), attr("id", context.partId)));
    for (const group of groupEnds.get(partIndex) ?? []) {
      entries.push(element("part-group", "", `${attr("type", "stop")}${attr("number", String(groupNumbers.get(group.id) ?? 1))}`));
    }
  }
  return { xml: element("part-list", entries.join("")), contexts };
}

function defaultsXml(layout: ScoreDocument["layout"]): string {
  if (layout === undefined) return "";
  const children: string[] = [];
  if (layout.systemDistance !== undefined || layout.topSystemDistance !== undefined) {
    children.push(element("system-layout", [
      layout.systemDistance === undefined ? "" : element("system-distance", numberText(layout.systemDistance * 10)),
      layout.topSystemDistance === undefined ? "" : element("top-system-distance", numberText(layout.topSystemDistance * 10)),
    ].join("")));
  }
  for (const [number, distance] of Object.entries(layout.staffDistances ?? {})) {
    children.push(element("staff-layout", element("staff-distance", numberText(distance * 10)), attr("number", number)));
  }
  return children.length === 0 ? "" : element("defaults", children.join(""));
}

function scoreHeaderXml(score: ScoreDocument, partList: string): string {
  const identification: string[] = [];
  if (score.composer !== undefined) identification.push(element("creator", escapeXml(score.composer), attr("type", "composer")));
  if (score.lyricist !== undefined) identification.push(element("creator", escapeXml(score.lyricist), attr("type", "lyricist")));
  if (score.copyright !== undefined) identification.push(element("rights", escapeXml(score.copyright)));
  const credits: string[] = [];
  if (score.title !== undefined) credits.push(element("credit", [element("credit-type", "title"), element("credit-words", escapeXml(score.title))].join(""), attr("page", 1)));
  if (score.subtitle !== undefined) credits.push(element("credit", [element("credit-type", "subtitle"), element("credit-words", escapeXml(score.subtitle))].join(""), attr("page", 1)));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!DOCTYPE score-partwise PUBLIC "-//Recordare//DTD MusicXML 4.0 Partwise//EN" "http://www.musicxml.org/dtds/partwise.dtd">',
    `<score-partwise${attr("version", "4.0")}>`,
    score.title === undefined ? "" : element("work", element("work-title", escapeXml(score.title))),
    identification.length === 0 ? "" : element("identification", identification.join("")),
    defaultsXml(score.layout),
    credits.join(""),
    partList,
  ].join("\n");
}

export function exportMusicXml(score: ScoreDocument, options: MusicXmlExportOptions = {}): MusicXmlExportResult {
  const validation = validateScore(score);
  if (validation.some((diagnostic) => diagnostic.severity === "error")) return { diagnostics: validation };
  const diagnostics: Diagnostic[] = [...validation];
  const divisions = computeDivisions(score, options.divisions, diagnostics);
  const partList = partListXml(score, diagnostics);
  const parts: string[] = [];
  for (const context of partList.contexts) {
    const measureCount = Math.max(0, ...context.part.staves.map((staff) => staff.measures.length));
    let previousTempo: Tempo | undefined;
    const measures: string[] = [];
    for (let measureIndex = 0; measureIndex < measureCount; measureIndex += 1) {
      measures.push(measureXml(context.part, measureIndex, divisions, context, diagnostics, previousTempo));
      const tempo = context.part.staves[0]?.measures[measureIndex]?.attributes?.tempo;
      if (tempo !== undefined) previousTempo = tempo;
    }
    parts.push(element("part", measures.join(""), attr("id", context.partId)));
  }
  if (score.performance !== undefined && score.performance.length > 0) {
    diagnostics.push({ code: "MUSICXML_EXPORT_PERFORMANCE_OMITTED", severity: "info", message: "Performance automation is not represented in MusicXML and was omitted" });
  }
  return { text: `${scoreHeaderXml(score, partList.xml)}\n${parts.join("\n")}\n</score-partwise>\n`, diagnostics };
}
