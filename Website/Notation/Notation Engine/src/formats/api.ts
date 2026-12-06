import { summarizeDiagnostics, type Diagnostic } from "../diagnostics.js";
import type { ScoreDocument } from "../document/model.js";
import { exportMusicXml } from "../export/musicxml.js";
import { exportMidi } from "../export/midi.js";
import { parseMusicXml } from "../import/musicxml.js";
import { parseMuseScore } from "../import/musescore.js";
import { parseMidi } from "../import/midi.js";
import { parseMei } from "../import/mei.js";
import { parseAbc } from "../import/abc.js";
import { detectMusicFormat } from "./detect.js";
import { extractZipContainer } from "./zip.js";
import { emptyLossReport, lossReport, type FormatId, type ImportRequest, type MusicExportResult, type MusicImportResult } from "./contracts.js";
import { getFormatCapability } from "./registry.js";

export function importMusic(input: ImportRequest["input"], options: Omit<ImportRequest, "input"> = {}): MusicImportResult {
  const detected = detectMusicFormat(input, {
    ...(options.fileName === undefined ? {} : { fileName: options.fileName }),
    ...(options.declaredMediaType === undefined ? {} : { declaredMediaType: options.declaredMediaType }),
    ...(options.limits?.maxInputBytes === undefined ? {} : { maxInputBytes: options.limits.maxInputBytes }),
    ...(options.limits?.maxExpandedBytes === undefined ? {} : { maxExpandedBytes: options.limits.maxExpandedBytes }),
    ...(options.limits?.maxEntryBytes === undefined ? {} : { maxEntryBytes: options.limits.maxEntryBytes }),
    ...(options.limits?.maxEntries === undefined ? {} : { maxEntries: options.limits.maxEntries }),
    ...(options.limits?.maxCompressionRatio === undefined ? {} : { maxCompressionRatio: options.limits.maxCompressionRatio }),
    ...(options.limits?.maxContainerDepth === undefined ? {} : { maxContainerDepth: options.limits.maxContainerDepth }),
  });
  const formatId = options.formatId ?? detected.formatId ?? (detected.candidates.length === 1 ? detected.candidates[0] ?? null : null);
  const diagnostics = [...detected.diagnostics];
  if (formatId === null) return failedImport(null, detected.containerId, diagnostics);
  const capability = getFormatCapability(formatId);
  if (detected.formatId !== null && detected.formatId !== formatId) {
    diagnostics.push({ severity: "error", code: "FORMAT_SELECTION_MISMATCH", message: `Requested format ${formatId} conflicts with content identified as ${detected.formatId}` });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  const explicitMuseScorePackageValidation = formatId === "musescore-package" && detected.containerId === "zip";
  if (detected.formatId === null && !detected.candidates.includes(formatId) && !explicitMuseScorePackageValidation) {
    diagnostics.push({ severity: "error", code: "FORMAT_SELECTION_UNVERIFIED", message: `Requested format ${formatId} is not supported by the input's detected content` });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  if (!capability.import || capability.adapterVersion === null) {
    diagnostics.push({ severity: "error", code: "FORMAT_ADAPTER_NOT_IMPLEMENTED", message: `Import adapter for ${formatId} is not implemented; registry status is ${capability.status}` });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  if (formatId !== "musicxml" && formatId !== "musicxml-container" && formatId !== "musescore-xml" && formatId !== "musescore-package" && formatId !== "midi" && formatId !== "mei" && formatId !== "abc") {
    diagnostics.push({ severity: "error", code: "FORMAT_ADAPTER_NOT_IMPLEMENTED", message: `No import adapter is available for ${formatId}` });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  if (formatId === "midi") {
    const bytes = input instanceof Uint8Array ? input : new TextEncoder().encode(input);
    const parsed = parseMidi(bytes, options.limits?.maxEvents ?? 100_000);
    const allDiagnostics = [...diagnostics, ...parsed.diagnostics];
    return { formatId, containerId: detected.containerId, adapterVersion: capability.adapterVersion, fidelityClass: capability.fidelityClass, document: parsed.document, diagnostics: allDiagnostics, diagnosticSummary: summarizeDiagnostics(allDiagnostics), lossReport: lossReport(parsed.diagnostics.filter(({ severity }) => severity === "warning").map((item) => ({ code: item.code, field: item.code.replace(/^UNSUPPORTED_/, "").toLowerCase(), action: "unsupported" as const, message: item.message }))) };
  }
  const source = formatId === "musicxml-container"
    ? extractMusicXmlFromContainer(input, options.limits, diagnostics)
    : formatId === "musescore-package"
      ? extractMuseScoreFromPackage(input, options.limits, diagnostics)
      : textSource(input);
  if (source === null) {
    if (formatId !== "musicxml-container" && formatId !== "musescore-package") diagnostics.push({ severity: "error", code: "UNSUPPORTED_TEXT_ENCODING", message: "MusicXML byte input must be valid UTF-8" });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(source)) {
    if (!diagnostics.some(({ code }) => code === "XML_DTD_FORBIDDEN")) diagnostics.push({ severity: "error", code: "XML_DTD_FORBIDDEN", message: "XML DTD and entity declarations are disabled for untrusted score input" });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  const textLimit = options.limits?.maxTextBytes ?? 5 * 1024 * 1024;
  const textBytes = new TextEncoder().encode(source).byteLength;
  if (!Number.isSafeInteger(textLimit) || textLimit <= 0 || textLimit > 16 * 1024 * 1024) {
    diagnostics.push({ severity: "error", code: "INVALID_FORMAT_LIMIT", message: "maxTextBytes must be a positive safe integer no greater than 16777216" });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  if (textBytes > textLimit) {
    diagnostics.push({ severity: "error", code: "FORMAT_TEXT_LIMIT_EXCEEDED", message: `Text input exceeds ${textLimit} UTF-8 bytes` });
    return failedImport(formatId, detected.containerId, diagnostics);
  }
  if (formatId === "mei" || formatId === "abc") {
    const parsed = formatId === "mei"
      ? parseMei(source, {
          ...(options.limits?.maxInputBytes === undefined ? {} : { maxInputBytes: options.limits.maxInputBytes }),
          ...(options.limits?.maxNestingDepth === undefined ? {} : { maxXmlDepth: options.limits.maxNestingDepth }),
        })
      : parseAbc(source, {
          ...(options.limits?.maxInputBytes === undefined ? {} : { maxInputBytes: options.limits.maxInputBytes }),
        });
    const allDiagnostics = [...diagnostics, ...parsed.diagnostics];
    return {
      formatId,
      containerId: detected.containerId,
      adapterVersion: capability.adapterVersion,
      fidelityClass: capability.fidelityClass,
      document: parsed.document,
      diagnostics: allDiagnostics,
      diagnosticSummary: summarizeDiagnostics(allDiagnostics),
      lossReport: lossReport(parsed.diagnostics.filter(({ severity }) => severity === "warning").map((item) => ({ code: item.code, field: item.code.replace(/^UNSUPPORTED_/, "").toLowerCase(), action: "unsupported" as const, message: item.message }))),
    };
  }
  if (formatId === "musescore-xml" || formatId === "musescore-package") {
    const parsed = parseMuseScore(source, {
      ...(options.limits?.maxInputBytes === undefined ? {} : { maxInputBytes: options.limits.maxInputBytes }),
      ...(options.limits?.maxNestingDepth === undefined ? {} : { maxXmlDepth: options.limits.maxNestingDepth }),
    });
    const allDiagnostics = [...diagnostics, ...parsed.diagnostics];
    return { formatId, containerId: detected.containerId, adapterVersion: capability.adapterVersion, fidelityClass: capability.fidelityClass, document: parsed.document, diagnostics: allDiagnostics, diagnosticSummary: summarizeDiagnostics(allDiagnostics), lossReport: lossReport(parsed.diagnostics.filter(({ severity }) => severity === "warning").map((item) => ({ code: item.code, field: item.code.replace(/^UNSUPPORTED_/, "").toLowerCase(), action: "unsupported" as const, message: item.message }))) };
  }
  const parsed = parseMusicXml(source, {
    ...(options.limits?.maxInputBytes === undefined ? {} : { maxInputBytes: options.limits.maxInputBytes }),
    ...(options.limits?.maxNestingDepth === undefined ? {} : { maxXmlDepth: options.limits.maxNestingDepth }),
  });
  const allDiagnostics = [...diagnostics, ...parsed.diagnostics];
  const report = lossReport(parsed.diagnostics.filter((item) => item.severity === "warning").map((item) => ({
    code: item.code,
    field: item.code.replace(/^UNSUPPORTED_/, "").toLowerCase(),
    action: item.code.includes("UNSUPPORTED") ? "unsupported" as const : "omitted" as const,
    message: item.message,
  })));
  return {
    formatId,
    containerId: detected.containerId,
    adapterVersion: capability.adapterVersion,
    fidelityClass: capability.fidelityClass,
    document: parsed.document,
    diagnostics: allDiagnostics,
    diagnosticSummary: summarizeDiagnostics(allDiagnostics),
    lossReport: report,
  };
}

function extractMusicXmlFromContainer(input: ImportRequest["input"], limits: ImportRequest["limits"], diagnostics: Diagnostic[]): string | null {
  const bytes = input instanceof Uint8Array ? input : new TextEncoder().encode(input);
  const extracted = extractZipContainer(bytes, limits);
  diagnostics.push(...extracted.diagnostics);
  if (!extracted.ok) return null;
  const containerPaths = [...extracted.entries.keys()].filter((path) => path.toLowerCase() === "meta-inf/container.xml");
  if (containerPaths.length !== 1) {
    diagnostics.push({ severity: "error", code: "MXL_CONTAINER_XML_MISSING", message: "MXL package must contain exactly one META-INF/container.xml member" });
    return null;
  }
  const containerBytes = extracted.entries.get(containerPaths[0] ?? "");
  const containerSource = containerBytes === undefined ? null : textSource(containerBytes);
  if (containerSource === null) {
    diagnostics.push({ severity: "error", code: "MXL_CONTAINER_ENCODING_INVALID", message: "MXL container.xml must be valid UTF-8" });
    return null;
  }
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(containerSource)) {
    diagnostics.push({ severity: "error", code: "XML_DTD_FORBIDDEN", message: "XML DTD and entity declarations are disabled for untrusted score input" });
    return null;
  }
  const rootfileMatches = [...containerSource.matchAll(/<rootfile\b([^>]*)>/gi)];
  const candidates = rootfileMatches.map((match) => {
    const attributes = match[1] ?? "";
    const path = attributeValue(attributes, "full-path");
    const mediaType = attributeValue(attributes, "media-type");
    return { path, mediaType };
  }).filter(({ path, mediaType }) => path !== undefined && (mediaType === undefined || mediaType === "application/vnd.recordare.musicxml+xml" || /\.(?:xml|musicxml)$/i.test(path)));
  if (candidates.length !== 1) {
    diagnostics.push({ severity: "error", code: candidates.length === 0 ? "MXL_ROOTFILE_MISSING" : "MXL_ROOTFILE_AMBIGUOUS", message: candidates.length === 0 ? "MXL container.xml does not identify a MusicXML rootfile" : "MXL container.xml identifies multiple eligible MusicXML rootfiles" });
    return null;
  }
  const rootPath = candidates[0]?.path;
  if (rootPath === undefined) return null;
  const scoreBytes = extracted.entries.get(rootPath);
  if (scoreBytes === undefined) {
    diagnostics.push({ severity: "error", code: "MXL_ROOTFILE_NOT_FOUND", message: `MXL rootfile ${rootPath} is not present in the package` });
    return null;
  }
  const scoreSource = textSource(scoreBytes);
  if (scoreSource === null) diagnostics.push({ severity: "error", code: "UNSUPPORTED_TEXT_ENCODING", message: "MXL rootfile must be valid UTF-8 MusicXML" });
  return scoreSource;
}

function extractMuseScoreFromPackage(input: ImportRequest["input"], limits: ImportRequest["limits"], diagnostics: Diagnostic[]): string | null {
  const bytes = input instanceof Uint8Array ? input : new TextEncoder().encode(input);
  const extracted = extractZipContainer(bytes, limits);
  diagnostics.push(...extracted.diagnostics);
  if (!extracted.ok) return null;
  const scorePaths = [...extracted.entries.keys()].filter((path) => path.toLowerCase().endsWith(".mscx"));
  if (scorePaths.length === 0) {
    diagnostics.push({ severity: "error", code: "MSCZ_SCORE_MISSING", message: "MuseScore package must contain exactly one .mscx score member" });
    return null;
  }
  if (scorePaths.length !== 1) {
    diagnostics.push({ severity: "error", code: "MSCZ_SCORE_AMBIGUOUS", message: "MuseScore package contains multiple .mscx score members" });
    return null;
  }
  const scoreBytes = extracted.entries.get(scorePaths[0] ?? "");
  const source = scoreBytes === undefined ? null : textSource(scoreBytes);
  if (source === null) diagnostics.push({ severity: "error", code: "MSCZ_SCORE_ENCODING_INVALID", message: "MuseScore .mscx score member must be valid UTF-8" });
  return source;
}

function attributeValue(attributes: string, name: string): string | undefined {
  const match = new RegExp(`\\b${name}\\s*=\\s*(["'])(.*?)\\1`, "i").exec(attributes);
  return match?.[2];
}

export function exportMusic(document: ScoreDocument, formatId: FormatId, _options: Readonly<Record<string, never>> = {}): MusicExportResult {
  const capability = getFormatCapability(formatId);
  if (!capability.export || capability.adapterVersion === null) {
    const diagnostic: Diagnostic = { severity: "error", code: "FORMAT_EXPORT_NOT_IMPLEMENTED", message: `Export adapter for ${formatId} is not implemented; registry status is ${capability.status}` };
    return { formatId, containerId: "unknown", adapterVersion: capability.adapterVersion ?? "0", fidelityClass: capability.fidelityClass, data: null, diagnostics: [diagnostic], diagnosticSummary: summarizeDiagnostics([diagnostic]), lossReport: emptyLossReport() };
  }
  if (formatId === "midi") {
    const exported = exportMidi(document);
    const report = lossReport(exported.diagnostics.map((item) => ({ code: item.code, field: item.code.replace(/^MIDI_EXPORT_/, "").toLowerCase(), action: "omitted" as const, message: item.message })));
    return { formatId, containerId: "midi-smf", adapterVersion: capability.adapterVersion, fidelityClass: capability.fidelityClass, data: exported.data, diagnostics: exported.diagnostics, diagnosticSummary: summarizeDiagnostics(exported.diagnostics), lossReport: report };
  }
  if (formatId !== "musicxml") {
    const diagnostic: Diagnostic = { severity: "error", code: "FORMAT_EXPORT_NOT_IMPLEMENTED", message: `No export adapter is available for ${formatId}` };
    return { formatId, containerId: "unknown", adapterVersion: capability.adapterVersion, fidelityClass: capability.fidelityClass, data: null, diagnostics: [diagnostic], diagnosticSummary: summarizeDiagnostics([diagnostic]), lossReport: emptyLossReport() };
  }
  const exported = exportMusicXml(document);
  const report = lossReport(exported.diagnostics.map((item) => ({
    code: item.code,
    field: item.code.replace(/^EXPORT_/, "").toLowerCase(),
    action: item.code.includes("NOT_PRESERVED") || item.code.includes("NOT_REPRESENTED") ? "omitted" as const : "transformed" as const,
    message: item.message,
  })));
  return { formatId, containerId: "plain-text", adapterVersion: capability.adapterVersion, fidelityClass: capability.fidelityClass, data: exported.source, diagnostics: exported.diagnostics, diagnosticSummary: summarizeDiagnostics(exported.diagnostics), lossReport: report };
}

function textSource(input: ImportRequest["input"]): string | null {
  if (typeof input === "string") return input;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(input);
  } catch {
    return null;
  }
}

function failedImport(formatId: FormatId | null, containerId: MusicImportResult["containerId"], diagnostics: readonly Diagnostic[]): MusicImportResult {
  return { formatId, containerId, adapterVersion: null, fidelityClass: null, document: null, diagnostics, diagnosticSummary: summarizeDiagnostics(diagnostics), lossReport: emptyLossReport() };
}
