import type { FormatLimits } from "./contracts.js";
import type { Diagnostic } from "../diagnostics.js";
import { unzipSync } from "fflate";

export interface ZipEntrySummary {
  readonly path: string;
  readonly compressedBytes: number;
  readonly expandedBytes: number;
  readonly compressionMethod: number;
}

export interface ZipInspectionResult {
  readonly ok: boolean;
  readonly entries: readonly ZipEntrySummary[];
  readonly diagnostics: readonly Diagnostic[];
}

export interface ZipExtractionResult {
  readonly ok: boolean;
  readonly entries: ReadonlyMap<string, Uint8Array>;
  readonly diagnostics: readonly Diagnostic[];
}

interface ZipLimits {
  readonly maxInputBytes: number;
  readonly maxExpandedBytes: number;
  readonly maxEntryBytes: number;
  readonly maxEntries: number;
  readonly maxCompressionRatio: number;
  readonly maxContainerDepth: number;
}

const DEFAULTS = {
  maxInputBytes: 16 * 1024 * 1024,
  maxExpandedBytes: 64 * 1024 * 1024,
  maxEntryBytes: 16 * 1024 * 1024,
  maxEntries: 256,
  maxCompressionRatio: 100,
  maxContainerDepth: 1,
} as const;

const HARD = {
  maxInputBytes: 32 * 1024 * 1024,
  maxExpandedBytes: 128 * 1024 * 1024,
  maxEntryBytes: 64 * 1024 * 1024,
  maxEntries: 4096,
  maxCompressionRatio: 1000,
  maxContainerDepth: 1,
} as const;

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

