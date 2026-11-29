import { svgLine, svgPath, svgNumber } from './svg-primitives.js';
import { strokeAttributes, type LineInkOptions } from './stroke.js';
import type { BracketShape } from '../geometry/system.js';

export interface BracketLinesOptions extends LineInkOptions {
  /** The horizontal line, from `x` to `x + width`, at `y`. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  /** Hook depth at each end, signed: positive turns DOWN the page. 0 draws no hook there. */
  readonly startHook: number;
  readonly endHook: number;
  /** A span of the line to leave undrawn, for a label that sits on it. */
  readonly gap?: { readonly startX: number; readonly endX: number } | undefined;
}

/**
 * The bracket: one horizontal line with a perpendicular hook at either
 * end, optionally broken around a label.
 *
 * This is the ONE bracket shape in the engine. A tuplet's bracket, a
 * volta's ending, and an "8va" octave line are three different marks on
 * the page and the same figure on the paper -- same line, same hooks,
 * same turn toward the music. They used to be three copies of these four
 * `svgLine` calls, which is how a volta's hooks ended up 1.5 spaces long
 * while an octave line's were 0.7.
 *
 * Returns the line elements rather than a group: a tuplet's bracket is
 * drawn among its own digit without a wrapper, and the caller decides.
 */
export function bracketLines(options: BracketLinesOptions): string[] {
  const { x, y, width, thickness, color } = options;
  const attrs = strokeAttributes({ color, thickness });
  const endX = x + width;
  const gap = options.gap;
  const lines = [
    svgLine(x, y, gap?.startX ?? endX, y, attrs),
    ...(gap === undefined ? [] : [svgLine(gap.endX, y, endX, y, attrs)]),
  ];
  if (options.startHook !== 0) lines.push(svgLine(x, y, x, y + options.startHook, attrs));
  if (options.endHook !== 0) lines.push(svgLine(endX, y, endX, y + options.endHook, attrs));
  return lines;
}

export interface RenderBracketOptions {
  /** The ink colour. Width and hook come from the shape, so they cannot disagree with the layout. */
  readonly color: string;
}

/**
 * The system bracket: one spine down the left edge of a group of parts,
 * with a hook at each end turning toward the music.
 *
 * The shape decides the geometry -- `computeBracketShape` has already
 * resolved the extent, the hook length from `staff.bracketHook` and the
 * weight from `stroke.bracket` -- so this only strokes it, and a
 * `<group-symbol>line` group (hook 0) comes out as the bare line it asked
 * for without a second code path.
 */
export function renderBracket(shape: BracketShape, options: RenderBracketOptions): string {
  const { x, topY, bottomY, hook, thickness } = shape;
  const n = svgNumber;
  const d =
    hook === 0
      ? `M ${n(x)} ${n(topY)} L ${n(x)} ${n(bottomY)}`
      : `M ${n(x + hook)} ${n(topY)} L ${n(x)} ${n(topY)} ` +
        `L ${n(x)} ${n(bottomY)} L ${n(x + hook)} ${n(bottomY)}`;
  return svgPath(d, {
    fill: 'none',
    stroke: options.color,
    'stroke-width': n(thickness),
  });
}
