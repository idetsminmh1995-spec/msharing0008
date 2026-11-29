import type { SvgAttributes } from './svg-primitives.js';

export interface StrokeOptions {
  readonly color: string;
  /** Stroke width in staff spaces. Every caller resolves it from `lineWidth()` or the geometry it was handed. */
  readonly thickness: number;
  /** `round` for a stroke that ends in mid-air (a slide, an arpeggio squiggle, a cursor), where a butt end would look cut off. Omitted for a line that meets something. */
  readonly cap?: 'round' | 'butt';
}

/**
 * The stroke attributes for one drawn line.
 *
 * A stroked line in this engine is always the same two facts -- a colour
 * and a width -- and every site that draws one used to spell both out.
 * That is how a cursor and an arpeggio squiggle ended up `round`-capped
 * while a slide, drawn by the same kind of code, was not: the cap was a
 * third fact that each site decided for itself, silently.
 *
 * It is an explicit option here, so a site that wants a round end says so
 * and every other site is capped the way every other line is.
 */
export function strokeAttributes(options: StrokeOptions): SvgAttributes {
  const attrs: Record<string, string | number> = {
    stroke: options.color,
    'stroke-width': options.thickness,
  };
  if (options.cap === 'round') attrs['stroke-linecap'] = 'round';
  return attrs;
}
