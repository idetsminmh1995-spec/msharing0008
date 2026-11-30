import type { Diagnostic } from '../parser/musicxml/diagnostic.js';
import type { ParseResult } from '../parser/musicxml/parse.js';
import { parseMusicXml, type ParseMusicXmlOptions } from '../parser/musicxml/parse.js';

/**
 * Part O: the boundary between an optical music recognition (OMR) system
 * and this engine.
 *
 * The engine does not recognise anything. It accepts a recognition
 * RESULT, checks it, and hands the musical part to the parser that already
 * exists. There is deliberately no second score model here: a provider
 * that can write MusicXML writes MusicXML, and everything downstream of
 * the import is the same code an ordinary `.musicxml` file goes through.
 *
 * What this contract adds on top of the file format is the metadata a
 * recognition step knows and a file does not: which document and page the
 * notes came from, how sure the recogniser was, and what it complained
 * about. That metadata rides beside the score -- it never changes what is
 * drawn, because a low-confidence note is still a note.
 */

/** Bumped when a change would break an existing provider's payload. */
export const OMR_CONTRACT_VERSION = '1.0';

/** The major version this build accepts; a provider may send any 1.x. */
const ACCEPTED_MAJOR = 1;

export type OmrSeverity = 'info' | 'warning' | 'error';

/** Where a recognised document came from. Opaque to the engine. */
export interface OmrSourceRef {
  /** The recogniser, e.g. "audiveris". Free text; the engine hardcodes none. */
  readonly provider: string;
  /** The provider's own identifier for the document. Never parsed here. */
  readonly documentId: string;
  /** 1-based page, for multi-page handoff. */
  readonly page?: number;
  /** Any hash the provider computed for the page image, for provenance. */
  readonly imageHash?: string;
}

/**
 * What a confidence value is about. Addresses use the engine's own
 * coordinates -- part id, measure number, voice id and the event's index
 * within the voice -- so a review UI can find the drawn note without a
 * second identity system.
 */
export interface OmrConfidenceTarget {
  readonly level: 'note' | 'rest' | 'measure' | 'clef' | 'key' | 'time' | 'part';
  readonly partId?: string;
  readonly measureNumber?: number;
  readonly voiceId?: number;
  /** Index of the event within its voice, when `level` is note/rest. */
  readonly eventIndex?: number;
}

/** One recogniser confidence, 0 (no idea) to 1 (certain). */
export interface OmrConfidenceEntry {
  readonly target: OmrConfidenceTarget;
  readonly value: number;
  /** Free-form note from the recogniser, e.g. "staff skew". */
  readonly comment?: string;
}

/** A recogniser's own complaint, kept separate from the engine's. */
export interface OmrDiagnostic {
  readonly code: string;
  readonly severity: OmrSeverity;
  readonly message: string;
  readonly page?: number;
  readonly system?: number;
  readonly bbox?: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
}

/** The payload a provider hands over. */
export interface OmrResult {
  readonly contractVersion: string;
  readonly source: OmrSourceRef;
  /** The score, as MusicXML text. The engine's preferred -- and only -- score path. */
  readonly musicXml?: string;
  readonly confidence?: readonly OmrConfidenceEntry[];
  readonly diagnostics?: readonly OmrDiagnostic[];
  /** True when the recogniser stopped early and knows it. */
  readonly partial?: boolean;
  /** Anything else the provider sent; preserved and reported, never read. */
  readonly [extra: string]: unknown;
}

/** A provider adapter: turns one vendor's payload into the contract above. */
export interface OmrProviderAdapter<Raw> {
  /** The recogniser this adapter speaks for. */
  readonly name: string;
  /** Convert a vendor payload. May return an object this module then validates. */
  toOmrResult(raw: Raw): unknown;
}

export interface OmrValidation {
  /** The payload, when it is usable. Undefined means "nothing to import". */
  readonly result?: OmrResult;
  /** Contract-level complaints, in the engine's diagnostic shape. */
  readonly diagnostics: readonly Diagnostic[];
  /** Top-level fields this contract does not define, kept as sent. */
  readonly unknownFields: Readonly<Record<string, unknown>>;
}

