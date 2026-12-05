import type { ContainerId, DetectionEvidence, FormatDetectionResult, FormatId, FormatLimits, MusicInput } from "./contracts.js";
import { inspectZipContainer } from "./zip.js";
import { listFormatCapabilities } from "./registry.js";
import type { Diagnostic } from "../diagnostics.js";

const MAX_SNIFF_BYTES = 16 * 1024 * 1024;
const MAX_TEXT_PREFIX = 64 * 1024;

export interface DetectMusicFormatOptions extends FormatLimits {
  readonly fileName?: string;
  readonly declaredMediaType?: string;
}

export function detectMusicFormat(input: MusicInput, options: DetectMusicFormatOptions = {}): FormatDetectionResult {
  const diagnostics: Diagnostic[] = [];
  const evidence: DetectionEvidence[] = [];
  const bytes = inputBytes(input, options.maxInputBytes ?? MAX_SNIFF_BYTES);
  if (bytes === null) return result(null, "unknown", [], evidence, [{ severity: "error", code: "FORMAT_INPUT_LIMIT_EXCEEDED", message: "Input exceeds the format-detection byte limit" }]);
  if (bytes.byteLength === 0) return result(null, "unknown", [], evidence, [{ severity: "error", code: "EMPTY_FORMAT_INPUT", message: "Cannot identify an empty input" }]);

  const extensionId = formatIdForExtension(options.fileName);
  if (extensionId !== null) evidence.push({ kind: "extension", value: extensionOf(options.fileName), strength: "weak" });
  const mediaId = formatIdForMediaType(options.declaredMediaType);
  if (mediaId !== null) evidence.push({ kind: "declared-media-type", value: options.declaredMediaType ?? "", strength: "weak" });

  let formatId: FormatId | null = null;
  let containerId: ContainerId = "plain-text";
  let candidates: FormatId[] = [];
  if (startsWith(bytes, [0x4d, 0x54, 0x68, 0x64])) {
    formatId = "midi";
    containerId = "midi-smf";
    candidates = [formatId];
    evidence.push({ kind: "signature", value: "MThd", strength: "strong" });
  } else if (isZipSignature(bytes)) {
    containerId = "zip";
    evidence.push({ kind: "signature", value: "PK ZIP local/end record", strength: "strong" });
    const inspection = inspectZipContainer(bytes, options);
    if (!inspection.ok) return result(null, "zip", [], evidence, inspection.diagnostics);
    const lowerNames = inspection.entries.map(({ path }) => path.toLowerCase());
    const mscxEntries = lowerNames.filter((path) => path.endsWith(".mscx"));
    if (mscxEntries.length === 1) candidates.push("musescore-package");
    if (lowerNames.includes("meta-inf/container.xml")) candidates.push("musicxml-container");
    if (candidates.length === 1) {
      formatId = candidates[0] ?? null;
      evidence.push({ kind: "structure", value: `ZIP member names identify the ${formatId} package family`, strength: "strong" });
    } else if (candidates.length > 0) {
      diagnostics.push({ severity: "warning", code: "FORMAT_DETECTION_AMBIGUOUS", message: "ZIP package has structural indicators for multiple music formats" });
    } else {
      diagnostics.push({ severity: "warning", code: "FORMAT_DETECTION_AMBIGUOUS", message: "ZIP signature is valid but its members do not identify a supported score package" });
    }
  } else {
    containerId = "plain-text";
    const text = decodeTextPrefix(bytes);
    if (text === null) {
      return result(null, containerId, [], evidence, [{ severity: "error", code: "UNSUPPORTED_TEXT_ENCODING", message: "Text format detection supports UTF-8 input only; the byte sequence is not valid UTF-8" }]);
    }
    const root = findXmlRoot(text);
    if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(text)) {
      diagnostics.push({ severity: "error", code: "XML_DTD_FORBIDDEN", message: "XML DTD and entity declarations are disabled for untrusted score input" });
      return result(null, containerId, [], evidence, diagnostics);
    }
    if (root === "score-partwise") {
      formatId = "musicxml";
      candidates = [formatId];
      evidence.push({ kind: "structure", value: "XML score-partwise root", strength: "strong" });
    } else if (root === "museScore") {
      formatId = "musescore-xml";
      candidates = [formatId];
      evidence.push({ kind: "structure", value: "XML museScore root", strength: "strong" });
    } else if (root === "mei") {
      formatId = "mei";
      candidates = [formatId];
      evidence.push({ kind: "structure", value: "XML mei root", strength: "strong" });
    } else if (looksLikeAbc(text)) {
      formatId = "abc";
      candidates = [formatId];
      evidence.push({ kind: "structure", value: "ABC reference fields and key header", strength: "strong" });
    } else if (looksLikeLilypond(text)) {
      formatId = "lilypond";
      candidates = [formatId];
      evidence.push({ kind: "structure", value: "LilyPond source directive", strength: "strong" });
    }
  }

  if (formatId !== null) {
    if (extensionId !== null && extensionId !== formatId && !isContainerAlias(formatId, extensionId)) {
      diagnostics.push({ severity: "warning", code: "FORMAT_HINT_MISMATCH", message: `File extension ${extensionOf(options.fileName)} suggests ${extensionId}, but content identifies ${formatId}` });
    }
    if (mediaId !== null && mediaId !== formatId && !isContainerAlias(formatId, mediaId)) {
      diagnostics.push({ severity: "warning", code: "FORMAT_MEDIA_TYPE_MISMATCH", message: `Declared media type suggests ${mediaId}, but content identifies ${formatId}` });
    }
  } else if (candidates.length === 0 && !diagnostics.some(({ code }) => code === "FORMAT_DETECTION_AMBIGUOUS")) {
    if (extensionId !== null || mediaId !== null) diagnostics.push({ severity: "warning", code: "FORMAT_HINT_UNVERIFIED", message: "A filename extension or media type was supplied, but input content does not verify a known format" });
    else diagnostics.push({ severity: "warning", code: "UNSUPPORTED_FILE_FORMAT", message: "Input content does not match a recognized music format signature" });
  }
  return result(formatId, containerId, candidates, evidence, diagnostics);
}

