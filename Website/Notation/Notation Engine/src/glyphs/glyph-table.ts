import glyphnamesData from './data/glyphnames.json' with { type: 'json' };
import bravuraMetadataData from './data/bravura_metadata.json' with { type: 'json' };
import bravuraFontMetricsData from './data/bravura_font_metrics.json' with { type: 'json' };

/** One entry from the SMuFL spec's font-independent glyphnames.json. */
interface SmuflGlyphNameEntry {
  readonly codepoint: string;
  readonly description: string;
  readonly alternateCodepoint?: string;
}

/** A glyph's bounding box, in staff-space units relative to its origin. */
export interface GlyphBBox {
  readonly bBoxNE: readonly [number, number];
  readonly bBoxSW: readonly [number, number];
}

/**
 * A named anchor point on a glyph -- e.g. a notehead's `stemUpSE` anchor is
 * where an upward stem should attach. Names vary by glyph (noteheads have
 * stem anchors; some have `cutOutNW`/`cutOutSE` for beam collision, etc.)
 * so this stays a generic string-keyed map rather than a fixed interface.
 */
export type GlyphAnchors = Readonly<Record<string, readonly [number, number]>>;

/**
 * Everything the engine knows about one glyph: its SMuFL name and
 * codepoint (font-independent) plus any Bravura-specific advance-width,
 * bounding-box and anchor data (font-specific -- a different SMuFL font
 * would supply different metrics for the same name+codepoint).
 */
export interface GlyphInfo {
  readonly name: string;
  readonly codepoint: string;
  /** The actual glyph character, ready to use in an SVG <text>/<tspan>. */
  readonly char: string;
  readonly description: string;
  /** Bravura's horizontal advance in staff spaces; never inferred from bBox. */
  readonly advanceWidth?: number;
  readonly bBox?: GlyphBBox;
  readonly anchors?: GlyphAnchors;
}

const glyphnames = glyphnamesData as unknown as Readonly<Record<string, SmuflGlyphNameEntry>>;

interface BravuraMetadataFile {
  readonly fontName: string;
  readonly fontVersion: number;
  readonly engravingDefaults: Readonly<Record<string, number>>;
  readonly glyphAdvanceWidths: Readonly<Record<string, number>>;
  readonly glyphBBoxes: Readonly<Record<string, GlyphBBox>>;
  readonly glyphsWithAnchors: Readonly<Record<string, GlyphAnchors>>;
}

const bravuraMetadata = bravuraMetadataData as unknown as BravuraMetadataFile;

interface BravuraFontMetricsFile {
  readonly fontName: string;
  readonly fontVersion: number;
  readonly fontSha256: string;
  readonly unitsPerEm: number;
  readonly staffSpaceUnits: number;
  readonly cmapAdvanceWidths: Readonly<Record<string, number>>;
}

const bravuraFontMetrics = bravuraFontMetricsData as unknown as BravuraFontMetricsFile;

function hasFontCoverage(codepoint: string): boolean {
  return Object.prototype.hasOwnProperty.call(bravuraFontMetrics.cmapAdvanceWidths, codepoint);
}

/** "U+E0A4" -> the actual JS string character at that codepoint. */
export function codepointToChar(codepoint: string): string {
  const hex = codepoint.replace(/^U\+/, '');
  return String.fromCodePoint(parseInt(hex, 16));
}

/**
 * Looks up one glyph by its SMuFL name (e.g. "noteheadBlack",
 * "gClef", "accidentalSharp"). Returns undefined for an unrecognized name
 * or a codepoint absent from the bundled Bravura cmap rather than throwing.
 */
export function getGlyph(name: string): GlyphInfo | undefined {
  const entry = glyphnames[name];
  if (entry === undefined || !hasFontCoverage(entry.codepoint)) return undefined;
  const bBox = bravuraMetadata.glyphBBoxes[name];
  const anchors = bravuraMetadata.glyphsWithAnchors[name];
  const advanceWidth = bravuraMetadata.glyphAdvanceWidths[name];
  return {
    name,
    codepoint: entry.codepoint,
    char: codepointToChar(entry.codepoint),
    description: entry.description,
    ...(advanceWidth !== undefined ? { advanceWidth } : {}),
    ...(bBox !== undefined ? { bBox } : {}),
    ...(anchors !== undefined ? { anchors } : {}),
  };
}

/**
 * One Bravura-specific engraving-default metric (e.g. "stemThickness",
 * "beamThickness", "staffLineThickness") in staff-space units. Returns
 * undefined for an unrecognized key.
 */
export function getEngravingDefault(key: string): number | undefined {
  return bravuraMetadata.engravingDefaults[key];
}

/**
 * A glyph the caller cannot draw without -- or a clear reason it is absent.
 *
 * `getGlyph` returns undefined on purpose, because a renderer that can carry
 * on without a mark should. The renderers that CANNOT (a clef, a notehead, a
 * rest) each used to spell out the same two lines and their own wording for
 * the failure, so the same missing glyph produced thirteen different
 * messages. `role` is what the glyph was going to be drawn as.
 */
export function requireGlyph(name: string, role: string): GlyphInfo {
  const glyph = getGlyph(name);
  if (glyph === undefined) {
    const font = getFontInfo();
    throw new Error(`No glyph found for ${role} "${name}" in ${font.name} ${font.version}.`);
  }
  return glyph;
}

/** The full engraving-defaults table, for callers that want to enumerate every metric. */
export function getEngravingDefaults(): Readonly<Record<string, number>> {
  return bravuraMetadata.engravingDefaults;
}

/** Which font this metadata actually describes -- e.g. "Bravura 1.482". Useful for diagnostics/attribution. */
export function getFontInfo(): { readonly name: string; readonly version: string } {
  return { name: bravuraMetadata.fontName, version: String(bravuraMetadata.fontVersion) };
}

/**
 * Phase 51/§18.3: the reverse of `getGlyph` -- a glyph's CHARACTER back to
 * its entry. Built lazily and once, because the forward direction (name ->
 * char) is what every renderer needs and the reverse is needed only by the
 * debug overlay, which measures glyphs it finds in already-emitted SVG and
 * has nothing but the character to go on.
 *
 * SMuFL codepoints are unique per glyph within a font's private-use area,
 * but `glyphnames.json` also carries a handful of aliases and optional
 * glyphs sharing one codepoint; first-wins is deliberate, since the two
 * entries describe the same drawn shape and therefore the same bounding box.
 */
let charIndex: Map<string, string> | undefined;

export function getGlyphByChar(char: string): GlyphInfo | undefined {
  if (charIndex === undefined) {
    charIndex = new Map();
    for (const [name, entry] of Object.entries(glyphnames)) {
      if (!hasFontCoverage(entry.codepoint)) continue;
      const c = codepointToChar(entry.codepoint);
      if (!charIndex.has(c)) charIndex.set(c, name);
    }
  }
  const name = charIndex.get(char);
  return name === undefined ? undefined : getGlyph(name);
}