const KNOWN_FIELDS: ReadonlySet<string> = new Set([
  'contractVersion',
  'source',
  'musicXml',
  'confidence',
  'diagnostics',
  'partial',
]);

function omrDiagnostic(
  severity: 'info' | 'warning' | 'error',
  code: string,
  message: string,
): Diagnostic {
  return { severity, code, message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Whether `version` is a version of the contract this build accepts. */
export function isSupportedOmrContractVersion(version: string): boolean {
  const major = Number.parseInt(version.split('.')[0] ?? '', 10);
  return !Number.isNaN(major) && major === ACCEPTED_MAJOR;
}

function validateSource(raw: unknown, diagnostics: Diagnostic[]): OmrSourceRef | undefined {
  if (!isRecord(raw)) {
    diagnostics.push(
      omrDiagnostic(
        'error',
        'OMR_MISSING_SOURCE',
        'An OMR result must name its source (provider and documentId).',
      ),
    );
    return undefined;
  }
  const provider = typeof raw.provider === 'string' ? raw.provider.trim() : '';
  const documentId = typeof raw.documentId === 'string' ? raw.documentId.trim() : '';
  if (provider === '' || documentId === '') {
    diagnostics.push(
      omrDiagnostic(
        'error',
        'OMR_MISSING_SOURCE',
        'An OMR result must name its source: "provider" and "documentId" are both required.',
      ),
    );
    return undefined;
  }
  const page =
    typeof raw.page === 'number' && Number.isInteger(raw.page) && raw.page > 0
      ? raw.page
      : undefined;
  const imageHash = typeof raw.imageHash === 'string' ? raw.imageHash : undefined;
  if (raw.page !== undefined && page === undefined) {
    diagnostics.push(
      omrDiagnostic(
        'warning',
        'OMR_INVALID_PAGE',
        `Ignored source.page=${JSON.stringify(raw.page)}; pages are 1-based integers.`,
      ),
    );
  }
  return {
    provider,
    documentId,
    ...(page !== undefined ? { page } : {}),
    ...(imageHash !== undefined ? { imageHash } : {}),
  };
}

const CONFIDENCE_LEVELS: ReadonlySet<string> = new Set([
  'note',
  'rest',
  'measure',
  'clef',
  'key',
  'time',
  'part',
]);

/**
 * Confidence is advisory: an entry the engine cannot place is dropped with
 * a warning, and an out-of-range number is clamped. Neither ever stops the
 * import, because neither changes the score.
 */
function validateConfidence(
  raw: unknown,
  diagnostics: Diagnostic[],
): readonly OmrConfidenceEntry[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) {
    diagnostics.push(
      omrDiagnostic(
        'warning',
        'OMR_INVALID_CONFIDENCE',
        'Ignored "confidence"; it must be an array of entries.',
      ),
    );
    return [];
  }
  const entries: OmrConfidenceEntry[] = [];
  for (const [index, entry] of raw.entries()) {
    if (!isRecord(entry) || !isRecord(entry.target)) {
      diagnostics.push(
        omrDiagnostic(
          'warning',
          'OMR_INVALID_CONFIDENCE',
          `Ignored confidence[${index}]; it has no target.`,
        ),
      );
      continue;
    }
    const level = typeof entry.target.level === 'string' ? entry.target.level : '';
    if (!CONFIDENCE_LEVELS.has(level)) {
      diagnostics.push(
        omrDiagnostic(
          'warning',
          'OMR_INVALID_CONFIDENCE',
          `Ignored confidence[${index}]; level "${level}" is not one of ${[...CONFIDENCE_LEVELS].join(', ')}.`,
        ),
      );
      continue;
    }
    const value = typeof entry.value === 'number' ? entry.value : Number.NaN;
    if (Number.isNaN(value)) {
      diagnostics.push(
        omrDiagnostic(
          'warning',
          'OMR_INVALID_CONFIDENCE',
          `Ignored confidence[${index}]; its value is not a number.`,
        ),
      );
      continue;
    }
    const clamped = Math.min(1, Math.max(0, value));
    if (clamped !== value) {
      diagnostics.push(
        omrDiagnostic(
          'warning',
          'OMR_INVALID_CONFIDENCE',
          `Clamped confidence[${index}] from ${value} to ${clamped}; values run 0 to 1.`,
        ),
      );
    }
    const target = entry.target;
    entries.push({
      target: {
        level: level as OmrConfidenceTarget['level'],
        ...(typeof target.partId === 'string' ? { partId: target.partId } : {}),
        ...(typeof target.measureNumber === 'number'
          ? { measureNumber: target.measureNumber }
          : {}),
        ...(typeof target.voiceId === 'number' ? { voiceId: target.voiceId } : {}),
        ...(typeof target.eventIndex === 'number' ? { eventIndex: target.eventIndex } : {}),
      },
      value: clamped,
      ...(typeof entry.comment === 'string' ? { comment: entry.comment } : {}),
    });
  }
  return entries;
}

function validateOmrDiagnostics(raw: unknown, diagnostics: Diagnostic[]): readonly OmrDiagnostic[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) {
    diagnostics.push(
      omrDiagnostic(
        'warning',
        'OMR_INVALID_DIAGNOSTICS',
        'Ignored "diagnostics"; it must be an array.',
      ),
    );
    return [];
  }
  const kept: OmrDiagnostic[] = [];
  for (const [index, entry] of raw.entries()) {
    if (!isRecord(entry) || typeof entry.code !== 'string' || typeof entry.message !== 'string') {
      diagnostics.push(
        omrDiagnostic(
          'warning',
          'OMR_INVALID_DIAGNOSTICS',
          `Ignored diagnostics[${index}]; it needs code and message.`,
        ),
      );
      continue;
    }
    const severity: OmrSeverity =
      entry.severity === 'error' || entry.severity === 'warning' ? entry.severity : 'info';
    kept.push({
      code: entry.code,
      severity,
      message: entry.message,
      ...(typeof entry.page === 'number' ? { page: entry.page } : {}),
      ...(typeof entry.system === 'number' ? { system: entry.system } : {}),
    });
  }
  return kept;
}

