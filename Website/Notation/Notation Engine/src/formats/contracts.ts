import type { Diagnostic, DiagnosticSummary } from "../diagnostics.js";
import type { ScoreDocument } from "../document/model.js";

export type FormatId =
  | "musicxml"
  | "musicxml-container"
  | "musescore-xml"
  | "musescore-package"
  | "midi"
  | "mei"
  | "abc"
  | "guitar-pro"
  | "capella"
  | "lilypond"
  | "pdf"
  | "score-image"
  | "audio"
  | "video";

export type ContainerId = "plain-text" | "zip" | "midi-smf" | "reference-media" | "unknown";
export type FidelityClass = "exact-semantic-round-trip" | "bounded-semantic" | "event-timing" | "reference-reconstruction";
export type FormatStatus = "supported-subset" | "deferred" | "reference-only";
export type LossAction = "preserved" | "transformed" | "omitted" | "unsupported" | "uncertain";

export interface FormatCapability {
  readonly formatId: FormatId;
  readonly displayName: string;
  readonly extensions: readonly string[];
  readonly mediaTypes: readonly string[];
  readonly status: FormatStatus;
  readonly import: boolean;
  readonly export: boolean;
  readonly fidelityClass: FidelityClass;
  readonly adapterVersion: string | null;
  readonly supportedFields: readonly string[];
  readonly knownLosses: readonly string[];
  readonly fixturePaths: readonly string[];
  readonly verificationCommand: string;
}

export interface LossEntry {
  readonly code: string;
  readonly field: string;
  readonly action: LossAction;
  readonly message: string;
}

export interface LossReport {
  readonly lossy: boolean;
  readonly entries: readonly LossEntry[];
}

export interface FormatLimits {
  readonly maxInputBytes?: number;
  readonly maxExpandedBytes?: number;
  readonly maxEntryBytes?: number;
  readonly maxEntries?: number;
  readonly maxCompressionRatio?: number;
  readonly maxContainerDepth?: number;
  readonly maxNestingDepth?: number;
  readonly maxEvents?: number;
  readonly maxTextBytes?: number;
}

export type MusicInput = string | Uint8Array;

export interface ImportRequest {
  readonly input: MusicInput;
  /** File name is a weak hint only; bytes and structural validation control routing. */
  readonly fileName?: string;
  /** Optional expected format. A mismatch is diagnosed and never bypasses validation. */
  readonly formatId?: FormatId;
  readonly declaredMediaType?: string;
  readonly limits?: FormatLimits;
}

export interface DetectionEvidence {
  readonly kind: "signature" | "structure" | "extension" | "declared-media-type";
  readonly value: string;
  readonly strength: "strong" | "weak";
}

export interface FormatDetectionResult {
  readonly formatId: FormatId | null;
  readonly containerId: ContainerId;
  readonly candidates: readonly FormatId[];
  readonly evidence: readonly DetectionEvidence[];
  readonly diagnostics: readonly Diagnostic[];
}

export interface MusicImportResult {
  readonly formatId: FormatId | null;
  readonly containerId: ContainerId;
  readonly adapterVersion: string | null;
  readonly fidelityClass: FidelityClass | null;
  readonly document: ScoreDocument | null;
  readonly diagnostics: readonly Diagnostic[];
  readonly diagnosticSummary: DiagnosticSummary;
  readonly lossReport: LossReport;
}

export interface ExportRequest {
  readonly document: ScoreDocument;
  readonly formatId: FormatId;
}

export interface MusicExportResult {
  readonly formatId: FormatId;
  readonly containerId: ContainerId;
  readonly adapterVersion: string;
  readonly fidelityClass: FidelityClass;
  readonly data: string | Uint8Array | null;
  readonly diagnostics: readonly Diagnostic[];
  readonly diagnosticSummary: DiagnosticSummary;
  readonly lossReport: LossReport;
}

export function emptyLossReport(): LossReport {
  return { lossy: false, entries: [] };
}

export function lossReport(entries: readonly LossEntry[]): LossReport {
  return { lossy: entries.some((entry) => entry.action !== "preserved"), entries };
}
