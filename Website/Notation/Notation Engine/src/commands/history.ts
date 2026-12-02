import type { Diagnostic } from "../diagnostics.js";
import type { ScoreDocument } from "../document/model.js";
import { applyCommand, type CommandResult, type ScoreCommand } from "./commands.js";
import { applyTransaction } from "./transaction.js";

export interface CommandHistory {
  readonly past: readonly ScoreDocument[];
  readonly present: ScoreDocument;
  readonly future: readonly ScoreDocument[];
}

export interface HistoryResult {
  readonly history: CommandHistory;
  readonly applied: boolean;
  readonly diagnostics: readonly Diagnostic[];
}

export function createHistory(document: ScoreDocument): CommandHistory {
  return { past: [], present: document, future: [] };
}

export function applyHistoryCommand(history: CommandHistory, command: ScoreCommand): HistoryResult {
  const result: CommandResult = applyCommand(history.present, command);
  if (!result.applied) return { history, applied: false, diagnostics: result.diagnostics };
  return {
    history: { past: [...history.past, history.present], present: result.document, future: [] },
    applied: true,
    diagnostics: result.diagnostics,
  };
}

/** Apply a compound edit as a single undoable history step. */
export function applyHistoryTransaction(history: CommandHistory, commands: readonly ScoreCommand[]): HistoryResult {
  const result = applyTransaction(history.present, commands);
  if (!result.applied) return { history, applied: false, diagnostics: result.diagnostics };
  return {
    history: { past: [...history.past, history.present], present: result.document, future: [] },
    applied: true,
    diagnostics: result.diagnostics,
  };
}

export function undo(history: CommandHistory): CommandHistory {
  const previous = history.past[history.past.length - 1];
  if (previous === undefined) return history;
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redo(history: CommandHistory): CommandHistory {
  const next = history.future[0];
  if (next === undefined) return history;
  return {
    past: [...history.past, history.present],
    present: next,
    future: history.future.slice(1),
  };
}
