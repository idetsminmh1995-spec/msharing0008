export type BarlineType =
  | 'single'
  | 'double'
  | 'final'
  | 'repeatBegin'
  | 'repeatEnd'
  | 'repeatBoth'
  | 'dashed'
  | 'dotted'
  | 'heavy'
  | 'heavyHeavy'
  | 'heavyLight'
  | 'tick'
  | 'short'
  | 'none';

/** One drawable piece of a barline -- either a plain/dashed vertical line at a given thickness, or a repeat-dot pair. */
export type BarlineStroke =
  | { readonly kind: 'line'; readonly x: number; readonly thickness: number }
  | {
      readonly kind: 'dashedLine';
      readonly x: number;
      readonly thickness: number;
      readonly dashLength: number;
      readonly gapLength: number;
    }
  | { readonly kind: 'dots'; readonly x: number }
  /** A "tick" barline: a short stroke hanging from the staff's TOP line. */
  | {
      readonly kind: 'tick';
      readonly x: number;
      readonly thickness: number;
      readonly length: number;
    };

export interface BarlineGeometry {
  readonly type: BarlineType;
  readonly strokes: readonly BarlineStroke[];
  /** Total horizontal extent of this barline, in staff-space units. */
  readonly width: number;
}

/**
 * The engraving metrics a barline's geometry is built from -- all of
 * these come straight from Phase 5's real Bravura getEngravingDefaults()
 * (thinBarlineThickness, thickBarlineThickness, barlineSeparation,
 * repeatBarlineDotSeparation, dashedBarlineDashLength/GapLength) plus the
 * repeatDot glyph's own real width (Phase 5's getGlyph('repeatDot').bBox).
 */
export interface BarlineEngravingMetrics {
  readonly thinThickness: number;
  readonly thickThickness: number;
  readonly separation: number;
  /**
   * The gap inside an END barline (final, heavy-heavy, heavy-light).
   *
   * A double barline's gap and a final barline's gap are two different
   * house numbers even though they are usually equal: the first says "a
   * new section starts here", the second "the piece ends here". Keeping
   * one number for both meant `barline.endDistance` was settable and
   * inert. Absent, it is the ordinary separation.
   */
  readonly endSeparation?: number | undefined;
  readonly dotWidth: number;
  readonly dashLength: number;
  readonly gapLength: number;
  /** How far a `tick` barline hangs down from the staff's top line. */
  readonly tickLength: number;
}

/**
 * Resolves the six numbers every barline is built from, once.
 *
 * The renderer used to compute these at TWO call sites, and they were not
 * the same arithmetic: the header (which reserves room for a repeat-begin
 * so the first note clears its dots) read `ENGRAVING_STYLE.stroke.*`,
 * while the drawing site spelled the same strokes out as bare literals
 * (`0.16`, `0.5`, `0.4`). Two spellings of one measurement is a standing
 * invitation to drift, and this one has teeth: the reserved width is what
 * stands between a repeat barline's dots and the first note drawn after
 * them.
 *
 * Priority per stroke is the engine-wide one -- the file's own
 * `<line-width>`, then the font's `engravingDefaults`, then the house
 * number -- with every stroke floored at `minStrokeWidth`.
 */
export interface BarlineMetricsInput {
  /** The file's own `<line-width>` for the thin stroke, if it stated one. */
  readonly statedThin?: number | undefined;
  /** The file's own `<line-width>` for the thick stroke, if it stated one. */
  readonly statedThick?: number | undefined;
  /** The font's `engravingDefaults` reader. */
  readonly fontDefault: (key: string) => number | undefined;
  /** The house numbers, in staff spaces. */
  readonly style: {
    readonly thin: number;
    readonly thick: number;
    readonly separation: number;
    readonly endSeparation: number;
    readonly dot: number;
    readonly dashLength: number;
    readonly gapLength: number;
    readonly tickLength: number;
  };
  /**
   * The caller's `config.style.stroke.*` overrides, if any.
   *
   * Above the FONT and below the FILE: a score's own `<line-width>` is the
   * authority on that score, a host's style is a house preference, and the
   * font's metadata sits below the host. `undefined` means "not
   * overridden", which is what keeps a default style value from silently
   * outranking the font the engine was handed.
   */
  readonly styled?: {
    readonly thin?: number | undefined;
    readonly thick?: number | undefined;
    readonly separation?: number | undefined;
    readonly endSeparation?: number | undefined;
    readonly dot?: number | undefined;
    readonly dashLength?: number | undefined;
    readonly gapLength?: number | undefined;
    readonly tickLength?: number | undefined;
  };
  readonly minStrokeWidth: number;
}

