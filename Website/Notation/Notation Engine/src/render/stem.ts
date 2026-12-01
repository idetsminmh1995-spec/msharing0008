import type { StemDirection } from '../geometry/stem.js';
import { getGlyph, requireGlyph } from '../glyphs/glyph-table.js';
import type { GlyphSource } from '../config/config.js';
import { originalGlyph } from '../glyphs/original/index.js';
import { svgLine } from './svg-primitives.js';
import { strokeAttributes, type LineInkOptions } from './stroke.js';

export interface RenderStemOptions extends LineInkOptions {
  readonly noteheadGlyphName: string;
  /** Selects the anchor owner along with the glyph artwork source. */
  readonly glyphSource?: GlyphSource | undefined;
  /** The notehead's own drawing position (matches whatever x/y renderNotehead was called with). */
  readonly noteX: number;
  readonly noteY: number;
  readonly direction: StemDirection;
  readonly length: number;
}

/**
 * Draws a stem attached at the notehead's REAL anchor point (`stemUpSE`
 * for an up stem, `stemDownNW` for a down stem -- Phase 5's Bravura data,
 * not a bounding-box corner). The anchor is in font design space (Y
 * increases upward); this flips it to match this engine's Y-down
 * convention, the same sign flip already established when Phase 6/9 first
 * drew a stem from anchor data.
 */
export interface StemGeometry {
  /** The stem's own x -- where it meets the notehead's anchor. */
  readonly x: number;
  /** The end that touches the notehead. */
  readonly attachY: number;
  /** The free end. */
  readonly endY: number;
}

/**
 * The notehead anchor a stem attaches at, in this engine's Y-down space.
 *
 * `undefined` when the glyph carries no such anchor, so a caller that can
 * carry on without a stem (a beam computing where its ends meet, a flag
 * that is only drawn when it has somewhere to sit) can say so, while
 * `stemGeometry` below turns the same absence into the error it is for a
 * stem that has to be drawn.
 *
 * Bravura's anchors are in font design space, where Y increases upward;
 * this negates it, which is the same flip the staff geometry itself makes.
 */
export function stemAttachPoint(
  noteheadGlyphName: string,
  direction: StemDirection,
  noteX: number,
  noteY: number,
  glyphSource?: GlyphSource,
): { readonly x: number; readonly y: number } | undefined {
  const anchorName = direction === 'up' ? 'stemUpSE' : 'stemDownNW';
  const anchor =
    glyphSource === 'original'
      ? originalGlyph(noteheadGlyphName)?.anchors?.[anchorName]
      : getGlyph(noteheadGlyphName)?.anchors?.[anchorName];
  if (anchor === undefined) return undefined;
  const [anchorX, anchorY] = anchor;
  return { x: noteX + anchorX, y: noteY - anchorY };
}

/**
 * Where a stem actually runs, without drawing it.
 *
 * Exported because a mark that sits ON the stem -- a tremolo, most of all
 * -- has to agree with the stem about where that is. Recomputing the
 * anchor arithmetic at the call site is exactly how a mark ends up a
 * fraction of a space off the line it is meant to be centred on.
 */
export function stemGeometry(options: RenderStemOptions): StemGeometry {
  requireGlyph(options.noteheadGlyphName, 'notehead');
  const attach = stemAttachPoint(
    options.noteheadGlyphName,
    options.direction,
    options.noteX,
    options.noteY,
    options.glyphSource,
  );
  if (attach === undefined) {
    const anchorName = options.direction === 'up' ? 'stemUpSE' : 'stemDownNW';
    throw new Error(`Notehead "${options.noteheadGlyphName}" has no ${anchorName} anchor`);
  }
  const endY = options.direction === 'up' ? attach.y - options.length : attach.y + options.length;
  return { x: attach.x, attachY: attach.y, endY };
}

/** Draws a stem attached at the notehead's REAL anchor point (`stemUpSE` for an up stem, `stemDownNW` for a down stem). */
export function renderStem(options: RenderStemOptions): string {
  const { x, attachY, endY } = stemGeometry(options);
  return svgLine(x, attachY, x, endY, strokeAttributes(options));
}
