import { fraction, addFractions, type Fraction } from "../fraction.js";
import type { ChordFrame, Clef, Diagnostic, GuitarTechnique, KeySignature, ScoreDocument, ScoreEvent, TimeSignature } from "../model.js";
import type { Pitch } from "../pitch.js";
import {
  chordFrameFromFrets, makeAttributes, makeBarline, makeChord, makeClef, makeInstrument, makeKey, makeMeasure, makeNote, makePart,
  makePitch, makeRest, makeScore, makeStaff, makeStringSetup, makeTempo, makeTime, makeVoice, makeWrittenDuration,
} from "../build.js";
import { drumDisplayFor } from "../mapping/drums.js";
import { validateScore } from "../validate.js";
import { DEFAULT_ZIP_LIMITS, unzipBounded } from "./zip.js";
import { child, children, descendants, parseXml, textOf, attribute, localName, type XmlElement } from "./xml.js";
import type { ReadOptions, ReadResult } from "./types.js";

type GpFormat = "gp3" | "gp4" | "gp5";

interface GpTrack {
  readonly name: string;
  readonly stringCount: number;
  readonly tunings: readonly number[];
  readonly capo: number;
  readonly fretCount: number;
  readonly program?: number;
  readonly channel?: number;
  readonly percussion: boolean;
  readonly showTab: boolean;
  readonly showStandard: boolean;
}

interface GpMasterBar {
  readonly time?: TimeSignature;
  readonly key?: KeySignature;
  readonly repeatStart?: boolean;
  readonly repeatCount?: number;
  readonly alternateEndings?: number;
  readonly section?: string;
  readonly doubleBar?: boolean;
  readonly tempo?: number;
}

interface GpNote {
  readonly stringIndex: number;
  readonly fret: number;
  readonly velocity: number;
  readonly tieStop: boolean;
  readonly tieStart: boolean;
  readonly dead: boolean;
  readonly ghost: boolean;
  readonly notehead?: string;
  readonly noteheadParentheses?: boolean;
  readonly articulations: readonly string[];
  readonly ornaments: readonly string[];
  readonly guitarTechniques: readonly GuitarTechnique[];
}

interface GpChord {
  readonly name: string;
  readonly frame?: ChordFrame;
}

interface GpBeat {
  readonly position: Fraction;
  readonly writtenDuration: ReturnType<typeof makeWrittenDuration>;
  readonly notes: readonly GpNote[];
  readonly text?: string;
  readonly chord?: GpChord;
}

interface GpBar {
  readonly voices: readonly (readonly GpBeat[])[];
}

interface GpFile {
  readonly version: number;
  readonly title?: string;
  readonly subtitle?: string;
  readonly artist?: string;
  readonly album?: string;
  readonly copyright?: string;
  readonly tempo: number;
  readonly tracks: readonly GpTrack[];
  readonly masterBars: readonly GpMasterBar[];
  readonly bars: readonly (readonly GpBar[])[];
}

const DEFAULT_TUNING = [64, 59, 55, 50, 45, 40, 0];
const MAX_BARS = 10_000;
const MAX_TRACKS = 256;
const MAX_BEATS = 10_000;

class GpReader {
  private offset = 0;
  failed = false;

  constructor(private readonly bytes: Uint8Array, private readonly diagnostics: Diagnostic[]) {}

  fail(code: string, message: string): void {
    if (this.failed) return;
    this.failed = true;
    this.diagnostics.push({ code, severity: "error", message });
  }

  private ensure(count: number): boolean {
    if (this.failed || count < 0 || this.offset + count > this.bytes.length) {
      this.fail("GP_TRUNCATED", "Guitar Pro data ended before the declared structure");
      return false;
    }
    return true;
  }

  u8(): number { if (!this.ensure(1)) return 0; return this.bytes[this.offset++]!; }
  s8(): number { if (!this.ensure(1)) return 0; const value = this.bytes[this.offset++]!; return value > 127 ? value - 256 : value; }
  u16(): number { if (!this.ensure(2)) return 0; const value = this.bytes[this.offset]! | (this.bytes[this.offset + 1]! << 8); this.offset += 2; return value; }
  s16(): number { const value = this.u16(); return value > 0x7fff ? value - 0x10000 : value; }
  u32(): number { if (!this.ensure(4)) return 0; const value = (this.bytes[this.offset]! | (this.bytes[this.offset + 1]! << 8) | (this.bytes[this.offset + 2]! << 16) | (this.bytes[this.offset + 3]! << 24)) >>> 0; this.offset += 4; return value; }
  s32(): number { const value = this.u32(); return value > 0x7fffffff ? value - 0x100000000 : value; }
  f64be(): number {
    if (!this.ensure(8)) return 0;
    const view = new DataView(this.bytes.buffer, this.bytes.byteOffset + this.offset, 8);
    this.offset += 8;
    return view.getFloat64(0, false);
  }
  bytesOf(count: number): Uint8Array { if (!this.ensure(count)) return new Uint8Array(); const value = this.bytes.subarray(this.offset, this.offset + count); this.offset += count; return value; }
  skip(count: number): void { if (!this.ensure(count)) return; this.offset += count; }
  text(count: number): string { return new TextDecoder("utf-8", { fatal: false }).decode(this.bytesOf(count)); }

  stringInt(): string { const length = this.u32(); if (length > this.bytes.length) { this.fail("GP_STRING_LENGTH_INVALID", "Guitar Pro string length exceeds the file"); return ""; } return this.text(length); }
  stringIntUnused(): string { this.u32(); return this.text(this.u8()); }
  stringIntByte(): string { const length = this.u32(); if (length === 0) return ""; this.u8(); return length > 1 ? this.text(length - 1) : ""; }
  stringByteLength(fixed: number): string { const length = this.u8(); const value = this.text(length); if (fixed > length) this.skip(fixed - length); return value; }
  color(): void { this.skip(4); }
}

function decodeHeader(bytes: Uint8Array): { version: number; format: GpFormat } | undefined {
  if (bytes.length < 4) return undefined;
  const length = bytes[0]!;
  const text = new TextDecoder("utf-8", { fatal: false }).decode(bytes.subarray(1, Math.min(bytes.length, 1 + length)));
  if (!text.includes("FICHIER GUITAR PRO")) return undefined;
  const match = /v(\d+)\.(\d+)/.exec(text);
  const version = match === null ? 500 : Number(match[1]) * 100 + Number(match[2]);
  return { version, format: version < 400 ? "gp3" : version < 500 ? "gp4" : "gp5" };
}

function midiToPitch(midi: number): Pitch | undefined {
  if (!Number.isFinite(midi) || midi < 0 || midi > 127) return undefined;
  const names: readonly [Pitch["step"], number][] = [["C", 0], ["C", 1], ["D", 0], ["D", 1], ["E", 0], ["F", 0], ["F", 1], ["G", 0], ["G", 1], ["A", 0], ["A", 1], ["B", 0]];
  const [step, alter] = names[midi % 12]!;
  return makePitch(step, alter, Math.floor(midi / 12) - 1);
}

function durationFromGp(duration: number, dots: number, tuplet?: { actual: number; normal: number }): ReturnType<typeof makeWrittenDuration> {
  const bases: Record<number, 1 | 2 | 4 | 8 | 16 | 32 | 64> = { "-2": 1, "-1": 2, "0": 4, "1": 8, "2": 16, "3": 32, "4": 64 };
  const base = bases[duration] ?? 4;
  return makeWrittenDuration(base, { ...(dots > 0 ? { dots } : {}), ...(tuplet === undefined ? {} : { tuplet }) });
}

function gpTuplet(numerator: number): { actual: number; normal: number } | undefined {
  if (numerator <= 0) return undefined;
  const normal: Record<number, number> = { 3: 2, 5: 4, 6: 4, 7: 4, 9: 8, 10: 8, 11: 8, 12: 8, 13: 8 };
  return { actual: numerator, normal: normal[numerator] ?? 2 };
}

function addTechnique(list: GuitarTechnique[], technique: GuitarTechnique): void {
  if (!list.some((candidate) => candidate.kind === technique.kind && candidate.type === technique.type && candidate.number === technique.number)) list.push(technique);
}

const GP_BEND_UNITS_PER_SEMITONE = 50;

