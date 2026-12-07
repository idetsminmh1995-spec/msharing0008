declare module "opentype.js" {
  export interface Path {
    toPathData(precision?: number): string;
  }

  export interface BoundingBox {
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  }

  export interface Glyph {
    readonly name: string;
    readonly advanceWidth: number;
    readonly path: Path;
    getBoundingBox(): BoundingBox;
  }

  export interface Font {
    readonly unitsPerEm: number;
    readonly numGlyphs: number;
    charToGlyph(char: string): Glyph;
  }

  export function parse(buffer: ArrayBuffer): Font;

  const opentype: { parse: typeof parse };
  export default opentype;
}
