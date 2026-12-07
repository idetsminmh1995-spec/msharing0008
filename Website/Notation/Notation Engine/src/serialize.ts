import type { Diagnostic, ScoreDocument } from "./model.js";
import { validateScore } from "./validate.js";

export class ScoreSerializationError extends Error {
  readonly diagnostics: readonly Diagnostic[];
  constructor(diagnostics: readonly Diagnostic[]) {
    super("Score cannot be serialized because it has validation errors");
    this.name = "ScoreSerializationError";
    this.diagnostics = diagnostics;
  }
}

function stable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stable);
  if (typeof value === "object" && value !== null) {
    const record = value as Record<string, unknown>;
    return Object.fromEntries(Object.keys(record).sort().map((key) => [key, stable(record[key])]));
  }
  return value;
}

export function serializeScore(score: ScoreDocument): string {
  const errors = validateScore(score).filter((diagnostic) => diagnostic.severity === "error");
  if (errors.length > 0) throw new ScoreSerializationError(errors);
  return JSON.stringify(stable(score));
}

export interface DeserializeResult {
  readonly score?: ScoreDocument;
  readonly diagnostics: readonly Diagnostic[];
}

export function deserializeScore(text: string): DeserializeResult {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { diagnostics: [{ code: "INVALID_JSON", severity: "error", message: "Score text is not valid JSON" }] };
  }
  if (typeof value !== "object" || value === null) {
    return { diagnostics: [{ code: "INVALID_SCORE", severity: "error", message: "Score must be an object" }] };
  }
  const score = value as ScoreDocument;
  const diagnostics = validateScore(score);
  if (diagnostics.some((diagnostic) => diagnostic.severity === "error")) return { diagnostics };
  return { score, diagnostics };
}
