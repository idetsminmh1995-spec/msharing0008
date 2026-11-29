import { svgLine } from './svg-primitives.js';
import { strokeAttributes } from './stroke.js';

export interface BracketLinesOptions {
  /** The horizontal line, from `x` to `x + width`, at `y`. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly thickness: number;
  readonly color: string;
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
