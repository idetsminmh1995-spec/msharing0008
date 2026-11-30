/**
 * Part W.12: the dynamic marks.
 *
 * A dynamic is a word, not a symbol: `ppp`, `sfz`, `fp` are letters on one
 * baseline. The engine used to draw two of the levels this
 * repository's own mapping asks for (`ff`, `mf`) and hand every other one to
 * the font, so a score with `p` was drawn by two different hands -- and the
 * corpus audit could not see it, because no fixture happened to use one.
 *
 * So the family is drawn the way a word is drawn: seven letters, each with a
 * fixed advance, composed left to right. `ppp` is three `p`s, `sfz` is
 * `s`+`f`+`z`. That is why the letters are functions of their own origin --
 * the same `p` at x=0 and at x=1.24 must be the same shape, or `pp` and `p`
 * stop looking like the same letter at different sizes.
 *
 * One pen: every stroke in every letter is `DYNAMIC_STROKE` wide, and every
 * letter sits on the same baseline with the same x-height and ascender. A
 * dynamic is read at a glance from across a page; letters that disagree by a
 * hundredth of a space read as a printing fault.
 */
import type { GlyphStroke, OriginalGlyphDefinition } from './types.js';

/** Stroke width of every dynamic letter -- bold enough to read at 25% scale. */
const DYNAMIC_STROKE = 0.2;
/** Where the letters' feet sit. The dynamic anchor is the word's middle. */
const BASELINE = 0;
const X_HEIGHT = 0.6;
const ASCENDER = 0.95;
const DESCENDER = -0.45;

const round = (value: number): number => Math.round(value * 1000) / 1000;

interface Letter {
  /** How far the next letter starts to the right of this one's origin. */
  readonly advance: number;
  /** Paths in the letter's own coordinates: x=0 is its left edge, y=0 the baseline. */
  readonly strokes: (dx: number) => readonly string[];
}

/**
 * `p` -- stem, and a bowl that closes on the stem. The bowl is a stroke and
 * not a fill so that it keeps its weight beside `f`, which is a stroke too.
 */
const LETTER_P: Letter = {
  advance: 0.62,
  strokes: (x) => [
    `M${round(x + 0.07)} ${round(DESCENDER)}L${round(x + 0.07)} ${round(X_HEIGHT)}` +
      `Q${round(x + 0.55)} ${round(X_HEIGHT)} ${round(x + 0.55)} 0.33` +
      `Q${round(x + 0.55)} 0.06 ${round(x + 0.07)} 0.06`,
  ],
};

/** `f` -- ascender with a hook, and a crossbar shorter than the letter is tall. */
const LETTER_F: Letter = {
  advance: 0.5,
  strokes: (x) => [
    `M${round(x + 0.26)} ${round(DESCENDER)}L${round(x + 0.26)} 0.82` +
      `Q${round(x + 0.26)} ${round(ASCENDER)} ${round(x + 0.42)} ${round(ASCENDER)}`,
    `M${round(x + 0.02)} 0.44L${round(x + 0.5)} 0.44`,
  ],
};

/** `m` -- a stem and two arches, the second one starting where the first ends. */
const LETTER_M: Letter = {
  advance: 0.86,
  strokes: (x) => [
    `M${round(x + 0.07)} ${round(DESCENDER)}L${round(x + 0.07)} ${round(X_HEIGHT)}`,
    `M${round(x + 0.07)} 0.44Q${round(x + 0.07)} ${round(X_HEIGHT)} ${round(x + 0.26)} ${round(X_HEIGHT)}` +
      `Q${round(x + 0.42)} ${round(X_HEIGHT)} ${round(x + 0.42)} 0.4L${round(x + 0.42)} ${round(DESCENDER)}`,
    `M${round(x + 0.42)} 0.4Q${round(x + 0.42)} ${round(X_HEIGHT)} ${round(x + 0.61)} ${round(X_HEIGHT)}` +
      `Q${round(x + 0.78)} ${round(X_HEIGHT)} ${round(x + 0.78)} 0.4L${round(x + 0.78)} ${round(DESCENDER)}`,
  ],
};

