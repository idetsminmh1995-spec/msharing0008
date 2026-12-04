import { applyCommand } from "./commands.js";
/** Apply a sequence as one atomic edit: any failed command rolls back the whole sequence. */
export function applyTransaction(document, commands) {
    if (!Array.isArray(commands)) {
        return {
            document,
            applied: false,
            diagnostics: [{ severity: "error", code: "TRANSACTION_INVALID_COMMANDS", message: "Transaction commands must be an array" }],
        };
    }
    if (commands.length === 0) {
        return {
            document,
            applied: false,
            diagnostics: [{ severity: "error", code: "TRANSACTION_EMPTY", message: "A transaction must contain at least one command" }],
        };
    }
    let candidate = document;
    const diagnostics = [];
    for (let index = 0; index < commands.length; index += 1) {
        let result;
        try {
            result = applyCommand(candidate, commands[index]);
        }
        catch {
            return {
                document,
                applied: false,
                diagnostics: [
                    { severity: "error", code: "TRANSACTION_ABORTED", message: `Transaction aborted at command ${index + 1}` },
                    { severity: "error", code: "TRANSACTION_COMMAND_FAILED", message: `Command ${index + 1} could not be evaluated` },
                ],
            };
        }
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
