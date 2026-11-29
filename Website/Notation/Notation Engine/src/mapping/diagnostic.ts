/**
 * The mapping layer's own diagnostic type.
 *
 * Its own shape, like the parser, timing, alignment and drum modules' --
 * a module that recovers from a bad input states the finding in its own
 * terms, and the renderer is the one place they meet. The severity
 * vocabulary is shared, from `src/diagnostics.ts`.
 */
import type { DiagnosticSeverity } from '../diagnostics.js';

export type MappingDiagnosticSeverity = DiagnosticSeverity;

export interface MappingDiagnostic {
  readonly severity: MappingDiagnosticSeverity;
  readonly code: string;
  readonly message: string;
}

export function mappingDiagnostic(
  severity: MappingDiagnosticSeverity,
  code: string,
  message: string,
): MappingDiagnostic {
  return { severity, code, message };
}
