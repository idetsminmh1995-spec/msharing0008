import type { InkOptions } from './ink.js';
import type { OctaveShiftGeometry } from '../geometry/octave-shift.js';
import { svgGroup } from './svg-primitives.js';
import { renderText } from './text.js';
import { bracketLines } from './bracket.js';

export interface RenderOctaveShiftOptions extends InkOptions {
  /** X of the bracket's left end. */
  readonly x: number;
  /** Y of its horizontal line. The hooks turn toward the staff from here. */
  readonly y: number;
  /** Stroke width, from `lineWidth()` -- so the file's `<line-width>` and `minStrokeWidth` both apply. */
  readonly thickness: number;
  /** The label's type size, in staff spaces. */
  readonly fontSize: number;
  /** How far the label sits in from the left end, and above the line. */
  readonly labelInset: number;
  readonly labelLift: number;
}

/**
 * Draws one octave-shift bracket: its horizontal line, both end hooks,
 * and the "8"/"15" label.
 *
 * A volta and an octave line are different musical objects with the same
 * silhouette, so the silhouette is `bracketLines` for both -- whether the
 * hooks drop 0.7 spaces or 1.5 is the geometry's business, and what is
 * drawn is whatever the geometry says.
 */
export function renderOctaveShift(
  geometry: OctaveShiftGeometry,
  options: RenderOctaveShiftOptions,
): string {
  const { x, y, thickness, color } = options;
  const parts: string[] = bracketLines({
    x,
    y,
    width: geometry.width,
    thickness,
    color,
    startHook: geometry.hook,
    endHook: geometry.hook,
  });
  if (geometry.label !== '') {
    parts.push(
      renderText(geometry.label, x + options.labelInset, y - options.labelLift, {
        fontFamily: options.fontFamily,
        fontSize: options.fontSize,
        color,
      }),
    );
  }
  return svgGroup(parts);
}
