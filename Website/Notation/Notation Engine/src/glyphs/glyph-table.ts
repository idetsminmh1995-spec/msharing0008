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
 * Everything the engine needs from ONE music font's own metrics: where each
 * glyph's ink sits, how wide it advances, where its anchors are, and the
 * engraving defaults that go with it.
 *
 * The engine ships one provider -- Bravura's, from the bundled metadata --
 * and a host may register another. A provider that was measured from the
 * real font sets `verified: true`; a provider assembled by ASSUMING
 * Bravura-compatible metrics sets `verified: false`, and the render pass
 * keeps reporting that the font's geometry is an assumption rather than a
 * measurement. Nothing declares a font compatible without evidence.
 *
 * A provider answers from its OWN font. It must not call `getGlyph` or
 * `getEngravingDefault`, which consult the ACTIVE provider -- a provider
 * that forwards to those calls itself, and recurses until the stack runs
 * out.
 */
export interface MusicFontMetricsProvider {
  /** The font this provider describes, matching `config.fonts.musicFont`. */
  readonly fontName: string;
  readonly fontVersion: string;
  /** True only when the metrics were measured from this exact font. */
  readonly verified: boolean;
  /** The glyph's metrics, or undefined when this font has no such glyph. */
  glyph(name: string): GlyphInfo | undefined;
  /** One engraving default (e.g. "stemThickness"), in staff spaces. */
  engravingDefault(key: string): number | undefined;
  /** Every engraving default this font states. */
  engravingDefaults(): Readonly<Record<string, number>>;
}

/**
 * Glyphs Bravura's metadata leaves without anchors, and the sibling whose
 * anchors they take.
 *
 * `noteheadNull` is SMuFL's zero-ink notehead: it draws nothing, but it
 * keeps the stem, beam and spacing where the file put them. The font
 * states its advance width as 1.18 -- exactly `noteheadBlack`'s -- and
 * then omits the anchors, because nothing is ever attached to ink that is
 * not there. A stem still attaches to the POSITION, though, so without
 * this a `<notehead>none</notehead>` half or quarter note threw away the
 * whole render instead of drawing a bare stem.
 */
const BORROWED_ANCHORS: Readonly<Record<string, string>> = {
  noteheadNull: 'noteheadBlack',
};

/** The bundled font's provider: Bravura, measured from its own metadata. */
const bravuraProvider: MusicFontMetricsProvider = {
  fontName: bravuraMetadata.fontName,
  fontVersion: String(bravuraMetadata.fontVersion),
  verified: true,
  glyph(name: string): GlyphInfo | undefined {
    const entry = glyphnames[name];
    if (entry === undefined || !hasFontCoverage(entry.codepoint)) return undefined;
    const bBox = bravuraMetadata.glyphBBoxes[name];
    const borrowedFrom = BORROWED_ANCHORS[name];
    const anchors =
      bravuraMetadata.glyphsWithAnchors[name] ??
      (borrowedFrom === undefined ? undefined : bravuraMetadata.glyphsWithAnchors[borrowedFrom]);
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
  },
  engravingDefault(key: string): number | undefined {
    return bravuraMetadata.engravingDefaults[key];
  },
  engravingDefaults(): Readonly<Record<string, number>> {
    return bravuraMetadata.engravingDefaults;
  },
};

const metricsProviders = new Map<string, MusicFontMetricsProvider>([
  [bravuraProvider.fontName.toLowerCase(), bravuraProvider],
]);

/**
 * Names the provider this engine ships alongside the bundled font table.
 * `src/glyphs/original/index.ts` calls this as its module is evaluated, so
 * the engine's own artwork is registered for any host that asks for it by
 * name; the bundled table stays the default metrics until W.12 finishes
 * retiring it.
 */
export function registerBuiltInMusicFontMetrics(provider: MusicFontMetricsProvider): void {
  metricsProviders.set(provider.fontName.toLowerCase(), provider);
}

/** The provider this engine ships as its own artwork's metrics. */
export function builtInMusicFontMetrics(): MusicFontMetricsProvider | undefined {
  return metricsProviders.get('m sharing glyphs');
}

let activeProvider: MusicFontMetricsProvider = bravuraProvider;

/**
 * Adds a font's metrics under its own name. Registering a name twice
 * replaces the earlier provider, so a host can correct a wrong table
 * without unloading anything.
 */
export function registerMusicFontMetrics(provider: MusicFontMetricsProvider): void {
  metricsProviders.set(provider.fontName.toLowerCase(), provider);
}

/** The provider registered for `fontName`, or undefined when there is none. */
export function musicFontMetricsFor(fontName: string): MusicFontMetricsProvider | undefined {
  return metricsProviders.get(fontName.toLowerCase());
}

/** Every registered provider, for diagnostics and tests. */
export function registeredMusicFontMetrics(): readonly MusicFontMetricsProvider[] {
  return [...metricsProviders.values()];
}

/**
 * Points the drawing passes at `fontName`'s metrics and returns its
 * provider, or leaves the active provider alone and returns undefined when
 * the font has no metrics of its own.
 */
export function selectMusicFontMetrics(fontName: string): MusicFontMetricsProvider | undefined {
  const provider = musicFontMetricsFor(fontName);
  if (provider !== undefined) activeProvider = provider;
  return provider;
}

/** Back to the bundled font's metrics -- what a render starts from. */
export function resetMusicFontMetrics(): void {
  activeProvider = bravuraProvider;
}

/** The metrics the drawing passes are currently measuring with. */
export function activeMusicFontMetrics(): MusicFontMetricsProvider {
  return activeProvider;
}

/**
 * Looks up one glyph by its SMuFL name (e.g. "noteheadBlack",
 * "gClef", "accidentalSharp"), measured with the active font's metrics.
 * Returns undefined for an unrecognized name or a codepoint absent from
 * the font's cmap rather than throwing.
 */
export function getGlyph(name: string): GlyphInfo | undefined {
  return activeProvider.glyph(name);
}

/**
 * One engraving-default metric (e.g. "stemThickness", "beamThickness",
 * "staffLineThickness") in staff-space units, from the active font.
 * Returns undefined for an unrecognized key.
 */
export function getEngravingDefault(key: string): number | undefined {
  return activeProvider.engravingDefault(key);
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
  return activeProvider.engravingDefaults();
}

/**
 * Which font's metrics are active -- e.g. "Bravura 1.482". Useful for
 * diagnostics and attribution, and for a `requireGlyph` failure that has
 * to say WHICH font was missing the glyph.
 */
export function getFontInfo(): { readonly name: string; readonly version: string } {
  return { name: activeProvider.fontName, version: activeProvider.fontVersion };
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
