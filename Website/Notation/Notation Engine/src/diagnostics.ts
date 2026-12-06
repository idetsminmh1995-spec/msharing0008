export interface Diagnostic {
  readonly severity: "warning" | "error";
  readonly code: string;
  readonly message: string;
  readonly line?: number;
  readonly column?: number;
}

export type DiagnosticCategory = "unsupported" | "invalid" | "limit" | "geometry" | "other";

export interface DiagnosticSummary {
  readonly total: number;
  readonly errors: number;
  readonly warnings: number;
  readonly sourceLocated: number;
  readonly truncated: boolean;
  readonly byCode: Readonly<Record<string, number>>;
  readonly byCategory: Readonly<Record<DiagnosticCategory, number>>;
}

export function diagnosticCategory(code: string): DiagnosticCategory {
  if (code.startsWith("UNSUPPORTED_") || code.startsWith("EXPORT_UNSUPPORTED_")) return "unsupported";
  if (code.includes("LIMIT") || code.includes("TRUNCATED")) return "limit";
  if (code.startsWith("GEOMETRY_")) return "geometry";
  if (code.startsWith("MIDI_")) return "invalid";
  if (code.startsWith("INVALID_") || code.startsWith("MALFORMED_") || code.startsWith("MISSING_") || code.startsWith("EMPTY_") || code.startsWith("DUPLICATE_")) return "invalid";
  return "other";
}

export function summarizeDiagnostics(diagnostics: readonly Diagnostic[]): DiagnosticSummary {
  const byCode: Record<string, number> = {};
  const byCategory: Record<DiagnosticCategory, number> = { unsupported: 0, invalid: 0, limit: 0, geometry: 0, other: 0 };
  let errors = 0;
  let warnings = 0;
  let sourceLocated = 0;
  for (const diagnostic of diagnostics) {
    if (diagnostic.severity === "error") errors += 1;
    else warnings += 1;
    if (diagnostic.line !== undefined || diagnostic.column !== undefined) sourceLocated += 1;
    byCode[diagnostic.code] = (byCode[diagnostic.code] ?? 0) + 1;
    const category = diagnosticCategory(diagnostic.code);
    byCategory[category] += 1;
  }
  return {
    total: diagnostics.length,
    errors,
    warnings,
    sourceLocated,
    truncated: diagnostics.some(({ code }) => code.endsWith("_TRUNCATED") || code === "MUSICXML_DIAGNOSTICS_TRUNCATED"),
    byCode,
    byCategory,
  };
}
