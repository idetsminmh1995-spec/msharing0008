import type { OctaveShiftGeometry } from '../geometry/octave-shift.js';
import { svgGroup, svgLine, svgText } from './svg-primitives.js';

export interface RenderOctaveShiftOptions {
  /** X of the bracket's left end. */
  readonly x: number;
  /** Y of its horizontal line. The hooks turn toward the staff from here. */
  readonly y: number;
  /** Stroke width, from `lineWidth()` -- so the file's `<line-width>` and `minStrokeWidth` both apply. */
  readonly thickness: number;
  readonly color: string;
  readonly fontFamily: string;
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
 * The same three-part shape `renderVolta` draws, kept as its own function
 * for the same reason `renderSlur` is not `renderTie` -- an octave shift
 * and a volta are different musical objects that happen to share a
 * silhouette, and a caller reading either one should not have to know
 * about the other's options.
 */
export function renderOctaveShift(
  geometry: OctaveShiftGeometry,
  options: RenderOctaveShiftOptions,
): string {
  const { x, y, thickness, color } = options;
  const parts: string[] = [
    svgLine(x, y, x + geometry.width, y, { stroke: color, 'stroke-width': thickness }),
    svgLine(x, y, x, y + geometry.hook, { stroke: color, 'stroke-width': thickness }),
    svgLine(x + geometry.width, y, x + geometry.width, y + geometry.hook, {
      stroke: color,
      'stroke-width': thickness,
    }),
  ];
  if (geometry.label !== '') {
    parts.push(
      svgText(x + options.labelInset, y - options.labelLift, geometry.label, {
        'font-family': options.fontFamily,
        'font-size': options.fontSize,
        fill: color,
      }),
    );
  }
  return svgGroup(parts);
}
