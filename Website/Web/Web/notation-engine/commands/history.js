import { applyCommand } from "./commands.js";
import { applyTransaction } from "./transaction.js";
export function createHistory(document) {
    return { past: [], present: document, future: [] };
}
export function applyHistoryCommand(history, command) {
    const result = applyCommand(history.present, command);
    if (!result.applied)
        return { history, applied: false, diagnostics: result.diagnostics };
    return {
        history: { past: [...history.past, history.present], present: result.document, future: [] },
        applied: true,
        diagnostics: result.diagnostics,
    };
}
/** Apply a compound edit as a single undoable history step. */
export function applyHistoryTransaction(history, commands) {
    const result = applyTransaction(history.present, commands);
    if (!result.applied)
        return { history, applied: false, diagnostics: result.diagnostics };
    return {
        history: { past: [...history.past, history.present], present: result.document, future: [] },
        applied: true,
        diagnostics: result.diagnostics,
    };
}
export function undo(history) {
    const previous = history.past[history.past.length - 1];
    if (previous === undefined)
        return history;
    return {
        past: history.past.slice(0, -1),
        present: previous,
        future: [history.present, ...history.future],
    };
}
export function redo(history) {
    const next = history.future[0];
    if (next === undefined)
        return history;
    return {
        past: [...history.past, history.present],
        present: next,
        future: history.future.slice(1),
    };
}
