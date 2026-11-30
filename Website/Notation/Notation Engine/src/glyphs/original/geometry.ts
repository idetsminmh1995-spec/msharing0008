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
import {
  STEM_THICKNESS,
  ellipsePath,
  polylinePath,
  rectPath,
  spiralPath,
  taperedStrokePath,
} from './design.js';

export type GlyphCategory =
  | 'clef'
  | 'notehead'
  | 'rest'
  | 'accidental'
  | 'flag'
  | 'articulation'
  | 'ornament'
  | 'barline'
  | 'timeSignature'
  | 'span';

export type GlyphStatus = 'implemented' | 'planned' | 'unsupported';

export interface GlyphStroke {
  readonly path: string;
  readonly width: number;
}

export interface OriginalGlyphDefinition {
  /** Stable internal identity. Never a codepoint, never a font name. */
  readonly id: string;
  readonly category: GlyphCategory;
  readonly status: GlyphStatus;
  /** Interoperability reference only: which SMuFL name this glyph answers to. */
  readonly smuflName?: string;
  readonly description: string;
  /** Horizontal advance in staff spaces. */
  readonly advanceWidth: number;
  readonly anchors?: Readonly<Record<string, readonly [number, number]>>;
  readonly fills?: readonly string[];
  readonly strokes?: readonly GlyphStroke[];
  readonly fillRule?: 'nonzero' | 'evenodd';
}

const polygon = (points: readonly (readonly [number, number])[]): string =>
  `${polylinePath(points)}Z`;

const noteheadAnchors = {
  noteheadCenter: [0, 0],
  stemUpSE: [0.59, 0],
  stemDownNW: [-0.59, 0],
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

export const ORIGINAL_GLYPHS: readonly OriginalGlyphDefinition[] = [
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
      // Two brackets that hook toward the stem, one above the middle line
      // and one below, so the sign reads as a C rather than a blob.
      'M0 0.85Q-0.42 0.8 -0.56 0.5Q-0.66 0.26 -0.5 0.1' +
        'Q-0.3 0.2 -0.18 0.1Q-0.3 0 -0.5 0.04' +
        'Q-0.62 -0.14 -0.52 -0.34Q-0.4 -0.56 0 -0.62L0 0.85Z',
      'M0 0.85Q0.42 0.8 0.56 0.5Q0.66 0.26 0.5 0.1' +
        'Q0.3 0.2 0.18 0.1Q0.3 0 0.5 0.04' +
        'Q0.62 -0.14 0.52 -0.34Q0.4 -0.56 0 -0.62L0 0.85Z',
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
    status: 'planned',
    smuflName: 'gClef8vb',
    description: 'Treble clef with a small 8 below, for octave-transposing parts.',
    advanceWidth: 1.5,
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
    description: 'Triangle notehead (percussion).',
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
    id: 'msharing.notehead.slash',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadSlashHorizontalEnds',
    description: 'Slash notehead (rhythm notation).',
    advanceWidth: 1.3,
    anchors: noteheadAnchors,
    fills: [rectPath(-0.6, -0.17, 0.6, 0.17)],
  },
  {
    id: 'msharing.notehead.cluster',
    category: 'notehead',
    status: 'planned',
    smuflName: 'noteheadClusterSquareWhite',
    description: 'Cluster noteheads, needed for contemporary notation.',
    advanceWidth: 1.2,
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
    status: 'planned',
    smuflName: 'rest32nd',
    description: 'Thirty-second rest: three hooks.',
    advanceWidth: 1.02,
  },

  // ----------------------------------------------------------- accidentals
  {
    id: 'msharing.accidental.sharp',
    category: 'accidental',
    status: 'implemented',
    smuflName: 'accidentalSharp',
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
    status: 'planned',
    smuflName: 'accidentalQuarterFlat',
    description: 'Microtonal accidentals, needed for extended tuning.',
    advanceWidth: 0.8,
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
    status: 'planned',
    smuflName: 'flag32ndUp',
    description: 'Thirty-second-note flag: three crescents.',
    advanceWidth: 0.62,
  },

  // ---------------------------------------------------------- articulations
  {
    id: 'msharing.articulation.staccato',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'articStaccatoAbove',
    description: 'Staccato: one dot.',
    advanceWidth: 0.3,
    anchors: { anchor: [0, 0] },
    fills: [ellipsePath(0, 0, 0.13, 0.13)],
  },
  {
    id: 'msharing.articulation.tenuto',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'articTenutoAbove',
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
    description: 'Fermata: a wide arc with a dot beneath it.',
    advanceWidth: 1.5,
    anchors: { anchor: [0, 0] },
    fills: [ellipsePath(0, 0.06, 0.11, 0.11)],
    strokes: [{ path: 'M-0.66 0.34Q0 0.86 0.66 0.34', width: 0.11 }],
  },
  {
    id: 'msharing.articulation.marcato',
    category: 'articulation',
    status: 'planned',
    smuflName: 'articMarcatoAbove',
    description: 'Marcato: a narrow wedge.',
    advanceWidth: 0.9,
  },

  // -------------------------------------------------------------- ornaments
  {
    id: 'msharing.ornament.trill',
    category: 'ornament',
    status: 'planned',
    smuflName: 'ornamentTrill',
    description: 'Trill: a wavy line, drawn as a span by the renderer today.',
    advanceWidth: 1.4,
  },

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
    id: 'msharing.timeSignature.digits',
    category: 'timeSignature',
    status: 'planned',
    smuflName: 'timeSig0',
    description:
      'Time-signature digits 0-9: not drawn yet; the renderer still uses text glyphs from the host font.',
    advanceWidth: 0.7,
  },
  {
    id: 'msharing.timeSignature.common',
    category: 'timeSignature',
    status: 'planned',
    smuflName: 'timeSigCommon',
    description: 'Common time (C), a planned glyph.',
    advanceWidth: 1.3,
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
