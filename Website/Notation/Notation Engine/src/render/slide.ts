import type { SlideShape } from '../geometry/slide.js';
import { svgPath, svgNumber } from './svg-primitives.js';
import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';
import type { ResolvedStyle } from '../config/style.js';
import { spanWidth } from '../geometry/span.js';
import { strokedShapeAttributes, type LineInkOptions } from './stroke.js';
export interface RenderSlideOptions extends LineInkOptions {
  /**
   * The caller's resolved style. A glissando's wave is built from
   * `slide.spacesPerWave`, `slide.maxAmplitude`, `slide.minAmplitude`,
   * `slide.amplitudeSpanDivisor`, `slide.minSteps` and
   * `slide.staffSpacesPerStep`, and all six were read off the frozen
   * table -- so every one of them accepted a host's value and drew the
   * house wave anyway.
   */
  readonly style?: ResolvedStyle;
}
/** Draws a straight slash for <slide>; glissando is visibly distinct with a fine wave. */
export function renderSlide(shape: SlideShape, options: RenderSlideOptions): string {
  const n = svgNumber;
  if (shape.kind === 'slide')
    return svgPath(
      `M ${n(shape.startX)} ${n(shape.startY)} L ${n(shape.endX)} ${n(shape.endY)}`,
      strokedShapeAttributes({ ...options, cap: 'round' }),
    );
  const dx = spanWidth(shape),
    dy = shape.endY - shape.startY;
  const {
    spacesPerWave,
    maxAmplitude,
    minAmplitude,
    amplitudeSpanDivisor,
    minSteps,
    staffSpacesPerStep,
  } = (options.style ?? ENGRAVING_STYLE).slide;
  const steps = Math.max(minSteps, Math.ceil(dx / staffSpacesPerStep));
  const amp = Math.min(maxAmplitude, Math.max(minAmplitude, dx / amplitudeSpanDivisor));
  const pts = [`M ${n(shape.startX)} ${n(shape.startY)}`];
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const x = shape.startX + dx * t;
    const y =
      shape.startY + dy * t + Math.sin(t * Math.PI * 2 * Math.max(1, dx / spacesPerWave)) * amp;
    pts.push(`L ${n(x)} ${n(y)}`);
  }
  // A near-zero dash keeps a long glissando's wave from being simplified
  // away by a renderer that treats it as a nearly-straight line.
  return svgPath(
    pts.join(' '),
    strokedShapeAttributes({ ...options, cap: 'round', dash: [0.01, 0] }),
  );
}