/**
 * Checks a payload from a provider -- or from `JSON.parse` of whatever the
 * provider wrote -- against the contract. Never throws: a payload that
 * cannot be used comes back as `result: undefined` plus the reason.
 */
export function validateOmrResult(input: unknown): OmrValidation {
  const diagnostics: Diagnostic[] = [];
  const unknownFields: Record<string, unknown> = {};

  if (!isRecord(input)) {
    diagnostics.push(
      omrDiagnostic('error', 'OMR_INVALID_PAYLOAD', 'An OMR result must be an object.'),
    );
    return { diagnostics, unknownFields };
  }

  for (const [key, value] of Object.entries(input)) {
    if (!KNOWN_FIELDS.has(key)) unknownFields[key] = value;
  }
  if (Object.keys(unknownFields).length > 0) {
    diagnostics.push(
      omrDiagnostic(
        'info',
        'OMR_UNKNOWN_FIELD',
        `Kept unknown field(s) ${Object.keys(unknownFields).join(', ')} as sent; this contract does not read them.`,
      ),
    );
  }

  const version = typeof input.contractVersion === 'string' ? input.contractVersion : '';
  let versionOk = true;
  if (version === '') {
    versionOk = false;
    diagnostics.push(
      omrDiagnostic(
        'error',
        'OMR_CONTRACT_UNSUPPORTED_VERSION',
        `An OMR result must state contractVersion; this engine speaks ${OMR_CONTRACT_VERSION}.`,
      ),
    );
  } else if (!isSupportedOmrContractVersion(version)) {
    versionOk = false;
    diagnostics.push(
      omrDiagnostic(
        'error',
        'OMR_CONTRACT_UNSUPPORTED_VERSION',
        `contractVersion "${version}" is not supported; this engine speaks ${OMR_CONTRACT_VERSION} (any 1.x).`,
      ),
    );
  }

  const source = validateSource(input.source, diagnostics);
  const confidence = validateConfidence(input.confidence, diagnostics);
  const omrDiagnostics = validateOmrDiagnostics(input.diagnostics, diagnostics);

  const musicXml = typeof input.musicXml === 'string' ? input.musicXml : undefined;
  const hasScore = musicXml !== undefined && musicXml.trim() !== '';
  if (!hasScore) {
    diagnostics.push(
      omrDiagnostic(
        'error',
        'OMR_MISSING_MUSICXML',
        'An OMR result must carry the recognised score as MusicXML text; this engine imports no other score model.',
      ),
    );
  }

  if (input.partial === true) {
    diagnostics.push(
      omrDiagnostic(
        'warning',
        'OMR_PARTIAL_RECOGNITION',
        'The recogniser reported a partial result; the score that follows is incomplete by its own account.',
      ),
    );
  }

  // An unsupported version means the rest of the payload may mean something
  // else, so nothing in it is trusted -- including the score.
  if (source === undefined || !hasScore || !versionOk) {
    return { diagnostics, unknownFields };
  }

  const result: OmrResult = {
    contractVersion: version,
    source,
    musicXml,
    confidence,
    diagnostics: omrDiagnostics,
    ...(input.partial === true ? { partial: true } : {}),
    ...unknownFields,
  };
  return { result, diagnostics, unknownFields };
}

