import type { DiagnosticSeverity } from '../../diagnostics.js';

export type AlignmentDiagnosticSeverity = DiagnosticSeverity;

/**
 * §13.2's own rule ("unmatched -> record a diagnostic and keep both;
 * never silently drop") is the same "recover with a diagnostic, never
 * lose data" discipline every other module in this codebase already
 * follows. Its own shape, like the parser/timing/drums modules'; the
 * severity vocabulary is shared, from `src/diagnostics.ts`.
 */
export interface AlignmentDiagnostic {
  readonly severity: AlignmentDiagnosticSeverity;
  readonly code: string;
  readonly message: string;
}

export function alignmentDiagnostic(
  severity: AlignmentDiagnosticSeverity,
  code: string,
  message: string,
): AlignmentDiagnostic {
  return { severity, code, message };
}