function readBend(r: GpReader): { max: number; min: number; points: number } {
  r.u8();
  r.s32();
  const count = r.u32();
  const safeCount = Math.min(count, 10_000);
  if (count > safeCount) r.fail("GP_BEND_POINT_LIMIT", "Guitar Pro bend has too many points");
  let max = 0;
  let min = 0;
  for (let index = 0; index < safeCount; index += 1) {
    r.s32();
    const value = r.s32();
    r.u8();
    max = Math.max(max, value);
    min = Math.min(min, value);
  }
  return { max, min, points: safeCount };
}

function readNoteEffects(r: GpReader, version: number, techniques: GuitarTechnique[], articulations: string[], ornaments: string[]): void {
  const flags = r.u8();
  const flags2 = version >= 400 ? r.u8() : 0;
  if ((flags & 0x01) !== 0) {
    const bend = readBend(r);
    const magnitude = Math.max(Math.abs(bend.max), Math.abs(bend.min));
    if (magnitude > 0) addTechnique(techniques, { kind: "bend", alter: magnitude / GP_BEND_UNITS_PER_SEMITONE, ...(bend.min < 0 ? { direction: "down" as const, bendType: "release" as const } : { bendType: "bend" as const }) });
  }
  if ((flags & 0x10) !== 0) {
    r.s8();
    r.s8();
    const transition = r.s8();
    r.u8();
    if (version >= 500) r.u8();
    if (transition === 1) addTechnique(techniques, { kind: "hammer-on" });
    else if (transition === 2) addTechnique(techniques, { kind: "pull-off" });
    else if (transition === 3) addTechnique(techniques, { kind: "slide" });
  }
  if (version >= 400 && (flags2 & 0x04) !== 0) r.u8();
  if (version >= 400 && (flags2 & 0x08) !== 0) {
    const slideType = r.s8();
    addTechnique(techniques, { kind: "slide", ...(slideType < 0 ? { direction: "down" as const } : {}) });
  }
  if (version >= 400 && (flags2 & 0x10) !== 0) {
    const harmonicType = r.u8();
    if (version >= 500 && harmonicType === 2) { r.u8(); r.u8(); r.u8(); }
    else if (version >= 500 && harmonicType === 3) r.u8();
    addTechnique(techniques, { kind: "harmonic" });
  }
  if (version >= 400 && (flags2 & 0x20) !== 0) {
    r.u8();
    r.u8();
    ornaments.push("trill");
  }
  if (version < 400 && (flags & 0x04) !== 0) addTechnique(techniques, { kind: "slide" });
  void articulations;
}

function readBeatEffects(r: GpReader, version: number): GuitarTechnique | undefined {
  const flags = r.u8();
  const flags2 = version >= 400 ? r.u8() : 0;
  if ((flags & 0x20) !== 0) {
    r.s8();
    if (version < 400) r.skip(4);
  }
  let whammy: GuitarTechnique | undefined;
  if (version >= 400 && (flags2 & 0x04) !== 0) {
    const bend = readBend(r);
    const magnitude = Math.max(Math.abs(bend.max), Math.abs(bend.min));
    whammy = { kind: "whammy-bar", ...(magnitude > 0 ? { alter: magnitude / GP_BEND_UNITS_PER_SEMITONE } : {}), ...(bend.min < 0 ? { direction: "down" as const } : {}) };
  }
  if ((flags & 0x40) !== 0) { r.u8(); r.u8(); }
  if (version >= 400 && (flags2 & 0x02) !== 0) r.s8();
  return whammy;
}

function readMixTable(r: GpReader, version: number): void {
  r.s8();
  if (version >= 500) r.skip(16);
  const volume = r.s8();
  const balance = r.s8();
  const chorus = r.s8();
  const reverb = r.s8();
  const phaser = r.s8();
  const tremolo = r.s8();
  if (version >= 500) r.stringIntByte();
  const tempo = r.s32();
  if (volume >= 0) r.u8();
  if (balance >= 0) r.u8();
  if (chorus >= 0) r.u8();
  if (reverb >= 0) r.u8();
  if (phaser >= 0) r.u8();
  if (tremolo >= 0) r.u8();
  if (tempo >= 0) { r.s8(); if (version >= 510) r.u8(); }
  if (version >= 400) r.u8();
  if (version >= 500) r.s8();
  if (version >= 510) { r.stringIntByte(); r.stringIntByte(); }
}

/**
 * Guitar Pro stores chord positions relative to `firstFret` when the diagram
 * starts above the nut; the score model stores absolute frets. A position that
 * is already absolute is left alone.
 */
function absoluteChordFrets(frets: readonly number[], firstFret: number): readonly number[] {
  if (firstFret <= 1) return frets;
  const positive = frets.filter((fret) => fret > 0);
  if (positive.length === 0 || !positive.every((fret) => fret < firstFret)) return frets;
  return frets.map((fret) => fret > 0 ? fret + firstFret - 1 : fret);
}

function chordFromPositions(name: string, firstFret: number, positions: readonly number[], stringCount: number, barres: readonly number[] = []): GpChord | undefined {
  if (name.length === 0) return undefined;
  const strings = Math.max(1, Math.min(7, stringCount > 0 ? stringCount : positions.length));
  const frets = absoluteChordFrets(positions.slice(0, strings), firstFret);
  const frame = chordFrameFromFrets(frets, {
    strings,
    ...(firstFret > 0 ? { firstFret } : {}),
    ...(barres.length === 0 ? {} : { barres: absoluteChordFrets(barres, firstFret) }),
  });
  return { name, ...(frame === undefined ? {} : { frame }) };
}

function readChord(r: GpReader, version: number, stringCount: number): GpChord | undefined {
  if (version >= 500) {
    r.skip(17);
    const name = r.stringByteLength(21);
    r.skip(4);
    const firstFret = r.s32();
    const positions: number[] = [];
    for (let index = 0; index < 7; index += 1) positions.push(r.s32());
    const barreCount = r.u8();
    const barres: number[] = [];
    for (let index = 0; index < 5; index += 1) barres.push(r.u8());
    r.skip(26);
    if (barreCount > 5) r.fail("GP_CHORD_BARRE_INVALID", "Guitar Pro chord declares too many barres");
    return chordFromPositions(name, firstFret, positions, stringCount, barres.slice(0, barreCount));
  }
  const format = r.u8();
  if (format !== 0 && version >= 400) {
    r.skip(16);
    const name = r.stringByteLength(21);
    r.skip(4);
    const firstFret = r.s32();
    const positions: number[] = [];
    for (let index = 0; index < 7; index += 1) positions.push(r.s32());
    const barreCount = r.u8();
    const barres: number[] = [];
    for (let index = 0; index < 5; index += 1) barres.push(r.u8());
    r.skip(26);
    return chordFromPositions(name, firstFret, positions, stringCount, barres.slice(0, barreCount));
  }
  if (format !== 0) {
    r.skip(25);
    const name = r.stringByteLength(34);
    const firstFret = r.s32();
    const positions: number[] = [];
    for (let index = 0; index < 6; index += 1) positions.push(r.s32());
    r.skip(36);
    return chordFromPositions(name, firstFret, positions, stringCount);
  }
  const name = r.stringIntByte();
  const firstFret = r.s32();
  const frets = version >= 406 ? 7 : 6;
  const positions: number[] = [];
  if (firstFret > 0) for (let index = 0; index < Math.min(frets, Math.max(0, stringCount)); index += 1) positions.push(r.s32());
  return chordFromPositions(name, firstFret, positions, stringCount);
}

function readNote(r: GpReader, version: number, stringIndex: number): GpNote {
  const flags = r.u8();
  const noteType = (flags & 0x20) !== 0 ? r.u8() : 1;
  if (version < 500 && (flags & 0x01) !== 0) { r.u8(); r.u8(); }
  const dynamic = (flags & 0x10) !== 0 ? r.s8() : 0;
  const fret = (flags & 0x20) !== 0 ? r.s8() : 0;
  if ((flags & 0x80) !== 0) { r.s8(); r.s8(); }
  if (version >= 500 && (flags & 0x01) !== 0) r.f64be();
  const flags2 = version >= 500 ? r.u8() : 0;
  const techniques: GuitarTechnique[] = [];
  const articulations: string[] = [];
  const ornaments: string[] = [];
  if ((flags & 0x08) !== 0) readNoteEffects(r, version, techniques, articulations, ornaments);
  if ((flags & 0x02) !== 0 || (flags & 0x40) !== 0) articulations.push("accent");
  if ((flags2 & 0x01) !== 0) articulations.push("staccato");
  if ((flags2 & 0x02) !== 0) addTechnique(techniques, { kind: "palm-mute" });
  if ((flags2 & 0x40) !== 0) addTechnique(techniques, { kind: "vibrato" });
  if ((flags & 0x04) !== 0) addTechnique(techniques, { kind: "ghost-note" });
  if (noteType === 3) addTechnique(techniques, { kind: "dead-note" });
  return {
    stringIndex, fret, velocity: dynamic > 0 ? Math.min(127, dynamic * 16) : 96,
    tieStop: noteType === 2, tieStart: false, dead: noteType === 3, ghost: (flags & 0x04) !== 0,
    ...(noteType === 3 ? { notehead: "x" } : {}),
    ...((flags & 0x04) !== 0 ? { noteheadParentheses: true } : {}),
    articulations, ornaments, guitarTechniques: techniques,
  };
}

