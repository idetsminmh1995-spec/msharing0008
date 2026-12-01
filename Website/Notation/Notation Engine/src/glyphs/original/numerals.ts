/**
 * Part W.3: the numeral family.
 *
 * Time signatures are the glyphs a score shows more often than any other --
 * every system, every measure change -- and they were the largest single
 * gap in the coverage report (66 of 68 fixtures still reached for the font
 * to get a "4").
 *
 * The digits are drawn as a stroke family rather than as ten separate
 * outlines, for the same reason a type designer draws a family and not ten
 * unrelated shapes: one pen width, one height, one set of terminals is what
 * makes them read as the same numerals. Every stroke is 0.26 spaces wide
 * with round caps, every digit stands two staff spaces tall above the
 * baseline, and the box is 0.9 wide so a two-digit signature has an even
 * pair.
 */
import type { GlyphStroke, OriginalGlyphDefinition } from './types.js';
import { ellipsePath, pathBBox, polylinePath, transformPath } from './design.js';

const DIGIT_STROKE = 0.26;
const DIGIT_WIDTH = 0.9;

/** One digit: its strokes, in staff spaces, standing on the baseline (y = 0). */
interface DigitArt {
  readonly id: string;
  readonly smuflName: string;
  readonly strokes: readonly string[];
  readonly aliases?: readonly string[];
}

const DIGITS: readonly DigitArt[] = [
  {
    id: 'msharing.timeSignature.0',
    smuflName: 'timeSig0',
    strokes: [ellipsePath(0.45, 1.0, 0.3, 0.86)],
  },
  {
    id: 'msharing.timeSignature.1',
    smuflName: 'timeSig1',
    strokes: [
      polylinePath([
        [0.2, 1.52],
        [0.47, 1.92],
        [0.47, 0.12],
      ]),
      polylinePath([
        [0.18, 0.12],
        [0.76, 0.12],
      ]),
    ],
  },
  {
    id: 'msharing.timeSignature.2',
    smuflName: 'timeSig2',
    strokes: [
      'M0.13 1.5Q0.13 1.94 0.45 1.94Q0.77 1.94 0.77 1.48Q0.77 1.12 0.5 0.82L0.14 0.12',
      polylinePath([
        [0.14, 0.12],
        [0.82, 0.12],
      ]),
    ],
  },
  {
    id: 'msharing.timeSignature.3',
    smuflName: 'timeSig3',
    aliases: ['tuplet3'],
    strokes: [
      'M0.15 1.62Q0.19 1.94 0.46 1.94Q0.74 1.94 0.74 1.56Q0.74 1.2 0.44 1.1' +
        'Q0.79 1.02 0.79 0.54Q0.79 0.06 0.45 0.06Q0.16 0.06 0.11 0.4',
    ],
  },
  {
    id: 'msharing.timeSignature.4',
    smuflName: 'timeSig4',
    strokes: [
      polylinePath([
        [0.63, 0.12],
        [0.63, 1.94],
      ]),
      polylinePath([
        [0.63, 1.94],
        [0.09, 0.6],
        [0.87, 0.6],
      ]),
    ],
  },
  {
    id: 'msharing.timeSignature.5',
    smuflName: 'timeSig5',
    strokes: [
      polylinePath([
        [0.78, 1.92],
        [0.28, 1.92],
        [0.24, 1.12],
      ]),
      'M0.24 1.12Q0.46 1.24 0.62 1.1Q0.84 0.92 0.84 0.6Q0.84 0.06 0.45 0.06Q0.2 0.06 0.12 0.32',
    ],
  },
  {
    id: 'msharing.timeSignature.6',
    smuflName: 'timeSig6',
    strokes: [
      'M0.7 1.88Q0.25 1.72 0.21 0.9Q0.19 0.06 0.47 0.06' +
        'Q0.79 0.06 0.79 0.58Q0.79 1.1 0.45 1.1Q0.26 1.1 0.21 0.9',
    ],
  },
  {
    id: 'msharing.timeSignature.7',
    smuflName: 'timeSig7',
    strokes: [
      polylinePath([
        [0.12, 1.92],
        [0.8, 1.92],
        [0.38, 0.1],
      ]),
    ],
  },
  {
    id: 'msharing.timeSignature.8',
    smuflName: 'timeSig8',
    strokes: [ellipsePath(0.45, 1.48, 0.26, 0.44), ellipsePath(0.45, 0.5, 0.31, 0.48)],
  },
  {
    id: 'msharing.timeSignature.9',
    smuflName: 'timeSig9',
    strokes: [
      'M0.2 0.12Q0.65 0.28 0.69 1.1Q0.71 1.94 0.43 1.94' +
        'Q0.11 1.94 0.11 1.42Q0.11 0.9 0.45 0.9Q0.64 0.9 0.69 1.1',
    ],
  },
];

