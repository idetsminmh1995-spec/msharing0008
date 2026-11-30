import type { BeamShape } from '../geometry/beam-shape.js';
import { beamYAtX, type BeamSegment } from '../geometry/beam-shape.js';
import { svgGroup, svgLine, svgPath, svgNumber } from './svg-primitives.js';
import { strokeAttributes, strokedShapeAttributes, type LineInkOptions } from './stroke.js';
import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import type { ResolvedStyle } from '../config/style.js';

export interface RenderBeamOptions extends LineInkOptions {
  /**
   * Which lines to draw, from `computeBeamSegments` -- the primary beam
   * across the whole group, plus a line or a hook for every level a
   * shorter note in the group needs. Drawing a flat `lineCount` of
   * full-length lines instead is what gave a dotted eighth a sixteenth
   * beam it does not have.
   */
  readonly segments: readonly BeamSegment[];
  /** Each group member's stem X, in the group's own order -- `segments` indexes into this. */
  readonly stemXs: readonly number[];
  /**
   * Typically Phase 5's getEngravingDefault('beamSpacing') -- per the SMuFL
   * spec this is "the distance between the inner edge of the primary and
   * outer edge of subsequent secondary beams", i.e. the GAP between two
   * beams, NOT their center-to-center distance. The center-to-center step
   * is therefore `thickness + spacing` (0.5 + 0.25 = 0.75sp for Bravura),
   * the house "regular" beam distance.
   */
  readonly spacing: number;
  /**
   * `beam.useWideBeams`: the sheet-music convention that a beam line shorter
   * than `wideDistance` is drawn AT `wideDistance`, overhanging its stems, so
   * a cramped pair of eighths still reads as a beam rather than as two ticks.
   */
  readonly wideBeams?: boolean;
  /** `beam.wideDistance`: the length below which a beam line is widened. */
  readonly wideDistance?: number;
  /** `beam.minLength`: the drawn length of a hook (a partial beam's stub), in staff spaces. */
  readonly hookLength?: number;
  /** The caller's resolved style -- `beam.curveBow` is read from it. */
  readonly style?: ResolvedStyle;
}

/**
 * Draws every beam line a group gets. Secondary lines (2nd and up) stack
 * TOWARD the notehead from the primary beam -- for an up-stem beam the
 * primary sits highest (most negative Y) and each secondary line is
 * added going back down toward the noteheads; for a down-stem beam it's
 * the mirror image.
 *
 * Each line is clipped to its own segment's stems, and a hook is drawn
 * as a `beam.minLength` stub off the one stem it belongs to, following
 * the beam's own slope so it reads as a piece of the same beam.
 */
export function renderBeam(shape: BeamShape, options: RenderBeamOptions): string {
  const { segments, stemXs, thickness, spacing, color } = options;
  const towardNotehead = shape.direction === 'up' ? 1 : -1;
  // See RenderBeamOptions.spacing: SMuFL's beamSpacing is the gap between
  // beams, so successive beam CENTERS are thickness + spacing apart.
  const centerStep = thickness + spacing;

  const hookLengthOption = options.hookLength ?? ENGRAVING_STYLE.beam.minLength;
  const wide = options.wideBeams === true;
  const wideDistance = options.wideDistance ?? ENGRAVING_STYLE.beam.wideDistance;
  const lines: string[] = [];
  for (const segment of segments) {
    const anchorX = stemXs[segment.fromIndex];
    if (anchorX === undefined) continue;
    let x1 = anchorX;
    let x2 = stemXs[segment.toIndex] ?? anchorX;
    if (segment.hook !== undefined) {
      // A hook grows OUTWARD from its own stem -- backward from it,
      // forward past it -- never across it.
      const hookLength = wide ? Math.max(hookLengthOption, wideDistance) : hookLengthOption;
      if (segment.hook === 'backward') {
        x2 = anchorX;
        x1 = anchorX - hookLength;
      } else {
        x1 = anchorX;
        x2 = anchorX + hookLength;
      }
    } else if (wide && Math.abs(x2 - x1) < wideDistance) {
      // Too short to read: grow both ends by half the shortfall, so the
      // beam keeps its own centre rather than drifting off its stems.
      const grow = (wideDistance - Math.abs(x2 - x1)) / 2;
      const direction = x2 >= x1 ? 1 : -1;
      x1 -= grow * direction;
      x2 += grow * direction;
    }

    const offset = (segment.level - 1) * centerStep * towardNotehead;
    const y1 = beamYAtX(shape, x1) + offset;
    const y2 = beamYAtX(shape, x2) + offset;

    if (shape.style === 'curved') {
      const midX = (x1 + x2) / 2;
      const midY = (y1 + y2) / 2;
      // Bows gently away from the noteheads (opposite the stem direction) for a curved-style beam -- a rendering choice, not an engraving convention (see PLAN.md §9.13).
      const bow = (options.style ?? ENGRAVING_STYLE).beam.curveBow * -towardNotehead;
      lines.push(
        svgPath(
          `M ${svgNumber(x1)} ${svgNumber(y1)} Q ${svgNumber(midX)} ${svgNumber(midY + bow)} ${svgNumber(x2)} ${svgNumber(y2)}`,
          strokedShapeAttributes({ color, thickness }),
        ),
      );
    } else {
      lines.push(svgLine(x1, y1, x2, y2, strokeAttributes({ color, thickness })));
    }
  }

  return svgGroup(lines);
}
