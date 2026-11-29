import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import type { ResolvedStyle } from '../config/style.js';

/**
 * §9.20's `<wavy-line>`: the extension a trill (or a mordent) is played
 * for. A SPAN, like a slur -- it begins at one note and ends at another,
 * and what it draws depends on both ends -- but unlike a slur it never
 * arcs and never changes side: it is a zigzag at one constant height,
 * carrying the ornament's own meaning across the notes it covers.
 *
 * Modelled on Bravura's `wiggle` glyph (one wave = 1 staff space wide,
 * 0.35 tall) but DRAWN rather than tiled: a span is an arbitrary length,
 * and tiling a glyph leaves either a gap or an overhang at the end. This
 * engine's rule is the one a sample-accurate engraver uses: fit a whole
 * number of half-waves into the span, and let the amplitude stay the
 * style's number, so every trill extension in a score looks the same
 * however long it is.
 */
export interface WavyLineShape {
  readonly startX: number;
  readonly endX: number;
  /** The centre line the wave swings about, in the caller's own y. */
  readonly y: number;
  readonly amplitude: number;
  /**
   * One HALF-wave's width, after fitting: a whole number of half-waves
   * covers `endX - startX`, so the span's two ends both touch the centre
   * line and the last crest is never cut in half.
   */
  readonly halfWave: number;
}

/**
 * How short a span may be and still read as a wave. Below one full
 * wavelength the zigzag would be a squiggle that says nothing; MusicXML's
 * own answer for a zero-length `<wavy-line>` start/stop pair is to draw
 * nothing at all, so the shape declines rather than degenerating.
 */
export function computeWavyLineShape(
  startX: number,
  endX: number,
  y: number,
  style: ResolvedStyle = ENGRAVING_STYLE,
): WavyLineShape | undefined {
  const span = endX - startX;
  const wavelength = style.ornament.wavyWavelength;
  if (!(span >= wavelength) || !(wavelength > 0)) return undefined;
  const halfWaves = Math.max(2, Math.round(span / (wavelength / 2)));
  return {
    startX,
    endX,
    y,
    amplitude: style.ornament.wavyAmplitude,
    halfWave: span / halfWaves,
  };
}

/**
 * The wave as an SVG path: alternating quadratic arcs above and below the
 * centre line, each control point at the full amplitude, so the crests are
 * exactly `amplitude` away from the line -- a quadratic Bezier reaches half
 * its control point's offset, so the control sits at twice that.
 */
export function wavyLinePath(
  shape: WavyLineShape,
  format: (value: number) => string = String,
): string {
  const control = shape.amplitude * 2;
  const segments: string[] = [`M ${format(shape.startX)} ${format(shape.y)}`];
  let x = shape.startX;
  let up = true;
  // A guard, not a rule: the fit above makes this terminate at endX, and a
  // path that somehow did not would still stop rather than run forever.
  for (let guard = 0; x < shape.endX - 1e-9 && guard < 10000; guard++) {
    const next = Math.min(x + shape.halfWave, shape.endX);
    const cx = (x + next) / 2;
    const controlY = shape.y - (up ? control : -control);
    segments.push(`Q ${format(cx)} ${format(controlY)} ${format(next)} ${format(shape.y)}`);
    x = next;
    up = !up;
  }
  return segments.join(' ');
}