export function inspectZipContainer(input: Uint8Array, requested: FormatLimits = {}): ZipInspectionResult {
  const diagnostics: Diagnostic[] = [];
  const limits = resolveZipLimits(requested);
  if (limits === null) return failure("INVALID_FORMAT_LIMIT", "ZIP limits must be positive safe integers within the hard safety caps");
  if (input.byteLength > limits.maxInputBytes) return failure("ZIP_INPUT_LIMIT_EXCEEDED", `ZIP input exceeds ${limits.maxInputBytes} bytes`);
  if (input.byteLength < 22) return failure("MALFORMED_ZIP", "ZIP input is too short to contain an end-of-central-directory record");

  const view = new DataView(input.buffer, input.byteOffset, input.byteLength);
  const eocd = findEndOfCentralDirectory(view);
  if (eocd < 0) return failure("MALFORMED_ZIP", "ZIP end-of-central-directory record was not found");
  const disk = view.getUint16(eocd + 4, true);
  const centralDisk = view.getUint16(eocd + 6, true);
  const diskEntries = view.getUint16(eocd + 8, true);
  const entryCount = view.getUint16(eocd + 10, true);
  const centralSize = view.getUint32(eocd + 12, true);
  const centralOffset = view.getUint32(eocd + 16, true);
  const commentLength = view.getUint16(eocd + 20, true);
  if (disk !== 0 || centralDisk !== 0 || diskEntries !== entryCount) return failure("UNSUPPORTED_MULTIDISK_ZIP", "Multi-disk ZIP archives are not supported");
  if (entryCount === 0xffff || centralSize === 0xffffffff || centralOffset === 0xffffffff) return failure("UNSUPPORTED_ZIP64", "ZIP64 archives are not supported by the bounded intake adapter");
  if (entryCount > limits.maxEntries) return failure("ZIP_ENTRY_COUNT_LIMIT_EXCEEDED", `ZIP archive contains more than ${limits.maxEntries} entries`);
  if (eocd + 22 + commentLength !== input.byteLength) return failure("MALFORMED_ZIP", "ZIP end record has an inconsistent comment length or trailing data");
  if (centralOffset + centralSize > eocd || centralOffset + centralSize > input.byteLength) return failure("MALFORMED_ZIP", "ZIP central directory lies outside the archive bounds");

  let cursor = centralOffset;
  let totalExpanded = 0;
  const entries: ZipEntrySummary[] = [];
  const names = new Set<string>();
  const localRanges: { readonly start: number; readonly end: number; readonly path: string }[] = [];
  for (let index = 0; index < entryCount; index += 1) {
    if (cursor + 46 > centralOffset + centralSize || view.getUint32(cursor, true) !== CENTRAL_SIGNATURE) return failure("MALFORMED_ZIP", `ZIP central-directory entry ${index + 1} is malformed`);
    const madeBy = view.getUint16(cursor + 4, true);
    const flags = view.getUint16(cursor + 8, true);
    const method = view.getUint16(cursor + 10, true);
    const compressedBytes = view.getUint32(cursor + 20, true);
    const expandedBytes = view.getUint32(cursor + 24, true);
    const nameLength = view.getUint16(cursor + 28, true);
    const extraLength = view.getUint16(cursor + 30, true);
    const entryCommentLength = view.getUint16(cursor + 32, true);
    const startDisk = view.getUint16(cursor + 34, true);
    const externalAttributes = view.getUint32(cursor + 38, true);
    const localOffset = view.getUint32(cursor + 42, true);
    const recordEnd = cursor + 46 + nameLength + extraLength + entryCommentLength;
    if (recordEnd > centralOffset + centralSize) return failure("MALFORMED_ZIP", `ZIP central-directory entry ${index + 1} exceeds the declared directory bounds`);
    if (startDisk !== 0 || compressedBytes === 0xffffffff || expandedBytes === 0xffffffff || localOffset === 0xffffffff) return failure("UNSUPPORTED_ZIP64", "ZIP64 member metadata is not supported");
    if ((flags & 0x0001) !== 0) return failure("ZIP_ENCRYPTED_ENTRY_UNSUPPORTED", "Encrypted ZIP entries are not supported");
    if ((flags & 0x0040) !== 0) return failure("ZIP_STRONG_ENCRYPTION_UNSUPPORTED", "Strongly encrypted ZIP entries are not supported");
    if (method !== 0 && method !== 8) return failure("ZIP_COMPRESSION_UNSUPPORTED", `ZIP compression method ${method} is not supported`);
    if (expandedBytes > limits.maxEntryBytes) return failure("ZIP_ENTRY_SIZE_LIMIT_EXCEEDED", `ZIP entry ${index + 1} exceeds ${limits.maxEntryBytes} expanded bytes`);
    totalExpanded += expandedBytes;
    if (!Number.isSafeInteger(totalExpanded) || totalExpanded > limits.maxExpandedBytes) return failure("ZIP_EXPANDED_SIZE_LIMIT_EXCEEDED", `ZIP archive exceeds ${limits.maxExpandedBytes} expanded bytes`);
    if (expandedBytes > 0 && (compressedBytes === 0 || expandedBytes / compressedBytes > limits.maxCompressionRatio)) return failure("ZIP_COMPRESSION_RATIO_LIMIT_EXCEEDED", `ZIP entry ${index + 1} exceeds the configured compression-ratio limit`);

    const nameBytes = input.subarray(cursor + 46, cursor + 46 + nameLength);
    const decodedName = decodeEntryName(nameBytes, (flags & 0x0800) !== 0);
    if (decodedName === null) return failure("ZIP_ENTRY_NAME_ENCODING_UNSUPPORTED", `ZIP entry ${index + 1} has an invalid or unsupported name encoding`);
    const normalized = validateEntryPath(decodedName);
    if (normalized === null) return failure("ZIP_UNSAFE_ENTRY_PATH", `ZIP entry path is unsafe: ${decodedName}`);
    const collisionKey = normalized.toLowerCase();
    if (names.has(collisionKey)) return failure("ZIP_DUPLICATE_ENTRY_PATH", `ZIP archive contains duplicate or colliding normalized path ${normalized}`);
    names.add(collisionKey);

    const platform = madeBy >>> 8;
    const unixMode = externalAttributes >>> 16;
    if (platform === 3 && (unixMode & 0xf000) === 0xa000) return failure("ZIP_SYMLINK_ENTRY_UNSUPPORTED", `ZIP symbolic-link entry is not supported: ${normalized}`);
    if (localOffset + 30 > centralOffset || view.getUint32(localOffset, true) !== LOCAL_SIGNATURE) return failure("MALFORMED_ZIP", `ZIP local header for ${normalized} is missing or invalid`);
    const localFlags = view.getUint16(localOffset + 6, true);
    const localMethod = view.getUint16(localOffset + 8, true);
    const localNameLength = view.getUint16(localOffset + 26, true);
    const localExtraLength = view.getUint16(localOffset + 28, true);
    if (localMethod !== method || (localFlags & 0x0809) !== (flags & 0x0809)) return failure("MALFORMED_ZIP", `ZIP local and central metadata disagree for ${normalized}`);
    const localNameEnd = localOffset + 30 + localNameLength;
    const dataStart = localNameEnd + localExtraLength;
    const dataEnd = dataStart + compressedBytes;
    if (localNameEnd > centralOffset || dataStart > centralOffset || dataEnd > centralOffset || dataEnd > input.byteLength) return failure("MALFORMED_ZIP", `ZIP payload bounds are invalid for ${normalized}`);
    const localName = decodeEntryName(input.subarray(localOffset + 30, localNameEnd), (localFlags & 0x0800) !== 0);
    if (localName !== decodedName) return failure("MALFORMED_ZIP", `ZIP local and central names disagree for ${normalized}`);
    if (method === 0 && compressedBytes !== expandedBytes) return failure("MALFORMED_ZIP", `Stored ZIP entry has inconsistent sizes: ${normalized}`);

    entries.push({ path: normalized, compressedBytes, expandedBytes, compressionMethod: method });
    localRanges.push({ start: localOffset, end: dataEnd, path: normalized });
    cursor = recordEnd;
  }
  if (cursor !== centralOffset + centralSize) return failure("MALFORMED_ZIP", "ZIP central-directory size does not match its entries");
  localRanges.sort((left, right) => left.start - right.start);
  for (let index = 1; index < localRanges.length; index += 1) {
    const previous = localRanges[index - 1];
    const current = localRanges[index];
    if (previous !== undefined && current !== undefined && current.start < previous.end) return failure("MALFORMED_ZIP", `ZIP payloads overlap: ${previous.path} and ${current.path}`);
  }
  return { ok: true, entries, diagnostics };

  function failure(code: string, message: string): ZipInspectionResult {
    diagnostics.push({ severity: "error", code, message });
    return { ok: false, entries: [], diagnostics };
  }
}