function readBeat(r: GpReader, version: number, track: GpTrack): GpBeat {
  const flags = r.u8();
  if ((flags & 0x40) !== 0) r.u8();
  const duration = r.s8();
  const tuplet = (flags & 0x20) !== 0 ? r.u32() : 0;
  const chord = (flags & 0x02) !== 0 ? readChord(r, version, track.stringCount) : undefined;
  const text = (flags & 0x04) !== 0 ? r.stringIntUnused() : undefined;
  const whammy = (flags & 0x08) !== 0 ? readBeatEffects(r, version) : undefined;
  if ((flags & 0x10) !== 0) readMixTable(r, version);
  const stringFlags = r.u8();
  const notes: GpNote[] = [];
  for (let stringIndex = 0; stringIndex < 7; stringIndex += 1) {
    if (stringIndex < track.stringCount && (stringFlags & (1 << (6 - stringIndex))) !== 0) notes.push(readNote(r, version, stringIndex));
  }
  if (version >= 500) {
    const flags2 = r.u16();
    if ((flags2 & 0x0800) !== 0) r.u8();
  }
  if (whammy !== undefined) for (const note of notes) (note.guitarTechniques as GuitarTechnique[]).push(whammy);
  return {
    position: fraction(0, 1),
    writtenDuration: durationFromGp(duration, (flags & 0x01) !== 0 ? 1 : 0, gpTuplet(tuplet)),
    notes,
    ...(text === undefined || text.length === 0 ? {} : { text }),
    ...(chord === undefined ? {} : { chord }),
  };
}

function writtenDurationToFraction(value: ReturnType<typeof makeWrittenDuration>): Fraction {
  const dots = value.dots ?? 0;
  const dotFactor = 2 - 1 / 2 ** dots;
  const base = fraction(1, value.base);
  const numerator = base.numerator * Math.round(dotFactor * 2 ** dots);
  const denominator = base.denominator * 2 ** dots;
  if (value.tuplet === undefined) return fraction(numerator, denominator);
  return fraction(numerator * value.tuplet.normal, denominator * value.tuplet.actual);
}

function parseGpBinary(bytes: Uint8Array, options: ReadOptions): ReadResult {
  const diagnostics: Diagnostic[] = [];
  const header = decodeHeader(bytes);
  if (header === undefined) return { format: "unknown", diagnostics: [{ code: "GP_HEADER_INVALID", severity: "error", message: "File does not start with a Guitar Pro 3-5 header" }] };
  const format = header.format;
  const version = header.version;
  if (version < 300 || version > 510) {
    return { format, diagnostics: [{ code: "GP_VERSION_UNSUPPORTED", severity: "error", message: `Guitar Pro version ${version} is outside the supported 3.00-5.10 range` }] };
  }
  const r = new GpReader(bytes, diagnostics);
  const headerLength = r.u8();
  r.text(headerLength);
  r.skip(Math.max(0, 30 - headerLength));
  const scoreInfo: string[] = [];
  for (let index = 0; index < (version >= 500 ? 9 : 8); index += 1) scoreInfo.push(r.stringIntUnused());
  const noticeCount = r.u32();
  if (noticeCount > 10_000) {
    diagnostics.push({ code: "GP_INTAKE_LIMIT", severity: "error", message: `Guitar Pro file declares ${noticeCount} notice lines, above the supported limit` });
    return { format, diagnostics };
  }
  for (let index = 0; index < noticeCount; index += 1) r.stringIntUnused();
  if (version < 500) r.u8();
  if (version >= 400) {
    r.u32();
    for (let index = 0; index < 5; index += 1) { r.u32(); r.stringInt(); }
  }
  if (version >= 510) r.skip(19);
  if (version >= 500) {
    r.skip(28); r.u16();
    for (let index = 0; index < 10; index += 1) r.stringIntByte();
  }
  if (version >= 500) r.stringIntByte();
  const tempo = r.u32();
  if (version >= 510) r.u8();
  r.u32();
  if (version >= 400) r.u8();
  const playbackPrograms: number[] = [];
  for (let index = 0; index < 64; index += 1) { playbackPrograms.push(r.u32()); r.skip(8); }
  if (version >= 500) { r.skip(19 * 2); r.skip(4); }
  const barCount = r.u32();
  const trackCount = r.u32();
  if (barCount > MAX_BARS || trackCount > MAX_TRACKS) {
    diagnostics.push({ code: "GP_INTAKE_LIMIT", severity: "error", message: `Guitar Pro file declares ${barCount} bars and ${trackCount} tracks, above the supported limit` });
    return { format, diagnostics };
  }
  const masterBars: GpMasterBar[] = [];
  let currentTime: TimeSignature | undefined;
  let currentKey: KeySignature | undefined;
  for (let index = 0; index < barCount; index += 1) {
    const flags = r.u8();
    const numerator = (flags & 0x01) !== 0 ? r.u8() : undefined;
    const denominator = (flags & 0x02) !== 0 ? r.u8() : undefined;
    if (numerator !== undefined || denominator !== undefined) currentTime = makeTime(numerator ?? currentTime?.beats ?? 4, denominator ?? currentTime?.beatUnit ?? 4);
    const repeatCount = (flags & 0x08) !== 0 ? r.u8() : undefined;
    const alternateEndings = version < 500 && (flags & 0x10) !== 0 ? r.u8() : undefined;
    const section = (flags & 0x20) !== 0 ? r.stringIntByte() : undefined;
    if ((flags & 0x20) !== 0) r.color();
    if ((flags & 0x40) !== 0) {
      const fifths = r.s8();
      const mode = r.u8() === 1 ? "minor" : "major";
      currentKey = makeKey(fifths, mode);
    }
    if (version >= 500 && (flags & 0x03) !== 0) r.skip(4);
    const alternateEndingsGp5 = version >= 500 ? r.u8() : undefined;
    const tripletFeel = version >= 500 ? r.u8() : undefined;
    const unknown = version >= 500 ? r.u8() : undefined;
    void tripletFeel; void unknown;
    masterBars.push({
      ...(currentTime === undefined ? {} : { time: currentTime }),
      ...(currentKey === undefined ? {} : { key: currentKey }),
      ...((flags & 0x04) !== 0 ? { repeatStart: true } : {}),
      ...(repeatCount === undefined ? {} : { repeatCount: version >= 500 ? repeatCount : repeatCount + 1 }),
      ...(alternateEndingsGp5 !== undefined ? { alternateEndings: alternateEndingsGp5 } : alternateEndings === undefined ? {} : { alternateEndings }),
      ...(section === undefined || section.length === 0 ? {} : { section }),
      ...((flags & 0x80) !== 0 ? { doubleBar: true } : {}),
      ...(index === 0 && tempo > 0 ? { tempo } : {}),
    });
  }
  const tracks: GpTrack[] = [];
  for (let index = 0; index < trackCount; index += 1) {
    const flags = r.u8();
    const name = r.stringByteLength(40);
    const stringCount = Math.min(7, Math.max(0, r.u32()));
    const tunings: number[] = [];
    for (let tuning = 0; tuning < 7; tuning += 1) tunings.push(r.s32());
    r.s32();
    const channel = r.s32();
    r.s32();
    const fretCount = r.s32();
    const capo = r.s32();
    r.color();
    let showTab = true;
    let showStandard = false;
    if (version >= 500) {
      const staffFlags = r.u8();
      showTab = (staffFlags & 0x01) !== 0;
      showStandard = (staffFlags & 0x02) !== 0;
      r.u8(); r.u8(); r.u8(); r.u8(); r.s32(); r.s32(); r.s32(); r.skip(10); r.u8(); r.u8(); r.skip(16);
      if (version >= 510) { r.skip(4); r.stringIntByte(); r.stringIntByte(); }
    }
    tracks.push({
      name: name.length === 0 ? `Track ${index + 1}` : name,
      stringCount, tunings, capo, fretCount,
      ...(channel > 0 ? { channel } : {}),
      ...(channel > 0 && playbackPrograms[channel - 1] !== undefined ? { program: playbackPrograms[channel - 1] } : {}),
      percussion: (flags & 0x01) !== 0,
      showTab, showStandard,
    });
  }
  const bars: GpBar[][] = [];
  for (let barIndex = 0; barIndex < barCount; barIndex += 1) {
    const perTrack: GpBar[] = [];
    for (const track of tracks) {
      if (version >= 500) r.u8();
      const voiceCount = version >= 500 ? 2 : 1;
      const voices: GpBeat[][] = [];
      for (let voiceIndex = 0; voiceIndex < voiceCount; voiceIndex += 1) {
        const beatCount = r.u32();
        if (beatCount > MAX_BEATS) {
          diagnostics.push({ code: "GP_INTAKE_LIMIT", severity: "error", message: `Guitar Pro beat count ${beatCount} is above the supported limit` });
          return { format, diagnostics };
        }
        const beats: GpBeat[] = [];
        let position: Fraction = fraction(0, 1);
        for (let beatIndex = 0; beatIndex < beatCount && !r.failed; beatIndex += 1) {
          const beat = readBeat(r, version, track);
          beats.push({ ...beat, position });
          position = addFractions(position, writtenDurationToFraction(beat.writtenDuration));
        }
        voices.push(beats);
      }
      perTrack.push({ voices });
      if (r.failed) break;
    }
    bars.push(perTrack);
    if (r.failed) break;
  }
  if (r.failed) return { format, diagnostics };
  const file: GpFile = {
    version, tempo: tempo > 0 ? tempo : 120,
    ...(scoreInfo[0] === undefined || scoreInfo[0].length === 0 ? {} : { title: scoreInfo[0] }),
    ...(scoreInfo[1] === undefined || scoreInfo[1].length === 0 ? {} : { subtitle: scoreInfo[1] }),
    ...(scoreInfo[2] === undefined || scoreInfo[2].length === 0 ? {} : { artist: scoreInfo[2] }),
    ...(scoreInfo[3] === undefined || scoreInfo[3].length === 0 ? {} : { album: scoreInfo[3] }),
    ...(scoreInfo[6] === undefined || scoreInfo[6].length === 0 ? {} : { copyright: scoreInfo[6] }),
    tracks, masterBars, bars,
  };
  return gpFileToResult(file, format, diagnostics, options);
}

