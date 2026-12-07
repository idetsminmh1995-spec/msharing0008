import type { Diagnostic } from "../model.js";
import { diagnostic, resolveOptions, type ReadOptions } from "./types.js";
import { readZip } from "./zip.js";

export interface DetectionResult {
  readonly format: "musicxml" | "midi" | "unknown";
  readonly container: "xml" | "zip" | "binary" | "unknown";
  readonly diagnostics: readonly Diagnostic[];
}

function isZip(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && (bytes[2] === 0x03 || bytes[2] === 0x05 || bytes[2] === 0x07);
}

function toBytes(input: Uint8Array | string): Uint8Array {
  return typeof input === "string" ? new TextEncoder().encode(input) : input;
}

function decode(bytes: Uint8Array): string | undefined {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

function firstElementName(text: string): string | undefined {
  let position = 0;
  if (text.charCodeAt(0) === 0xfeff) position = 1;
  for (;;) {
    while (position < text.length && /\s/.test(text[position]!)) position += 1;
    if (text.startsWith("<!--", position)) {
      const end = text.indexOf("-->", position + 4);
      if (end < 0) return undefined;
      position = end + 3;
      continue;
    }
    if (text.startsWith("<?", position)) {
      const end = text.indexOf("?>", position + 2);
      if (end < 0) return undefined;
      position = end + 2;
      continue;
    }
    if (text.startsWith("<!", position)) return undefined;
    if (text[position] !== "<") return undefined;
    position += 1;
    const start = position;
    while (position < text.length && /[A-Za-z0-9_.:-]/.test(text[position]!)) position += 1;
    if (position === start) return undefined;
    const name = text.slice(start, position);
    const colon = name.lastIndexOf(":");
    return colon >= 0 ? name.slice(colon + 1) : name;
  }
}

function zipCandidates(entries: ReadonlyMap<string, unknown>): string[] {
  return [...entries.keys()].filter((name) => !name.startsWith("META-INF/") && /\.(xml|musicxml)$/i.test(name));
}

export function detectMusicFormat(input: Uint8Array | string, options?: ReadOptions): DetectionResult {
  const bytes = toBytes(input);
  const limits = resolveOptions(options);
  if (bytes.length > limits.maxInputBytes) {
    return { format: "unknown", container: "unknown", diagnostics: [diagnostic("INPUT_TOO_LARGE", `Input is larger than ${limits.maxInputBytes} bytes`)] };
  }
  if (bytes.length === 0) return { format: "unknown", container: "unknown", diagnostics: [diagnostic("EMPTY_INPUT", "Input is empty")] };
  if (bytes.length >= 4 && bytes[0] === 0x4d && bytes[1] === 0x54 && bytes[2] === 0x68 && bytes[3] === 0x64) return { format: "midi", container: "binary", diagnostics: [] };
  if (isZip(bytes)) {
    const zip = readZip(bytes, { maxEntries: limits.maxZipEntries, maxUncompressedBytes: limits.maxZipUncompressedBytes });
    const errors = zip.diagnostics.filter((entry) => entry.severity === "error");
    if (errors.length > 0) return { format: "unknown", container: "zip", diagnostics: zip.diagnostics };
    if (zip.entries.has("META-INF/container.xml")) return { format: "musicxml", container: "zip", diagnostics: [] };
    const candidates = zipCandidates(zip.entries);
    if (candidates.length === 1) return { format: "musicxml", container: "zip", diagnostics: [] };
    if (candidates.length > 1) return { format: "unknown", container: "zip", diagnostics: [diagnostic("FORMAT_DETECTION_AMBIGUOUS", "The ZIP contains multiple possible MusicXML roots")] };
    return { format: "unknown", container: "zip", diagnostics: [diagnostic("UNSUPPORTED_FORMAT", "The ZIP contains no MusicXML root")] };
  }
  const text = decode(bytes);
  if (text === undefined) return { format: "unknown", container: "unknown", diagnostics: [diagnostic("INVALID_ENCODING", "Input is not valid UTF-8")] };
  const root = firstElementName(text);
  if (root === undefined) {
    if (text.trimStart().startsWith("<")) return { format: "unknown", container: "xml", diagnostics: [diagnostic("MALFORMED_XML", "XML root element could not be read")] };
    return { format: "unknown", container: "unknown", diagnostics: [diagnostic("UNSUPPORTED_FORMAT", "Input is not MusicXML or a MusicXML archive")] };
  }
  if (root === "score-partwise" || root === "score-timewise") return { format: "musicxml", container: "xml", diagnostics: [] };
  return { format: "unknown", container: "xml", diagnostics: [diagnostic("UNSUPPORTED_FORMAT", `XML root ${root} is not MusicXML`)] };
}
