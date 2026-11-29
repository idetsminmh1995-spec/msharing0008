import type { WavyLineShape } from '../geometry/wavy-line.js';
import { wavyLinePath } from '../geometry/wavy-line.js';
import { svgPath, svgNumber } from './svg-primitives.js';

export interface RenderWavyLineOptions {
  readonly color: string;
  /** `style.ornament.wavyLineWidth` by default at the call site. */
  readonly thickness: number;
}

/**
 * Draws §9.20's `<wavy-line>` as a stroked zigzag -- a thin unfilled path,
 * unlike a slur or a tie, which are filled tapered lenses. The difference
 * is not stylistic: a trill extension has no taper in any engraved score,
 * it is the same hairline for its whole length, so a stroked path is what
 * states that, and it also keeps the wave crisp at any span length.
 */
export function renderWavyLine(shape: WavyLineShape, options: RenderWavyLineOptions): string {
  return svgPath(wavyLinePath(shape, svgNumber), {
    fill: 'none',
    stroke: options.color,
    'stroke-width': svgNumber(options.thickness),
    'stroke-linecap': 'round',
  });
}
