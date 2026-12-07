import type { Diagnostic } from "../model.js";
import { diagnostic, loss, READER_VERSION, resolveOptions, type LossReport, type ReadOptions, type ReadResult } from "./types.js";
import { parseXml, child, children, type XmlNode } from "./xml.js";
import { readZip } from "./zip.js";
import { detectMusicFormat } from "./detect.js";
import { parseMusicXmlRoot } from "./musicxml.js";
import { readMidiFile } from "../midi/read.js";
import { readMuseScoreArchive, readMuseScoreText } from "./musescore.js";
import { readAbc } from "./abc.js";
import { readMei } from "./mei.js";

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

function unknownResult(container: ReadResult["container"], diagnostics: readonly Diagnostic[], losses: readonly LossReport[] = []): ReadResult {
  return { format: "unknown", container, readerVersion: READER_VERSION, fidelity: "lossy", diagnostics, losses };
}

function musicXmlResult(container: "xml" | "zip", diagnostics: readonly Diagnostic[], losses: readonly LossReport[], score: ReadResult["score"]): ReadResult {
  return {
    format: "musicxml",
    container,
    readerVersion: READER_VERSION,
    fidelity: "semantic",
    ...(score === undefined ? {} : { score }),
    diagnostics,
    losses,
  };
}


function parseXmlText(text: string, options: ReadOptions | undefined): { readonly root?: XmlNode; readonly diagnostics: readonly Diagnostic[] } {
  const limits = resolveOptions(options);
  return parseXml(text, { maxDepth: limits.maxXmlDepth, maxNodes: limits.maxXmlNodes, maxTextBytes: limits.maxXmlTextBytes });
}

export function readMusicXml(text: string, options?: ReadOptions): ReadResult {
  const parsed = parseXmlText(text, options);
  if (parsed.root === undefined) return unknownResult("xml", parsed.diagnostics);
  const result = parseMusicXmlRoot(parsed.root, options);
  return musicXmlResult("xml", [...parsed.diagnostics, ...result.diagnostics], result.losses, result.score);
}

export function readMxl(bytes: Uint8Array, options?: ReadOptions): ReadResult {
  const limits = resolveOptions(options);
  if (bytes.length > limits.maxInputBytes) return unknownResult("zip", [diagnostic("INPUT_TOO_LARGE", `Input is larger than ${limits.maxInputBytes} bytes`)]);
  const zip = readZip(bytes, { maxEntries: limits.maxZipEntries, maxUncompressedBytes: limits.maxZipUncompressedBytes });
  const errors = zip.diagnostics.filter((entry) => entry.severity === "error");
  if (errors.length > 0) return unknownResult("zip", zip.diagnostics, zip.losses);
  const containerEntry = zip.entries.get("META-INF/container.xml");
  let rootEntryName: string | undefined;
  const diagnostics: Diagnostic[] = [];
  if (containerEntry !== undefined) {
    const containerText = decode(containerEntry.data);
    if (containerText === undefined) return unknownResult("zip", [diagnostic("INVALID_ENCODING", "META-INF/container.xml is not valid UTF-8")], zip.losses);
    const containerParsed = parseXmlText(containerText, options);
    if (containerParsed.root === undefined) return unknownResult("zip", [...zip.diagnostics, ...containerParsed.diagnostics], zip.losses);
    const rootfiles = children(child(containerParsed.root, "rootfiles"), "rootfile").map((rootfile) => rootfile.attributes["full-path"]).filter((value): value is string => typeof value === "string" && value.length > 0);
    if (rootfiles.length === 0) return unknownResult("zip", [...zip.diagnostics, diagnostic("MISSING_ROOTFILE", "META-INF/container.xml has no rootfile")], zip.losses);
    if (rootfiles.length > 1) return unknownResult("zip", [...zip.diagnostics, diagnostic("FORMAT_DETECTION_AMBIGUOUS", "META-INF/container.xml has multiple rootfiles")], zip.losses);
    rootEntryName = rootfiles[0];
  } else {
    const candidates = [...zip.entries.keys()].filter((name) => !name.startsWith("META-INF/") && /\.(xml|musicxml)$/i.test(name));
    if (candidates.length === 0) return unknownResult("zip", [...zip.diagnostics, diagnostic("MISSING_CONTAINER", "META-INF/container.xml is missing and no MusicXML entry was found")], zip.losses);
    if (candidates.length > 1) return unknownResult("zip", [...zip.diagnostics, diagnostic("FORMAT_DETECTION_AMBIGUOUS", "The ZIP has multiple possible MusicXML roots and no container.xml")], zip.losses);
    rootEntryName = candidates[0];
    diagnostics.push(diagnostic("MISSING_CONTAINER", "META-INF/container.xml is missing; the single MusicXML entry was used", undefined, "warning"));
  }
  if (rootEntryName === undefined) return unknownResult("zip", [...zip.diagnostics, ...diagnostics, diagnostic("MISSING_ROOTFILE", "No MusicXML root entry was found")], zip.losses);
  const rootEntry = zip.entries.get(rootEntryName);
  if (rootEntry === undefined) return unknownResult("zip", [...zip.diagnostics, ...diagnostics, diagnostic("MISSING_ROOTFILE", `Root entry ${rootEntryName} is not in the archive`)], zip.losses);
  const rootText = decode(rootEntry.data);
  if (rootText === undefined) return unknownResult("zip", [...zip.diagnostics, ...diagnostics, diagnostic("INVALID_ENCODING", `Root entry ${rootEntryName} is not valid UTF-8`)], zip.losses);
  const parsed = parseXmlText(rootText, options);
  if (parsed.root === undefined) return unknownResult("zip", [...zip.diagnostics, ...diagnostics, ...parsed.diagnostics], zip.losses);
  const result = parseMusicXmlRoot(parsed.root, options);
  return musicXmlResult("zip", [...zip.diagnostics, ...diagnostics, ...parsed.diagnostics, ...result.diagnostics], [...zip.losses, ...result.losses], result.score);
}

