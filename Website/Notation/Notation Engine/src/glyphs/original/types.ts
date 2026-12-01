/**
 * Part W.2: the shape of a glyph definition.
 *
 * Split out of `geometry.ts` when the artwork grew into several files:
 * every family file needs this type, and importing it from `geometry.ts`
 * would make the module that lists the glyphs depend on the module that
 * draws them. `geometry.ts` re-exports these names, so the public surface
 * did not move.
 */
export type GlyphCategory =
  | 'clef'
  | 'notehead'
  | 'rest'
  | 'accidental'
  | 'flag'
  | 'articulation'
  | 'dynamic'
  | 'ornament'
  | 'barline'
  | 'timeSignature'
  | 'pedal'
  | 'textSymbol'
  | 'span';

export type GlyphStatus = 'implemented' | 'planned' | 'unsupported';
export type GlyphRenderContext =
  'staff' | 'note' | 'voice' | 'measure' | 'system' | 'stem' | 'text' | 'mixed-ink' | 'span';

export interface GlyphStroke {
  readonly path: string;
  readonly width: number;
}

export interface OriginalGlyphDefinition {
  /** Stable internal identity. Never a codepoint, never a font name. */
  readonly id: string;
  readonly category: GlyphCategory;
  readonly status: GlyphStatus;
  /** Interoperability reference only: which SMuFL name this glyph answers to. */
  readonly smuflName?: string;
  /**
   * Further SMuFL names this same artwork answers to. A staccato above and
   * a staccato below are one dot and a placement, not two drawings, and the
   * font spells them as two names -- so the lookup has to accept both.
   */
  readonly smuflAliases?: readonly string[];
  readonly description: string;
  /** Source module that owns this definition's geometry. */
  readonly geometryReference?: string;
  /** The single metrics path used by the Original provider. */
  readonly metricsReference?: 'measureOriginalGlyph';
  /** Renderer contexts in which this identity may be resolved. */
  readonly supportedContexts?: readonly GlyphRenderContext[];
  /** Stable link to the W.0 provenance record for this identity. */
  readonly provenanceReference?: string;
  /** Horizontal advance in staff spaces. */
  readonly advanceWidth: number;
  /** Optional optical center; otherwise the measured ink center is used. */
  readonly opticalCenter?: readonly [number, number];
  /** Optional geometry-specific correction applied to the measured ink center. */
  readonly opticalCorrection?: readonly [number, number];
  readonly anchors?: Readonly<Record<string, readonly [number, number]>>;
  readonly fills?: readonly string[];
  readonly strokes?: readonly GlyphStroke[];
  readonly fillRule?: 'nonzero' | 'evenodd';
}
export type OriginalGlyphRegistryEntry = OriginalGlyphDefinition & {
  readonly geometryReference: string;
  readonly metricsReference: 'measureOriginalGlyph';
  readonly supportedContexts: readonly GlyphRenderContext[];
  readonly provenanceReference: string;
};
