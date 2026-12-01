/**
 * Public boundary for the M Sharing Notation Engine.
 *
 * Phase 0 intentionally defines ownership and data flow only. Concrete score
 * model, parser, layout, and SVG implementations arrive in later phases.
 */

export const NOTATION_ENGINE_VERSION = "0.1.0" as const;

export interface ParseRequest {
  readonly source: string;
  readonly format: "musicxml";
}

export interface Diagnostic {
  readonly severity: "warning" | "error";
  readonly code: string;
  readonly message: string;
  readonly line?: number;
  readonly column?: number;
}

export interface ParseResult<TScore = unknown> {
  readonly score: TScore | null;
  readonly diagnostics: readonly Diagnostic[];
}

export interface LayoutResult<TLayout = unknown> {
  readonly layout: TLayout;
  readonly diagnostics: readonly Diagnostic[];
}

export interface RenderResult {
  readonly svg: string;
  readonly diagnostics: readonly Diagnostic[];
}

/**
 * The only public orchestration boundary. Internal parser/model/layout/render
 * modules remain replaceable behind this interface.
 */
export interface NotationEngine<TScore = unknown, TLayout = unknown> {
  parse(request: ParseRequest): ParseResult<TScore>;
  layout(score: TScore): LayoutResult<TLayout>;
  render(layout: TLayout): RenderResult;
}
