/**
 * Part W.1/W.3/W.4: the M Sharing glyph registry, its measured metrics, and
 * the provider that answers the engine's existing font-metrics contract
 * from our own geometry rather than from a bundled third-party font.
 *
 * Three layers, kept apart on purpose:
 *
 *   geometry.ts   the artwork, in staff spaces (Part W.2)
 *   this file     identity, measurement, provider, rendering (W.1/W.3/W.4)
 *   glyph-table   the engine's provider contract, unchanged (N.5)
 *
 * Nothing here reads a font binary. A glyph is a path; its metrics are
 * measured from that path; the SMuFL name is an interoperability label, not
 * a source of artwork.
 */
import type { Diagnostic } from '../../parser/musicxml/diagnostic.js';
import { diagnostic } from '../../parser/musicxml/diagnostic.js';
import type { GlyphBBox, GlyphInfo, MusicFontMetricsProvider } from '../glyph-table.js';
import { registerMusicFontMetrics } from '../glyph-table.js';
import { STEM_THICKNESS, STAFF_LINE_THICKNESS, pathBBox, pathCommandCount } from './design.js';
import { AUGMENTATION_DOT, ORIGINAL_GLYPHS } from './geometry.js';
import type { GlyphCategory, GlyphStatus, OriginalGlyphDefinition } from './geometry.js';

export type { GlyphCategory, GlyphStatus, OriginalGlyphDefinition };
export {
  DESIGN_UNITS_PER_EM,
  DESIGN_UNITS_PER_STAFF_SPACE,
  STEM_THICKNESS,
  STAFF_LINE_THICKNESS,
  pathBBox,
  pathCommandCount,
} from './design.js';
export { ORIGINAL_GLYPHS, AUGMENTATION_DOT } from './geometry.js';
export * from './mapping.js';

/** Every glyph this engine defines, implemented or not. */
export const ORIGINAL_GLYPH_INVENTORY: readonly OriginalGlyphDefinition[] = [
  ...ORIGINAL_GLYPHS,
  AUGMENTATION_DOT,
];

const byId = new Map<string, OriginalGlyphDefinition>(
  ORIGINAL_GLYPH_INVENTORY.map((glyph) => [glyph.id, glyph]),
);
const bySmuflName = new Map<string, OriginalGlyphDefinition>();
for (const glyph of ORIGINAL_GLYPH_INVENTORY) {
  for (const name of [glyph.smuflName, ...(glyph.smuflAliases ?? [])]) {
    if (name !== undefined) bySmuflName.set(name, glyph);
  }
}

/** One glyph by its internal id, or by its SMuFL name as a convenience. */
export function originalGlyph(nameOrId: string): OriginalGlyphDefinition | undefined {
  return byId.get(nameOrId) ?? bySmuflName.get(nameOrId);
}

export function originalGlyphIds(): readonly string[] {
  return [...byId.keys()];
}

/**
 * The inventory as a count per status and category -- what a host shows in
 * a "what is supported" panel, and what the tests check for honesty: a
 * glyph with no geometry may not claim to be implemented.
 */
export interface GlyphInventorySummary {
  readonly total: number;
  readonly byStatus: Readonly<Record<GlyphStatus, number>>;
  readonly byCategory: Readonly<Record<GlyphCategory, number>>;
}

export function glyphInventorySummary(): GlyphInventorySummary {
  const byStatus: Record<GlyphStatus, number> = { implemented: 0, planned: 0, unsupported: 0 };
  const byCategory = {} as Record<GlyphCategory, number>;
  for (const glyph of ORIGINAL_GLYPH_INVENTORY) {
    byStatus[glyph.status] += 1;
    byCategory[glyph.category] = (byCategory[glyph.category] ?? 0) + 1;
  }
  return { total: ORIGINAL_GLYPH_INVENTORY.length, byStatus, byCategory };
}

/** A glyph's measured ink box, in staff spaces, y up. */
export interface MeasuredGlyph {
  readonly bBox: GlyphBBox;
  readonly advanceWidth: number;
  readonly commandCount: number;
}

/**
 * Measures a glyph from its own geometry. A stroke contributes its path
 * grown by half its width, because that is where the ink is; a fill
 * contributes the path itself. An unimplemented glyph has no box to
 * measure, and says so by returning undefined rather than a guess.
 */
export function measureOriginalGlyph(glyph: OriginalGlyphDefinition): MeasuredGlyph | undefined {
  const boxes = (glyph.fills ?? []).map((path) => pathBBox(path));
  for (const stroke of glyph.strokes ?? []) {
    const box = pathBBox(stroke.path);
    boxes.push({
      minX: box.minX - stroke.width / 2,
      minY: box.minY - stroke.width / 2,
      maxX: box.maxX + stroke.width / 2,
      maxY: box.maxY + stroke.width / 2,
    });
  }
  if (boxes.length === 0) return undefined;
  const bBox: GlyphBBox = {
    bBoxSW: [Math.min(...boxes.map((box) => box.minX)), Math.min(...boxes.map((box) => box.minY))],
    bBoxNE: [Math.max(...boxes.map((box) => box.maxX)), Math.max(...boxes.map((box) => box.maxY))],
  };
  const paths = [...(glyph.fills ?? []), ...(glyph.strokes ?? []).map((stroke) => stroke.path)];
  return {
    bBox,
    advanceWidth: glyph.advanceWidth,
    commandCount: paths.reduce((total, path) => total + pathCommandCount(path), 0),
  };
}