function endingNumbers(mask: number | undefined): number[] {
  if (mask === undefined || !Number.isInteger(mask) || mask <= 0) return [];
  const numbers: number[] = [];
  for (let bit = 0; bit < 8; bit += 1) if ((mask & (1 << bit)) !== 0) numbers.push(bit + 1);
  return numbers;
}

interface PendingTie {
  readonly events: ScoreEvent[];
  readonly index: number;
  readonly toneIndex: number;
  readonly sourceId: string;
  readonly declared: boolean;
  resolved: boolean;
}

function toneIndexForString(event: ScoreEvent, stringIndex: number): number {
  const stringNumber = stringIndex + 1;
  if (event.kind === "note") return event.string === stringNumber ? 0 : -1;
  if (event.kind === "chord") return event.tones.findIndex((tone) => tone.string === stringNumber);
  return -1;
}

function markTieStart(pending: PendingTie): void {
  const event = pending.events[pending.index];
  if (event === undefined) return;
  if (event.kind === "note") {
    Object.assign(event, { tie: { ...event.tie, start: true } });
    return;
  }
  if (event.kind === "chord") {
    Object.assign(event, {
      tones: event.tones.map((tone, index) => index === pending.toneIndex ? { ...tone, tie: { ...tone.tie, start: true } } : tone),
    });
  }
}

function gpFileToResult(file: GpFile, format: GpFormat | "gpx" | "gp", diagnostics: Diagnostic[], _options: ReadOptions): ReadResult {
  const tracks = file.tracks.length === 0
    ? [{ name: "Guitar", stringCount: 6, tunings: DEFAULT_TUNING, capo: 0, fretCount: 24, percussion: false, showTab: true, showStandard: false }]
    : file.tracks;
  const masterBars = file.masterBars.length === 0 ? [{ time: makeTime(4, 4), key: makeKey(0, "major") }] : file.masterBars;
  const instruments = tracks.map((track, index) => makeInstrument({
    id: `gp-instrument-${index + 1}`,
    name: track.name,
    ...(track.percussion ? { percussion: true } : {}),
    ...(track.program === undefined ? {} : { midiProgram: Math.max(1, Math.min(128, track.program + 1)) }),
    ...(track.channel === undefined ? {} : { midiChannel: Math.max(1, Math.min(16, track.channel)) }),
  }));
  const parts = tracks.map((track, trackIndex) => {
    const clef = track.percussion
      ? makeClef("percussion", 3)
      : track.showTab && !track.showStandard
        ? makeClef("TAB", 5)
        : track.name.toLowerCase().includes("bass") ? makeClef("F", 4, -1) : makeClef("G", 2, -1);
    const tuning = track.tunings.slice(0, Math.max(0, Math.min(track.stringCount, 7))).reverse();
    const tuningPitches = tuning.flatMap((midi) => { const pitch = midiToPitch(midi); return pitch === undefined ? [] : [pitch]; });
    const stringSetup = track.percussion || tuningPitches.length === 0
      ? undefined
      : makeStringSetup({ count: tuningPitches.length, tuning: tuningPitches, ...(track.capo > 0 ? { capo: track.capo } : {}) });
    const pendingTies = new Map<string, PendingTie>();
    const declaredTieOrigins: PendingTie[] = [];
    const measures = masterBars.map((masterBar, barIndex) => {
      const gpBar = file.bars[barIndex]?.[trackIndex];
      const voices = (gpBar?.voices ?? [[]]).map((beats, voiceIndex) => {
        const events: ScoreEvent[] = [];
        const voicePrefix = `${voiceIndex}:`;
        for (const [beatIndex, beat] of beats.entries()) {
          const id = `gp-${trackIndex + 1}-${barIndex + 1}-${voiceIndex + 1}-${beatIndex + 1}`;
          const event = gpBeatToEvent(beat, track, id);
          if (event === undefined) continue;
          if (event.kind === "rest") {
            for (const key of [...pendingTies.keys()]) if (key.startsWith(voicePrefix)) pendingTies.delete(key);
            events.push(event);
            continue;
          }
          for (const note of beat.notes) {
            const key = `${voiceIndex}:${note.stringIndex}`;
            const toneIndex = toneIndexForString(event, note.stringIndex);
            if (toneIndex < 0) continue;
            if (note.tieStop) {
              const origin = pendingTies.get(key);
              if (origin === undefined) {
                diagnostics.push({
                  code: "GP_TIE_ORPHAN", severity: "warning",
                  message: `Tie destination on string ${note.stringIndex + 1} has no earlier note to tie from`,
                  path: id,
                });
              } else {
                markTieStart(origin);
                origin.resolved = true;
              }
            }
            const pending: PendingTie = { events, index: events.length, toneIndex, sourceId: id, declared: note.tieStart, resolved: false };
            pendingTies.set(key, pending);
            if (note.tieStart) declaredTieOrigins.push(pending);
          }
          events.push(event);
        }
        return makeVoice({ id: `gp-voice-${trackIndex + 1}-${barIndex + 1}-${voiceIndex + 1}`, number: voiceIndex + 1, events });
      });
      // A Guitar Pro file reserves a second voice in every bar. When that voice holds only
      // rests it is a placeholder, not engraving; keep the first voice so a genuinely empty
      // measure still shows its rest.
      const soundingVoices = voices.filter((voice) => voice.events.some((event) => event.kind !== "rest"));
      const engravedVoices = soundingVoices.length > 0 ? soundingVoices : voices.slice(0, 1);
      const barlines = [];
      if (masterBar.repeatStart === true) barlines.push(makeBarline({ location: "left", repeat: { direction: "forward" } }));
      if (masterBar.repeatCount !== undefined) barlines.push(makeBarline({ location: "right", repeat: { direction: "backward", ...(masterBar.repeatCount > 0 ? { times: masterBar.repeatCount } : {}) } }));
      if (masterBar.doubleBar === true) barlines.push(makeBarline({ location: "right", style: "double" }));
      const currentEndings = endingNumbers(masterBar.alternateEndings);
      const previousEndings = endingNumbers(masterBars[barIndex - 1]?.alternateEndings);
      const nextEndings = endingNumbers(masterBars[barIndex + 1]?.alternateEndings);
      const starts = currentEndings.filter((number) => !previousEndings.includes(number));
      const stops = currentEndings.filter((number) => !nextEndings.includes(number));
      if (starts.length > 0) barlines.push(makeBarline({ location: "left", endings: starts.map((number) => ({ number: String(number), type: "start" })) }));
      if (stops.length > 0) barlines.push(makeBarline({ location: "right", endings: stops.map((number) => ({ number: String(number), type: "stop" })) }));
      const chordSymbols = (gpBar?.voices ?? []).flatMap((beats, voiceIndex) => beats.flatMap((beat, beatIndex) => beat.chord === undefined ? [] : [{
        id: `gp-chord-${trackIndex + 1}-${barIndex + 1}-${voiceIndex + 1}-${beatIndex + 1}`,
        position: beat.position,
        value: beat.chord.name,
        ...(beat.chord.frame === undefined ? {} : { frame: beat.chord.frame }),
      }]));
      return makeMeasure({
        id: `gp-measure-${trackIndex + 1}-${barIndex + 1}`,
        number: String(barIndex + 1),
        attributes: makeAttributes({
          clef,
          ...(masterBar.key === undefined ? {} : { key: masterBar.key }),
          ...(masterBar.time === undefined ? {} : { time: masterBar.time }),
          ...(masterBar.tempo === undefined ? {} : { tempo: makeTempo(masterBar.tempo, 4) }),
        }),
        voices: engravedVoices,
        ...(barlines.length === 0 ? {} : { barlines }),
        ...(chordSymbols.length === 0 ? {} : { chordSymbols }),
      });
    });
    for (const pending of declaredTieOrigins) {
      if (!pending.resolved) diagnostics.push({
        code: "GP_TIE_ORPHAN", severity: "warning",
        message: "Tie origin has no later destination on the same string",
        path: pending.sourceId,
      });
    }
    return makePart({
      id: `gp-part-${trackIndex + 1}`, name: track.name, instrumentId: `gp-instrument-${trackIndex + 1}`,
      ...(stringSetup === undefined ? {} : { stringSetup }),
      staves: [makeStaff({ id: `gp-staff-${trackIndex + 1}`, number: 1, ...(!track.percussion && track.showTab && !track.showStandard && track.stringCount > 0 ? { lines: track.stringCount } : {}), measures })],
    });
  });
  const score: ScoreDocument = makeScore({
    id: "guitar-pro-score",
    ...(file.title === undefined ? {} : { title: file.title }),
    ...(file.subtitle === undefined ? {} : { subtitle: file.subtitle }),
    ...(file.artist === undefined ? {} : { composer: file.artist }),
    ...(file.copyright === undefined ? {} : { copyright: file.copyright }),
    instruments, parts,
  });
  diagnostics.push(...validateScore(score));
  return { format, score, diagnostics };
}

