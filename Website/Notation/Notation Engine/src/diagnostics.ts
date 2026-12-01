export interface Diagnostic {
  readonly severity: "warning" | "error";
  readonly code: string;
  readonly message: string;
  readonly line?: number;
  readonly column?: number;
}