export function readMusicFile(input: Uint8Array | string, options?: ReadOptions): ReadResult {
  const bytes = toBytes(input);
  const limits = resolveOptions(options);
  if (bytes.length > limits.maxInputBytes) return unknownResult("unknown", [diagnostic("INPUT_TOO_LARGE", `Input is larger than ${limits.maxInputBytes} bytes`)]);
  const detection = detectMusicFormat(bytes, options);
  if (detection.format === "unknown") return unknownResult(detection.container, detection.diagnostics);
  if (detection.format === "midi") return readMidiFile(bytes, options);
  if (detection.format === "musescore") {
    if (detection.container === "zip") return readMuseScoreArchive(bytes, options);
    const text = decode(bytes);
    if (text === undefined) return unknownResult("xml", [diagnostic("INVALID_ENCODING", "Input is not valid UTF-8")]);
    return readMuseScoreText(text, options);
  }
  if (detection.format === "abc") {
    const text = decode(bytes);
    if (text === undefined) return unknownResult("text", [diagnostic("INVALID_ENCODING", "Input is not valid UTF-8")]);
    return readAbc(text, options);
  }
  if (detection.format === "mei") {
    const text = decode(bytes);
    if (text === undefined) return unknownResult("xml", [diagnostic("INVALID_ENCODING", "Input is not valid UTF-8")]);
    return readMei(text, options);
  }
  if (detection.container === "xml") {
    const text = decode(bytes);
    if (text === undefined) return unknownResult("xml", [diagnostic("INVALID_ENCODING", "Input is not valid UTF-8")]);
    return readMusicXml(text, options);
  }
  return readMxl(bytes, options);
}

export { detectMusicFormat } from "./detect.js";
export { readMidiFile, isMidiFileBytes } from "../midi/read.js";
export { readMuseScoreText, readMuseScoreArchive } from "./musescore.js";
export { readAbc } from "./abc.js";
export { readMei } from "./mei.js";
export type { DetectionResult } from "./detect.js";
export type { ReadResult, ReadOptions, LossReport, ReadFormat, ReadContainer, Fidelity } from "./types.js";
export { READER_VERSION, DEFAULT_LIMITS } from "./types.js";
