import type { Diagnostic, ScoreDocument } from "./model.js";
import { validateScore } from "./validate.js";

export class ScoreSerializationError extends Error {
  readonly diagnostics: readonly Diagnostic[];

  constructor(diagnostics: readonly Diagnostic[]) {
    super("Score has validation errors and cannot be serialized");
    this.name = "ScoreSerializationError";
    this.diagnostics = diagnostics;
  }
}

export interface DeserializeResult {
  readonly score?: ScoreDocument;
  readonly diagnostics: readonly Diagnostic[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (isRecord(value)) {
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(value).sort()) result[key] = canonicalize(value[key]);
    return result;
  }
  return value;
}

/** Serialize a valid score to deterministic, versioned JSON. */
export function serializeScore(score: ScoreDocument): string {
  const diagnostics = validateScore(score);
  const errors = diagnostics.filter((diagnostic) => diagnostic.severity === "error");
  if (errors.length > 0) throw new ScoreSerializationError(diagnostics);
  return `${JSON.stringify(canonicalize(score), null, 2)}\n`;
}

/** Parse versioned JSON and validate the resulting score. */
export function deserializeScore(text: string): DeserializeResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { diagnostics: [{ code: "INVALID_JSON", severity: "error", message: "Score JSON could not be parsed" }] };
  }
  if (!isRecord(parsed)) {
    return { diagnostics: [{ code: "INVALID_DOCUMENT", severity: "error", message: "Score JSON must contain an object" }] };
  }
  if (parsed.schemaVersion !== 1) {
    return { diagnostics: [{ code: "UNSUPPORTED_SCHEMA_VERSION", severity: "error", message: "Only schema version 1 is supported" }] };
  }
  try {
    const score = parsed as unknown as ScoreDocument;
    const diagnostics = validateScore(score);
    return { score, diagnostics };
  } catch {
    return { diagnostics: [{ code: "INVALID_DOCUMENT", severity: "error", message: "Score JSON has an invalid shape" }] };
  }
}
