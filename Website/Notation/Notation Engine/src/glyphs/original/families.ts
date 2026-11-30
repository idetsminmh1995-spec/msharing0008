/**
 * Part W.8: the families the first two batches left out.
 *
 * `geometry.ts` drew the notes, clefs and barlines; `symbols.ts` drew the
 * ornaments, techniques and dynamics that the fixture corpus reached for.
 * What remained was the notation a score needs but a fixture rarely
 * exercises: the rest of the dynamic ladder, the shorter rests and flags,
 * the microtonal accidentals, navigation signs, the system furniture
 * (braces, ledger lines), and the tablature and percussion marks.
 *
 * They live in their own file for the same reason `numerals.ts` does: a
 * family that shares a skeleton reads as a family, and that is easier to
 * keep true when the shared helper and its users are in one place.
 *
 * Same rules as everywhere else: staff spaces, y up, origin at the glyph's
 * reference point, every path drawn here from `design.ts` primitives.
 */
import type { OriginalGlyphDefinition, GlyphStroke } from './types.js';
import { STAFF_LINE_THICKNESS, ellipsePath, rectPath } from './design.js';

const round = (value: number): number => Math.round(value * 1000) / 1000;

/**
 * One dynamic letter as a filled outline.
 *
 * Dynamics are letters, and a letter is a stem plus the strokes that make
 * it distinguishable at score size. Drawing them as a shared alphabet rather
 * than one path per mark is what keeps `p` in `pp` the same shape as `p` in
 * `mp`: the mark is a word, and the word is spelled from these.
 */
const LETTER_STROKE = 0.14;

interface LetterArt {
  readonly width: number;
  readonly fills: readonly string[];
  readonly strokes: readonly GlyphStroke[];
}

/** A vertical stem from the baseline to `height`, as a filled bar. */
const stem = (x: number, height: number, thickness = LETTER_STROKE): string =>
  rectPath(x, 0, x + thickness, height);

/** The bowl of a p or a b: a ring on one side of the stem. */
const bowl = (cx: number, cy: number, rx: number, ry: number): string[] => [
  ellipsePath(cx, cy, rx, ry),
  ellipsePath(cx, cy, rx - LETTER_STROKE * 1.5, ry - LETTER_STROKE * 1.5),
];

