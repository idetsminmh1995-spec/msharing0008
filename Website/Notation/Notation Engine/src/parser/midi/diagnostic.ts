import type { DiagnosticSeverity } from '../../diagnostics.js';

export type MidiDiagnosticSeverity = DiagnosticSeverity;

/**
 * §11.2: the MIDI parser never throws on malformed input, matching the
 * same "diagnostic, not exception" discipline §10.7 already established
 * for the MusicXML parser. Its LOCATION is its own -- MIDI's natural
 * "where did this happen" is a track index and byte offset, not
 * MusicXML's partId/measureNumber -- but the severity vocabulary is the
 * engine's, from `src/diagnostics.ts`.
 */
export interface MidiDiagnostic {
  readonly severity: MidiDiagnosticSeverity;
  readonly code: string;
  readonly message: string;
  readonly location?: { readonly trackIndex?: number; readonly byteOffset?: number };
}

export function midiDiagnostic(
  severity: MidiDiagnosticSeverity,
  code: string,
  message: string,
  location?: MidiDiagnostic['location'],
): MidiDiagnostic {
  return location === undefined
    ? { severity, code, message }
    : { severity, code, message, location };
}