export const NUMERAL_GLYPHS: readonly OriginalGlyphDefinition[] = DIGITS.map((digit) => ({
  id: digit.id,
  category: 'timeSignature',
  status: 'implemented',
  smuflName: digit.smuflName,
  ...(digit.aliases === undefined ? {} : { smuflAliases: digit.aliases }),
  description: `Time-signature digit ${digit.smuflName.replace('timeSig', '')}: one stroke family, two staff spaces tall.`,
  advanceWidth: DIGIT_WIDTH,
  strokes: digit.strokes.map((path) => ({ path, width: DIGIT_STROKE })),
}));

/**
 * Part W Phase 1: the circled string numbers, `guitarString0`..`13`.
 *
 * `<notations><technical><string>` says which string a note is played on.
 * MusicXML 4.0's own reference gives its purpose as "tablature notation,
 * regular notation", and on a STANDARD staff the numeral must be CIRCLED:
 * an uncircled numeral there means a left-hand fingering, so the ring is
 * what tells the two apart. (On a tab staff the line already is the
 * string, so the mark is not drawn there -- see the renderer.)
 *
 * The numeral inside the ring is the time-signature digit family reused at
 * 45%, not a second set of digits: a "3" is the same three strokes whether
 * it stands in a meter or a string number, and drawing it twice would be
 * two sources of truth for one shape.
 *
 * The ring is one fill with two contours and `evenodd`, the same
 * construction the hollow noteheads use: the inner ellipse removes the
 * middle, so the ink that remains is an outline.
 */
const STRING_RING_RADIUS = 0.62;
const STRING_RING_WEIGHT = 0.1;
const STRING_DIGIT_SCALE = 0.45;
/** Two digits need a wider ring; one digit stays circular. */
const STRING_RING_TWO_DIGIT_RX = 0.95;

/**
 * One digit's strokes moved into the ring: scaled about its ink centre, then
 * shifted so that centre lands on `centreX`.
 */
function circledDigitStrokes(digit: DigitArt, centreX: number): readonly GlyphStroke[] {
  const boxes = digit.strokes.map((path) => pathBBox(path));
  const box = {
    minX: Math.min(...boxes.map((b) => b.minX)),
    minY: Math.min(...boxes.map((b) => b.minY)),
    maxX: Math.max(...boxes.map((b) => b.maxX)),
    maxY: Math.max(...boxes.map((b) => b.maxY)),
  };
  const digitCentreX = (box.minX + box.maxX) / 2;
  const digitCentreY = (box.minY + box.maxY) / 2;
  return digit.strokes.map((path) => ({
    path: transformPath(path, {
      scale: STRING_DIGIT_SCALE,
      dx: centreX - digitCentreX * STRING_DIGIT_SCALE,
      dy: -digitCentreY * STRING_DIGIT_SCALE,
    }),
    width: DIGIT_STROKE * STRING_DIGIT_SCALE,
  }));
}

/** Strings 0-13 -- SMuFL's whole `guitarString` family, so nothing in it is a gap. */
const STRING_NUMBERS: readonly number[] = Array.from({ length: 14 }, (_, index) => index);

export const STRING_NUMBER_GLYPHS: readonly OriginalGlyphDefinition[] = STRING_NUMBERS.map(
  (number) => {
    const digits = String(number)
      .split('')
      .map((character) => {
        const digit = DIGITS.find((d) => d.smuflName === `timeSig${character}`);
        if (digit === undefined) throw new Error(`no digit artwork for "${character}"`);
        return digit;
      });
    const twoDigits = digits.length > 1;
    const radiusX = twoDigits ? STRING_RING_TWO_DIGIT_RX : STRING_RING_RADIUS;
    // Two numerals sit either side of the centre, each on its own axis.
    const step = twoDigits ? radiusX * 0.45 : 0;
    return {
      id: `msharing.stringNumber.${number}`,
      category: 'timeSignature',
      status: 'implemented',
      smuflName: `guitarString${number}`,
      description: `Circled string number ${number}: which string a note is played on, in standard notation.`,
      advanceWidth: radiusX * 2,
      anchors: { stringNumberCenter: [0, 0] },
      fills: [
        ellipsePath(0, 0, radiusX, STRING_RING_RADIUS),
        ellipsePath(0, 0, radiusX - STRING_RING_WEIGHT, STRING_RING_RADIUS - STRING_RING_WEIGHT),
      ],
      fillRule: 'evenodd',
      strokes: digits.flatMap((digit, index) =>
        circledDigitStrokes(digit, twoDigits ? (index === 0 ? -step : step) : 0),
      ),
    } satisfies OriginalGlyphDefinition;
  },
);