function gpBeatToEvent(beat: GpBeat, track: GpTrack, id: string): ScoreEvent | undefined {
  if (beat.notes.length === 0) return makeRest({ id, position: beat.position, writtenDuration: beat.writtenDuration });
  const pitches: Pitch[] = [];
  const soundingPitches: Pitch[] = [];
  const toneStrings: (number | undefined)[] = [];
  const toneFrets: (number | undefined)[] = [];
  const toneNoteheads: (string | undefined)[] = [];
  const toneNoteheadParentheses: (boolean | undefined)[] = [];
  const techniques: GuitarTechnique[] = [];
  const articulations = new Set<string>();
  const ornaments = new Set<string>();
  for (const note of beat.notes) {
    const midi = track.percussion ? note.fret : (track.tunings[note.stringIndex] ?? 0) + note.fret + track.capo;
    const display = track.percussion ? drumDisplayFor(midi) : undefined;
    // GP stores sounding pitches; a pitched staff is written one octave higher.
    const written = track.percussion ? midi : midi + 12;
    const pitch = display === undefined ? midiToPitch(written) : makePitch(display.step, 0, display.octave);
    const soundingPitch = midiToPitch(midi);
    if (pitch === undefined || soundingPitch === undefined) continue;
    pitches.push(pitch); soundingPitches.push(soundingPitch);
    toneStrings.push(track.percussion ? undefined : note.stringIndex + 1);
    toneFrets.push(track.percussion ? undefined : note.fret);
    toneNoteheads.push(display?.notehead ?? note.notehead);
    toneNoteheadParentheses.push(note.noteheadParentheses === true ? true : undefined);
    for (const technique of note.guitarTechniques) addTechnique(techniques, technique);
    for (const articulation of note.articulations) articulations.add(articulation);
    for (const ornament of note.ornaments) ornaments.add(ornament);
  }
  if (pitches.length === 0) return makeRest({ id, position: beat.position, writtenDuration: beat.writtenDuration });
  const shared = {
    id, position: beat.position, writtenDuration: beat.writtenDuration,
    ...(beat.notes[0]?.velocity === undefined ? {} : { velocity: beat.notes[0].velocity }),
    ...(articulations.size === 0 ? {} : { articulations: [...articulations] }),
    ...(ornaments.size === 0 ? {} : { ornaments: [...ornaments] }),
    ...(techniques.length === 0 ? {} : { guitarTechniques: techniques }),
  };
  if (pitches.length === 1) {
    const display = track.percussion && beat.notes[0] !== undefined ? drumDisplayFor(beat.notes[0].fret) : undefined;
    return makeNote({
      ...shared, pitch: pitches[0]!, soundingPitch: soundingPitches[0]!,
      ...(beat.notes[0]?.tieStop === true ? { tie: { stop: true } } : {}),
      ...(toneStrings[0] === undefined ? {} : { string: toneStrings[0] }),
      ...(toneFrets[0] === undefined ? {} : { fret: toneFrets[0] }),
      ...(toneNoteheads[0] === undefined ? {} : { notehead: toneNoteheads[0] }),
      ...(toneNoteheadParentheses[0] === true ? { noteheadParentheses: true } : {}),
      ...(display?.stem === undefined ? {} : { stem: display.stem }),
    });
  }
  return makeChord({
    ...shared, pitches, soundingPitches, toneStrings, toneFrets, toneNoteheads, toneNoteheadParentheses,
    ...(beat.notes.some((note) => note.tieStop) ? { toneTies: beat.notes.map((note) => note.tieStop ? { stop: true } : undefined) } : {}),
  });
}

function numberFromText(value: string | undefined): number | undefined {
  if (value === undefined) return undefined;
  const parsed = Number(value.trim());
  return Number.isFinite(parsed) ? parsed : undefined;
}

function textAtAny(element: XmlElement | undefined, names: readonly string[]): string | undefined {
  if (element === undefined) return undefined;
  for (const name of names) {
    const direct = child(element, name);
    if (direct !== undefined) return textOf(direct);
  }
  for (const name of names) {
    const found = descendants(element, name)[0];
    if (found !== undefined) return textOf(found);
  }
  return undefined;
}

