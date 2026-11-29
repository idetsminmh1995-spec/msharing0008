/**
 * An octave-shift bracket -- "8va" over a passage played an octave higher,
 * "8mb" under one played an octave lower (§9.21's `<octave-shift>`).
 *
 * Geometry only: where the bracket's own lines go relative to its left
 * end and its line. `render/octave-shift.ts` turns this into SVG, and the
 * renderer decides the absolute x/y, exactly as the volta pair does.
 *
 * The bracket is a VOLTA with a label: a horizontal line with one hook at
 * each end turning toward the staff, and the shift's number printed just
 * inside the left end. Its numbers therefore live in
 * `ENGRAVING_STYLE.octaveShift` rather than at the call site, so the
 * bracket cannot end up drawn from five unrelated literals.
 */

import type { VerticalSide } from '../core/direction.js';
import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import type { ResolvedStyle } from '../config/style.js';

/** Whether the bracket lies above the staff (the passage sounds higher) or below it. */
export type OctaveShiftSide = VerticalSide;

/**
 * The bracket as drawn: its length, which way each hook turns, and the
 * label to print.
 *
 * `hook` is SIGNED, in the engine's own screen convention (y grows
 * downward): a bracket above the staff hooks DOWN toward it, so a "down"
 * shift's hook is positive; one below hooks UP, so it is negative. Stated
 * as a number rather than a boolean because that is what `svgLine` needs,
 * and deriving it twice from a flag is how the two ends drift apart.
 */
export interface OctaveShiftGeometry {
  /** The horizontal line, from x=0 to x=width at y=0. */
  readonly width: number;
  /** How far each end turns toward the staff, signed: positive is DOWN the page. */
  readonly hook: number;
  /** Which side of the staff the bracket is on. */
  readonly side: OctaveShiftSide;
  /** "8" or "15", as printed inside the left end. Empty draws the bracket alone. */
  readonly label: string;
}

/** The measured numbers a bracket is laid out from -- see `octaveShiftMetrics`. */
export interface OctaveShiftMetrics {
  readonly hook: number;
  readonly labelInset: number;
  readonly labelLift: number;
  readonly labelSize: number;
  /** How far above (or below) the staff's near line the bracket's own line sits. */
  readonly gapAboveStaff: number;
}

/**
 * The house metrics for a shift, optionally overridden field by field.
 *
 * A separate function rather than a bare table read because the label's
 * size is a TYPE size that the caller may already have configured
 * (`theme.sizes`), and a caller that supplies one should not have to
 * restate the other three to do it.
 */
export function octaveShiftMetrics(
  overrides?: Partial<OctaveShiftMetrics>,
  style: ResolvedStyle = ENGRAVING_STYLE,
): OctaveShiftMetrics {
  return {
    hook: style.octaveShift.hook,
    labelInset: style.octaveShift.labelInset,
    labelLift: style.octaveShift.labelLift,
    labelSize: style.octaveShift.labelSize,
    gapAboveStaff: style.octaveShift.gapAboveStaff,
    ...overrides,
  };
}

/**
 * The label for a shift of a given size.
 *
 * MusicXML writes the size in OCTAVES -- 8 for one, 15 for two, 22 for
 * three -- and also accepts the compound forms 8 and 15 only, so the
 * number printed is the size itself. A file that writes a size this
 * engine cannot name draws no label rather than a wrong one.
 */
export function octaveShiftLabel(size: number | undefined): string {
  switch (size) {
    case 8:
      return '8';
    case 15:
      return '15';
    case 22:
      return '22';
    default:
      return '';
  }
}

/**
 * The bracket's own shape, given the span it covers.
 *
 * `hookSign` is +1 for a bracket above the staff and -1 for one below:
 * the hooks turn TOWARD the staff in both cases, which is a different
 * direction on the page. Passing the sign rather than flipping it here
 * keeps this function a pure description of the shape.
 */
export function computeOctaveShiftGeometry(
  spanWidth: number,
  label: string,
  side: OctaveShiftSide,
  metrics: OctaveShiftMetrics,
): OctaveShiftGeometry {
  const hookSign = side === 'above' ? 1 : -1;
  return {
    width: Math.max(0, spanWidth),
    hook: hookSign * metrics.hook,
    side,
    label,
  };
}

/**
 * Where the bracket's line sits, measured from the staff's own near line
 * (its top line for an "above" bracket, its bottom line for a "below"
 * one).
 *
 * Returned as a signed offset in screen coordinates -- negative is UP the
 * page -- so the caller adds it to the staff line's y without needing to
 * know which side it asked for.
 */
export function octaveShiftOffsetFromStaff(
  side: OctaveShiftSide,
  metrics: OctaveShiftMetrics,
): number {
  return side === 'above' ? -metrics.gapAboveStaff : metrics.gapAboveStaff;
}