/** `s` -- two bowls, the upper one opening left and the lower one right. */
const LETTER_S: Letter = {
  advance: 0.5,
  strokes: (x) => [
    `M${round(x + 0.44)} 0.5Q${round(x + 0.44)} ${round(X_HEIGHT)} ${round(x + 0.26)} ${round(X_HEIGHT)}` +
      `Q${round(x + 0.07)} ${round(X_HEIGHT)} ${round(x + 0.07)} 0.47` +
      `Q${round(x + 0.07)} 0.34 ${round(x + 0.26)} 0.31` +
      `Q${round(x + 0.45)} 0.28 ${round(x + 0.45)} 0.14` +
      `Q${round(x + 0.45)} 0 ${round(x + 0.26)} 0` +
      `Q${round(x + 0.06)} 0 ${round(x + 0.06)} 0.12`,
  ],
};

/** `z` -- the crossbar, the diagonal and the foot, one open polyline. */
const LETTER_Z: Letter = {
  advance: 0.5,
  strokes: (x) => [
    `M${round(x + 0.06)} ${round(X_HEIGHT)}L${round(x + 0.44)} ${round(X_HEIGHT)}` +
      `L${round(x + 0.06)} 0L${round(x + 0.44)} 0`,
  ],
};

/** `r` -- a stem and a shoulder, the shortest letter in the family. */
const LETTER_R: Letter = {
  advance: 0.42,
  strokes: (x) => [
    `M${round(x + 0.07)} ${round(DESCENDER)}L${round(x + 0.07)} ${round(X_HEIGHT)}`,
    `M${round(x + 0.07)} 0.42Q${round(x + 0.07)} ${round(X_HEIGHT)} ${round(x + 0.25)} ${round(X_HEIGHT)}` +
      `Q${round(x + 0.36)} ${round(X_HEIGHT)} ${round(x + 0.4)} 0.52`,
  ],
};

/** `n` -- a stem and one arch. */
const LETTER_N: Letter = {
  advance: 0.56,
  strokes: (x) => [
    `M${round(x + 0.07)} ${round(DESCENDER)}L${round(x + 0.07)} ${round(X_HEIGHT)}`,
    `M${round(x + 0.07)} 0.44Q${round(x + 0.07)} ${round(X_HEIGHT)} ${round(x + 0.27)} ${round(X_HEIGHT)}` +
      `Q${round(x + 0.48)} ${round(X_HEIGHT)} ${round(x + 0.48)} 0.4L${round(x + 0.48)} ${round(DESCENDER)}`,
  ],
};

const LETTERS: Readonly<Record<string, Letter>> = {
  p: LETTER_P,
  f: LETTER_F,
  m: LETTER_M,
  s: LETTER_S,
  z: LETTER_Z,
  r: LETTER_R,
  n: LETTER_N,
};

/** Tracking between letters: two `p`s must read as two letters, not one wide one. */
const TRACKING = 0.08;

/** One dynamic word: its letters set left to right on the shared baseline. */
function dynamicWord(
  id: string,
  smuflName: string,
  description: string,
  word: string,
): OriginalGlyphDefinition {
  let x = 0;
  const strokes: GlyphStroke[] = [];
  for (const letter of word) {
    const shape = LETTERS[letter];
    if (shape === undefined) throw new Error(`No dynamic letter "${letter}" in "${word}".`);
    for (const path of shape.strokes(x)) strokes.push({ path, width: DYNAMIC_STROKE });
    x += shape.advance + TRACKING;
  }
  const width = round(x - TRACKING + 0.06);
  return {
    id,
    category: 'dynamic',
    status: 'implemented',
    smuflName,
    description,
    advanceWidth: width,
    // Dynamics are centred on their own word, not on a letter: `ppp` hangs
    // differently from `p`, and a mark anchored to its first letter would
    // drift right as the word grows.
    anchors: { dynamicCenter: [round(width / 2), BASELINE] },
    strokes,
  };
}

