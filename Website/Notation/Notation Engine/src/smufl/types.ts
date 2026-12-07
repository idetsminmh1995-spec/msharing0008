export interface GlyphNameEntry {
  readonly codepoint: string;
  readonly alternateCodepoint?: string;
  readonly description: string;
}

export interface GlyphBBox {
  readonly bBoxNE: readonly [number, number];
  readonly bBoxSW: readonly [number, number];
}

export type GlyphAnchors = Readonly<Record<string, readonly [number, number]>>;

export interface BravuraMetadata {
  readonly fontName: string;
  readonly fontVersion: number;
  readonly engravingDefaults: Readonly<Record<string, number | readonly string[]>>;
  readonly glyphnames: Readonly<Record<string, GlyphNameEntry>>;
  readonly glyphBBoxes: Readonly<Record<string, GlyphBBox>>;
  readonly glyphsWithAnchors: Readonly<Record<string, GlyphAnchors>>;
  readonly glyphAdvanceWidths: Readonly<Record<string, number>>;
}

export interface Glyph {
  readonly name: string;
  readonly codepoint: string;
  readonly description: string;
  /** SVG path data in font units, y-up. */
  readonly path: string;
  /** SMuFL bounding box in staff spaces. */
  readonly bBox: GlyphBBox;
  readonly anchors: GlyphAnchors;
  readonly advanceWidth: number;
  readonly unitsPerEm: number;
}