const LETTERS: Readonly<Record<string, LetterArt>> = {
  // p: stem descending, bowl on the right at the x-height.
  p: {
    width: 0.62,
    fills: [stem(0.02, 0.78), ...bowl(0.3, 0.34, 0.28, 0.3)],
    strokes: [],
  },
  // m: three stems joined by a shoulder, the widest dynamic letter.
  m: {
    width: 0.98,
    fills: [stem(0.02, 0.62), stem(0.36, 0.62), stem(0.7, 0.62)],
    strokes: [
      { path: 'M0.09 0.62Q0.09 0.86 0.24 0.86Q0.39 0.86 0.39 0.62', width: 0.12 },
      { path: 'M0.43 0.62Q0.43 0.86 0.58 0.86Q0.73 0.86 0.73 0.62', width: 0.12 },
    ],
  },
  // f: stem with a crossbar, the loud half of the ladder.
  f: {
    width: 0.56,
    fills: [stem(0.02, 0.92)],
    strokes: [
      { path: 'M0.02 0.62Q0.02 0.92 0.26 0.92Q0.44 0.92 0.48 0.78', width: 0.12 },
      { path: 'M-0.06 0.42L0.3 0.42', width: 0.12 },
    ],
  },
  // s: the sibilant, drawn as one S curve with flat terminals.
  s: {
    width: 0.5,
    fills: [],
    strokes: [
      {
        path: 'M0.44 0.56Q0.44 0.76 0.24 0.76Q0.04 0.76 0.04 0.58Q0.04 0.4 0.24 0.34Q0.44 0.28 0.44 0.1Q0.44 -0.08 0.24 -0.08Q0.04 -0.08 0.04 0.12',
        width: 0.13,
      },
    ],
  },
  // z: the same S with a flat top and bottom, for sfz.
  z: {
    width: 0.5,
    fills: [],
    strokes: [{ path: 'M0.05 0.74L0.44 0.74L0.05 0.02L0.44 0.02', width: 0.13 }],
  },
  // r: stem with one shoulder, for rfz.
  r: {
    width: 0.42,
    fills: [stem(0.02, 0.62)],
    strokes: [{ path: 'M0.02 0.62Q0.02 0.86 0.18 0.86Q0.34 0.86 0.38 0.72', width: 0.12 }],
  },
  // n: for niente.
  n: {
    width: 0.6,
    fills: [stem(0.02, 0.6), stem(0.4, 0.6)],
    strokes: [{ path: 'M0.09 0.6Q0.09 0.84 0.24 0.84Q0.4 0.84 0.4 0.6', width: 0.12 }],
  },
  // i: a stem with its dot, for niente.
  i: {
    width: 0.18,
    fills: [stem(0.02, 0.6), ellipsePath(0.09, 0.78, 0.075, 0.075)],
    strokes: [],
  },
  // e: the last letter niente needs.
  e: {
    width: 0.52,
    fills: [],
    strokes: [
      {
        path: 'M0.05 0.3L0.46 0.3Q0.46 0.62 0.25 0.62Q0.04 0.62 0.04 0.28Q0.04 -0.06 0.26 -0.06Q0.42 -0.06 0.46 0.08',
        width: 0.12,
      },
    ],
  },
  // t: a stem with a crossbar, for niente.
  t: {
    width: 0.36,
    fills: [stem(0.12, 0.8)],
    strokes: [{ path: 'M0.02 0.6L0.34 0.6', width: 0.12 }],
  },
};

/**
 * One word of the dynamic ladder, set letter by letter at one pitch.
 *
 * The SMuFL name is a parameter, not a function of the letters. SMuFL names
 * the mark rather than its spelling, so `p` is `dynamicPiano`, `sfz` is
 * `dynamicSforzato` and `sffz` is `dynamicSforzatoFF`. Deriving the name
 * from the letters produced names no font defines (`dynamicSFZ`,
 * `dynamicNIENTE`), and because `drawGlyph` looks artwork up *by* that name,
 * every misspelt mark silently drew the font instead of this geometry.
 */
