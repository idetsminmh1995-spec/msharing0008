/**
 * Part W.2: original glyph artwork.
 *
 * Every path in this file was drawn for this engine. Nothing here is
 * traced, extracted or derived from another font: the shapes are built from
 * the primitives in `design.ts` (ellipses, spirals, tapered strokes,
 * rectangles) with numbers that mean something in staff spaces.
 *
 * Coordinates are staff spaces, y up, origin at the glyph's reference
 * point -- a notehead's centre, a clef's staff position, an accidental's
 * middle line. The renderer flips the axis once.
 *
 * A glyph may fill (closed outlines) or stroke (open curves such as a clef
 * spiral); both are listed so one shape can combine them without the
 * renderer having to guess.
 */
import type { OriginalGlyphDefinition } from './types.js';
import { DYNAMIC_GLYPHS } from './dynamics.js';
import { TEXT_SYMBOL_GLYPHS } from './text-symbols.js';
import { FINGERING_GLYPHS, PEDAL_GLYPHS, SYMBOL_GLYPHS } from './symbols.js';
import { NUMERAL_GLYPHS, STRING_NUMBER_GLYPHS } from './numerals.js';
import { FAMILY_GLYPHS } from './families.js';
import {
  STEM_THICKNESS,
  ellipsePath,
  polylinePath,
  rectPath,
  spiralPath,
  taperedStrokePath,
} from './design.js';

export type {
  GlyphCategory,
  GlyphRenderContext,
  GlyphStatus,
  GlyphStroke,
  OriginalGlyphDefinition,
  OriginalGlyphRegistryEntry,
} from './types.js';

const polygon = (points: readonly (readonly [number, number])[]): string =>
  `${polylinePath(points)}Z`;

const noteheadAnchors = {
  noteheadCenter: [0, 0],
  stemUpSE: [0.59, 0],
  stemDownNW: [-0.59, 0],
  ledgerLineCenter: [0, 0],
  beamAttachUp: [0.59, 0],
  beamAttachDown: [-0.59, 0],
  opticalCenter: [0, 0],
} as const satisfies Readonly<Record<string, readonly [number, number]>>;

const hollowNotehead = (rx: number, ry: number): readonly string[] => [
  ellipsePath(0, 0, rx, ry),
  ellipsePath(0, 0, rx - 0.17, ry - 0.17),
];

/** A flat's bowl: a filled crescent hanging from the top of the stem. */
const flatBowl = (x: number): readonly string[] => [
  `M${x} 0.45Q${x + 0.42} 0.3 ${x + 0.42} -0.02Q${x + 0.42} -0.3 ${x + 0.02} -0.3` +
    `Q${x + 0.2} -0.18 ${x + 0.2} -0.02Q${x + 0.2} 0.18 ${x} 0.3Z`,
];

const flagCrescent = (top: number): string =>
  `M0 ${top}Q0.42 ${top - 0.22} 0.5 ${top - 0.62}Q0.52 ${top - 0.95} 0.34 ${top - 1.1}` +
  `Q0.42 ${top - 0.75} 0.3 ${top - 0.5}Q0.2 ${top - 0.32} 0.08 ${top - 0.22}Z`;

const flagCrescentDown = (top: number): string =>
  `M0 ${top}Q0.42 ${top + 0.22} 0.5 ${top + 0.62}Q0.52 ${top + 0.95} 0.34 ${top + 1.1}` +
  `Q0.42 ${top + 0.75} 0.3 ${top + 0.5}Q0.2 ${top + 0.32} 0.08 ${top + 0.22}Z`;

