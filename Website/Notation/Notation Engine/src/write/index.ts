import { serializeScore } from "../serialize.js";
import type { Diagnostic, ScoreDocument } from "../model.js";
import { exportMidi, type MidiExportOptions } from "./midi.js";
import { exportMusicXml, type MusicXmlExportOptions } from "./musicxml.js";

export * from "./musicxml.js";
export * from "./midi.js";

export type ScoreExportFormat = "musicxml" | "midi" | "json";

export interface ScoreExportResult {
  readonly data?: string | Uint8Array;
  readonly diagnostics: readonly Diagnostic[];
}

export function exportScore(score: ScoreDocument, format: ScoreExportFormat, options: MusicXmlExportOptions & MidiExportOptions = {}): ScoreExportResult {
  if (format === "musicxml") {
    const result = exportMusicXml(score, options);
    return { ...(result.text === undefined ? {} : { data: result.text }), diagnostics: result.diagnostics };
  }
  if (format === "midi") {
    const result = exportMidi(score, options);
    return { ...(result.bytes === undefined ? {} : { data: result.bytes }), diagnostics: result.diagnostics };
  }
  try {
    return { data: serializeScore(score), diagnostics: [] };
  } catch (error) {
    const caught = error as { diagnostics?: readonly Diagnostic[] };
    return { diagnostics: caught.diagnostics ?? [{ code: "EXPORT_FAILED", severity: "error", message: error instanceof Error ? error.message : String(error) }] };
  }
}
