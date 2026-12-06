import type { Diagnostic } from "../diagnostics.js";
import type { Part, ScoreDocument, ScoreEvent } from "../document/model.js";
import { timingPositionValue } from "../music/primitives.js";

export interface MidiExportResult {
  readonly data: Uint8Array;
  readonly diagnostics: readonly Diagnostic[];
}

const PPQ = 480;

export function exportMidi(document: ScoreDocument): MidiExportResult {
  const diagnostics: Diagnostic[] = [];
  const tracks = document.parts.map((part, index) => exportPart(part, index, diagnostics));
  const header = new Uint8Array(14);
  text(header, 0, "MThd");
  u32(header, 4, 6); u16(header, 8, tracks.length > 1 ? 1 : 0); u16(header, 10, tracks.length); u16(header, 12, PPQ);
  const chunks = [header, ...tracks.map((track) => { const chunk = new Uint8Array(8 + track.length); text(chunk, 0, "MTrk"); u32(chunk, 4, track.length); chunk.set(track, 8); return chunk; })];
  const data = concat(chunks);
  return { data, diagnostics };
}

function exportPart(part: Part, partIndex: number, diagnostics: Diagnostic[]): Uint8Array {
  const percussion = part.instrument?.family === "percussion" || part.staves.some((staff) => staff.measures.some((measure) => measure.clef.sign === "percussion"));
  const channel = percussion ? 9 : midiChannel(partIndex);
  const events: Array<{ tick: number; note: number; end: number; velocity: number }> = [];
  let maxTick = 0;
  for (const [staffIndex, staff] of part.staves.entries()) {
    if (staffIndex > 0) diagnostics.push({ severity: "warning", code: "MIDI_EXPORT_STAFF_OMITTED", message: `Part ${part.id} has additional staff ${staff.id}; bounded MIDI export uses the first staff` });
    if (staffIndex > 0) continue;
    for (const measure of staff.measures) {
      if (measure.meter.beats !== 4 || measure.meter.beatUnit !== 4) diagnostics.push({ severity: "warning", code: "MIDI_EXPORT_METER_APPROXIMATED", message: `Measure ${measure.id} meter is approximated as 4/4 for MIDI export` });
      const measureStart = (measure.number - 1) * PPQ * 4;
      for (const voice of measure.voices) for (const event of voice.events) {
        if (event.kind === "rest") continue;
        const onset = event.onsetPosition === undefined ? event.onset ?? 0 : timingPositionValue(event.onsetPosition);
        const start = Math.max(0, Math.round(measureStart + onset * PPQ * 4));
        const length = Math.max(1, Math.round(durationWhole(event) * PPQ * 4));
        const notes = event.kind === "note" ? [pitchMidi(event.pitch)] : event.kind === "chord" ? event.pitches.map(pitchMidi) : event.kind === "unpitched" ? [percussionMidi(event.instrumentId)] : [];
        for (const note of notes) {
          if (note === null) { diagnostics.push({ severity: "warning", code: "MIDI_EXPORT_PERCUSSION_UNSUPPORTED", message: `Event ${event.id} has no bounded percussion MIDI mapping and was omitted` }); continue; }
          events.push({ tick: start, note, end: start + length, velocity: 96 });
          maxTick = Math.max(maxTick, start + length);
        }
      }
    }
  }
  const bytes: number[] = [];
  addVlq(bytes, 0); addMeta(bytes, 0x03, new TextEncoder().encode(part.name));
  const tempo = firstTempo(part);
  if (tempo !== undefined) { addVlq(bytes, 0); bytes.push(0xff, 0x51, 0x03, (tempo >> 16) & 0xff, (tempo >> 8) & 0xff, tempo & 0xff); }
  const midiEvents = events.flatMap((event) => [{ tick: event.tick, order: 1, bytes: [0x90 | channel, event.note, event.velocity] }, { tick: event.end, order: 0, bytes: [0x80 | channel, event.note, 0] }]).sort((a, b) => a.tick - b.tick || a.order - b.order || a.bytes[1]! - b.bytes[1]!);
  let cursor = 0;
  for (const event of midiEvents) { addVlq(bytes, event.tick - cursor); bytes.push(...event.bytes); cursor = event.tick; }
  addVlq(bytes, Math.max(0, maxTick - cursor)); bytes.push(0xff, 0x2f, 0x00);
  return Uint8Array.from(bytes);
}

function durationWhole(event: ScoreEvent): number { return event.duration.numerator / event.duration.denominator; }
function firstTempo(part: Part): number | undefined { const tempo = part.staves[0]?.measures.find((measure) => measure.tempo)?.tempo; if (tempo === undefined) return undefined; return Math.max(1, Math.min(0xffffff, Math.round(60_000_000 / tempo.beatsPerMinute))); }
function midiChannel(index: number): number { const candidate = index % 15; return candidate >= 9 ? candidate + 1 : candidate; }
function pitchMidi(pitch: { readonly step: string; readonly alter: number; readonly octave: number }): number { const semitones: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }; return Math.max(0, Math.min(127, (pitch.octave + 1) * 12 + (semitones[pitch.step] ?? 0) + pitch.alter)); }
function percussionMidi(id: string | undefined): number | null { const map: Record<string, number> = { "midi-kick": 36, "midi-snare": 38, "midi-closed-hi-hat": 42, "midi-low-tom": 45, "midi-open-hi-hat": 46, "midi-crash": 49, "midi-high-tom": 50, "midi-ride": 51, "midi-tambourine": 54, "midi-cowbell": 56, "midi-triangle": 81 }; return id === undefined ? null : map[id] ?? null; }
function addMeta(bytes: number[], type: number, data: Uint8Array): void { bytes.push(0xff, type); addVlq(bytes, data.length); bytes.push(...data); }
function addVlq(bytes: number[], value: number): void { let buffer = value & 0x7f; while ((value >>= 7) > 0) buffer = (buffer << 8) | ((value & 0x7f) | 0x80); for (;;) { bytes.push(buffer & 0xff); if ((buffer & 0x80) === 0) break; buffer >>= 8; } }
function concat(chunks: readonly Uint8Array[]): Uint8Array { const result = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.length, 0)); let offset = 0; for (const chunk of chunks) { result.set(chunk, offset); offset += chunk.length; } return result; }
function text(bytes: Uint8Array, offset: number, value: string): void { for (let index = 0; index < value.length; index += 1) bytes[offset + index] = value.charCodeAt(index); }
function u16(bytes: Uint8Array, offset: number, value: number): void { bytes[offset] = (value >> 8) & 0xff; bytes[offset + 1] = value & 0xff; }
function u32(bytes: Uint8Array, offset: number, value: number): void { bytes[offset] = (value >>> 24) & 0xff; bytes[offset + 1] = (value >>> 16) & 0xff; bytes[offset + 2] = (value >>> 8) & 0xff; bytes[offset + 3] = value & 0xff; }