export function barlineEngravingMetrics(input: BarlineMetricsInput): BarlineEngravingMetrics {
  const { fontDefault, style, minStrokeWidth } = input;
  const floored = (value: number): number => Math.max(value, minStrokeWidth);
  // Every metric that has a `styled` sibling reads it. Leaving one out
  // made `config.style.barline.doubleDistance` (and the dashed barline's
  // two lengths) settable, documented as supported, and inert -- the
  // override was handed to this function and then never consulted.
  return {
    thinThickness: floored(
      input.statedThin ?? input.styled?.thin ?? fontDefault('thinBarlineThickness') ?? style.thin,
    ),
    thickThickness: floored(
      input.statedThick ??
        input.styled?.thick ??
        fontDefault('thickBarlineThickness') ??
        style.thick,
    ),
    separation: input.styled?.separation ?? fontDefault('barlineSeparation') ?? style.separation,
    // No font key: SMuFL states one barline separation, and this engine's
    // house style says an end barline may differ from it.
    endSeparation: input.styled?.endSeparation ?? style.endSeparation ?? style.separation,
    dotWidth: input.styled?.dot ?? style.dot,
    dashLength:
      input.styled?.dashLength ?? fontDefault('dashedBarlineDashLength') ?? style.dashLength,
    gapLength: input.styled?.gapLength ?? fontDefault('dashedBarlineGapLength') ?? style.gapLength,
    tickLength: input.styled?.tickLength ?? style.tickLength,
  };
}

/**
 * Builds the stroke sequence for any BarlineType. Every x-offset is
 * relative to the barline's own left edge (x=0) -- the renderer adds the
 * barline's actual position on the page.
 */