function inputBytes(input: MusicInput, maxBytes: number): Uint8Array | null {
  if (!Number.isSafeInteger(maxBytes) || maxBytes <= 0 || maxBytes > MAX_SNIFF_BYTES) return null;
  if (input instanceof Uint8Array) return input.byteLength <= maxBytes ? input : null;
  if (input.length > maxBytes) return null;
  const bytes = new TextEncoder().encode(input);
  return bytes.byteLength <= maxBytes ? bytes : null;
}

function decodeTextPrefix(bytes: Uint8Array): string | null {
  const prefix = bytes.subarray(0, Math.min(bytes.byteLength, MAX_TEXT_PREFIX));
  let start = 0;
  if (prefix.length >= 3 && prefix[0] === 0xef && prefix[1] === 0xbb && prefix[2] === 0xbf) start = 3;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(prefix.subarray(start), { stream: true });
  } catch {
    return null;
  }
}

function findXmlRoot(source: string): string | null {
  const withoutProlog = source.replace(/^\uFEFF?\s*(?:<\?xml[\s\S]*?\?>\s*)?(?:<!--[\s\S]*?-->\s*)*/, "");
  if (/^<!DOCTYPE\b/i.test(withoutProlog)) {
    const doctypeRoot = /^<!DOCTYPE\s+([A-Za-z_][\w.:-]*)\b/i.exec(withoutProlog)?.[1];
    if (doctypeRoot !== undefined) return doctypeRoot.split(":").pop() ?? doctypeRoot;
  }
  const match = /^<([A-Za-z_][\w.:-]*)\b/.exec(withoutProlog);
  if (match?.[1] === undefined) return null;
  const qualifiedNameParts = match[1].split(":");
  const name = qualifiedNameParts[qualifiedNameParts.length - 1] ?? match[1];
  return name;
}

function looksLikeAbc(source: string): boolean {
  const lines = source.replace(/^\uFEFF/, "").split(/\r?\n/).slice(0, 40).map((line) => line.trim());
  const reference = lines.findIndex((line) => /^X:\s*\d+\s*$/.test(line));
  const key = lines.findIndex((line) => /^K:\s*[^\s%]+/.test(line));
  return reference >= 0 && key > reference && lines.slice(key + 1).some((line) => /[A-Ga-gzZ|]/.test(line));
}

function looksLikeLilypond(source: string): boolean {
  return /(?:^|\n)\s*\\version\s+"[^"]+"/.test(source) || /(?:^|\n)\s*\\score\s*\{/.test(source);
}

function formatIdForExtension(fileName: string | undefined): FormatId | null {
  const extension = extensionOf(fileName);
  if (extension.length === 0) return null;
  for (const format of listFormatCapabilities()) if (format.extensions.includes(extension)) return format.formatId;
  return null;
}

function formatIdForMediaType(mediaType: string | undefined): FormatId | null {
  if (mediaType === undefined) return null;
  const base = mediaType.split(";", 1)[0]?.trim().toLowerCase();
  if (base === undefined) return null;
  for (const format of listFormatCapabilities()) if (format.mediaTypes.some((candidate) => candidate.toLowerCase() === base)) return format.formatId;
  return null;
}

function extensionOf(fileName: string | undefined): string {
  if (fileName === undefined) return "";
  const pathParts = fileName.split(/[\\/]/);
  const name = pathParts[pathParts.length - 1] ?? fileName;
  const index = name.lastIndexOf(".");
  return index < 0 ? "" : name.slice(index).toLowerCase();
}

function isZipSignature(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && ((bytes[2] === 0x03 && bytes[3] === 0x04) || (bytes[2] === 0x05 && bytes[3] === 0x06) || (bytes[2] === 0x07 && bytes[3] === 0x08));
}

function startsWith(bytes: Uint8Array, signature: readonly number[]): boolean {
  return signature.every((byte, index) => bytes[index] === byte);
}

function isContainerAlias(actual: FormatId, hinted: FormatId): boolean {
  return (actual === "musescore-package" && hinted === "musescore-xml") || (actual === "musicxml-container" && hinted === "musicxml");
}

function result(formatId: FormatId | null, containerId: FormatDetectionResult["containerId"], candidates: readonly FormatId[], evidence: readonly DetectionEvidence[], diagnostics: readonly Diagnostic[]): FormatDetectionResult {
  return { formatId, containerId, candidates, evidence, diagnostics };
}