/** Every dynamic level the engine's own MusicXML mapping asks for. */
export const DYNAMIC_GLYPHS: readonly OriginalGlyphDefinition[] = [
  dynamicWord('msharing.dynamic.piano', 'dynamicPiano', 'p: a single soft letter.', 'p'),
  dynamicWord('msharing.dynamic.pianissimo', 'dynamicPP', 'pp: two soft letters.', 'pp'),
  dynamicWord('msharing.dynamic.pianississimo', 'dynamicPPP', 'ppp: three soft letters.', 'ppp'),
  dynamicWord(
    'msharing.dynamic.pianissississimo',
    'dynamicPPPP',
    'pppp: four soft letters.',
    'pppp',
  ),
  dynamicWord(
    'msharing.dynamic.pianississississimo',
    'dynamicPPPPP',
    'ppppp: five soft letters.',
    'ppppp',
  ),
  dynamicWord(
    'msharing.dynamic.pianissississississimo',
    'dynamicPPPPPP',
    'pppppp: six soft letters.',
    'pppppp',
  ),
  dynamicWord('msharing.dynamic.mezzoPiano', 'dynamicMP', 'mp: a soft letter after an m.', 'mp'),
  dynamicWord('msharing.dynamic.mezzoForte', 'dynamicMF', 'mf: a forte letter after an m.', 'mf'),
  dynamicWord('msharing.dynamic.forte', 'dynamicForte', 'f: a single strong letter.', 'f'),
  dynamicWord('msharing.dynamic.fortissimo', 'dynamicFF', 'ff: two strong letters.', 'ff'),
  dynamicWord('msharing.dynamic.fortississimo', 'dynamicFFF', 'fff: three strong letters.', 'fff'),
  dynamicWord(
    'msharing.dynamic.fortissississimo',
    'dynamicFFFF',
    'ffff: four strong letters.',
    'ffff',
  ),
  dynamicWord(
    'msharing.dynamic.fortississississimo',
    'dynamicFFFFF',
    'fffff: five strong letters.',
    'fffff',
  ),
  dynamicWord(
    'msharing.dynamic.fortissississississimo',
    'dynamicFFFFFF',
    'ffffff: six strong letters.',
    'ffffff',
  ),
  dynamicWord('msharing.dynamic.sforzando', 'dynamicSforzando', 'sf: a sudden accent.', 'sf'),
  dynamicWord(
    'msharing.dynamic.sforzandoPiano',
    'dynamicSforzandoPiano',
    'sfp: accent, then soft.',
    'sfp',
  ),
  dynamicWord(
    'msharing.dynamic.sforzandoPianissimo',
    'dynamicSforzandoPianissimo',
    'sfpp: accent, then very soft.',
    'sfpp',
  ),
  dynamicWord('msharing.dynamic.fortePiano', 'dynamicFortePiano', 'fp: strong, then soft.', 'fp'),
  dynamicWord('msharing.dynamic.rinforzando', 'dynamicRinforzando', 'rf: a reinforced tone.', 'rf'),
  dynamicWord(
    'msharing.dynamic.rinforzando1',
    'dynamicRinforzando1',
    'rfz: a reinforced tone, written the long way.',
    'rfz',
  ),
  dynamicWord('msharing.dynamic.sforzato', 'dynamicSforzato', 'sfz: a forced accent.', 'sfz'),
  dynamicWord(
    'msharing.dynamic.sforzatoFF',
    'dynamicSforzatoFF',
    'sffz: a forced accent, loud.',
    'sffz',
  ),
  dynamicWord('msharing.dynamic.forzando', 'dynamicForzando', 'fz: a forced single tone.', 'fz'),
  dynamicWord('msharing.dynamic.niente', 'dynamicNiente', 'n: nothing -- silence fading in.', 'n'),
  dynamicWord('msharing.dynamic.pianoForte', 'dynamicPF', 'pf: soft, then strong.', 'pf'),
  dynamicWord(
    'msharing.dynamic.sforzatoPiano',
    'dynamicSforzatoPiano',
    'sfzp: forced accent, then soft.',
    'sfzp',
  ),
];

/** The letters the family is built from, exposed so a test can prove the pen is one pen. */
export const DYNAMIC_LETTERS: readonly string[] = Object.keys(LETTERS);