/** Extract an already-inspected ZIP while rechecking every decoded size. */
export function extractZipContainer(input: Uint8Array, requested: FormatLimits = {}): ZipExtractionResult {
  const inspection = inspectZipContainer(input, requested);
  if (!inspection.ok) return { ok: false, entries: new Map(), diagnostics: inspection.diagnostics };
  try {
    const decoded = unzipSync(input);
    const entries = new Map<string, Uint8Array>();
    for (const summary of inspection.entries) {
      const bytes = decoded[summary.path];
      if (bytes === undefined) return extractionFailure("ZIP_MEMBER_MISSING", `ZIP member ${summary.path} was not decoded`);
      if (bytes.byteLength !== summary.expandedBytes) return extractionFailure("ZIP_MEMBER_SIZE_MISMATCH", `ZIP member ${summary.path} expanded to an unexpected size`);
      entries.set(summary.path, bytes);
    }
    return { ok: true, entries, diagnostics: [] };
  } catch (error) {
    return extractionFailure("ZIP_DECOMPRESSION_FAILED", error instanceof Error ? error.message : "ZIP member decompression failed");
  }

  function extractionFailure(code: string, message: string): ZipExtractionResult {
    return { ok: false, entries: new Map(), diagnostics: [{ severity: "error", code, message }] };
  }
}

function resolveZipLimits(requested: FormatLimits): ZipLimits | null {
  const values = {
    maxInputBytes: requested.maxInputBytes ?? DEFAULTS.maxInputBytes,
    maxExpandedBytes: requested.maxExpandedBytes ?? DEFAULTS.maxExpandedBytes,
    maxEntryBytes: requested.maxEntryBytes ?? DEFAULTS.maxEntryBytes,
    maxEntries: requested.maxEntries ?? DEFAULTS.maxEntries,
    maxCompressionRatio: requested.maxCompressionRatio ?? DEFAULTS.maxCompressionRatio,
    maxContainerDepth: requested.maxContainerDepth ?? DEFAULTS.maxContainerDepth,
  };
  for (const key of ["maxInputBytes", "maxExpandedBytes", "maxEntryBytes", "maxEntries", "maxContainerDepth"] as const) {
    const value = values[key];
    if (!Number.isSafeInteger(value) || value <= 0 || value > HARD[key]) return null;
  }
  if (!Number.isFinite(values.maxCompressionRatio) || values.maxCompressionRatio <= 0 || values.maxCompressionRatio > HARD.maxCompressionRatio) return null;
  return values;
}

function findEndOfCentralDirectory(view: DataView): number {
  const minimum = Math.max(0, view.byteLength - 22 - 0xffff);
  for (let offset = view.byteLength - 22; offset >= minimum; offset -= 1) {
    if (view.getUint32(offset, true) === EOCD_SIGNATURE && offset + 22 + view.getUint16(offset + 20, true) === view.byteLength) return offset;
  }
  return -1;
}

function decodeEntryName(bytes: Uint8Array, utf8: boolean): string | null {
  if (!utf8 && bytes.some((byte) => byte > 0x7f)) return null;
  try {
    return new TextDecoder(utf8 ? "utf-8" : "ascii", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

function validateEntryPath(path: string): string | null {
  if (path.length === 0 || path.includes("\\") || path.includes("\u0000") || path.startsWith("/") || /^[A-Za-z]:/.test(path)) return null;
  const segments = path.normalize("NFC").split("/");
  if (segments[segments.length - 1] === "") segments.pop();
  if (segments.length === 0 || segments.some((segment) => segment.length === 0 || segment === "." || segment === "..")) return null;
  return segments.join("/");
}
