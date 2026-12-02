import type { Diagnostic } from "../diagnostics.js";
import type { ScoreDocument } from "../document/model.js";
import { applyCommand, type ScoreCommand } from "./commands.js";

export interface TransactionResult {
  readonly document: ScoreDocument;
  readonly applied: boolean;
  readonly diagnostics: readonly Diagnostic[];
}

/** Apply a sequence as one atomic edit: any failed command rolls back the whole sequence. */
export function applyTransaction(document: ScoreDocument, commands: readonly ScoreCommand[]): TransactionResult {
  if (commands.length === 0) {
    return {
      document,
      applied: false,
      diagnostics: [{ severity: "error", code: "TRANSACTION_EMPTY", message: "A transaction must contain at least one command" }],
    };
  }

  let candidate = document;
  const diagnostics: Diagnostic[] = [];
  for (let index = 0; index < commands.length; index += 1) {
    const result = applyCommand(candidate, commands[index]!);
    diagnostics.push(...result.diagnostics);
    if (!result.applied) {
      return {
        document,
        applied: false,
        diagnostics: [
          { severity: "error", code: "TRANSACTION_ABORTED", message: `Transaction aborted at command ${index + 1}` },
          ...diagnostics,
        ],
      };
    }
    candidate = result.document;
  }
  return { document: candidate, applied: true, diagnostics };
}
