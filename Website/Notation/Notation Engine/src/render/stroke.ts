import type { SvgAttributes } from './svg-primitives.js';

/**
 * What a stroked line is made of: an ink colour and a width.
 *
 * Twelve option interfaces in `render/` spelled this pair out themselves
 * -- a stem, a beam, a hairpin, a pedal line, a slide, a bracket, a
 * ledger line, a tuplet bracket, a cursor, an arpeggio, a lyric extender.
 * Every one of them asked the theme the same question and every one of
 * them had to remember the same rule: the width comes from `lineWidth()`,
 * so a file's `<line-width>` and `minStrokeWidth` both apply.
 *
 * Stated once, a caller that draws a line cannot quietly pass a raw
 * number where a resolved width belongs without the name of the field
 * telling it so.
 */
export interface LineInkOptions {
  readonly color: string;
  /** Stroke width in staff spaces, resolved from `lineWidth()` or the geometry it was handed. */
  readonly thickness: number;
}

export interface StrokeOptions extends LineInkOptions {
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

export interface StrokedShapeOptions extends StrokeOptions {
  /**
   * `round` for a path that turns sharply -- an arpeggio's zigzag or a
   * glissando's wave. A mitre join grows a spike on the outside of every
   * turn, which on a 0.16-space stroke is a visible burr.
   */
  readonly join?: 'round' | 'miter';
  /** A dash pattern, in staff spaces: `[on, off]`. */
  readonly dash?: readonly [number, number];
}

/**
 * The attributes of an open, stroked, unfilled shape -- a path, a rect
 * outline, a squiggle.
 *
 * `fill: 'none'` is the part that used to be forgotten. An SVG path fills
 * black by default, so a stroked path with no `fill` attribute draws a
 * solid blob behind its own stroke; every site that wanted a line had to
 * remember to say "not filled" for itself, and one that forgot looked
 * correct until the shape curved back on itself. Now the unfilled-ness
 * and the stroke are one decision, so a stroked shape cannot be
 * accidentally filled.
 */
export function strokedShapeAttributes(options: StrokedShapeOptions): SvgAttributes {
  const attrs: Record<string, string | number> = {
    fill: 'none',
    ...strokeAttributes(options),
  };
  if (options.join === 'round') attrs['stroke-linejoin'] = 'round';
  if (options.dash !== undefined) attrs['stroke-dasharray'] = options.dash.join(' ');
  return attrs;
}

/**
 * Every SMuFL `engravingDefaults` stroke key this engine resolves, and the
 * style leaf each one reads.
 *
 * A key is a name for a line's weight; the leaf is where that weight lives.
 * Keeping the two side by side is what lets a test walk the table and say
 * "nothing here is a number the renderer invented", and it is why a new
 * line weight is added to the table first and read through this map
 * second, never spelled as a literal at the call site.
 */
export const STROKE_STYLE_PATHS = {
  staffLineThickness: 'stroke.staff',
  stemThickness: 'stroke.stem',
  beamThickness: 'stroke.beam',
  legerLineThickness: 'stroke.leger',
  thinBarlineThickness: 'stroke.thinBarline',
  thickBarlineThickness: 'stroke.thickBarline',
  barlineSeparation: 'stroke.barlineSeparation',
  hBarThickness: 'stroke.hBar',
  bracketThickness: 'stroke.bracket',
  tupletBracketThickness: 'stroke.tupletBracket',
  hairpinThickness: 'stroke.hairpin',
  endingBarlineThickness: 'stroke.ending',
  octaveLineThickness: 'stroke.octaveLine',
  pedalLineThickness: 'stroke.pedalLine',
  lyricLineThickness: 'stroke.lyricLine',
  slideThickness: 'stroke.slide',
  slurMidThickness: 'stroke.slurMiddle',
  tieMidThickness: 'stroke.tieMiddle',
  repeatBarlineDotSeparation: 'stroke.repeatDot',
  dashLength: 'stroke.dashLength',
  gapLength: 'stroke.gapLength',
} as const satisfies Record<string, `stroke.${string}`>;