export type OmrImportOptions = ParseMusicXmlOptions;

/**
 * A completed import: the score the engine will draw, the metadata that
 * came with it, and the complaints kept apart by who made them.
 */
export interface OmrImport {
  readonly parsed: ParseResult;
  readonly source: OmrSourceRef;
  readonly confidence: readonly OmrConfidenceEntry[];
  /** What the recogniser said about its own work. */
  readonly omrDiagnostics: readonly OmrDiagnostic[];
  /** What the CONTRACT said about the payload. */
  readonly contractDiagnostics: readonly Diagnostic[];
  /** What the MusicXML parser said about the score. */
  readonly engineDiagnostics: readonly Diagnostic[];
  readonly unknownFields: Readonly<Record<string, unknown>>;
  readonly partial: boolean;
}

/** Confidence for one element, or undefined when the recogniser gave none. */
export function confidenceFor(
  imported: OmrImport,
  target: OmrConfidenceTarget,
): OmrConfidenceEntry | undefined {
  return imported.confidence.find(
    (entry) =>
      entry.target.level === target.level &&
      entry.target.partId === target.partId &&
      entry.target.measureNumber === target.measureNumber &&
      entry.target.voiceId === target.voiceId &&
      entry.target.eventIndex === target.eventIndex,
  );
}

/**
 * Validates a payload and imports its score. Throws only for a payload
 * with no usable score at all -- a caller that wants a value instead can
 * use `tryImportOmrResult`.
 */
export function importOmrResult(input: unknown, options: OmrImportOptions = {}): OmrImport {
  const validation = validateOmrResult(input);
  if (validation.result === undefined) {
    const reason = validation.diagnostics
      .filter((d) => d.severity === 'error')
      .map((d) => d.message)
      .join(' ');
    throw new Error(`OMR result cannot be imported: ${reason}`);
  }
  const parsed = parseMusicXml(validation.result.musicXml ?? '', options);
  return {
    parsed,
    source: validation.result.source,
    confidence: validation.result.confidence ?? [],
    omrDiagnostics: validation.result.diagnostics ?? [],
    contractDiagnostics: validation.diagnostics,
    engineDiagnostics: parsed.diagnostics,
    unknownFields: validation.unknownFields,
    partial: validation.result.partial === true,
  };
}

/** Validates and imports in one step, with no exception on a bad payload. */
export function tryImportOmrResult(
  input: unknown,
  options: OmrImportOptions = {},
): { readonly imported?: OmrImport; readonly diagnostics: readonly Diagnostic[] } {
  const validation = validateOmrResult(input);
  if (validation.result === undefined) return { diagnostics: validation.diagnostics };
  return {
    imported: importOmrResult(validation.result, options),
    diagnostics: validation.diagnostics,
  };
}

/**
 * Runs a vendor adapter and imports what it produced. The engine names no
 * provider; a host registers an adapter for the recogniser it uses.
 */
export function importFromOmrAdapter<Raw>(
  adapter: OmrProviderAdapter<Raw>,
  raw: Raw,
  options: OmrImportOptions = {},
): OmrImport {
  return importOmrResult(adapter.toOmrResult(raw), options);
}