function parseNoteName(value: string): number | undefined {
  const match = /^([A-Ga-g])([#b]?)(-?\d+)$/.exec(value.trim());
  if (match === null) return undefined;
  const steps: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const step = steps[match[1]!.toUpperCase()];
  if (step === undefined) return undefined;
  const alter = match[2] === "#" ? 1 : match[2] === "b" ? -1 : 0;
  return (Number(match[3]) + 1) * 12 + step + alter;
}

function parseTuning(element: XmlElement | undefined): number[] {
  if (element === undefined) return [];
  const values: number[] = [];
  const pitches = descendants(element, "Pitches")[0];
  const nodes = descendants(element, "String");
  const texts = pitches !== undefined
    ? textOf(pitches).split(/[\s,]+/)
    : nodes.length > 0 ? nodes.map((node) => textOf(node)) : textOf(element).split(/[\s,]+/);
  for (const text of texts) {
    const number = numberFromText(text) ?? parseNoteName(text);
    if (number !== undefined && number >= 0 && number <= 127) values.push(number);
  }
  return pitches === undefined ? values : values.reverse();
}

function parseGpifMasterBars(score: XmlElement): GpMasterBar[] {
  return descendants(score, "MasterBar").map((bar) => {
    const timeText = textAtAny(bar, ["TimeSignature", "Time"]);
    let time: TimeSignature | undefined;
    if (timeText !== undefined && timeText.includes("/")) {
      const [beats, beatUnit] = timeText.split("/").map((part) => Number(part.trim()));
      if (Number.isFinite(beats) && Number.isFinite(beatUnit)) time = makeTime(beats!, beatUnit!);
    }
    const numerator = numberFromText(textAtAny(bar, ["Numerator"]));
    const denominator = numberFromText(textAtAny(bar, ["Denominator"]));
    if (time === undefined && numerator !== undefined && denominator !== undefined) time = makeTime(numerator, denominator);
    const accidentalCount = numberFromText(textAtAny(bar, ["AccidentalCount"]));
    const key = accidentalCount ?? numberFromText(textAtAny(bar, ["KeySignature", "Key"]));
    const mode = (textAtAny(bar, ["Mode"]) ?? "Major").toLowerCase() === "minor" ? "minor" : "major";
    const repeatStart = child(bar, "RepeatStart") !== undefined || textAtAny(bar, ["RepeatStart"]) === "true";
    const repeatCount = numberFromText(textAtAny(bar, ["RepeatCount"]));
    const alternateEndings = numberFromText(textAtAny(bar, ["AlternateEndings"]));
    const section = textAtAny(bar, ["Section", "Marker"]);
    const tempo = numberFromText(textAtAny(bar, ["Tempo"]));
    return {
      ...(time === undefined ? {} : { time }),
      ...(key === undefined ? {} : { key: makeKey(key, mode) }),
      ...(repeatStart ? { repeatStart: true } : {}),
      ...(repeatCount === undefined ? {} : { repeatCount }),
      ...(alternateEndings === undefined ? {} : { alternateEndings }),
      ...(section === undefined || section.length === 0 ? {} : { section }),
      ...(tempo === undefined ? {} : { tempo }),
    };
  });
}

interface GpifLookup {
  readonly beats: ReadonlyMap<string, XmlElement>;
  readonly voices: ReadonlyMap<string, XmlElement>;
  readonly notes: ReadonlyMap<string, XmlElement>;
  readonly rhythms: ReadonlyMap<string, XmlElement>;
  readonly bars: ReadonlyMap<string, XmlElement>;
  readonly chords: ReadonlyMap<string, GpChord>;
}

function idMap(container: XmlElement | undefined, name: string): Map<string, XmlElement> {
  const map = new Map<string, XmlElement>();
  for (const element of children(container, name)) {
    const id = attribute(element, "id");
    if (id !== undefined) map.set(id, element);
  }
  return map;
}

function gpifChordMap(container: XmlElement): Map<string, GpChord> {
  const chords = new Map<string, GpChord>();
  for (const collection of descendants(container, "Property").filter((property) => attribute(property, "name") === "DiagramCollection")) {
    for (const item of descendants(collection, "Item")) {
      const id = attribute(item, "id");
      if (id === undefined) continue;
      const name = attribute(item, "name") ?? textAtAny(item, ["Name"]) ?? "";
      if (name.length === 0) continue;
      const diagram = descendants(item, "Diagram")[0];
      let frame: ChordFrame | undefined;
      if (diagram !== undefined) {
        const strings = Math.max(1, Math.min(12, numberFromText(attribute(diagram, "stringCount")) ?? 6));
        const frets = Math.max(1, Math.min(12, numberFromText(attribute(diagram, "fretCount")) ?? 5));
        const baseFret = numberFromText(attribute(diagram, "baseFret")) ?? 0;
        const positions: (number | null)[] = Array.from({ length: strings }, () => null);
        for (const fretNode of descendants(diagram, "Fret")) {
          const stringNumber = numberFromText(attribute(fretNode, "string"));
          const fretNumber = numberFromText(attribute(fretNode, "fret"));
          if (stringNumber === undefined || fretNumber === undefined) continue;
          const index = Math.trunc(stringNumber);
          if (index >= 0 && index < strings && fretNumber >= 0) positions[index] = Math.trunc(fretNumber);
        }
        const reversed = positions.reverse();
        const positive = reversed.filter((fret): fret is number => fret !== null && fret > 0);
        const relative = baseFret > 1 && positive.length > 0 && positive.every((fret) => fret < baseFret);
        const absolute = reversed.map((fret) => fret === null ? null : fret > 0 && relative ? fret + baseFret - 1 : fret);
        frame = chordFrameFromFrets(absolute, { strings, frets, ...(baseFret > 0 ? { firstFret: Math.trunc(baseFret) } : {}) });
      }
      chords.set(id, { name, ...(frame === undefined ? {} : { frame }) });
    }
  }
  return chords;
}

function gpifLookup(score: XmlElement): GpifLookup {
  return {
    beats: idMap(child(score, "Beats"), "Beat"),
    voices: idMap(child(score, "Voices"), "Voice"),
    notes: idMap(child(score, "Notes"), "Note"),
    rhythms: idMap(child(score, "Rhythms"), "Rhythm"),
    bars: idMap(child(score, "Bars"), "Bar"),
    chords: gpifChordMap(score),
  };
}

function referenceIds(element: XmlElement | undefined, name: string): number[] {
  const node = child(element, name);
  if (node === undefined) return [];
  return textOf(node).split(/\s+/).map((value) => Number(value.trim())).filter((value) => Number.isInteger(value) && value >= 0);
}

function noteValueBase(value: string): 1 | 2 | 4 | 8 | 16 | 32 | 64 | undefined {
  const text = value.trim().toLowerCase();
  const bases: Record<string, 1 | 2 | 4 | 8 | 16 | 32 | 64> = { breve: 1, whole: 1, half: 2, quarter: 4, eighth: 8, "16th": 16, "32nd": 32, "64th": 64 };
  return bases[text];
}

function gpifTuplet(element: XmlElement | undefined): { actual: number; normal: number } | undefined {
  if (element === undefined) return undefined;
  const actual = numberFromText(attribute(element, "num")) ?? numberFromText(attribute(element, "actual")) ?? numberFromText(textAtAny(element, ["Num", "Actual", "Number"]));
  const normal = numberFromText(attribute(element, "den")) ?? numberFromText(attribute(element, "normal")) ?? numberFromText(textAtAny(element, ["Den", "Normal"]));
  if (actual !== undefined && normal !== undefined) return { actual, normal };
  const [a, n] = textOf(element).split(":").map((part) => Number(part.trim()));
  return Number.isFinite(a) && Number.isFinite(n) ? { actual: a!, normal: n! } : undefined;
}

function gpifNote(note: XmlElement, stringCount: number, diagnostics: Diagnostic[]): GpNote {
  const stringValue = numberFromText(textAtAny(note, ["String"])) ?? 0;
  const fret = numberFromText(textAtAny(note, ["Fret"])) ?? 0;
  const velocity = numberFromText(textAtAny(note, ["Velocity"])) ?? 96;
  const properties = descendants(note, "Property");
  const property = (name: string): string | undefined => {
    const found = properties.find((candidate) => (attribute(candidate, "name") ?? "").toLowerCase() === name.toLowerCase());
    return found === undefined ? undefined : textOf(found);
  };
  const has = (name: string): boolean => {
    const value = property(name);
    if (value === undefined || value === "" || value === "0" || value.toLowerCase() === "false") return false;
    const normalized = value.toLowerCase();
    const accepted = normalized === "true" || normalized === "yes" || normalized === "1" || numberFromText(value) !== undefined;
    if (!accepted) {
      diagnostics.push({
        code: "GPIF_PROPERTY_VALUE_ASSUMED", severity: "warning",
        message: `Guitar Pro property ${name}=${value} is not numeric or boolean; it is treated as enabled`,
        ...(attribute(note, "id") === undefined ? {} : { path: attribute(note, "id")! }),
      });
    }
    return true;
  };
  const techniques: GuitarTechnique[] = [];
  const direct = (name: string): boolean => child(note, name) !== undefined;
  if (has("Bend")) {
    const alter = numberFromText(property("Bend"));
    addTechnique(techniques, { kind: "bend", ...(alter === undefined ? {} : { alter }) });
  }
  if (has("HammerOn") || has("Hammer")) addTechnique(techniques, { kind: "hammer-on" });
  if (has("PullOff") || has("Pull")) addTechnique(techniques, { kind: "pull-off" });
  if (has("Vibrato") || direct("Vibrato")) addTechnique(techniques, { kind: "vibrato" });
  if (has("Slide")) addTechnique(techniques, { kind: "slide" });
  if (has("PalmMute") || direct("PalmMuted")) addTechnique(techniques, { kind: "palm-mute" });
  if (has("LetRing") || direct("LetRing")) addTechnique(techniques, { kind: "let-ring" });
  if (has("Harmonic")) addTechnique(techniques, { kind: "harmonic" });
  if (has("Tap")) addTechnique(techniques, { kind: "tap" });
  if (has("Whammy") || has("WhammyBar")) addTechnique(techniques, { kind: "whammy-bar" });
  const element = (textAtAny(note, ["Element"]) ?? "").toLowerCase();
  const dead = has("Dead") || direct("Muted") || element === "x";
  const ghost = has("Ghost") || (textOf(child(note, "AntiAccent")).toLowerCase() === "normal");
  const accent = numberFromText(textOf(child(note, "Accent")));
  const accentArticulation = accent !== undefined && (accent & 0x1c) !== 0 ? ["accent"] : [];
  if (dead) addTechnique(techniques, { kind: "dead-note" });
  if (ghost) addTechnique(techniques, { kind: "ghost-note" });
  const tie = child(note, "Tie");
  return {
    // GPIF <String> is 0-based from the lowest string; the internal index is 0-based from the highest.
    stringIndex: Math.max(0, Math.min(stringCount - 1, stringCount - 1 - stringValue)), fret, velocity: Math.max(1, Math.min(127, velocity)),
    tieStop: attribute(tie, "destination") === "true" || has("TieDestination") || has("TieStop"),
    tieStart: attribute(tie, "origin") === "true" || has("TieOrigin") || has("TieStart"), dead, ghost,
    ...(dead ? { notehead: "x" } : {}), ...(ghost ? { noteheadParentheses: true } : {}),
    articulations: [
      ...(has("Staccato") || (accent !== undefined && (accent & 0x01) !== 0) ? ["staccato"] : []),
      ...accentArticulation,
    ],
    ornaments: has("Trill") || direct("Trill") ? ["trill"] : [],
    guitarTechniques: techniques,
  };
}

function parseGpifBeat(beat: XmlElement, lookup: GpifLookup, stringCount: number, diagnostics: Diagnostic[]): GpBeat {
  const rhythmRef = attribute(child(beat, "Rhythm"), "ref");
  const rhythm = rhythmRef === undefined ? undefined : lookup.rhythms.get(rhythmRef);
  const noteValue = rhythm === undefined ? undefined : textAtAny(rhythm, ["NoteValue", "Value"]);
  const parsedBase = noteValue === undefined ? undefined : noteValueBase(noteValue);
  const duration = numberFromText(textAtAny(beat, ["Duration"])) ?? 4;
  const dotElement = child(rhythm ?? beat, "AugmentationDot") ?? child(rhythm ?? beat, "Dots");
  const dots = numberFromText(attribute(dotElement, "count")) ?? numberFromText(textAtAny(rhythm ?? beat, ["Dots"])) ?? 0;
  const tuplet = gpifTuplet(child(rhythm ?? beat, "PrimaryTuplet") ?? child(rhythm ?? beat, "SecondaryTuplet") ?? descendants(rhythm ?? beat, "Tuplet")[0]);
  const inlineNotes = descendants(beat, "Note");
  const noteRefs = inlineNotes.length > 0 ? [] : referenceIds(beat, "Notes");
  const noteElements = inlineNotes.length > 0
    ? inlineNotes
    : noteRefs.flatMap((id) => { const note = lookup.notes.get(String(id)); return note === undefined ? [] : [note]; });
  const notes = noteElements.map((note) => gpifNote(note, stringCount, diagnostics));
  const text = textAtAny(beat, ["Text", "Lyrics"]);
  const chordRef = textAtAny(beat, ["Chord"]);
  const chord = chordRef === undefined ? undefined : lookup.chords.get(chordRef.trim());
  const writtenDuration = parsedBase === undefined
    ? durationFromGp(duration, dots, tuplet)
    : makeWrittenDuration(parsedBase, { ...(dots > 0 ? { dots } : {}), ...(tuplet === undefined ? {} : { tuplet }) });
  return {
    position: fraction(0, 1),
    writtenDuration,
    notes,
    ...(text === undefined || text.length === 0 ? {} : { text }),
    ...(chord === undefined ? {} : { chord }),
  };
}

function positionBeats(beats: readonly GpBeat[]): GpBeat[] {
  let position: Fraction = fraction(0, 1);
  return beats.map((beat) => {
    const positioned = { ...beat, position };
    position = addFractions(position, writtenDurationToFraction(positioned.writtenDuration));
    return positioned;
  });
}

function parseGpifBar(bar: XmlElement, lookup: GpifLookup, stringCount: number, diagnostics: Diagnostic[]): GpBar {
  const voiceRefs = referenceIds(bar, "Voices");
  if (voiceRefs.length > 0) {
    const voices = voiceRefs.flatMap((id) => {
      const voice = lookup.voices.get(String(id));
      if (voice === undefined) return [];
      const beatRefs = referenceIds(voice, "Beats");
      const beats = beatRefs.flatMap((beatId) => {
        const beat = lookup.beats.get(String(beatId));
        return beat === undefined ? [] : [parseGpifBeat(beat, lookup, stringCount, diagnostics)];
      });
      return [positionBeats(beats)];
    });
    if (voices.length > 0) return { voices };
  }
  const voiceEls = descendants(bar, "Voice");
  const voices = voiceEls.length === 0
    ? [positionBeats(descendants(bar, "Beat").map((beat) => parseGpifBeat(beat, lookup, stringCount, diagnostics)))]
    : voiceEls.map((voice) => positionBeats(descendants(voice, "Beat").map((beat) => parseGpifBeat(beat, lookup, stringCount, diagnostics))));
  return { voices };
}

interface GpifTrackResult {
  readonly track: GpTrack;
  readonly bars: GpBar[];
}

function parseGpifTrack(track: XmlElement, diagnostics: Diagnostic[]): GpifTrackResult {
  const name = textAtAny(track, ["Name", "Title"]) ?? "Guitar";
  const tuningProperty = descendants(track, "Property").find((property) => attribute(property, "name") === "Tuning");
  const tuning = parseTuning(tuningProperty ?? descendants(track, "Tuning")[0]);
  const stringCount = Math.max(0, Math.min(7, tuning.length > 0 ? tuning.length : (numberFromText(textAtAny(track, ["StringCount"])) ?? 6)));
  const capo = numberFromText(textAtAny(track, ["Capo"])) ?? 0;
  const program = numberFromText(textAtAny(track, ["Program", "MidiProgram"]));
  const channel = numberFromText(textAtAny(track, ["Channel", "MidiChannel"]));
  const tab = (textAtAny(track, ["DisplayTablature", "Tablature"]) ?? "true").toLowerCase() !== "false";
  const standard = (textAtAny(track, ["DisplayStandard", "StandardNotation"]) ?? "false").toLowerCase() === "true";
  const instrumentRef = attribute(descendants(track, "Instrument")[0], "ref") ?? "";
  const primaryChannel = numberFromText(textAtAny(track, ["PrimaryChannel", "MidiChannel", "Channel"]));
  const percussion = /perc|drum/i.test(instrumentRef) || /perc|drum/i.test(name) || /^(true|yes|1)$/i.test(textAtAny(track, ["Percussion", "IsPercussion"]) ?? "") || primaryChannel === 9;
  const localLookup = gpifLookup(track);
  const bars = descendants(track, "Bar").map((bar) => parseGpifBar(bar, localLookup, stringCount, diagnostics));
  return {
    track: {
      name, stringCount, tunings: tuning.length > 0 ? tuning : DEFAULT_TUNING,
      capo, fretCount: 24, ...(program === undefined ? {} : { program }),
      ...(channel === undefined ? {} : { channel }), percussion, showTab: percussion ? false : tab, showStandard: percussion ? true : standard,
    },
    bars,
  };
}

function parseGpif(source: string, options: ReadOptions): ReadResult {
  const parsed = parseXml(source, {
    ...(options.maxElements === undefined ? {} : { maxElements: options.maxElements }),
    ...(options.maxDepth === undefined ? {} : { maxDepth: options.maxDepth }),
  });
  const diagnostics: Diagnostic[] = [...parsed.diagnostics];
  if (parsed.root === undefined) return { format: "gpx", diagnostics };
  if (localName(parsed.root.name) !== "GPIF") {
    diagnostics.push({ code: "GPIF_ROOT_INVALID", severity: "error", message: `Guitar Pro package root ${parsed.root.name} is not GPIF` });
    return { format: "gpx", diagnostics };
  }
  const score = child(parsed.root, "Score") ?? parsed.root;
  const lookup = gpifLookup(parsed.root);
  const trackElements = descendants(parsed.root, "Track");
  const parsedTracks = trackElements.map((track) => parseGpifTrack(track, diagnostics));
  const masterBarElements = descendants(parsed.root, "MasterBar");
  const masterBars = parseGpifMasterBars(parsed.root);
  const title = textAtAny(score, ["Title", "WorkTitle"]);
  const subtitle = textAtAny(score, ["Subtitle"]);
  const artist = textAtAny(score, ["Artist", "Composer"]);
  const album = textAtAny(score, ["Album"]);
  const copyright = textAtAny(score, ["Copyright"]);
  const tempo = numberFromText(textAtAny(score, ["Tempo"])) ?? 120;
  const file: GpFile = {
    version: 600, tempo,
    ...(title === undefined || title.length === 0 ? {} : { title }),
    ...(subtitle === undefined || subtitle.length === 0 ? {} : { subtitle }),
    ...(artist === undefined || artist.length === 0 ? {} : { artist }),
    ...(album === undefined || album.length === 0 ? {} : { album }),
    ...(copyright === undefined || copyright.length === 0 ? {} : { copyright }),
    tracks: parsedTracks.map((entry) => entry.track),
    masterBars: masterBars.length === 0 ? [{ time: makeTime(4, 4), key: makeKey(0, "major") }] : masterBars,
    bars: masterBars.map((_, barIndex) => parsedTracks.map((entry, trackIndex) => {
      const barIds = referenceIds(masterBarElements[barIndex], "Bars");
      const barId = barIds[trackIndex];
      if (barId !== undefined) {
        const globalBar = lookup.bars.get(String(barId));
        if (globalBar !== undefined) return parseGpifBar(globalBar, lookup, parsedTracks[trackIndex]?.track.stringCount ?? 6, diagnostics);
      }
      return entry.bars[barIndex] ?? { voices: [[]] };
    })),
  };
  if (file.tracks.length === 0) diagnostics.push({ code: "GPIF_NO_TRACKS", severity: "warning", message: "Guitar Pro package has no Track element; an empty guitar part was generated" });
  if (descendants(parsed.root, "RSE").length > 0) diagnostics.push({ code: "GPIF_RSE_IGNORED", severity: "info", message: "Guitar Pro RSE amplifier and effect chains are not applied" });
  if (descendants(parsed.root, "Effect").length > 0 || descendants(parsed.root, "Effects").length > 0) diagnostics.push({ code: "GPIF_EFFECTS_IGNORED", severity: "info", message: "Guitar Pro effects are not applied to notation or playback" });
  if (descendants(parsed.root, "Lyrics").length > 0) diagnostics.push({ code: "GPIF_LYRICS_AS_TEXT", severity: "info", message: "Guitar Pro lyrics are read as beat text, not verse-aligned lyrics" });
  return gpFileToResult(file, "gpx", diagnostics, options);
}

export function readGuitarPro(bytes: Uint8Array, options: ReadOptions = {}): ReadResult {
  return parseGpBinary(bytes, options);
}

interface GpifContainer {
  readonly files: Readonly<Record<string, Uint8Array>>;
}

function readLe32(data: Uint8Array, offset: number): number {
  return (data[offset]! | (data[offset + 1]! << 8) | (data[offset + 2]! << 16) | (data[offset + 3]! << 24)) >>> 0;
}

function readBcfz(bytes: Uint8Array, maxExpandedBytes: number): GpifContainer | undefined {
  const expectedLength = readLe32(bytes, 4);
  if (expectedLength > maxExpandedBytes) return undefined;
  const output = new Uint8Array(expectedLength);
  let source = 8;
  let bit = 0;
  let length = 0;
  const readBit = (): number | undefined => {
    if (source >= bytes.length) return undefined;
    const value = (bytes[source]! >> (7 - bit)) & 1;
    bit += 1;
    if (bit === 8) { bit = 0; source += 1; }
    return value;
  };
  const readBits = (count: number): number | undefined => {
    let value = 0;
    for (let index = count - 1; index >= 0; index -= 1) {
      const next = readBit();
      if (next === undefined) return undefined;
      value |= next << index;
    }
    return value;
  };
  const readBitsReversed = (count: number): number | undefined => {
    let value = 0;
    for (let index = 0; index < count; index += 1) {
      const next = readBit();
      if (next === undefined) return undefined;
      value |= next << index;
    }
    return value;
  };
  while (length < expectedLength) {
    const flag = readBit();
    if (flag === undefined) break;
    if (flag === 1) {
      const wordSize = readBits(4);
      if (wordSize === undefined) break;
      const offset = readBitsReversed(wordSize);
      const size = readBitsReversed(wordSize);
      if (offset === undefined || size === undefined) break;
      const from = length - offset;
      if (from < 0) break;
      output.copyWithin(length, from, from + Math.min(offset, size, expectedLength - length));
      length += Math.min(offset, size, expectedLength - length);
    } else {
      const size = readBitsReversed(2);
      if (size === undefined) break;
      for (let index = 0; index < size && length < expectedLength; index += 1) {
        const value = readBits(8);
        if (value === undefined) break;
        output[length++] = value;
      }
    }
  }
  if (length < 4) return undefined;
  return { files: readGpxFilesystem(output.subarray(4)) };
}

function readGpxFilesystem(data: Uint8Array): Record<string, Uint8Array> {
  const files: Record<string, Uint8Array> = {};
  const sectorSize = 0x1000;
  let offset = sectorSize;
  while (offset + 3 < data.length) {
    if (readLe32(data, offset) === 2) {
      let name = "";
      for (let index = 0; index < 127; index += 1) {
        const code = data[offset + 4 + index] ?? 0;
        if (code === 0) break;
        name += String.fromCharCode(code);
      }
      const size = readLe32(data, offset + 0x8c);
      if (size <= data.length && name.length > 0) {
        const file = new Uint8Array(size);
        let written = 0;
        for (let pointer = offset + 0x94; pointer + 3 < data.length; pointer += 4) {
          const sector = readLe32(data, pointer);
          if (sector === 0) break;
          const sectorOffset = sector * sectorSize;
          if (sectorOffset >= data.length) break;
          const count = Math.min(sectorSize, size - written);
          file.set(data.subarray(sectorOffset, sectorOffset + count), written);
          written += count;
          offset = Math.max(offset, sectorOffset);
          if (written >= size) break;
        }
        if (written >= size) files[name] = file;
      }
    }
    offset += sectorSize;
  }
  return files;
}

function readGpifContainer(bytes: Uint8Array, options: ReadOptions): GpifContainer | { readonly error: string } {
  const magic = new TextDecoder("ascii").decode(bytes.subarray(0, 4));
  if (magic === "BCFZ") {
    const files = readBcfz(bytes, options.maxExpandedBytes ?? DEFAULT_ZIP_LIMITS.maxExpandedBytes);
    return files === undefined ? { error: "Guitar Pro package expands beyond the supported limit" } : files;
  }
  if (magic === "BCFS") return { files: readGpxFilesystem(bytes.subarray(4)) };
  const archive = unzipBounded(bytes, {
    ...(options.maxArchiveEntries === undefined ? {} : { maxEntries: options.maxArchiveEntries }),
    ...(options.maxExpandedBytes === undefined ? {} : { maxExpandedBytes: options.maxExpandedBytes }),
  });
  if ("error" in archive) return { error: archive.message };
  return { files: archive.files };
}

export function readGuitarProPackage(bytes: Uint8Array, options: ReadOptions = {}, format: "gpx" | "gp" = "gpx"): ReadResult {
  const container = readGpifContainer(bytes, options);
  if ("error" in container) return { format, diagnostics: [{ code: "INVALID_GPX_ZIP", severity: "error", message: container.error }] };
  const entry = Object.keys(container.files).find((name) => name.toLowerCase().endsWith("score.gpif") || name.toLowerCase().endsWith(".gpif"));
  if (entry === undefined) return { format, diagnostics: [{ code: "GPIF_MISSING", severity: "error", message: "Guitar Pro package has no score.gpif member" }] };
  let source: string;
  try {
    source = new TextDecoder("utf-8", { fatal: true }).decode(container.files[entry]!);
  } catch {
    return { format, diagnostics: [{ code: "GPIF_ENCODING_INVALID", severity: "error", message: "score.gpif is not valid UTF-8" }] };
  }
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(source)) return { format, diagnostics: [{ code: "XML_DTD_FORBIDDEN", severity: "error", message: "XML DTD and entity declarations are disabled for untrusted score input" }] };
  const parsed = parseGpif(source, options);
  return { ...parsed, format };
}