export function computeBarlineGeometry(
  type: BarlineType,
  metrics: BarlineEngravingMetrics,
): BarlineGeometry {
  const { thinThickness: thin, thickThickness: thick, separation: sep, dotWidth } = metrics;
  const endSep = metrics.endSeparation ?? sep;

  switch (type) {
    case 'single':
      return { type, strokes: [{ kind: 'line', x: 0, thickness: thin }], width: thin };

    case 'double': {
      const x2 = thin + sep;
      return {
        type,
        strokes: [
          { kind: 'line', x: 0, thickness: thin },
          { kind: 'line', x: x2, thickness: thin },
        ],
        width: x2 + thin,
      };
    }

    case 'final': {
      const x2 = thin + endSep;
      return {
        type,
        strokes: [
          { kind: 'line', x: 0, thickness: thin },
          { kind: 'line', x: x2, thickness: thick },
        ],
        width: x2 + thick,
      };
    }

    case 'repeatBegin': {
      // Thick line, thin line, then dots -- the dots point INTO the
      // repeated section that follows.
      const thinX = thick + sep;
      const dotsX = thinX + thin + sep;
      return {
        type,
        strokes: [
          { kind: 'line', x: 0, thickness: thick },
          { kind: 'line', x: thinX, thickness: thin },
          { kind: 'dots', x: dotsX },
        ],
        width: dotsX + dotWidth,
      };
    }

    case 'repeatEnd': {
      // Dots, then thin line, then thick line -- the dots point BACK at
      // the section that just played.
      const thinX = dotWidth + sep;
      const thickX = thinX + thin + sep;
      return {
        type,
        strokes: [
          { kind: 'dots', x: 0 },
          { kind: 'line', x: thinX, thickness: thin },
          { kind: 'line', x: thickX, thickness: thick },
        ],
        width: thickX + thick,
      };
    }

    case 'repeatBoth': {
      // A repeatEnd shape immediately followed by a repeatBegin shape,
      // with one more `separation` gap between the two thick lines.
      const thinX = dotWidth + sep;
      const thick1X = thinX + thin + sep;
      const thick2X = thick1X + thick + sep;
      const thin2X = thick2X + thick + sep;
      const dots2X = thin2X + thin + sep;
      return {
        type,
        strokes: [
          { kind: 'dots', x: 0 },
          { kind: 'line', x: thinX, thickness: thin },
          { kind: 'line', x: thick1X, thickness: thick },
          { kind: 'line', x: thick2X, thickness: thick },
          { kind: 'line', x: thin2X, thickness: thin },
          { kind: 'dots', x: dots2X },
        ],
        width: dots2X + dotWidth,
      };
    }

    case 'dashed':
      return {
        type,
        strokes: [
          {
            kind: 'dashedLine',
            x: 0,
            thickness: thin,
            dashLength: metrics.dashLength,
            gapLength: metrics.gapLength,
          },
        ],
        width: thin,
      };

    // A dotted barline is the dashed one with its dash shortened to the
    // stroke's own thickness -- a square dot. Sharing the stroke kind, and
    // the same gap, is what keeps the two lengths from drifting apart.
    case 'dotted':
      return {
        type,
        strokes: [
          {
            kind: 'dashedLine',
            x: 0,
            thickness: thin,
            dashLength: thin,
            gapLength: metrics.gapLength,
          },
        ],
        width: thin,
      };

    // `heavy`: one thick stroke, no thin companion. `heavy-heavy`: two
    // thick strokes. `heavy-light`: thick then thin -- `final`'s mirror,
    // which is what MusicXML's own `heavy-light` means.
    case 'heavy':
      return { type, strokes: [{ kind: 'line', x: 0, thickness: thick }], width: thick };

    case 'heavyHeavy': {
      const x2 = thick + endSep;
      return {
        type,
        strokes: [
          { kind: 'line', x: 0, thickness: thick },
          { kind: 'line', x: x2, thickness: thick },
        ],
        width: x2 + thick,
      };
    }

    case 'heavyLight': {
      const x2 = thick + endSep;
      return {
        type,
        strokes: [
          { kind: 'line', x: 0, thickness: thick },
          { kind: 'line', x: x2, thickness: thin },
        ],
        width: x2 + thin,
      };
    }

    // `tick` is thin, and short: the renderer hangs it from the staff's top
    // line instead of running it down to the bottom one, so its geometry
    // carries the length rather than the caller guessing.
    case 'tick':
      return {
        type,
        strokes: [{ kind: 'tick', x: 0, thickness: thin, length: metrics.tickLength }],
        width: thin,
      };

    // `short` is a plain thin line that reaches only the top staff of a
    // multi-staff part; the HEIGHT rule is the renderer's, the stroke is
    // the ordinary one.
    case 'short':
      return { type, strokes: [{ kind: 'line', x: 0, thickness: thin }], width: thin };

    // `none`: MusicXML's "draw no barline here". No strokes, no width --
    // so the header reserves no room for it either.
    case 'none':
      return { type, strokes: [], width: 0 };
  }
}

// ---- Bar/measure numbering (PLAN.md Phase 13's config-driven display) ----

import type { BarNumberDisplay } from '../config/config.js';

export type { BarNumberDisplay };

export interface BarNumberDecisionConfig {
  readonly display: BarNumberDisplay;
  readonly everyNBars?: number;
}

/**
 * Whether a bar number should be shown for this measure. `isSystemStart`
 * (whether this measure is the first on its line/system) is supplied by
 * the caller -- determining that is the layout engine's job (Phase 41/42's
 * `src/layout/page.ts`), not this function's; this is purely the display-mode
 * decision given that fact.
 */
export function shouldShowBarNumber(
  measureNumber: number,
  config: BarNumberDecisionConfig,
  isSystemStart: boolean,
): boolean {
  switch (config.display) {
    case 'off':
      return false;
    case 'everyBar':
      return true;
    case 'systemStart':
      return isSystemStart;
    case 'everyNBars': {
      const n = config.everyNBars ?? 1;
      if (!Number.isInteger(n) || n <= 0) return false;
      return (measureNumber - 1) % n === 0;
    }
  }
}
