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
import { registerBuiltInMusicFontMetrics } from '../glyph-table.js';
import { escapeXmlAttribute, escapeXmlText } from '../../xml.js';
import { STEM_THICKNESS, STAFF_LINE_THICKNESS, pathBBox, pathCommandCount } from './design.js';
import { AUGMENTATION_DOT, ORIGINAL_GLYPHS } from './geometry.js';
import type {
  GlyphCategory,
  GlyphRenderContext,
  GlyphStatus,
  OriginalGlyphDefinition,
  OriginalGlyphRegistryEntry,
} from './geometry.js';
import { originalGlyphProvenance, type OriginalGlyphProvenance } from './provenance.js';

export type {
  GlyphCategory,
  GlyphRenderContext,
  GlyphStatus,
  OriginalGlyphDefinition,
  OriginalGlyphRegistryEntry,
};
export { originalGlyphProvenance, type OriginalGlyphProvenance } from './provenance.js';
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
export {
  ORIGINAL_SPAN_ATTACHMENT_REQUIREMENTS,
  type SpanAttachmentOwner,
  type SpanAttachmentRequirement,
} from './attachments.js';

/** The source module that owns a family of Original geometry definitions. */
function geometryReference(glyph: OriginalGlyphDefinition): string {
  if (glyph.id.startsWith('msharing.number.') || glyph.id.startsWith('msharing.stringNumber.')) {
    return 'src/glyphs/original/numerals.ts';
  }
  if (glyph.category === 'dynamic') return 'src/glyphs/original/dynamics.ts';
  if (glyph.category === 'textSymbol') return 'src/glyphs/original/text-symbols.ts';
  if (glyph.id.startsWith('msharing.family.')) return 'src/glyphs/original/families.ts';
  if (glyph.category === 'pedal' || glyph.id.startsWith('msharing.fingering.')) {
    return 'src/glyphs/original/symbols.ts';
  }
  return 'src/glyphs/original/geometry.ts';
}
const CONTEXTS_BY_CATEGORY: Readonly<Record<GlyphCategory, readonly GlyphRenderContext[]>> = {
  clef: ['staff', 'system'],
  notehead: ['note', 'voice', 'stem'],
  rest: ['measure', 'voice'],
  accidental: ['note', 'mixed-ink'],
  flag: ['stem', 'voice'],
  articulation: ['note', 'staff'],
  dynamic: ['staff', 'text'],
  ornament: ['note', 'staff'],
  barline: ['measure', 'system'],
  timeSignature: ['measure', 'system', 'text'],
  pedal: ['span', 'staff'],
  textSymbol: ['text', 'mixed-ink'],
  span: ['span'],
};
function registryEntry(glyph: OriginalGlyphDefinition): OriginalGlyphRegistryEntry {
  return Object.freeze({
    ...glyph,
    geometryReference: geometryReference(glyph),
    metricsReference: 'measureOriginalGlyph',
    supportedContexts: Object.freeze([...CONTEXTS_BY_CATEGORY[glyph.category]]),
    provenanceReference: `original-glyph:${glyph.id}`,
  });
}
/** Every glyph this engine defines, implemented or not, with auditable registry metadata. */
export const ORIGINAL_GLYPH_INVENTORY: readonly OriginalGlyphRegistryEntry[] = Object.freeze(
  [...ORIGINAL_GLYPHS, AUGMENTATION_DOT].map(registryEntry),
);

/** W.0: one auditable ownership/provenance record per inventory definition. */
export const ORIGINAL_GLYPH_PROVENANCE: readonly OriginalGlyphProvenance[] =
  originalGlyphProvenance(ORIGINAL_GLYPH_INVENTORY);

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

