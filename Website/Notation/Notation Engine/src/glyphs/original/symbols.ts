/**
 * Part W.7: the remaining high-frequency families -- ornaments, the
 * articulations the first batch left out, dynamics, fingerings, brass and
 * wind techniques, grace notes, tremolos, the tablature clef and the
 * metronome dot.
 *
 * Same rules as `geometry.ts`: staff spaces, y up, origin at the glyph's
 * reference point, every path drawn here. The ornaments share one skeleton
 * (`ornamentSkeleton`) because a trill, a mordent and a turn are the same
 * wavy line with a different middle, and a family that does not share its
 * skeleton stops looking like a family at small sizes.
 */
import { NUMERAL_GLYPHS } from './numerals.js';
import { ellipsePath, taperedStrokePath } from './design.js';
import type { GlyphStroke } from './types.js';

const round = (value: number): number => Math.round(value * 1000) / 1000;
import type { OriginalGlyphDefinition } from './types.js';

/**
 * A smooth wave along the x axis, as an open stroke path. Ornament signs are
 * lines, not filled shapes: a stroke keeps the crests round at every size,
 * where a filled zigzag turns into a row of spikes at score size.
 */
function waveStroke(
  y: number,
  amplitude: number,
  width: number,
  periods: number,
  thickness: number,
): GlyphStroke {
  const half = width / 2;
  const step = width / periods;
  const k = 0.5522847498 * amplitude * (4 / 3);
  let path = `M${round(-half)} ${round(y)}`;
  for (let i = 0; i < periods; i++) {
    const x0 = -half + i * step;
    const x1 = x0 + step;
    const mid = (x0 + x1) / 2;
    const up = i % 2 === 0 ? 1 : -1;
    path +=
      `C${round(x0 + step * 0.15)} ${round(y + up * k)} ` +
      `${round(mid - step * 0.05)} ${round(y + up * amplitude)} ${round(mid)} ${round(y + up * amplitude)}` +
      `C${round(mid + step * 0.05)} ${round(y + up * amplitude)} ` +
      `${round(x1 - step * 0.15)} ${round(y + up * k)} ${round(x1)} ${round(y)}`;
  }
  return { path, width: thickness };
}

/** One loop of a turn: an ellipse traced as a stroke, not a filled ring. */
const loop = (cx: number, cy: number, rx: number, ry: number, thickness: number): GlyphStroke => ({
  path: ellipsePath(cx, cy, rx, ry),
  width: thickness,
});

/** The hook that makes a turn a turn and a mordent a mordent: a short vertical stroke. */
const tick = (x: number, from: number, to: number, thickness = 0.11): GlyphStroke => ({
  path: taperedStrokePath([x, from], [x, to], thickness, thickness),
  width: thickness,
});

