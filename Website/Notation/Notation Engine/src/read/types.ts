import type { Diagnostic, ScoreDocument } from "../model.js";
import type { MidiFile } from "../midi/types.js";

export const READER_VERSION = "0.2.0";

export type ReadFormat = "musicxml" | "midi" | "musescore" | "abc" | "mei" | "unknown";
export type ReadContainer = "xml" | "zip" | "binary" | "text" | "unknown";
export type Fidelity = "semantic" | "event-timing" | "lossy";

export interface LossReport {
  readonly code: string;
  readonly message: string;
  readonly path?: string;
}

export interface ReadResult {
  readonly format: ReadFormat;
  readonly container: ReadContainer;
  readonly readerVersion: string;
  readonly fidelity: Fidelity;
  readonly score?: ScoreDocument;
  readonly midi?: MidiFile;
  readonly diagnostics: readonly Diagnostic[];
  readonly losses: readonly LossReport[];
}

export interface ReadOptions {
  readonly filename?: string;
  readonly maxInputBytes?: number;
  readonly maxXmlDepth?: number;
  readonly maxXmlNodes?: number;
  readonly maxXmlTextBytes?: number;
  readonly maxZipEntries?: number;
  readonly maxZipUncompressedBytes?: number;
  readonly maxMeasures?: number;
  readonly maxEvents?: number;
  readonly maxMidiTracks?: number;
  readonly maxMidiEvents?: number;
  readonly maxMidiTicks?: number;
  readonly maxAbcLines?: number;
  readonly maxAbcLineLength?: number;
}

export const DEFAULT_LIMITS = {
  maxInputBytes: 32 * 1024 * 1024,
  maxXmlDepth: 100,
  maxXmlNodes: 200_000,
  maxXmlTextBytes: 16 * 1024 * 1024,
  maxZipEntries: 2_000,
  maxZipUncompressedBytes: 64 * 1024 * 1024,
  maxMeasures: 10_000,
  maxEvents: 500_000,
  maxMidiTracks: 128,
  maxMidiEvents: 1_000_000,
  maxMidiTicks: 2_000_000_000,
  maxAbcLines: 10_000,
  maxAbcLineLength: 10_000,
} as const;

export function resolveOptions(options: ReadOptions | undefined): Required<Omit<ReadOptions, "filename">> & { readonly filename?: string } {
  return {
    ...(options?.filename === undefined ? {} : { filename: options.filename }),
    maxInputBytes: options?.maxInputBytes ?? DEFAULT_LIMITS.maxInputBytes,
    maxXmlDepth: options?.maxXmlDepth ?? DEFAULT_LIMITS.maxXmlDepth,
    maxXmlNodes: options?.maxXmlNodes ?? DEFAULT_LIMITS.maxXmlNodes,
    maxXmlTextBytes: options?.maxXmlTextBytes ?? DEFAULT_LIMITS.maxXmlTextBytes,
    maxZipEntries: options?.maxZipEntries ?? DEFAULT_LIMITS.maxZipEntries,
    maxZipUncompressedBytes: options?.maxZipUncompressedBytes ?? DEFAULT_LIMITS.maxZipUncompressedBytes,
    maxMeasures: options?.maxMeasures ?? DEFAULT_LIMITS.maxMeasures,
    maxEvents: options?.maxEvents ?? DEFAULT_LIMITS.maxEvents,
    maxMidiTracks: options?.maxMidiTracks ?? DEFAULT_LIMITS.maxMidiTracks,
    maxMidiEvents: options?.maxMidiEvents ?? DEFAULT_LIMITS.maxMidiEvents,
    maxMidiTicks: options?.maxMidiTicks ?? DEFAULT_LIMITS.maxMidiTicks,
    maxAbcLines: options?.maxAbcLines ?? DEFAULT_LIMITS.maxAbcLines,
    maxAbcLineLength: options?.maxAbcLineLength ?? DEFAULT_LIMITS.maxAbcLineLength,
  };
}

export function loss(code: string, message: string, path?: string): LossReport {
  return { code, message, ...(path === undefined ? {} : { path }) };
}

export function diagnostic(code: string, message: string, path?: string, severity: Diagnostic["severity"] = "error"): Diagnostic {
  return { code, severity, message, ...(path === undefined ? {} : { path }) };
}