/** This engine's engraving defaults, in staff spaces. Our numbers, not a font's. */
export const MSHARING_ENGRAVING_DEFAULTS: Readonly<Record<string, number>> = {
  stemThickness: STEM_THICKNESS,
  staffLineThickness: STAFF_LINE_THICKNESS,
  beamThickness: 0.5,
  beamSpacing: 0.25,
  legerLineThickness: STAFF_LINE_THICKNESS,
  legerLineExtension: 0.4,
  thinBarlineThickness: 0.16,
  thickBarlineThickness: 0.5,
  barlineSeparation: 0.4,
  slurThickness: 0.1,
  tieThickness: 0.1,
  hairpinThickness: 0.12,
  arrowShaftThickness: 0.16,
};

/**
 * The M Sharing provider, shaped to the N.5 `MusicFontMetricsProvider`
 * contract so the engine can draw with it through the same call sites that
 * already draw with the bundled font.
 *
 * `verified: true` means something narrower here than it does for a font:
 * these metrics are measured from the definitions in this repository, so
 * they are exact by construction, and they cannot drift from the artwork
 * because they are computed from it on demand.
 */
export function createMSharingGlyphProvider(): MusicFontMetricsProvider {
  return {
    fontName: 'M Sharing Glyphs',
    fontVersion: '1',
    verified: true,
    glyph(name: string): GlyphInfo | undefined {
      const glyph = originalGlyph(name);
      if (glyph === undefined) return undefined;
      const measured = measureOriginalGlyph(glyph);
      if (measured === undefined) return undefined;
      return {
        name: glyph.smuflName ?? glyph.id,
        codepoint: '',
        char: '',
        description: glyph.description,
        advanceWidth: measured.advanceWidth,
        bBox: measured.bBox,
        ...(glyph.anchors !== undefined ? { anchors: glyph.anchors } : {}),
      };
    },
    engravingDefault(key: string): number | undefined {
      return MSHARING_ENGRAVING_DEFAULTS[key];
    },
    engravingDefaults(): Readonly<Record<string, number>> {
      return MSHARING_ENGRAVING_DEFAULTS;
    },
  };
}

/** Registers this engine's provider under its own name, and returns it. */
export function registerMSharingGlyphProvider(): MusicFontMetricsProvider {
  const provider = createMSharingGlyphProvider();
  registerMusicFontMetrics(provider);
  return provider;
}

/**
 * What a caller gets when it asks for a glyph this engine has not drawn.
 * An explicit diagnostic, never a silent fallback shape: a wrong notehead
 * on a page is worse than a reported gap.
 */
export function missingOriginalGlyphDiagnostic(name: string): Diagnostic {
  const known = originalGlyph(name);
  return known === undefined
    ? notDrawnDiagnostic(`No glyph named "${name}" exists in the M Sharing inventory.`)
    : notDrawnDiagnostic(`"${known.id}" is planned but not drawn yet.`);
}

/**
 * The one wording for "this glyph exists in the plan and not in the ink".
 * Exported so the wording itself can be tested without an inventory entry
 * that is deliberately left undrawn.
 */
export function notDrawnDiagnostic(reason: string): Diagnostic {
  return diagnostic('warning', 'GLYPH_NOT_DRAWN', `${reason} Nothing was drawn in its place.`);
}

export interface RenderGlyphOptions {
  /** Pixel position of the glyph's reference point. */
  readonly x: number;
  readonly y: number;
  /** Pixels per staff space. */
  readonly size: number;
  readonly ink?: string;
  /** Extra attributes for the wrapping <g> (e.g. a semantic id). */
  readonly attributes?: Readonly<Record<string, string>>;
}

/**
 * One glyph as SVG markup, in a group that names itself. The y axis flips
 * here and only here: geometry is written y-up, SVG draws y-down.
 */
export function renderOriginalGlyphSvg(
  id: string,
  options: RenderGlyphOptions,
): string | undefined {
  const glyph = originalGlyph(id);
  if (glyph === undefined) return undefined;
  const measured = measureOriginalGlyph(glyph);
  if (measured === undefined) return undefined;
  const ink = options.ink ?? '#000';
  const attributes = Object.entries(options.attributes ?? {})
    .map(([key, value]) => ` ${key}="${value.replace(/"/g, '&quot;')}"`)
    .join('');
  const transform = `translate(${options.x} ${options.y}) scale(${options.size} ${-options.size})`;
  const parts: string[] = [];
  // One path per glyph, not one per subpath: a hollow notehead is an outer
  // and an inner contour, and even-odd only removes the middle when both
  // contours arrive in the same path.
  const fills = glyph.fills ?? [];
  if (fills.length > 0) {
    const fillRule = glyph.fillRule === 'evenodd' ? ' fill-rule="evenodd"' : '';
    parts.push(`<path d="${fills.join(' ')}" fill="${ink}"${fillRule}/>`);
  }
  for (const stroke of glyph.strokes ?? []) {
    parts.push(
      `<path d="${stroke.path}" fill="none" stroke="${ink}" stroke-width="${stroke.width}"` +
        ' stroke-linecap="round" stroke-linejoin="round"/>',
    );
  }
  return `<g data-glyph="${glyph.id}" transform="${transform}"${attributes}>${parts.join('')}</g>`;
}