export const SYMBOL_GLYPHS: readonly OriginalGlyphDefinition[] = [
  // ------------------------------------------------------------- ornaments
  {
    id: 'msharing.ornament.trill',
    category: 'ornament',
    status: 'implemented',
    smuflName: 'ornamentTrill',
    description: 'Trill: a wavy line, thicker in the middle than at its ends.',
    advanceWidth: 1.7,
    anchors: { ornamentCenter: [0, 0] },
    strokes: [waveStroke(0, 0.13, 1.5, 3, 0.16)],
  },
  {
    id: 'msharing.ornament.shortTrill',
    category: 'ornament',
    status: 'implemented',
    smuflName: 'ornamentShortTrill',
    description: 'Short trill: two waves and a tail, the Baroque sign.',
    advanceWidth: 1.2,
    anchors: { ornamentCenter: [0, 0] },
    strokes: [waveStroke(0, 0.13, 1.0, 2, 0.16), tick(0.58, -0.32, 0.3, 0.12)],
  },
  {
    id: 'msharing.ornament.turn',
    category: 'ornament',
    status: 'implemented',
    smuflName: 'ornamentTurn',
    description: 'Turn: an S laid on its side, rising then falling.',
    advanceWidth: 1.2,
    anchors: { ornamentCenter: [0, 0] },
    strokes: [
      loop(-0.22, 0.12, 0.2, 0.2, 0.1),
      loop(0.22, -0.12, 0.2, 0.2, 0.1),
      { path: 'M-0.42 0.12L-0.3 0.12', width: 0.1 },
      { path: 'M0.3 -0.12L0.42 -0.12', width: 0.1 },
    ],
  },
  {
    id: 'msharing.ornament.turnInverted',
    category: 'ornament',
    status: 'implemented',
    smuflName: 'ornamentTurnInverted',
    description: 'Inverted turn: the same S, falling then rising.',
    advanceWidth: 1.2,
    anchors: { ornamentCenter: [0, 0] },
    strokes: [
      loop(-0.22, -0.12, 0.2, 0.2, 0.1),
      loop(0.22, 0.12, 0.2, 0.2, 0.1),
      { path: 'M-0.42 -0.12L-0.3 -0.12', width: 0.1 },
      { path: 'M0.3 0.12L0.42 0.12', width: 0.1 },
    ],
  },
  {
    id: 'msharing.ornament.turnSlash',
    category: 'ornament',
    status: 'implemented',
    smuflName: 'ornamentTurnSlash',
    description: 'Slashed turn: a turn with a diagonal through it.',
    advanceWidth: 1.3,
    anchors: { ornamentCenter: [0, 0] },
    strokes: [
      loop(-0.22, 0.12, 0.2, 0.2, 0.1),
      loop(0.22, -0.12, 0.2, 0.2, 0.1),
      { path: 'M-0.42 0.12L-0.3 0.12', width: 0.1 },
      { path: 'M0.3 -0.12L0.42 -0.12', width: 0.1 },
      { path: 'M-0.3 -0.52L0.3 0.52', width: 0.11 },
    ],
  },
  {
    id: 'msharing.ornament.mordent',
    category: 'ornament',
    status: 'implemented',
    smuflName: 'ornamentMordent',
    description: 'Mordent: one wave with a stroke through it.',
    advanceWidth: 1.0,
    anchors: { ornamentCenter: [0, 0] },
    strokes: [waveStroke(0, 0.12, 0.8, 2, 0.16), { path: 'M0 -0.5L0 0.5', width: 0.13 }],
  },
  {
    id: 'msharing.ornament.haydn',
    category: 'ornament',
    status: 'implemented',
    smuflName: 'ornamentHaydn',
    description: 'Haydn ornament: a short wave ending in an upward hook.',
    advanceWidth: 1.1,
    anchors: { ornamentCenter: [0, 0] },
    strokes: [waveStroke(0, 0.12, 0.8, 2, 0.16), tick(0.52, -0.4, 0.4, 0.12)],
  },
  {
    id: 'msharing.ornament.schleifer',
    category: 'ornament',
    status: 'implemented',
    smuflName: 'ornamentSchleifer',
    description: 'Schleifer: a long wave with a downward hook at each end.',
    advanceWidth: 1.5,
    anchors: { ornamentCenter: [0, 0] },
    strokes: [
      waveStroke(0, 0.12, 1.1, 3, 0.16),
      tick(-0.62, 0.12, -0.4, 0.12),
      tick(0.62, -0.12, -0.4, 0.12),
    ],
  },
  {
    id: 'msharing.ornament.shake3',
    category: 'ornament',
    status: 'implemented',
    smuflName: 'ornamentShake3',
    description: 'Shake: a three-turn wave, the jazz-era sign.',
    advanceWidth: 1.8,
    anchors: { ornamentCenter: [0, 0] },
    strokes: [waveStroke(0, 0.14, 1.5, 4, 0.17)],
  },

  // ------------------------------------------------------- articulations
  {
    id: 'msharing.articulation.marcato',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'articMarcatoAbove',
    smuflAliases: ['articMarcatoBelow'],
    description: 'Marcato: a wide, flat wedge pointing up.',
    advanceWidth: 1.2,
    anchors: { articulationCenter: [0, 0] },
    fills: ['M-0.58 -0.2L0.58 -0.2L0 0.22Z'],
  },
  {
    id: 'msharing.articulation.stress',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'articStressBelow',
    smuflAliases: ['articStressAbove'],
    description: 'Stress: a short thick stroke on the notehead side.',
    advanceWidth: 0.9,
    anchors: { articulationCenter: [0, 0] },
    strokes: [{ path: 'M-0.32 0L0.32 0', width: 0.2 }],
  },
  {
    id: 'msharing.articulation.unstress',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'articUnstressBelow',
    smuflAliases: ['articUnstressAbove'],
    description: 'Unstress: a small open circle.',
    advanceWidth: 0.6,
    anchors: { articulationCenter: [0, 0] },
    fills: [ellipsePath(0, 0, 0.2, 0.2), ellipsePath(0, 0, 0.1, 0.1)],
  },
  {
    id: 'msharing.articulation.tenutoStaccato',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'articTenutoStaccatoAbove',
    smuflAliases: ['articTenutoStaccatoBelow'],
    description: 'Tenuto-staccato: a stroke with a dot beneath it.',
    advanceWidth: 0.9,
    anchors: { articulationCenter: [0, 0] },
    strokes: [{ path: 'M-0.32 0.2L0.32 0.2', width: 0.13 }],
    fills: [ellipsePath(0, -0.18, 0.1, 0.1)],
  },

  // ------------------------------------------------------------ dynamics
  {
    id: 'msharing.dynamic.fortissimo',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'dynamicFF',
    description: 'ff: two fat F stems, the second slightly lower.',
    advanceWidth: 1.5,
    anchors: { dynamicCenter: [0, 0] },
    fills: [
      'M-0.62 -0.42L-0.62 0.5L-0.16 0.5L-0.2 0.36L-0.44 0.36L-0.44 0.12L-0.24 0.12L-0.28 -0.02L-0.44 -0.02L-0.44 -0.42Z',
      'M0.14 -0.52L0.14 0.4L0.6 0.4L0.56 0.26L0.32 0.26L0.32 0.02L0.52 0.02L0.48 -0.12L0.32 -0.12L0.32 -0.52Z',
    ],
  },
  {
    id: 'msharing.dynamic.mezzoForte',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'dynamicMF',
    description: 'mf: a lowercase m beside an F stem.',
    advanceWidth: 1.6,
    anchors: { dynamicCenter: [0, 0] },
    fills: [
      'M-0.74 -0.34L-0.74 0.3L0.22 0.3L0.22 0.16L-0.6 0.16L-0.6 -0.34Z' +
        'M-0.32 -0.34L-0.32 0.3L-0.18 0.3L-0.18 -0.34Z' +
        'M0.08 -0.34L0.08 0.3L0.22 0.3L0.22 -0.34Z',
      'M0.24 -0.52L0.24 0.4L0.7 0.4L0.66 0.26L0.42 0.26L0.42 0.02L0.62 0.02L0.58 -0.12L0.42 -0.12L0.42 -0.52Z',
    ],
  },

  // ----------------------------------------------------------- wind/brass
  {
    id: 'msharing.technique.doit',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'brassDoitMedium',
    description: 'Doit: a rising wavy line after the note.',
    advanceWidth: 1.2,
    anchors: { techniqueCenter: [0, 0] },
    strokes: [{ path: 'M-0.4 -0.5Q-0.1 -0.3 0 0Q0.1 0.3 0.4 0.5', width: 0.14 }],
  },
  {
    id: 'msharing.technique.fall',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'brassFallSmoothMedium',
    description: 'Fall: the same line, falling.',
    advanceWidth: 1.2,
    anchors: { techniqueCenter: [0, 0] },
    strokes: [{ path: 'M-0.4 0.5Q-0.1 0.3 0 0Q0.1 -0.3 0.4 -0.5', width: 0.14 }],
  },
  {
    id: 'msharing.technique.plop',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'brassPlop',
    description: 'Plop: a short drop onto the notehead.',
    advanceWidth: 0.8,
    anchors: { techniqueCenter: [0, 0] },
    strokes: [{ path: 'M0 0.6Q0.06 0.2 0 -0.1', width: 0.14 }],
    fills: [ellipsePath(0, -0.22, 0.09, 0.09)],
  },
  {
    id: 'msharing.technique.scoop',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'brassScoop',
    description: 'Scoop: a short rise into the notehead.',
    advanceWidth: 0.8,
    anchors: { techniqueCenter: [0, 0] },
    strokes: [{ path: 'M-0.06 -0.6Q-0.1 -0.2 0 0.1', width: 0.14 }],
    fills: [ellipsePath(0, 0.24, 0.09, 0.09)],
  },
  {
    id: 'msharing.breath.comma',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'breathMarkComma',
    description: 'Breath mark: a comma above the staff.',
    advanceWidth: 0.5,
    anchors: { articulationCenter: [0, 0] },
    fills: [
      'M-0.12 0.34Q0.18 0.1 0.1 -0.12Q0.06 -0.26 -0.04 -0.34Q0.02 -0.16 -0.04 -0.02Q-0.14 0.14 -0.12 0.34Z',
    ],
  },
  {
    id: 'msharing.breath.caesura',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'caesura',
    description: 'Caesura: two slanted strokes, the pause sign.',
    advanceWidth: 0.8,
    anchors: { articulationCenter: [0, 0] },
    strokes: [
      { path: 'M-0.18 -0.4L-0.06 0.42', width: 0.13 },
      { path: 'M0.18 -0.42L0.3 0.4', width: 0.13 },
    ],
  },

  // ---------------------------------------------------------- grace notes
  {
    id: 'msharing.notehead.graceAcciaccatura',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'graceNoteAcciaccaturaStemDown',
    smuflAliases: ['graceNoteAcciaccaturaStemUp'],
    description: 'Acciaccatura: a small filled notehead with a slashed stem.',
    advanceWidth: 0.9,
    anchors: { noteheadCenter: [0, 0], stemDownNW: [-0.3, 0], stemUpSE: [0.3, 0] },
    fills: [ellipsePath(0, 0, 0.3, 0.24)],
    strokes: [
      { path: 'M0.3 0L0.3 -1.4', width: 0.09 },
      { path: 'M-0.1 -0.98L0.7 -1.34', width: 0.1 },
    ],
  },
  {
    id: 'msharing.notehead.graceAppoggiatura',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'graceNoteAppoggiaturaStemDown',
    smuflAliases: ['graceNoteAppoggiaturaStemUp'],
    description: 'Appoggiatura: a small filled notehead with a plain stem and flag.',
    advanceWidth: 0.9,
    anchors: { noteheadCenter: [0, 0], stemDownNW: [-0.3, 0], stemUpSE: [0.3, 0] },
    fills: [
      ellipsePath(0, 0, 0.3, 0.24),
      'M0.3 -1.4Q0.66 -1.22 0.72 -0.86Q0.74 -0.6 0.58 -0.5Q0.64 -0.78 0.5 -1.02Q0.42 -1.2 0.3 -1.28Z',
    ],
    strokes: [{ path: 'M0.3 0L0.3 -1.4', width: 0.09 }],
  },

  // ------------------------------------------------------------ tremolos
  {
    id: 'msharing.tremolo.two',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'tremolo2',
    description: 'Two tremolo strokes.',
    advanceWidth: 0.7,
    anchors: { tremoloCenter: [0, 0] },
    strokes: [
      { path: 'M-0.24 0.16L0.24 0.34', width: 0.13 },
      { path: 'M-0.24 -0.14L0.24 0.04', width: 0.13 },
    ],
  },
  {
    id: 'msharing.tremolo.three',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'tremolo3',
    description: 'Three tremolo strokes.',
    advanceWidth: 0.7,
    anchors: { tremoloCenter: [0, 0] },
    strokes: [
      { path: 'M-0.24 0.3L0.24 0.48', width: 0.13 },
      { path: 'M-0.24 0L0.24 0.18', width: 0.13 },
      { path: 'M-0.24 -0.3L0.24 -0.12', width: 0.13 },
    ],
  },

  // ------------------------------------------------------------ tablature
  {
    id: 'msharing.clef.tab6',
    category: 'clef',
    status: 'implemented',
    smuflName: '6stringTabClef',
    description: 'Tablature clef: a T whose crossbar spans the staff, with 6 under it.',
    advanceWidth: 1.3,
    anchors: { staffReference: [0, 0] },
    strokes: [
      { path: 'M-0.4 0.9L0.4 0.9', width: 0.14 },
      { path: 'M0 0.9L0 -0.1', width: 0.14 },
      // The numeral 6 under the T, in the numeral family's own stroke: a bowl
      // with an ascender over it, one staff space tall so it reads at cue size.
      { path: ellipsePath(0.02, -0.42, 0.3, 0.32), width: 0.12 },
      { path: 'M-0.28 -0.5Q-0.3 -1.02 0.3 -1.06', width: 0.12 },
    ],
  },

  // ----------------------------------------------------------- noteheads
  {
    id: 'msharing.notehead.circleX',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadCircleX',
    description: 'Circle-x notehead: an open circle with an X inside.',
    advanceWidth: 1.18,
    anchors: { noteheadCenter: [0, 0], stemUpSE: [0.59, 0], stemDownNW: [-0.59, 0] },
    fills: [ellipsePath(0, 0, 0.6, 0.45), ellipsePath(0, 0, 0.42, 0.27)],
    fillRule: 'evenodd',
    strokes: [
      { path: 'M-0.24 -0.18L0.24 0.18', width: 0.1 },
      { path: 'M-0.24 0.18L0.24 -0.18', width: 0.1 },
    ],
  },
  {
    id: 'msharing.notehead.heavyXHat',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadHeavyXHat',
    description: 'Heavy x-hat notehead: a thick X with a hat above it.',
    advanceWidth: 1.18,
    anchors: { noteheadCenter: [0, 0], stemUpSE: [0.5, 0], stemDownNW: [-0.5, 0] },
    fills: [
      'M-0.52 -0.36L-0.36 -0.48L0.52 0.28L0.36 0.4Z',
      'M-0.52 0.28L-0.36 0.4L0.52 -0.36L0.36 -0.48Z',
      'M-0.56 0.66L0.56 0.66L0.46 0.84L-0.46 0.84Z',
    ],
  },

  // ------------------------------------------------------------ metronome
  {
    id: 'msharing.metronome.dot',
    category: 'timeSignature',
    status: 'implemented',
    smuflName: 'metAugmentationDot',
    description: 'Metronome augmentation dot: smaller than a musical one.',
    advanceWidth: 0.4,
    anchors: { dotCenter: [0, 0] },
    fills: [ellipsePath(0, 0, 0.09, 0.09)],
  },
];