function dynamicMark(
  letters: string,
  smuflName: string,
  description: string,
): OriginalGlyphDefinition {
  const fills: string[] = [];
  const strokes: GlyphStroke[] = [];
  let pen = 0;
  for (const letter of letters) {
    const art = LETTERS[letter];
    if (art === undefined) throw new Error(`no dynamic letter "${letter}"`);
    const shift = (path: string): string =>
      path.replace(
        /(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g,
        (_m, x: string, y: string) => `${round(Number(x) + pen)} ${y}`,
      );
    for (const fill of art.fills) fills.push(shift(fill));
    for (const stroke of art.strokes)
      strokes.push({ path: shift(stroke.path), width: stroke.width });
    pen += art.width;
  }
  return {
    id: `msharing.dynamic.${letters}`,
    category: 'articulation',
    status: 'implemented',
    smuflName,
    description,
    advanceWidth: round(pen),
    anchors: { dynamicCenter: [round(pen / 2), 0] },
    fills,
    ...(strokes.length > 0 ? { strokes } : {}),
  };
}

/** A dot, the shape half of the short rests are built from. */
const dot = (cx: number, cy: number, r = 0.12): string => ellipsePath(cx, cy, r, r);

/** A hook: the flag of a rest, as an open stroke. */
const restHook = (x: number, y: number, reach: number, drop: number): GlyphStroke => ({
  path: `M${x} ${y}Q${round(x + reach * 0.75)} ${round(y - drop * 0.15)} ${round(x + reach)} ${round(y - drop)}`,
  width: 0.15,
});

/**
 * A rest shorter than an eighth is its flags stacked on one stem, so the
 * family is generated rather than drawn six times: the count is what
 * distinguishes a 16th from a 32nd, exactly as it does for a flag.
 */
function shortRest(flags: number, type: string, smuflName: string): OriginalGlyphDefinition {
  const stemX = 0.36;
  const top = 1.0;
  const step = 0.42;
  const strokes: GlyphStroke[] = [
    { path: `M${stemX} ${top}L${stemX} ${round(top - flags * step - 0.3)}`, width: 0.14 },
  ];
  const fills: string[] = [dot(stemX - 0.16, round(top - 0.12), 0.13)];
  for (let i = 0; i < flags; i += 1) {
    const y = round(top - 0.1 - i * step);
    strokes.push(restHook(stemX - 0.02, y, 0.42, 0.3));
  }
  return {
    id: `msharing.rest.${type}`,
    category: 'rest',
    status: 'implemented',
    smuflName,
    description: `${type} rest: ${flags} hook${flags === 1 ? '' : 's'} on one stem.`,
    advanceWidth: 1.1,
    anchors: { restCenter: [0.45, round(top - flags * step * 0.5)] },
    fills,
    strokes,
  };
}

/** A flag shorter than a thirty-second, counted the same way. */
function shortFlag(flags: number, type: string, smuflName: string): OriginalGlyphDefinition {
  const strokes: GlyphStroke[] = [];
  const fills: string[] = [];
  for (let i = 0; i < flags; i += 1) {
    const top = round(3.5 - i * 0.52);
    fills.push(
      `M0 ${top}Q0.42 ${round(top - 0.22)} 0.5 ${round(top - 0.62)}` +
        `Q0.52 ${round(top - 0.95)} 0.34 ${round(top - 1.1)}` +
        `Q0.42 ${round(top - 0.75)} 0.3 ${round(top - 0.5)}Q0.2 ${round(top - 0.32)} 0.08 ${round(top - 0.22)}Z`,
    );
  }
  return {
    id: `msharing.flag.${type}`,
    category: 'flag',
    status: 'implemented',
    smuflName,
    description: `${type} flag: ${flags} crescent${flags === 1 ? '' : 's'} on the stem.`,
    advanceWidth: 0.6,
    anchors: { stemUpSE: [0.02, round(3.5 - 0.02)] },
    fills,
    strokes,
  };
}

export const FAMILY_GLYPHS: readonly OriginalGlyphDefinition[] = [
  // ------------------------------------------------------------ dynamics
  // The whole ladder MusicXML names, softest first, plus the accent marks.
  // `ff` and `mf` are in `symbols.ts` (drawn in an earlier batch); every
  // other level is spelled here from the shared alphabet.
  //
  // The name passed in is the SMuFL name `geometry/dynamic.ts` asks for.
  // It is the only link between "the parser read <sfz>" and "this artwork
  // draws it", so it has to be the real SMuFL spelling of the mark.
  dynamicMark('pppppp', 'dynamicPPPPPP', 'pppppp: six bowls, as soft as it gets.'),
  dynamicMark('ppppp', 'dynamicPPPPP', 'ppppp: five bowls.'),
  dynamicMark('pppp', 'dynamicPPPP', 'pppp: four bowls.'),
  dynamicMark('ppp', 'dynamicPPP', 'ppp: three bowls, the quietest mark.'),
  dynamicMark('pp', 'dynamicPP', 'pp: two bowls.'),
  dynamicMark('p', 'dynamicPiano', 'p: one bowl.'),
  dynamicMark('mp', 'dynamicMP', 'mp: an m beside a bowl.'),
  dynamicMark('f', 'dynamicForte', 'f: one stem with a crossbar.'),
  dynamicMark('fff', 'dynamicFFF', 'fff: three stems, the loudest mark.'),
  dynamicMark('ffff', 'dynamicFFFF', 'ffff: four stems.'),
  dynamicMark('fffff', 'dynamicFFFFF', 'fffff: five stems.'),
  dynamicMark('ffffff', 'dynamicFFFFFF', 'ffffff: six stems, as loud as it gets.'),
  dynamicMark('fp', 'dynamicFortePiano', 'fp: an f and a bowl, forte then piano on one note.'),
  dynamicMark('sf', 'dynamicSforzando', 'sf: sforzando, a sudden accent.'),
  dynamicMark('sfp', 'dynamicSforzandoPiano', 'sfp: sforzando, then piano at once.'),
  dynamicMark('sfpp', 'dynamicSforzandoPianissimo', 'sfpp: sforzando, then pianissimo at once.'),
  dynamicMark('sfz', 'dynamicSforzato', 'sfz: sforzando with the z terminal.'),
  dynamicMark('sffz', 'dynamicSforzatoFF', 'sffz: the heaviest sforzando.'),
  dynamicMark('sfzp', 'dynamicSforzatoPiano', 'sfzp: sforzato, then piano at once.'),
  dynamicMark('fz', 'dynamicForzando', 'fz: forzando, one sudden push.'),
  dynamicMark('pf', 'dynamicPF', 'pf: piano then forte on one note.'),
  // The level is `rf`; SMuFL spells the mark `dynamicRinforzando`. The
  // artwork is the r-f-z spelling, so the id stays `msharing.dynamic.rfz`.
  dynamicMark('rfz', 'dynamicRinforzando', 'rfz: rinforzando.'),
  dynamicMark('niente', 'dynamicNiente', 'niente: fading to nothing.'),

  // ------------------------------------------------------- short rests
  // Only the sixty-fourth: `geometry.ts` already draws the sixteenth and the
  // thirty-second, and a second definition of the same id would be two
  // answers to one question.
  shortRest(3, 'sixtyFourth', 'rest64th'),

  // ------------------------------------------------------- short flags
  shortFlag(4, 'sixtyFourth', 'flag64thUp'),

  // ------------------------------------------------ microtonal accidentals
  {
    id: 'msharing.accidental.microtonal.quarterSharp',
    category: 'accidental',
    status: 'implemented',
    smuflName: 'accidentalQuarterToneSharpStein',
    description: 'Quarter-tone sharp: one vertical, one half-height crossbar.',
    advanceWidth: 0.85,
    anchors: { accidentalCenter: [0, 0] },
    fills: [rectPath(-0.07, -0.62, 0.07, 0.62), rectPath(-0.26, 0.02, 0.26, 0.16)],
  },
  {
    id: 'msharing.accidental.microtonal.threeQuarterSharp',
    category: 'accidental',
    status: 'implemented',
    smuflName: 'accidentalThreeQuarterTonesSharpStein',
    description: 'Three-quarter-tone sharp: a sharp with one crossbar removed.',
    advanceWidth: 0.95,
    anchors: { accidentalCenter: [0, 0] },
    fills: [
      rectPath(-0.2, -0.62, -0.06, 0.62),
      rectPath(0.1, -0.62, 0.24, 0.62),
      rectPath(-0.34, 0.02, 0.34, 0.16),
    ],
  },
  {
    id: 'msharing.accidental.microtonal.threeQuarterFlat',
    category: 'accidental',
    status: 'implemented',
    smuflName: 'accidentalThreeQuarterTonesFlatZimmermann',
    description: 'Three-quarter-tone flat: a flat with a slashed bowl.',
    advanceWidth: 0.8,
    anchors: { accidentalCenter: [0, 0] },
    fills: [
      rectPath(-0.2, -0.72, -0.07, 0.62),
      'M-0.07 0.2Q0.3 0.12 0.3 -0.16Q0.3 -0.4 -0.07 -0.42Z',
    ],
    strokes: [{ path: 'M-0.3 -0.5L0.32 0.3', width: 0.1 }],
  },
  {
    id: 'msharing.accidental.microtonal.sori',
    category: 'accidental',
    status: 'implemented',
    smuflName: 'accidentalSori',
    description: 'Sori: the Persian quarter-tone sign, a flat with a loop.',
    advanceWidth: 0.9,
    anchors: { accidentalCenter: [0, 0] },
    fills: [
      rectPath(-0.24, -0.7, -0.11, 0.6),
      'M-0.11 0.18Q0.26 0.1 0.26 -0.18Q0.26 -0.44 -0.11 -0.46Z',
    ],
    strokes: [{ path: 'M0.06 -0.1Q0.3 -0.1 0.3 0.14', width: 0.1 }],
  },
  {
    id: 'msharing.accidental.microtonal.koron',
    category: 'accidental',
    status: 'implemented',
    smuflName: 'accidentalKoron',
    description: 'Koron: the Persian quarter-tone flat, a bowl with a tail.',
    advanceWidth: 0.85,
    anchors: { accidentalCenter: [0, 0] },
    fills: ['M-0.24 0.16Q0.16 0.08 0.16 -0.2Q0.16 -0.46 -0.24 -0.48Z'],
    strokes: [{ path: 'M0.16 -0.2Q0.42 -0.24 0.4 -0.5', width: 0.11 }],
  },
  {
    id: 'msharing.accidental.courtesy',
    category: 'accidental',
    status: 'implemented',
    smuflName: 'accidentalParensLeft',
    smuflAliases: ['accidentalParensRight'],
    description: 'Courtesy parenthesis: the bracket set around an editorial accidental.',
    advanceWidth: 0.3,
    anchors: { accidentalCenter: [0, 0] },
    strokes: [{ path: 'M0.1 0.5Q-0.08 0 -0.08 0Q-0.08 0 0.1 -0.5', width: 0.09 }],
  },

  // ------------------------------------------------ articulations left out
  {
    id: 'msharing.articulation.strongAccent',
    category: 'articulation',
    status: 'implemented',
    // SMuFL has no "strong accent" glyph. MusicXML's `<strong-accent>` is the
    // wedge, which SMuFL spells `articMarcato*` and this inventory already
    // draws as `msharing.articulation.marcato`; the parser maps the element
    // there too. This second, heavier wedge has no font counterpart, so it
    // keeps its own id and carries no SMuFL name.
    description: 'Strong accent: a wider, heavier accent than the plain one.',
    advanceWidth: 1.0,
    anchors: { articulationCenter: [0, 0] },
    fills: ['M-0.5 0.14L0.5 0L-0.5 -0.14Z'],
  },
  {
    id: 'msharing.articulation.upBow',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'stringsUpBow',
    description: 'Up bow: a V open at the top.',
    advanceWidth: 0.7,
    anchors: { articulationCenter: [0, 0] },
    strokes: [{ path: 'M-0.26 0.3L0 -0.28L0.26 0.3', width: 0.12 }],
  },
  {
    id: 'msharing.articulation.downBow',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'stringsDownBow',
    description: 'Down bow: the same V, closed at the top by a bar.',
    advanceWidth: 0.7,
    anchors: { articulationCenter: [0, 0] },
    strokes: [
      { path: 'M-0.26 -0.3L0 0.28L0.26 -0.3', width: 0.12 },
      { path: 'M-0.26 0.3L0.26 0.3', width: 0.12 },
    ],
  },
  {
    id: 'msharing.articulation.openString',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'stringsHarmonic',
    description: 'Open string / harmonic: the small circle above the note.',
    advanceWidth: 0.5,
    anchors: { articulationCenter: [0, 0] },
    fills: [ellipsePath(0, 0, 0.19, 0.19), ellipsePath(0, 0, 0.09, 0.09)],
  },
  {
    id: 'msharing.articulation.snapPizzicato',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'pluckedSnapPizzicatoAbove',
    smuflAliases: ['pluckedSnapPizzicatoBelow'],
    description: 'Snap pizzicato: the circle with a tail, a Bartok pizzicato.',
    advanceWidth: 0.6,
    anchors: { articulationCenter: [0, 0] },
    fills: [ellipsePath(0, 0.08, 0.2, 0.2), ellipsePath(0, 0.08, 0.1, 0.1)],
    strokes: [{ path: 'M0 0.12L0 -0.42', width: 0.1 }],
  },
  {
    id: 'msharing.articulation.fermataVeryShort',
    category: 'articulation',
    status: 'implemented',
    smuflName: 'fermataVeryShortAbove',
    smuflAliases: ['fermataVeryShortBelow'],
    description: 'Very short fermata: a narrow arch, a pause on one note.',
    advanceWidth: 0.6,
    anchors: { articulationCenter: [0, 0] },
    strokes: [{ path: 'M-0.22 0Q0 0.34 0.22 0', width: 0.14 }],
    fills: [dot(0, 0.16, 0.1)],
  },

  // -------------------------------------------------- noteheads left out
  {
    id: 'msharing.notehead.square',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadSquareWhite',
    description: 'Square notehead: hollow, for percussion and shape-note writing.',
    advanceWidth: 1.2,
    anchors: { noteheadCenter: [0, 0], stemUpSE: [0.5, 0], stemDownNW: [-0.5, 0] },
    fills: [rectPath(-0.5, -0.45, 0.5, 0.45), rectPath(-0.36, -0.3, 0.36, 0.3)],
  },
  {
    id: 'msharing.notehead.rectangle',
    category: 'notehead',
    status: 'implemented',
    // SMuFL defines no rectangle notehead: `noteheadRectangleWhite` is not a
    // name any font has. The artwork is real and this engine uses it for
    // clusters, so the entry stays. It carries no SMuFL name rather than a
    // made-up one, because a name is a claim that a font will understand it.
    description: 'Rectangular notehead: hollow, for clusters and spoken text.',
    advanceWidth: 1.5,
    anchors: { noteheadCenter: [0, 0], stemUpSE: [0.68, 0], stemDownNW: [-0.68, 0] },
    fills: [rectPath(-0.68, -0.36, 0.68, 0.36), rectPath(-0.54, -0.22, 0.54, 0.22)],
  },
  {
    id: 'msharing.notehead.moon',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadMoonBlack',
    smuflAliases: ['noteheadMoonWhite'],
    description: 'Moon notehead: a crescent, for shape-note and percussion writing.',
    advanceWidth: 1.2,
    anchors: { noteheadCenter: [0, 0], stemUpSE: [0.5, 0], stemDownNW: [-0.5, 0] },
    fills: ['M0.48 0.5Q-0.52 0.3 -0.52 0Q-0.52 -0.3 0.48 -0.5Q0.04 -0.2 0.04 0Q0.04 0.2 0.48 0.5Z'],
  },
  {
    id: 'msharing.notehead.none',
    category: 'notehead',
    status: 'implemented',
    smuflName: 'noteheadNull',
    description: 'Null notehead: no head at all, for a pitch that is implied but not struck.',
    advanceWidth: 0.3,
    anchors: { noteheadCenter: [0, 0], stemUpSE: [0.06, 0], stemDownNW: [-0.06, 0] },
    fills: [rectPath(-0.06, -0.03, 0.06, 0.03)],
  },

  // ----------------------------------------------------------- clefs
  {
    id: 'msharing.clef.g.8va',
    category: 'clef',
    status: 'implemented',
    smuflName: 'gClef8va',
    description: 'Treble clef with a small 8 above, for octave-transposing parts.',
    advanceWidth: 1.5,
    anchors: { staffReference: [0, 0], octaveDigit: [0.02, 2.2] },
    fills: [
      rectPath(-0.04, -1.55, 0.06, 1.45),
      rectPath(-0.018, -1.6, 0.47, -1.22),
      ellipsePath(-0.06, 1.78, 0.16, 0.16),
      ellipsePath(-0.06, 1.78, 0.075, 0.075),
      ellipsePath(-0.06, 2.12, 0.18, 0.16),
      ellipsePath(-0.06, 2.12, 0.085, 0.075),
    ],
    strokes: [
      {
        path: 'M0 -0.35Q0.23 -0.32 0.36 -0.16Q0.5 0 0.5 0.19Q0.49 0.38 0.37 0.5Q0.25 0.63 0.1 0.64Q-0.05 0.65 -0.16 0.56Q-0.26 0.48 -0.28 0.36Q-0.29 0.25 -0.24 0.17Q-0.18 0.09 -0.1 0.08Q-0.02 0.06 0.03 0.1Q0.08 0.14 0.08 0.19',
        width: 0.13,
      },
      { path: 'M0.02 1.45Q0.2 1.62 0.36 1.42Q0.5 1.24 0.3 1.1', width: 0.12 },
    ],
  },

  // ------------------------------------------------------- navigation
  {
    id: 'msharing.navigation.repeatDots',
    category: 'barline',
    status: 'implemented',
    smuflName: 'repeatDots',
    description: 'Repeat dots: the pair that sits inside a repeat barline.',
    advanceWidth: 0.5,
    anchors: { markCenter: [0.25, 0] },
    fills: [dot(0.25, 0.5, 0.14), dot(0.25, -0.5, 0.14)],
  },
  {
    id: 'msharing.navigation.segno',
    category: 'ornament',
    status: 'implemented',
    smuflName: 'segno',
    description: 'Segno: the S with a slash and two dots.',
    advanceWidth: 1.1,
    anchors: { markCenter: [0.55, 0] },
    strokes: [
      {
        path: 'M0.2 0.55Q0.75 0.55 0.75 0.28Q0.75 0.05 0.4 0Q0.05 -0.05 0.05 -0.3Q0.05 -0.55 0.6 -0.55',
        width: 0.13,
      },
      { path: 'M0.05 -0.72L0.85 0.72', width: 0.1 },
    ],
    fills: [dot(0.2, -0.34, 0.08), dot(0.68, 0.34, 0.08)],
  },
  {
    id: 'msharing.navigation.coda',
    category: 'ornament',
    status: 'implemented',
    smuflName: 'coda',
    description: 'Coda: the crossed circle that marks a jump.',
    advanceWidth: 1.2,
    anchors: { markCenter: [0.6, 0] },
    fills: [ellipsePath(0.6, 0, 0.44, 0.44), ellipsePath(0.6, 0, 0.32, 0.32)],
    strokes: [{ path: 'M0.28 0.32L0.92 -0.32', width: 0.1 }],
  },

  // ----------------------------------------------------------- system
  {
    id: 'msharing.system.staffLine',
    category: 'barline',
    status: 'implemented',
    smuflName: 'staff5Lines',
    description: 'The staff itself: five lines, drawn as one repeatable unit.',
    advanceWidth: 4,
    anchors: { staffReference: [0, 0] },
    fills: [0, 1, 2, 3, 4].map((line) =>
      rectPath(0, line - STAFF_LINE_THICKNESS / 2, 4, line + STAFF_LINE_THICKNESS / 2),
    ),
  },
  {
    id: 'msharing.system.ledgerLine',
    category: 'barline',
    status: 'implemented',
    smuflName: 'legerLine',
    description: 'Ledger line: one short line for a note above or below the staff.',
    advanceWidth: 1.6,
    anchors: { staffReference: [0.8, 0] },
    fills: [rectPath(0, -STAFF_LINE_THICKNESS / 2, 1.6, STAFF_LINE_THICKNESS / 2)],
  },
  {
    id: 'msharing.system.bracket',
    category: 'barline',
    status: 'implemented',
    smuflName: 'bracket',
    description: 'Bracket: the square bracket that groups a section.',
    advanceWidth: 0.8,
    anchors: { staffReference: [0.4, 0] },
    fills: [
      rectPath(0.5, -3.5, 0.66, 3.5),
      rectPath(0.5, 3.3, 0.1, 3.5),
      rectPath(0.5, -3.5, 0.1, -3.3),
    ],
  },

  // ------------------------------------------- spans the plan still lists
  //
  // Recorded, not drawn: each is a fitted line between two notes rather than
  // a stamped sign, and the layout code that would fit it does not exist
  // yet. Saying so here keeps the gap visible in the inventory instead of
  // leaving a caller to guess why the request failed.
  {
    id: 'msharing.span.glissando',
    category: 'span',
    status: 'planned',
    description: 'Glissando: the line between two notes, with its text.',
    advanceWidth: 1.2,
  },
  {
    id: 'msharing.span.pedalBracket',
    category: 'span',
    status: 'planned',
    description: 'Pedal bracket: the line that joins Ped. to the release mark.',
    advanceWidth: 1.2,
  },
  {
    id: 'msharing.span.octaveShift',
    category: 'span',
    status: 'planned',
    description: 'Octave-shift bracket: the 8va/8vb line above or below the staff.',
    advanceWidth: 1.2,
  },
  {
    id: 'msharing.span.volta',
    category: 'span',
    status: 'planned',
    description: 'Volta bracket: the first- and second-ending hook with its number.',
    advanceWidth: 1.2,
  },
  {
    id: 'msharing.span.arpeggio',
    category: 'span',
    status: 'planned',
    description: 'Arpeggio: the wavy vertical line beside a chord.',
    advanceWidth: 0.6,
  },
  {
    id: 'msharing.span.hairpin',
    category: 'span',
    status: 'planned',
    description: 'Hairpin: the crescendo and diminuendo wedge.',
    advanceWidth: 1.2,
  },

  // -------------------------------------------------------- tablature
  {
    id: 'msharing.tablature.stringNumber',
    category: 'timeSignature',
    status: 'planned',
    description: 'Circled string number for guitar and bass tablature.',
    advanceWidth: 0.8,
  },
  {
    id: 'msharing.tablature.bend',
    category: 'span',
    status: 'planned',
    description: 'Tab bend: the arrow and curve that mark a string bend.',
    advanceWidth: 1.2,
  },
  {
    id: 'msharing.tablature.slide',
    category: 'span',
    status: 'planned',
    description: 'Tab slide: the slanted stroke between two fret numbers.',
    advanceWidth: 1.2,
  },
  {
    id: 'msharing.tablature.harmonic',
    category: 'articulation',
    status: 'planned',
    description: 'Tab harmonic: the angle bracket over a fret number.',
    advanceWidth: 0.8,
  },
  {
    id: 'msharing.tablature.deadNote',
    category: 'notehead',
    status: 'planned',
    description: 'Dead note: the x that marks a percussive mute on a tab string.',
    advanceWidth: 0.6,
  },
  {
    id: 'msharing.tablature.palmMute',
    category: 'span',
    status: 'planned',
    description: 'Palm mute: the P.M. bracket that spans muted notes.',
    advanceWidth: 1.2,
  },
  {
    id: 'msharing.tablature.letRing',
    category: 'span',
    status: 'planned',
    description: 'Let ring: the l.r. bracket that spans ringing notes.',
    advanceWidth: 1.2,
  },

  // ------------------------------------------------------- percussion
  {
    id: 'msharing.percussion.sticking',
    category: 'articulation',
    status: 'planned',
    description: 'Sticking letters (L, R, both) for percussion parts.',
    advanceWidth: 0.6,
  },
  {
    id: 'msharing.percussion.instrumentLabel',
    category: 'timeSignature',
    status: 'planned',
    description: 'Percussion instrument labels above a percussion staff.',
    advanceWidth: 1.2,
  },

  // --------------------------------------------------------- numerals
  {
    id: 'msharing.notation.rehearsalDigit',
    category: 'timeSignature',
    status: 'planned',
    description: 'Rehearsal and measure numbers in their own boxed or circled style.',
    advanceWidth: 0.9,
  },
  {
    id: 'msharing.notation.octaveDigit',
    category: 'timeSignature',
    status: 'planned',
    description: 'Octave digits (8, 15) for octave-transposing clefs and lines.',
    advanceWidth: 0.7,
  },
];