export const ORIGINAL_GLYPHS: readonly OriginalGlyphDefinition[] = [
  ...NUMERAL_GLYPHS,
  ...STRING_NUMBER_GLYPHS,
  ...FAMILY_GLYPHS,
  ...SYMBOL_GLYPHS,
  ...FINGERING_GLYPHS,
  ...PEDAL_GLYPHS,
  ...DYNAMIC_GLYPHS,
  ...TEXT_SYMBOL_GLYPHS,
  // ---------------------------------------------------------------- clefs
  {
    id: 'msharing.clef.g',
    category: 'clef',
    status: 'implemented',
    smuflName: 'gClef',
    description: 'Treble clef: a stem with a spiral head, hooked at the foot.',
    advanceWidth: 1.3,
    anchors: { staffReference: [0, 0], curlCenter: [0, 0.25] },
    fills: [
      taperedStrokePath([0.02, -1.55], [0.02, 1.45], STEM_THICKNESS, 0.7),
      taperedStrokePath([0.02, -1.55], [0.45, -1.2], STEM_THICKNESS, 0.5),
    ],
    strokes: [
      { path: spiralPath(0, 0.25, 0.6, 0.1, 1.15, 10), width: 0.13 },
      { path: 'M0.02 1.45Q0.2 1.62 0.36 1.42Q0.5 1.24 0.3 1.1', width: 0.12 },
    ],
  },
  {
    id: 'msharing.clef.f',
    category: 'clef',
    status: 'implemented',
    smuflName: 'fClef',
    description: 'Bass clef: a comma-shaped head with two dots.',
    advanceWidth: 1.35,
    anchors: { staffReference: [0, 0] },
    fills: [
      'M-0.05 0.55Q0.62 0.6 0.66 0.1Q0.68 -0.45 0.1 -0.62' +
        'Q0.35 -0.3 0.3 0.02Q0.26 0.34 -0.05 0.3Z',
      ellipsePath(0.86, 0.34, 0.11, 0.11),
      ellipsePath(0.86, -0.06, 0.11, 0.11),
    ],
  },
  {
    id: 'msharing.clef.c',
    category: 'clef',
    status: 'implemented',
    smuflName: 'cClef',
    description: 'C clef: two mirrored hooks meeting at a centre stem.',
    advanceWidth: 1.35,
    anchors: { staffReference: [0, 0] },
    fills: [
      taperedStrokePath([0, -1.05], [0, 1.05], STEM_THICKNESS, 0.9),
      // Two wedges on the stem's left, thickest where they bulge and thin at
      // the tips -- a crescent each, not a block, so the sign reads as a C.
      'M0 0.95C-0.4 0.98 -0.66 0.76 -0.62 0.5C-0.58 0.24 -0.36 0.1 0 0.1' +
        'L0 0.34C-0.22 0.36 -0.4 0.44 -0.42 0.56C-0.44 0.72 -0.24 0.82 0 0.78Z',
      'M0 -0.95C-0.4 -0.98 -0.66 -0.76 -0.62 -0.5C-0.58 -0.24 -0.36 -0.1 0 -0.1' +
        'L0 -0.34C-0.22 -0.36 -0.4 -0.44 -0.42 -0.56C-0.44 -0.72 -0.24 -0.82 0 -0.78Z',
    ],
  },
  {
    id: 'msharing.clef.percussion',
    category: 'clef',
    status: 'implemented',
    smuflName: 'unpitchedPercussionClef1',
    description: 'Percussion clef: two heavy vertical bars.',
    advanceWidth: 1.1,
    anchors: { staffReference: [0, 0] },
    fills: [rectPath(-0.32, -0.5, -0.16, 0.5), rectPath(0.16, -0.5, 0.32, 0.5)],
  },
  {
    id: 'msharing.clef.g.8vb',
    category: 'clef',
    status: 'implemented',
    smuflName: 'gClef8vb',
    description: 'Treble clef with a small 8 below, for octave-transposing parts.',
    advanceWidth: 1.5,
    anchors: { staffReference: [0, 0], curlCenter: [0, 0.25] },
    fills: [
      taperedStrokePath([0.02, -1.55], [0.02, 1.45], STEM_THICKNESS, 0.7),
      taperedStrokePath([0.02, -1.55], [0.45, -1.2], STEM_THICKNESS, 0.5),
    ],
    strokes: [
      { path: spiralPath(0, 0.25, 0.6, 0.1, 1.15, 10), width: 0.13 },
      { path: 'M0.02 1.45Q0.2 1.62 0.36 1.42Q0.5 1.24 0.3 1.1', width: 0.12 },
      // The 8 hangs under the curl, drawn as two loops of the same stroke as
      // the clef so it reads as a label rather than as a second clef.
      { path: ellipsePath(0.02, -1.98, 0.15, 0.17), width: 0.09 },
      { path: ellipsePath(0.02, -2.28, 0.16, 0.17), width: 0.09 },
    ],
  },

  // ------------------------------------------------------------- noteheads
  {
    id: 'msharing.notehead.filled',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadBlack',
    description: 'Filled notehead (quarter and shorter).',
    advanceWidth: 1.18,
    anchors: noteheadAnchors,
    fills: [ellipsePath(0, 0, 0.59, 0.5)],
  },
  {
    id: 'msharing.notehead.half',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadHalf',
    description: 'Hollow notehead (half note), drawn as a ring.',
    advanceWidth: 1.18,
    anchors: noteheadAnchors,
    fills: hollowNotehead(0.59, 0.5),
    fillRule: 'evenodd',
  },
  {
    id: 'msharing.notehead.whole',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadWhole',
    description: 'Whole-note head: a wide hollow oval.',
    advanceWidth: 1.58,
    anchors: { ...noteheadAnchors, stemUpSE: [0.79, 0], stemDownNW: [-0.79, 0] },
    fills: [ellipsePath(0, 0, 0.79, 0.5), ellipsePath(0, 0, 0.62, 0.33)],
    fillRule: 'evenodd',
  },
  {
    id: 'msharing.notehead.doubleWhole',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadDoubleWhole',
    description: 'Double whole note (breve): a hollow block between two bars.',
    advanceWidth: 1.72,
    anchors: noteheadAnchors,
    fills: [
      rectPath(-0.62, -0.5, 0.62, 0.5),
      rectPath(-0.46, -0.34, 0.46, 0.34),
      rectPath(-0.72, -0.5, -0.58, 0.5),
      rectPath(0.58, -0.5, 0.72, 0.5),
    ],
    fillRule: 'evenodd',
  },
  {
    id: 'msharing.notehead.x',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadXBlack',
    smuflAliases: ['noteheadXHalf', 'noteheadXWhole'],
    description: 'Cross notehead, used for percussion and spoken text.',
    advanceWidth: 1.24,
    anchors: noteheadAnchors,
    fills: [
      taperedStrokePath([-0.56, -0.44], [0.56, 0.44], 0.2, 0.8),
      taperedStrokePath([-0.56, 0.44], [0.56, -0.44], 0.2, 0.8),
    ],
  },
  {
    id: 'msharing.notehead.diamond',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadDiamondBlack',
    smuflAliases: ['noteheadDiamondHalf', 'noteheadDiamondWhole', 'noteheadDiamondBlackWide'],
    description: 'Diamond notehead (harmonics, guitar tablature).',
    advanceWidth: 1.3,
    anchors: noteheadAnchors,
    fills: [
      polygon([
        [0, 0.56],
        [0.62, 0],
        [0, -0.56],
        [-0.62, 0],
      ]),
    ],
  },
  {
    id: 'msharing.notehead.triangle',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadTriangleUpBlack',
    smuflAliases: ['noteheadTriangleUpHalf', 'noteheadTriangleUpWhole'],
    description: 'Triangle notehead, apex up (percussion).',
    advanceWidth: 1.3,
    anchors: noteheadAnchors,
    fills: [
      polygon([
        [0, 0.6],
        [0.62, -0.44],
        [-0.62, -0.44],
      ]),
    ],
  },
  {
    id: 'msharing.notehead.triangleDown',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadTriangleDownBlack',
    // Its own artwork, not an alias of the up triangle: MusicXML's
    // "inverted triangle" means the apex points DOWN, and reusing the up
    // shape drew the opposite of what the file asked for.
    smuflAliases: ['noteheadTriangleDownHalf', 'noteheadTriangleDownWhole'],
    description: 'Triangle notehead, apex down (MusicXML "inverted triangle").',
    advanceWidth: 1.3,
    anchors: noteheadAnchors,
    fills: [
      polygon([
        [0, -0.6],
        [0.62, 0.44],
        [-0.62, 0.44],
      ]),
    ],
  },
  {
    id: 'msharing.notehead.slash',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadSlashHorizontalEnds',
    smuflAliases: [
      'noteheadSlashVerticalEnds',
      'noteheadSlashWhiteHalf',
      'noteheadSlashWhiteWhole',
    ],
    description: 'Slash notehead (rhythm notation).',
    advanceWidth: 1.3,
    anchors: noteheadAnchors,
    fills: [rectPath(-0.6, -0.17, 0.6, 0.17)],
  },
  {
    id: 'msharing.notehead.cluster',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadClusterSquareWhite',
    description: 'Cluster notehead: a hollow square, the second-tone cluster sign.',
    advanceWidth: 1.2,
    anchors: noteheadAnchors,
    fills: [rectPath(-0.6, -0.45, 0.6, 0.45), rectPath(-0.44, -0.29, 0.44, 0.29)],
    fillRule: 'evenodd',
  },

  // ---------------------------------------------------------------- rests
  {
    id: 'msharing.rest.whole',
    category: 'rest',
    status: 'implemented',
    smuflName: 'restWhole',
    description: 'Whole rest: a block hanging below the fourth staff line.',
    advanceWidth: 1.26,
    anchors: { staffReference: [0, 0] },
    fills: [rectPath(-0.63, -0.5, 0.63, 0)],
  },
  {
    id: 'msharing.rest.half',
    category: 'rest',
    status: 'implemented',
    smuflName: 'restHalf',
    description: 'Half rest: a block sitting on the middle staff line.',
    advanceWidth: 1.26,
    anchors: { staffReference: [0, 0] },
    fills: [rectPath(-0.63, 0, 0.63, 0.5)],
  },
  {
    id: 'msharing.rest.quarter',
    category: 'rest',
    status: 'implemented',
    smuflName: 'restQuarter',
    description: 'Quarter rest: a single zigzag stroke.',
    advanceWidth: 1.06,
    anchors: { staffReference: [0, 0] },
    fills: [
      polygon([
        [0.3, 0.5],
        [0.02, 0.2],
        [0.3, 0.14],
        [-0.05, -0.18],
        [0.26, -0.26],
        [0.06, -0.5],
        [-0.1, -0.48],
        [0.1, -0.26],
        [-0.18, -0.16],
        [0.16, 0.08],
        [-0.08, 0.14],
        [0.2, 0.5],
      ]),
    ],
  },
  {
    id: 'msharing.rest.eighth',
    category: 'rest',
    status: 'implemented',
    smuflName: 'rest8th',
    description: 'Eighth rest: a slanted stem with one hook and a dot.',
    advanceWidth: 1.02,
    anchors: { staffReference: [0, 0] },
    fills: [
      taperedStrokePath([0.06, 0.5], [-0.06, -0.5], 0.14, 0.85),
      'M-0.06 0.42Q0.3 0.4 0.34 0.12Q0.36 -0.04 0.16 -0.08' +
        'Q0.3 0.06 0.2 0.2Q0.12 0.3 -0.04 0.24Z',
      ellipsePath(0.2, 0.06, 0.12, 0.12),
    ],
  },
  {
    id: 'msharing.rest.sixteenth',
    category: 'rest',
    status: 'implemented',
    smuflName: 'rest16th',
    description: 'Sixteenth rest: one hook more than an eighth rest.',
    advanceWidth: 1.02,
    anchors: { staffReference: [0, 0] },
    fills: [
      taperedStrokePath([0.06, 0.5], [-0.06, -0.5], 0.14, 0.85),
      'M-0.06 0.42Q0.3 0.4 0.34 0.12Q0.36 -0.04 0.16 -0.08' +
        'Q0.3 0.06 0.2 0.2Q0.12 0.3 -0.04 0.24Z',
      'M-0.06 0.16Q0.26 0.14 0.3 -0.1Q0.32 -0.24 0.14 -0.28' +
        'Q0.26 -0.14 0.16 -0.02Q0.08 0.06 -0.04 0.02Z',
      ellipsePath(0.2, 0.06, 0.11, 0.11),
      ellipsePath(0.16, -0.2, 0.11, 0.11),
    ],
  },
  {
    id: 'msharing.rest.thirtySecond',
    category: 'rest',
    status: 'implemented',
    smuflName: 'rest32nd',
    description: 'Thirty-second rest: the sixteenth rest with a third hook above it.',
    advanceWidth: 1.02,
    anchors: { staffReference: [0, 0] },
    fills: [
      taperedStrokePath([0.06, 0.5], [-0.06, -0.5], 0.14, 0.85),
      'M-0.06 0.68Q0.3 0.66 0.34 0.38Q0.36 0.22 0.16 0.18' +
        'Q0.3 0.32 0.2 0.46Q0.12 0.56 -0.04 0.5Z',
      'M-0.06 0.42Q0.3 0.4 0.34 0.12Q0.36 -0.04 0.16 -0.08' +
        'Q0.3 0.06 0.2 0.2Q0.12 0.3 -0.04 0.24Z',
      'M-0.06 0.16Q0.26 0.14 0.3 -0.1Q0.32 -0.24 0.14 -0.28' +
        'Q0.26 -0.14 0.16 -0.02Q0.08 0.06 -0.04 0.02Z',
      ellipsePath(0.2, 0.32, 0.11, 0.11),
      ellipsePath(0.2, 0.06, 0.11, 0.11),
      ellipsePath(0.16, -0.2, 0.11, 0.11),
    ],
  },

  // ----------------------------------------------------------- accidentals
  {
    id: 'msharing.accidental.sharp',
    category: 'accidental',
    status: 'implemented',
    smuflName: 'accidentalSharp',
    // The same drawing at text scale: a chord symbol's accidental is a
    // sharp, drawn one quarter the size.
    smuflAliases: ['csymAccidentalSharp'],
    description: 'Sharp: two verticals crossed by two slanted horizontals.',
    advanceWidth: 0.98,
    anchors: { staffReference: [0, 0] },
    fills: [
      taperedStrokePath([-0.16, -0.62], [-0.16, 0.62], 0.13, 0.95),
      taperedStrokePath([0.16, -0.62], [0.16, 0.62], 0.13, 0.95),
      taperedStrokePath([-0.42, -0.18], [0.42, -0.26], 0.17, 0.9),
      taperedStrokePath([-0.42, 0.26], [0.42, 0.18], 0.17, 0.9),
    ],
  },
  {
    id: 'msharing.accidental.flat',
    category: 'accidental',
    status: 'implemented',
    smuflName: 'accidentalFlat',
    // The same drawing at text scale: a chord symbol's accidental is a
    // sharp, drawn one quarter the size.
    smuflAliases: ['csymAccidentalFlat'],
    description: 'Flat: a stem with one bowl.',
    advanceWidth: 0.72,
    anchors: { staffReference: [0, 0] },
    fills: [taperedStrokePath([-0.16, -0.86], [-0.16, 0.46], 0.13, 0.9), ...flatBowl(-0.16)],
  },
  {
    id: 'msharing.accidental.natural',
    category: 'accidental',
    status: 'implemented',
    smuflName: 'accidentalNatural',
    // The same drawing at text scale: a chord symbol's accidental is a
    // sharp, drawn one quarter the size.
    smuflAliases: ['csymAccidentalNatural'],
    description: 'Natural: two verticals offset, joined by two horizontals.',
    advanceWidth: 0.82,
    anchors: { staffReference: [0, 0] },
    fills: [
      taperedStrokePath([-0.2, -0.6], [-0.2, 0.4], 0.12, 0.9),
      taperedStrokePath([0.2, -0.4], [0.2, 0.6], 0.12, 0.9),
      taperedStrokePath([-0.4, 0.16], [0.4, 0.1], 0.14, 0.9),
      taperedStrokePath([-0.4, -0.1], [0.4, -0.16], 0.14, 0.9),
    ],
  },
  {
    id: 'msharing.accidental.doubleSharp',
    category: 'accidental',
    status: 'implemented',
    smuflName: 'accidentalDoubleSharp',
    // The same drawing at text scale: a chord symbol's accidental is a
    // sharp, drawn one quarter the size.
    smuflAliases: ['csymAccidentalDoubleSharp'],
    description: 'Double sharp: a saltire of two tapered strokes.',
    advanceWidth: 0.78,
    anchors: { staffReference: [0, 0] },
    fills: [
      taperedStrokePath([-0.34, -0.34], [0.34, 0.34], 0.17, 0.7),
      taperedStrokePath([-0.34, 0.34], [0.34, -0.34], 0.17, 0.7),
    ],
  },
  {
    id: 'msharing.accidental.doubleFlat',
    category: 'accidental',
    status: 'implemented',
    smuflName: 'accidentalDoubleFlat',
    // The same drawing at text scale: a chord symbol's accidental is a
    // sharp, drawn one quarter the size.
    smuflAliases: ['csymAccidentalDoubleFlat'],
    description: 'Double flat: two bowls on one stem.',
    advanceWidth: 1.16,
    anchors: { staffReference: [0, 0] },
    fills: [
      taperedStrokePath([-0.42, -0.86], [-0.42, 0.46], 0.13, 0.9),
      ...flatBowl(-0.42),
      ...flatBowl(0.1),
    ],
  },
  {
    id: 'msharing.accidental.microtonal.quarterFlat',
    category: 'accidental',
    status: 'implemented',
    smuflName: 'accidentalQuarterToneFlatStein',
    description: 'Quarter-tone flat: a flat whose stem is cut to a quarter.',
    advanceWidth: 0.8,
    anchors: { accidentalCenter: [0, 0] },
    fills: [
      rectPath(-0.06, -0.1, 0.04, 1.1),
      'M-0.06 0.55Q0.36 0.4 0.36 0.08Q0.36 -0.2 -0.04 -0.2' +
        'Q0.14 -0.08 0.14 0.08Q0.14 0.28 -0.06 0.4Z',
    ],
  },

  // ---------------------------------------------------------------- flags
  {
    id: 'msharing.flag.eighth',
    category: 'flag',
    status: 'implemented',
    smuflName: 'flag8thUp',
    description: 'Eighth-note flag, one crescent from the stem tip.',
    advanceWidth: 0.62,
    anchors: { stemTip: [0, 0] },
    fills: [flagCrescent(0)],
  },
  {
    id: 'msharing.flag.sixteenth',
    category: 'flag',
    status: 'implemented',
    smuflName: 'flag16thUp',
    description: 'Sixteenth-note flag: two crescents from the stem tip.',
    advanceWidth: 0.62,
    anchors: { stemTip: [0, 0] },
    fills: [flagCrescent(0), flagCrescent(-0.62)],
  },
  {
    id: 'msharing.flag.thirtySecond',
    category: 'flag',
    status: 'implemented',
    smuflName: 'flag32ndUp',
    smuflAliases: ['flag32ndDown'],
    description: 'Thirty-second-note flag: three crescents.',
    advanceWidth: 0.62,
    anchors: { flagAttach: [0, 0] },
    fills: [flagCrescent(0), flagCrescent(-0.32), flagCrescent(-0.64)],
  },

  // ---------------------------------------------------------- articulations
  {
    id: 'msharing.articulation.staccato',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'articStaccatoAbove',
    smuflAliases: ['articStaccatoBelow'],
    description: 'Staccato: one dot.',
    advanceWidth: 0.3,
    anchors: { anchor: [0, 0] },
    fills: [ellipsePath(0, 0, 0.13, 0.13)],
  },
  {
    // Staccatissimo used to alias the staccato dot, which drew the wrong
    // mark: it is a wedge, not a dot, and a player reads the two differently.
    id: 'msharing.articulation.staccatissimo',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'articStaccatissimoAbove',
    smuflAliases: ['articStaccatissimoBelow'],
    description: 'Staccatissimo: a short wedge, point toward the note.',
    advanceWidth: 0.32,
    anchors: { anchor: [0, 0] },
    fills: ['M-0.15 0.16L0.15 0.16L0 -0.14Z'],
  },
  {
    // `sforzato` in MusicXML is SMuFL's soft accent: a wide, shallow, rounded
    // wedge. It had no artwork at all, so it came from the font.
    id: 'msharing.articulation.softAccent',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'articSoftAccentAbove',
    smuflAliases: ['articSoftAccentBelow'],
    description: 'Soft accent: a wide shallow wedge with rounded ends.',
    advanceWidth: 0.68,
    anchors: { anchor: [0, 0] },
    strokes: [{ path: 'M-0.3 0.1Q0 -0.06 0.3 0.1', width: 0.16 }],
  },
  {
    id: 'msharing.articulation.tenuto',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'articTenutoAbove',
    smuflAliases: ['articTenutoBelow'],
    description: 'Tenuto: one short horizontal stroke.',
    advanceWidth: 1.0,
    anchors: { anchor: [0, 0] },
    fills: [rectPath(-0.5, -0.06, 0.5, 0.06)],
  },
  {
    id: 'msharing.articulation.accent',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'articAccentAbove',
    smuflAliases: ['articAccentBelow'],
    description: 'Accent: a wedge, wide end at the note.',
    advanceWidth: 0.9,
    anchors: { anchor: [0, 0] },
    fills: [
      polygon([
        [-0.5, 0.34],
        [0.5, 0.06],
        [-0.5, -0.22],
      ]),
    ],
  },
  {
    id: 'msharing.articulation.fermata',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'fermataAbove',
    smuflAliases: [
      'fermataBelow',
      'fermataShortAbove',
      'fermataShortBelow',
      'fermataLongAbove',
      'fermataLongBelow',
    ],
    description: 'Fermata: a wide arc with a dot beneath it.',
    advanceWidth: 1.5,
    anchors: { anchor: [0, 0] },
    fills: [ellipsePath(0, 0.06, 0.11, 0.11)],
    strokes: [{ path: 'M-0.66 0.34Q0 0.86 0.66 0.34', width: 0.11 }],
  },
  // -------------------------------------------------------------- ornaments
  // --------------------------------------------------------------- barlines
  {
    id: 'msharing.barline.regular',
    category: 'barline',
    status: 'implemented',
    smuflName: 'barlineSingle',
    description: 'Single barline: one thin stroke through the staff.',
    advanceWidth: 0.3,
    anchors: { staffReference: [0, 0] },
    fills: [rectPath(-0.06, -2, 0.06, 2)],
  },
  {
    id: 'msharing.barline.double',
    category: 'barline',
    status: 'implemented',
    smuflName: 'barlineDouble',
    description: 'Double barline: two thin strokes.',
    advanceWidth: 0.62,
    anchors: { staffReference: [0, 0] },
    fills: [rectPath(-0.28, -2, -0.16, 2), rectPath(0.16, -2, 0.28, 2)],
  },
  {
    id: 'msharing.barline.repeatStart',
    category: 'barline',
    status: 'implemented',
    smuflName: 'repeatLeft',
    description: 'Repeat sign facing forward: thick bar, thin bar, two dots.',
    advanceWidth: 1.2,
    anchors: { staffReference: [0, 0] },
    fills: [
      rectPath(-0.5, -2, -0.3, 2),
      rectPath(-0.12, -2, 0, 2),
      ellipsePath(0.3, 0.5, 0.1, 0.1),
      ellipsePath(0.3, -0.5, 0.1, 0.1),
    ],
  },
  {
    id: 'msharing.barline.repeatEnd',
    category: 'barline',
    status: 'implemented',
    smuflName: 'repeatRight',
    description: 'Repeat sign facing back: two dots, thin bar, thick bar.',
    advanceWidth: 1.2,
    anchors: { staffReference: [0, 0] },
    fills: [
      ellipsePath(-0.3, 0.5, 0.1, 0.1),
      ellipsePath(-0.3, -0.5, 0.1, 0.1),
      rectPath(0, -2, 0.12, 2),
      rectPath(0.3, -2, 0.5, 2),
    ],
  },
  {
    id: 'msharing.barline.final',
    category: 'barline',
    status: 'implemented',
    smuflName: 'barlineFinal',
    description: 'Final barline: thin bar then thick bar.',
    advanceWidth: 1.0,
    anchors: { staffReference: [0, 0] },
    fills: [rectPath(-0.4, -2, -0.28, 2), rectPath(-0.1, -2, 0.2, 2)],
  },

  // -------------------------------------------------------- time signatures
  {
    id: 'msharing.timeSignature.common',
    category: 'timeSignature',
    status: 'implemented',
    smuflName: 'timeSigCommon',
    description: 'Common time: a C with serifed terminals.',
    advanceWidth: 1.3,
    anchors: { timeSignatureCenter: [0, 0] },
    fills: [
      'M0.6 1.32Q0.18 1.5 -0.2 1.3Q-0.66 1.06 -0.66 0.5Q-0.66 -0.06 -0.2 -0.3' +
        'Q0.18 -0.5 0.6 -0.32L0.54 -0.1Q0.2 -0.24 -0.1 -0.08Q-0.4 0.08 -0.4 0.5' +
        'Q-0.4 0.92 -0.1 1.08Q0.2 1.24 0.54 1.1Z',
    ],
  },
  {
    // Cut time is the same C as common time with a stroke through it, so it
    // reuses that outline and adds only the bar: two glyphs that share a
    // footprint have to share their shape, or switching meter reshapes the
    // letter.
    id: 'msharing.timeSignature.cut',
    category: 'timeSignature',
    status: 'implemented',
    smuflName: 'timeSigCutCommon',
    description: 'Cut time: common time with a vertical stroke through it.',
    advanceWidth: 1.3,
    anchors: { timeSignatureCenter: [0, 0] },
    fills: [
      'M0.6 1.32Q0.18 1.5 -0.2 1.3Q-0.66 1.06 -0.66 0.5Q-0.66 -0.06 -0.2 -0.3' +
        'Q0.18 -0.5 0.6 -0.32L0.54 -0.1Q0.2 -0.24 -0.1 -0.08Q-0.4 0.08 -0.4 0.5' +
        'Q-0.4 0.92 -0.1 1.08Q0.2 1.24 0.54 1.1Z',
      // The stroke runs past the C at both ends, as an engraver draws it, so
      // it reads as a bar through the letter rather than a filled panel.
      rectPath(-0.12, -0.62, 0.02, 1.62),
    ],
  },

  // ------------------------------------------------------------------ spans
  {
    id: 'msharing.span.slur',
    category: 'span',
    status: 'unsupported',
    description:
      'Slurs and ties are drawn as fitted spans by the renderer, not stamped as a glyph; there is nothing to inventory here.',
    advanceWidth: 0,
  },
  {
    id: 'msharing.span.tupletBracket',
    category: 'span',
    status: 'unsupported',
    description: 'Tuplet brackets are fitted spans, not glyphs.',
    advanceWidth: 0,
  },
  {
    id: 'msharing.barline.repeatDot',
    category: 'barline',
    status: 'implemented',
    smuflName: 'repeatDot',
    description: 'The dot of a repeat sign: larger than an augmentation dot, and its own glyph.',
    advanceWidth: 0.7,
    anchors: { center: [0, 0] },
    fills: [ellipsePath(0.35, 0, 0.35, 0.35)],
  },
  {
    id: 'msharing.flag.eighthDown',
    category: 'flag',
    status: 'implemented',
    smuflName: 'flag8thDown',
    description: 'Eighth-note flag below the stem tip: the upward crescent reflected.',
    advanceWidth: 0.62,
    anchors: { stemTip: [0, 0] },
    fills: [flagCrescentDown(0)],
  },
  {
    id: 'msharing.brace',
    category: 'barline',
    status: 'implemented',
    smuflName: 'brace',
    description:
      'Grand-staff brace: two mirrored S-curves meeting at a point, stroked so it thickens and thins like a drawn brace.',
    advanceWidth: 0.6,
    anchors: { top: [0.3, 2], middle: [0.12, 0], bottom: [0.3, -2] },
    strokes: [
      {
        path: 'M0.5 2Q0.16 1.6 0.3 0.9Q0.42 0.35 0.12 0' + 'Q0.42 -0.35 0.3 -0.9Q0.16 -1.6 0.5 -2',
        width: 0.16,
      },
    ],
  },
  {
    id: 'msharing.metronome.quarterUp',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'metNoteQuarterUp',
    description:
      'Metronome note: a filled notehead with a stem, drawn as one glyph so it needs no assembly.',
    advanceWidth: 0.9,
    anchors: { noteheadCenter: [0, 0], stemTip: [0.59, 3.5] },
    fills: [ellipsePath(0, 0, 0.59, 0.5), rectPath(0.53, 0, 0.59, 3.5)],
  },
];

/** The augmentation dot: a glyph every staff needs and no category owns. */
export const AUGMENTATION_DOT: OriginalGlyphDefinition = {
  id: 'msharing.augmentationDot',
  category: 'notehead',
  status: 'implemented',
  smuflName: 'augmentationDot',
  description: 'Augmentation dot, placed to the right of a notehead.',
  advanceWidth: 0.34,
  anchors: { anchor: [0, 0] },
  fills: [ellipsePath(0, 0, 0.13, 0.13)],
};
