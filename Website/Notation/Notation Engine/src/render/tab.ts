import { getGlyph } from '../glyphs/glyph-table.js';
import { glyphInk } from '../geometry/glyph-metrics.js';
import { hasBackground, svgGlyphText, svgRect } from './svg-primitives.js';
import { ENGRAVING_STYLE } from '../notation-defaults/engraving-style.js';

export interface RenderTabNumberOptions {
  readonly x: number;
  /** The Y of the string's own line -- the digits sit centred ON it. */
  readonly y: number;
  readonly color: string;
  /**
   * Page colour, painted as a small rectangle behind the digits so the
   * staff line does not run through them. Real engraving BREAKS the line
   * instead; masking achieves the same visual result without the
   * renderer having to know every number's position before it draws the
   * staff, which the current per-measure draw order doesn't allow.
   */
  /**
   * What the mask behind the digits is painted in -- the page's own
   * background, so the string line appears to break for them.
   *
   * `'none'`/`'transparent'` draws NO mask, and the string line then
   * runs straight through the digits. That is the honest outcome of a
   * transparent render: the engine cannot paint over a line in a colour
   * it does not know. `renderFromMusicXml` reports
   * `TAB_MASK_ON_TRANSPARENT_BACKGROUND` when it happens rather than
   * leaving the reader to notice.
   */
  readonly backgroundColor: string;
  readonly fontFamily: string;
}

interface TabGlyphMetrics {
  readonly advanceWidth: number;
  readonly inkLeft: number;
  readonly inkRight: number;
  readonly inkTop: number;
  readonly inkBottom: number;
}

/** Both font advance and ink bounds are required; one must not be inferred from the other. */
function tabGlyphMetrics(glyphName: string): TabGlyphMetrics {
  const glyph = getGlyph(glyphName);
  if (glyph === undefined) throw new Error(`No glyph found for tab digit "${glyphName}"`);
  if (glyph.advanceWidth === undefined || glyph.bBox === undefined) {
    throw new Error(`Incomplete Bravura metrics for tab digit "${glyphName}"`);
  }
  const ink = glyphInk(glyphName);
  return {
    advanceWidth: glyph.advanceWidth,
    inkLeft: ink.left,
    inkRight: ink.right,
    inkTop: ink.top,
    inkBottom: ink.bottom,
  };
}

/** Vertical half-height of the mask, in staff spaces -- enough to clear the digits without eating the neighbouring lines. */
const MASK_HALF_HEIGHT = ENGRAVING_STYLE.tab.maskHalfHeight;
/** Horizontal padding either side of the digits, so the line stops slightly clear of the glyphs. */
const MASK_PADDING = ENGRAVING_STYLE.tab.maskPadding;

/**
 * Draws a fret number on its string's line: a background-coloured mask
 * to interrupt the line, then the digit glyphs centred on it. Glyph origins
 * advance by Bravura's actual hmtx-derived advance widths; centring and the
 * mask use the combined ink bounds, which are a different metric. The ink is
 * centred on the line vertically as well as horizontally, so the baseline
 * sits half a digit's ink height below the line rather than on it.
 */
export function renderTabNumber(
  glyphNames: readonly string[],
  options: RenderTabNumberOptions,
): string {
  if (glyphNames.length === 0) return '';
  const metrics = glyphNames.map(tabGlyphMetrics);
  let pen = 0;
  let inkLeft = Number.POSITIVE_INFINITY;
  let inkRight = Number.NEGATIVE_INFINITY;
  let inkTop = Number.NEGATIVE_INFINITY;
  let inkBottom = Number.POSITIVE_INFINITY;
  for (const metric of metrics) {
    inkLeft = Math.min(inkLeft, pen + metric.inkLeft);
    inkRight = Math.max(inkRight, pen + metric.inkRight);
    inkTop = Math.max(inkTop, metric.inkTop);
    inkBottom = Math.min(inkBottom, metric.inkBottom);
    pen += metric.advanceWidth;
  }
  const inkWidth = inkRight - inkLeft;
  const originX = options.x - (inkLeft + inkRight) / 2;
  // A fret digit's ink sits entirely ABOVE its own baseline, so a baseline
  // placed on the string line leaves the number floating over the line
  // instead of through it. Centring the INK on the line -- which is what the
  // mask and a reader's eye both assume -- means moving the baseline down by
  // half the digits' own ink height.
  const baselineY = options.y + (inkTop + inkBottom) / 2;

  const parts: string[] = hasBackground(options.backgroundColor)
    ? [
        svgRect(
          originX + inkLeft - MASK_PADDING,
          options.y - MASK_HALF_HEIGHT,
          inkWidth + MASK_PADDING * 2,
          MASK_HALF_HEIGHT * 2,
          { fill: options.backgroundColor },
        ),
      ]
    : [];

  let cursorX = originX;
  glyphNames.forEach((name, i) => {
    const glyph = getGlyph(name);
    if (glyph === undefined) {
      throw new Error(`No glyph found for tab digit "${name}"`);
    }
    parts.push(
      svgGlyphText(cursorX, baselineY, glyph.char, options.fontFamily, { fill: options.color }),
    );
    cursorX += metrics[i]?.advanceWidth ?? 0;
  });

  return parts.join('\n');
}
