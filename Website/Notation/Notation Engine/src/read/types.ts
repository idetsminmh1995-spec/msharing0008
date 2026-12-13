import type { Diagnostic, ScoreDocument } from "../model.js";
import type { MidiFile } from "./midi.js";

export interface ReadOptions {
  readonly filename?: string;
  readonly maxBytes?: number;
  readonly maxElements?: number;
  readonly maxDepth?: number;
  readonly maxArchiveEntries?: number;
  readonly maxExpandedBytes?: number;
}

export interface ReadResult {
  readonly format: "musicxml" | "mxl" | "abc" | "mei" | "mscx" | "mscz" | "midi" | "gp3" | "gp4" | "gp5" | "gpx" | "gp" | "unknown";
  readonly score?: ScoreDocument;
  readonly midi?: MidiFile;
  readonly diagnostics: readonly Diagnostic[];
}