/**
 * W.9 / U.1: what a screen reader should say for a glyph.
 *
 * The engine owns the shape, so it owns the shape's NAME -- but not the
 * page's prose. `exportSvg({ title, description })` is the host's, in the
 * host's language; this label is the glyph's own English name from the
 * inventory, and a host that wants another language passes its own `label`
 * to the renderer instead. Nothing here is invented at draw time: a glyph
 * with no description has no label, and the caller gets `undefined`.
 */
export function originalGlyphLabel(nameOrId: string): string | undefined {
  const glyph = originalGlyph(nameOrId);
  if (glyph === undefined) return undefined;
  const description = glyph.description.trim();
  return description === '' ? undefined : description;
}

/** One category's completeness, as the inventory tooling reports it. */
export interface GlyphCategoryAudit {
  readonly category: GlyphCategory;
  readonly total: number;
  readonly implemented: number;
  readonly planned: number;
  readonly unsupported: number;
  /** True only when every glyph in the category is drawn. */
  readonly complete: boolean;
}

/**
 * W.9: per-category completeness, so a category cannot be reported complete
 * while it still has a hole.
 *
 * `complete` is computed, never declared: it is true only when the category
 * has no planned and no unsupported glyph. A tool that prints "clefs: done"
 * from a hand-written list is how a support matrix starts lying.
 */
export function glyphCategoryAudit(): readonly GlyphCategoryAudit[] {
  const order: GlyphCategory[] = [];
  const byCategory = new Map<GlyphCategory, GlyphCategoryAudit>();
  for (const glyph of ORIGINAL_GLYPH_INVENTORY) {
    let entry = byCategory.get(glyph.category);
    if (entry === undefined) {
      order.push(glyph.category);
      entry = {
        category: glyph.category,
        total: 0,
        implemented: 0,
        planned: 0,
        unsupported: 0,
        complete: true,
      };
    }
    const next = {
      category: entry.category,
      total: entry.total + 1,
      implemented: entry.implemented + (glyph.status === 'implemented' ? 1 : 0),
      planned: entry.planned + (glyph.status === 'planned' ? 1 : 0),
      unsupported: entry.unsupported + (glyph.status === 'unsupported' ? 1 : 0),
      complete: false,
    };
    next.complete = next.planned === 0 && next.unsupported === 0;
    byCategory.set(glyph.category, next);
  }
  return order.map((category) => byCategory.get(category)!);
}

/** A glyph's measured ink box, in staff spaces, y up. */
export interface MeasuredGlyph {
  readonly bBox: GlyphBBox;
  readonly advanceWidth: number;
  readonly leftSideBearing: number;
  readonly rightSideBearing: number;
  readonly baselineOffset: number;
  readonly ascent: number;
  readonly descent: number;
  readonly opticalCenter: readonly [number, number];
  readonly commandCount: number;
}

/**
 * Measures a glyph from its own geometry. A stroke contributes its path
 * grown by half its width, because that is where the ink is; a fill
 * contributes the path itself. An unimplemented glyph has no box to
 * measure, and says so by returning undefined rather than a guess.
 */
/**
 * W.9: measured once per definition, not once per draw.
 *
 * `measureOriginalGlyph` walks every path of a glyph with a Bezier-aware
 * bounding box. The provider calls it for every glyph of every draw, so a
 * four-page score measured the same treble clef a thousand times -- and a
 * clef is nine paths. Keyed by the definition object itself rather than by
 * id, so two different definitions can never share a measurement, and a
 * `WeakMap` so a test that fabricates a definition and drops it leaves
 * nothing behind.
 *
 * Only the numbers are cached. The SVG string is still built per draw,
 * because a glyph's markup carries its position and ink -- caching that
 * would be sharing a mutable node, which is the failure the plan warns
 * about.
 */
const measurementCache = new WeakMap<OriginalGlyphDefinition, MeasuredGlyph>();
let measurementHits = 0;
let measurementMisses = 0;

/** How many measurements were reused and how many were computed -- a benchmark's evidence, and a test's. */
export interface GlyphMeasureCacheStats {
  readonly hits: number;
  readonly misses: number;
}

