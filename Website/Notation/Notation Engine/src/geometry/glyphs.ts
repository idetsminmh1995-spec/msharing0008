import type { Diagnostic } from "../model.js";
import {
  BRAVURA_ENGRAVING_DEFAULTS,
  BRAVURA_FONT_UNITS_PER_EM,
  BRAVURA_GLYPHS,
  BRAVURA_GLYPH_NAMES,
  BRAVURA_STAFF_SPACE_UNITS,
  BRAVURA_VERSION,
  type BravuraBoundingBox,
  type BravuraGlyphData,
} from "./bravura-data.js";

export {
  BRAVURA_ENGRAVING_DEFAULTS,
  BRAVURA_FONT_UNITS_PER_EM,
  BRAVURA_GLYPHS,
  BRAVURA_GLYPH_NAMES,
  BRAVURA_STAFF_SPACE_UNITS,
  BRAVURA_VERSION,
  type BravuraBoundingBox,
  type BravuraGlyphData,
};

const codepointToName = new Map<number, string>();
for (const name of BRAVURA_GLYPH_NAMES) {
  const glyph = BRAVURA_GLYPHS[name];
  if (glyph !== undefined) codepointToName.set(glyph.codepoint, name);
}

export function hasGlyph(name: string): boolean {
  return BRAVURA_GLYPHS[name] !== undefined;
}

export function glyph(name: string): BravuraGlyphData | undefined {
  return BRAVURA_GLYPHS[name];
}

export function requireGlyph(name: string): { readonly glyph?: BravuraGlyphData; readonly diagnostics: readonly Diagnostic[] } {
  const found = BRAVURA_GLYPHS[name];
  if (found !== undefined) return { glyph: found, diagnostics: [] };
  return {
    diagnostics: [{ code: "MISSING_GLYPH", severity: "error", message: `The pinned Bravura data has no glyph ${name}`, path: name }],
  };
}

export function glyphNameForCodepoint(codepoint: number): string | undefined {
  return codepointToName.get(codepoint);
}

export function engravingDefault(key: string): number | string | readonly string[] | undefined {
  return BRAVURA_ENGRAVING_DEFAULTS[key];
}

export function engravingNumber(key: string, fallback: number): number {
  const value = BRAVURA_ENGRAVING_DEFAULTS[key];
  return typeof value === "number" ? value : fallback;
}

export function glyphPath(name: string): string | undefined {
  return BRAVURA_GLYPHS[name]?.path;
}

export function glyphBox(name: string): BravuraBoundingBox | undefined {
  return BRAVURA_GLYPHS[name]?.bBox;
}

export function glyphAdvance(name: string): number | undefined {
  return BRAVURA_GLYPHS[name]?.advanceWidth;
}

export function glyphAnchors(name: string): Readonly<Record<string, readonly [number, number]>> | undefined {
  return BRAVURA_GLYPHS[name]?.anchors;
}