/** The fingering digits: the numeral shapes, one octave of them. */
export const FINGERING_GLYPHS: readonly OriginalGlyphDefinition[] = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9,
].map((digit) => {
  const numeral = NUMERAL_GLYPHS.find((glyph) => glyph.smuflName === `timeSig${digit}`);
  if (numeral?.strokes === undefined) throw new Error(`no numeral artwork for ${digit}`);
  return {
    id: `msharing.fingering.${digit}`,
    category: 'timeSignature',
    status: 'implemented',
    smuflName: `fingering${digit}`,
    description: `Fingering ${digit}: the numeral, set smaller than a time signature.`,
    advanceWidth: numeral.advanceWidth,
    strokes: numeral.strokes,
  } satisfies OriginalGlyphDefinition;
});

/**
 * The two pedal marks, which are the last glyphs a fixture still reached for
 * in the font. A pedal mark is a word -- "Ped." -- not a symbol, so it is
 * drawn as letters: the same stem, bowl and dot used everywhere else, set on
 * one baseline, which is what makes it look like a word and not three marks.
 */
export const PEDAL_GLYPHS: readonly OriginalGlyphDefinition[] = [
  {
    id: 'msharing.pedal.ped',
    category: 'pedal',
    status: 'implemented',
    smuflName: 'keyboardPedalPed',
    description: 'Pedal depress mark: the word "Ped." set below the staff.',
    advanceWidth: 3.4,
    strokes: [
      // P: stem and bowl.
      { path: 'M0.16 -0.12L0.16 1.24', width: 0.16 },
      { path: 'M0.16 1.24Q0.92 1.24 0.92 0.93Q0.92 0.62 0.16 0.62', width: 0.16 },
      // e: a bowl open at the lower right, with its crossbar.
      {
        path: 'M1.16 0.3Q1.16 0.6 1.44 0.6Q1.72 0.6 1.72 0.3Q1.72 0 1.44 0Q1.2 0 1.16 0.22',
        width: 0.16,
      },
      { path: 'M1.16 0.3L1.72 0.3', width: 0.16 },
      // d: bowl and ascender.
      {
        path: 'M2.36 0.3Q2.36 0.6 2.64 0.6Q2.92 0.6 2.92 0.3Q2.92 0 2.64 0Q2.36 0 2.36 0.3',
        width: 0.16,
      },
      { path: 'M2.92 0.3L2.92 1.24', width: 0.16 },
    ],
    fills: [ellipsePath(3.14, 0.06, 0.1, 0.1)],
  },
  {
    id: 'msharing.pedal.up',
    category: 'pedal',
    status: 'implemented',
    smuflName: 'keyboardPedalUp',
    description: 'Pedal release mark: a six-spoke asterisk.',
    advanceWidth: 1.2,
    anchors: { markCenter: [0.5, 0.55] },
    strokes: [
      { path: 'M0.5 0.05L0.5 1.05', width: 0.16 },
      { path: 'M0.07 0.27L0.93 0.83', width: 0.16 },
      { path: 'M0.07 0.83L0.93 0.27', width: 0.16 },
    ],
  },
];
