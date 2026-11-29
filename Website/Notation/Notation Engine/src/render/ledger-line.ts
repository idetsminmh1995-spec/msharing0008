import type { LedgerLine } from '../geometry/ledger-line.js';
import { svgGroup, svgLine } from './svg-primitives.js';
import { strokeAttributes } from './stroke.js';

export interface RenderLedgerLinesOptions {
  /** X the notehead GLYPH ORIGIN is drawn at (i.e. the `x` passed to `renderNotehead`). */
  readonly x: number;
  /**
   * The notehead's ink box on x, as offsets from that origin --
   * `bBoxSW[0]` and `bBoxNE[0]` of the notehead glyph. A Bravura notehead's
   * origin is its ink's LEFT edge, not its centre, so centring on the
   * origin (the pre-§14 behaviour) drew the line ~0.4sp into the notehead
   * on the right and let it stick out ~1.2sp on the left. Taking the ink
   * box keeps the line symmetric about what is actually drawn.
   */
  readonly inkLeft: number;
  readonly inkRight: number;
  /** Y-coordinate of the staff's bottom line (Phase 9/10 convention). */
  readonly staffBottomY: number;
  /** How far each line extends beyond the notehead on each side -- typically Phase 5's getEngravingDefault('legerLineExtension'). */
  readonly extension: number;
  /** Typically Phase 5's getEngravingDefault('legerLineThickness'). */
  readonly thickness: number;
  readonly color: string;
}

/**
 * Draws every ledger line in the list, each spanning the notehead's INK
 * plus the configured extension on both sides.
 *
 * Both ends are measured from the ink, never from the glyph origin: half
 * of Bravura's noteheads have `bBoxSW[0] === 0` and the decorated ones go
 * negative, so an origin-centred line is asymmetric on every one of them.
 * `extension` is therefore the true visible overhang at each end.
 */
export function renderLedgerLines(
  lines: readonly LedgerLine[],
  options: RenderLedgerLinesOptions,
): string {
  const { x, inkLeft, inkRight, staffBottomY, extension, thickness, color } = options;
  const x1 = x + inkLeft - extension;
  const x2 = x + inkRight + extension;
  return svgGroup(
    lines.map((line) =>
      svgLine(
        x1,
        staffBottomY + line.y,
        x2,
        staffBottomY + line.y,
        strokeAttributes({ color, thickness }),
      ),
    ),
  );
}