export function glyphMeasureCacheStats(): GlyphMeasureCacheStats {
  return { hits: measurementHits, misses: measurementMisses };
}

export function resetGlyphMeasureCacheStats(): void {
  measurementHits = 0;
  measurementMisses = 0;
}

export function measureOriginalGlyph(glyph: OriginalGlyphDefinition): MeasuredGlyph | undefined {
  const cached = measurementCache.get(glyph);
  if (cached !== undefined) {
    measurementHits += 1;
    return cached;
  }
  const measured = measureUncached(glyph);
  if (measured === undefined) return undefined;
  measurementMisses += 1;
  measurementCache.set(glyph, measured);
  return measured;
}

function measureUncached(glyph: OriginalGlyphDefinition): MeasuredGlyph | undefined {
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
  const correction = glyph.opticalCorrection ?? [0, 0];
  const fallbackOpticalCenter: readonly [number, number] = [
    (bBox.bBoxSW[0] + bBox.bBoxNE[0]) / 2 + correction[0],
    (bBox.bBoxSW[1] + bBox.bBoxNE[1]) / 2 + correction[1],
  ];
  const opticalCenter = glyph.opticalCenter ?? fallbackOpticalCenter;
  return Object.freeze({
    bBox: Object.freeze({
      bBoxSW: Object.freeze([bBox.bBoxSW[0], bBox.bBoxSW[1]]),
      bBoxNE: Object.freeze([bBox.bBoxNE[0], bBox.bBoxNE[1]]),
    }) as GlyphBBox,
    advanceWidth: glyph.advanceWidth,
    leftSideBearing: bBox.bBoxSW[0],
    rightSideBearing: glyph.advanceWidth - bBox.bBoxNE[0],
    baselineOffset: 0,
    ascent: bBox.bBoxNE[1],
    descent: bBox.bBoxSW[1],
    opticalCenter: Object.freeze([opticalCenter[0], opticalCenter[1]] as const),
    commandCount: paths.reduce((total, path) => total + pathCommandCount(path), 0),
  });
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
  registerBuiltInMusicFontMetrics(provider);
  return provider;
}

/**
 * The engine's own provider is the one it ships, so it is registered as
 * this module is evaluated -- before any render can ask what a glyph
 * measures. A host that wants another font registers it and names it in
 * `config.fonts.musicFont`; `resetMusicFontMetrics()` comes back here.
 */
registerMSharingGlyphProvider();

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
  /**
   * Accessible name for this glyph. When present the group becomes a
   * `role="img"` with a `<title>`, which is what a screen reader reads
   * instead of the path data.
   *
   * Absent by default, deliberately: a score has hundreds of glyphs and a
   * `<title>` on each one triples the markup while saying what the host's
   * own accessible layer already says in its own language. A host that
   * wants per-glyph labels (an SVG map, a glyph picker) passes one here,
   * usually from `originalGlyphLabel(id)`.
   */
  readonly label?: string;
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
  const label = options.label;
  const a11y =
    label === undefined || label === ''
      ? ''
      : ` role="img" aria-label="${escapeXmlAttribute(label)}"`;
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
  const title = label === undefined || label === '' ? '' : `<title>${escapeXmlText(label)}</title>`;
  // `data-glyph` carries the SMuFL name the caller asked for, so a rendered
  // score names its glyphs the same way the notation does (and the same way
  // a test or an inspector asks for them). The engine's own id stays on the
  // element as `data-original-id`, because the two are not always the same
  // string -- a glyph may answer to several names.
  const glyphName = glyph.smuflName ?? glyph.id;
  return (
    `<g data-glyph="${escapeXmlAttribute(glyphName)}" data-original-id="${escapeXmlAttribute(
      glyph.id,
    )}" transform="${transform}"${a11y}${attributes}>` + `${title}${parts.join('')}</g>`
  );
}
