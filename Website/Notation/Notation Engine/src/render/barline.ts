import type { InkOptions } from './ink.js';
import type { BarlineGeometry } from '../geometry/barline.js';
import { requireGlyph } from '../glyphs/glyph-table.js';
import { svgGroup, svgLine } from './svg-primitives.js';
import { renderText } from './text.js';
import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import type { ResolvedStyle } from '../config/style.js';
import { drawGlyph } from './glyph.js';
import { strokeAttributes } from './stroke.js';

export interface RenderBarlineOptions extends InkOptions {
  /** X position of the barline's left edge. */
  readonly x: number;
  /** Y-coordinate of the staff's bottom line. */
  readonly staffBottomY: number;
  /** How tall the barline spans -- typically the staff's height (Phase 9's StaffGeometry.height), but can extend further for a multi-staff system in a later phase. */
  readonly height: number;
  /** The resolved style table; the repeat dots' own heights come from it. */
  readonly style?: ResolvedStyle;
}

/** Draws every stroke (lines, dashed lines, repeat-dot pairs) in a BarlineGeometry. */
export function renderBarline(geometry: BarlineGeometry, options: RenderBarlineOptions): string {
  const { x, staffBottomY, height, color, fontFamily } = options;
  const style = options.style ?? ENGRAVING_STYLE;
  const parts: string[] = [];

  for (const stroke of geometry.strokes) {
    if (stroke.kind === 'line') {
      parts.push(
        svgLine(
          x + stroke.x,
          staffBottomY,
          x + stroke.x,
          staffBottomY - height,
          strokeAttributes({ color, thickness: stroke.thickness }),
        ),
      );
    } else if (stroke.kind === 'dashedLine') {
      parts.push(
        svgLine(x + stroke.x, staffBottomY, x + stroke.x, staffBottomY - height, {
          ...strokeAttributes({ color, thickness: stroke.thickness }),
          'stroke-dasharray': `${stroke.dashLength},${stroke.gapLength}`,
        }),
      );
    } else if (stroke.kind === 'tick') {
      // A tick hangs DOWN from the staff's top line by its own length --
      // the opposite end from every other stroke here, which is exactly
      // what makes it read as a tick rather than a short barline.
      const topY = staffBottomY - height;
      parts.push(
        svgLine(x + stroke.x, topY, x + stroke.x, topY + stroke.length, {
          stroke: color,
          'stroke-width': stroke.thickness,
        }),
      );
    } else {
      const glyph = requireGlyph('repeatDot', 'repeat dot');
      const dotOptions = { fontFamily, color, glyphSource: options.glyphSource };
      parts.push(
        drawGlyph(glyph, x + stroke.x, staffBottomY + style.barline.repeatDotUpperY, dotOptions),
      );
      parts.push(
        drawGlyph(glyph, x + stroke.x, staffBottomY + style.barline.repeatDotLowerY, dotOptions),
      );
    }
  }

  return svgGroup(parts);
}

export interface RenderBarNumberOptions extends InkOptions {
  readonly x: number;
  /** Y-coordinate of the staff's bottom line. */
  readonly staffBottomY: number;
  /** How far ABOVE the top line the number sits, in staff-space units (added on top of the staff's own height). */
  readonly offsetAboveStaff: number;
  readonly staffHeight: number;
  readonly fontSize: number;
}

/** Draws a measure number as plain text (not a SMuFL glyph -- ordinary digits, any text font) above the staff. */
export function renderBarNumber(measureNumber: number, options: RenderBarNumberOptions): string {
  const y = options.staffBottomY - options.staffHeight - options.offsetAboveStaff;
  return renderText(String(measureNumber), options.x, y, {
    color: options.color,
    fontFamily: options.fontFamily,
    fontSize: options.fontSize,
  });
}
