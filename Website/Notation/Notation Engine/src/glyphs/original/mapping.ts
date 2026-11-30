/**
 * Part W.5: one boundary where notation vocabulary becomes a glyph id.
 *
 * The parser does not know what a glyph is, and the glyph system does not
 * know what MusicXML is. Between them sits this table: given a semantic
 * name -- a note type, a clef sign, an accidental value -- it answers with
 * a glyph id, or with the diagnostic that explains why there is none.
 *
 * Every table entry names a glyph the inventory actually holds, and every
 * answer is either a drawn glyph or a diagnostic. That is what stops the
 * mapping from becoming a quiet list of wishes.
 */
import type { Diagnostic } from '../../parser/musicxml/diagnostic.js';
import { diagnostic } from '../../parser/musicxml/diagnostic.js';
import type { OriginalGlyphDefinition } from './geometry.js';
import { missingOriginalGlyphDiagnostic, originalGlyph } from './index.js';

export interface GlyphMappingHit {
  readonly ok: true;
  readonly glyphId: string;
  readonly glyph: OriginalGlyphDefinition;
}

export interface GlyphMappingMiss {
  readonly ok: false;
  readonly diagnostic: Diagnostic;
}

export type GlyphMapping = GlyphMappingHit | GlyphMappingMiss;

function hit(glyphId: string): GlyphMapping {
  const glyph = originalGlyph(glyphId);
  if (glyph === undefined) {
    return {
      ok: false,
      diagnostic: diagnostic(
        'error',
        'GLYPH_MAPPING_BROKEN',
        `The mapping names ${glyphId}, which is not in the inventory.`,
      ),
    };
  }
  return { ok: true, glyphId, glyph };
}

function miss(notation: string, why: string): GlyphMapping {
  return {
    ok: false,
    diagnostic: diagnostic('warning', 'GLYPH_NOT_DRAWN', `No glyph for ${notation}: ${why}`),
  };
}

/** Note type -> notehead. A stem or flag is added by the caller, not here. */
const NOTEHEAD_BY_TYPE: Readonly<Record<string, string>> = {
  breve: 'msharing.notehead.doubleWhole',
  'double-whole': 'msharing.notehead.doubleWhole',
  whole: 'msharing.notehead.whole',
  half: 'msharing.notehead.half',
  quarter: 'msharing.notehead.filled',
  eighth: 'msharing.notehead.filled',
  '16th': 'msharing.notehead.filled',
  '32nd': 'msharing.notehead.filled',
  '64th': 'msharing.notehead.filled',
  '128th': 'msharing.notehead.filled',
  '256th': 'msharing.notehead.filled',
  '512th': 'msharing.notehead.filled',
  '1024th': 'msharing.notehead.filled',
};

/** A shaped notehead overrides the type's default. */
const NOTEHEAD_BY_SHAPE: Readonly<Record<string, string>> = {
  normal: '',
  diamond: 'msharing.notehead.diamond',
  'diamond-filled': 'msharing.notehead.diamond',
  x: 'msharing.notehead.x',
  cross: 'msharing.notehead.x',
  slash: 'msharing.notehead.slash',
  triangle: 'msharing.notehead.triangle',
  'triangle-up': 'msharing.notehead.triangle',
  square: 'msharing.notehead.square',
  rectangle: 'msharing.notehead.rectangle',
  moon: 'msharing.notehead.moon',
  cluster: 'msharing.notehead.cluster',
  none: 'msharing.notehead.none',
};

const REST_BY_TYPE: Readonly<Record<string, string>> = {
  whole: 'msharing.rest.whole',
  half: 'msharing.rest.half',
  quarter: 'msharing.rest.quarter',
  eighth: 'msharing.rest.eighth',
  '16th': 'msharing.rest.sixteenth',
  '32nd': 'msharing.rest.thirtySecond',
  '64th': 'msharing.rest.sixtyFourth',
};

const CLEF_BY_SIGN: Readonly<Record<string, string>> = {
  G: 'msharing.clef.g',
  F: 'msharing.clef.f',
  C: 'msharing.clef.c',
  percussion: 'msharing.clef.percussion',
  PERCUSSION: 'msharing.clef.percussion',
  G8vb: 'msharing.clef.g.8vb',
  G8va: 'msharing.clef.g.8va',
};

const ACCIDENTAL_BY_VALUE: Readonly<Record<string, string>> = {
  sharp: 'msharing.accidental.sharp',
  flat: 'msharing.accidental.flat',
  natural: 'msharing.accidental.natural',
  'double-sharp': 'msharing.accidental.doubleSharp',
  'sharp-sharp': 'msharing.accidental.doubleSharp',
  'flat-flat': 'msharing.accidental.doubleFlat',
  'double-flat': 'msharing.accidental.doubleFlat',
  'natural-sharp': 'msharing.accidental.natural',
  'natural-flat': 'msharing.accidental.natural',
  'quarter-sharp': 'msharing.accidental.microtonal.quarterSharp',
  'quarter-flat': 'msharing.accidental.microtonal.quarterFlat',
  'three-quarters-sharp': 'msharing.accidental.microtonal.threeQuarterSharp',
  'three-quarters-flat': 'msharing.accidental.microtonal.threeQuarterFlat',
  sori: 'msharing.accidental.microtonal.sori',
  koron: 'msharing.accidental.microtonal.koron',
};

const ARTICULATION_BY_NAME: Readonly<Record<string, string>> = {
  staccato: 'msharing.articulation.staccato',
  tenuto: 'msharing.articulation.tenuto',
  accent: 'msharing.articulation.accent',
  fermata: 'msharing.articulation.fermata',
  'fermata-normal': 'msharing.articulation.fermata',
  marcato: 'msharing.articulation.marcato',
  stress: 'msharing.articulation.stress',
  unstress: 'msharing.articulation.unstress',
  'tenuto-staccato': 'msharing.articulation.tenutoStaccato',
  'strong-accent': 'msharing.articulation.strongAccent',
  'up-bow': 'msharing.articulation.upBow',
  'down-bow': 'msharing.articulation.downBow',
  open: 'msharing.articulation.openString',
  'open-string': 'msharing.articulation.openString',
  harmonic: 'msharing.articulation.openString',
  'snap-pizzicato': 'msharing.articulation.snapPizzicato',
  breath: 'msharing.breath.comma',
  caesura: 'msharing.breath.caesura',
};

const BARLINE_BY_STYLE: Readonly<Record<string, string>> = {
  regular: 'msharing.barline.regular',
  'light-light': 'msharing.barline.double',
  'light-heavy': 'msharing.barline.final',
  'heavy-light': 'msharing.barline.final',
  'repeat-start': 'msharing.barline.repeatStart',
  'repeat-end': 'msharing.barline.repeatEnd',
};

const FLAG_BY_COUNT: Readonly<Record<number, string>> = {
  1: 'msharing.flag.eighth',
  2: 'msharing.flag.sixteenth',
  3: 'msharing.flag.thirtySecond',
  4: 'msharing.flag.sixtyFourth',
};

/**
 * Dynamics are words; the mark is spelled from the same letters.
 *
 * The keys are the `<dynamics>` child names MusicXML defines. Every level in
 * `DYNAMIC_LEVELS` has a key here, plus the two spellings of niente and the
 * `rfz` form some scores write. A level with no key is a mark the parser
 * reads and the mapping refuses -- and a key pointing at the wrong id is
 * worse, because the score draws a different mark without saying so.
 */
const DYNAMIC_BY_NAME: Readonly<Record<string, string>> = {
  pppppp: 'msharing.dynamic.pppppp',
  ppppp: 'msharing.dynamic.ppppp',
  pppp: 'msharing.dynamic.pppp',
  ppp: 'msharing.dynamic.ppp',
  pp: 'msharing.dynamic.pp',
  p: 'msharing.dynamic.p',
  mp: 'msharing.dynamic.mp',
  mf: 'msharing.dynamic.mezzoForte',
  f: 'msharing.dynamic.f',
  ff: 'msharing.dynamic.fortissimo',
  fff: 'msharing.dynamic.fff',
  ffff: 'msharing.dynamic.ffff',
  fffff: 'msharing.dynamic.fffff',
  ffffff: 'msharing.dynamic.ffffff',
  fp: 'msharing.dynamic.fp',
  sf: 'msharing.dynamic.sf',
  sfp: 'msharing.dynamic.sfp',
  sfpp: 'msharing.dynamic.sfpp',
  sfz: 'msharing.dynamic.sfz',
  sffz: 'msharing.dynamic.sffz',
  sfzp: 'msharing.dynamic.sfzp',
  fz: 'msharing.dynamic.fz',
  pf: 'msharing.dynamic.pf',
  // `rf` is the level; `rfz` is the same mark written the long way. Both
  // point at the one rinforzando artwork, which is spelled r-f-z.
  rf: 'msharing.dynamic.rfz',
  rfz: 'msharing.dynamic.rfz',
  n: 'msharing.dynamic.niente',
  niente: 'msharing.dynamic.niente',
};

/** Navigation signs, by the name a `<repeat>` or `<sound>` carries. */
const NAVIGATION_BY_NAME: Readonly<Record<string, string>> = {
  segno: 'msharing.navigation.segno',
  coda: 'msharing.navigation.coda',
  'repeat-dots': 'msharing.navigation.repeatDots',
};

function lookup(
  table: Readonly<Record<string, string>>,
  key: string,
  notation: string,
): GlyphMapping {
  const glyphId = table[key];
  if (glyphId === undefined)
    return miss(`${notation} "${key}"`, 'this engine has no mapping for it');
  const glyph = originalGlyph(glyphId);
  if (glyph === undefined) return hit(glyphId); // hit() reports the broken table entry
  if (glyph.status === 'planned') {
    return { ok: false, diagnostic: missingOriginalGlyphDiagnostic(glyphId) };
  }
  if (glyph.status === 'unsupported') return miss(`${notation} "${key}"`, glyph.description);
  return hit(glyphId);
}

/** The notehead for a MusicXML `<type>`, optionally shaped by `<notehead>`. */
export function glyphForNoteType(type: string | undefined, notehead?: string): GlyphMapping {
  if (type === undefined)
    return miss('a note with no <type>', 'the type is what selects a notehead');
  if (notehead !== undefined) {
    const shaped = NOTEHEAD_BY_SHAPE[notehead];
    if (shaped !== undefined && shaped !== '')
      return lookup(NOTEHEAD_BY_SHAPE, notehead, 'notehead');
  }
  return lookup(NOTEHEAD_BY_TYPE, type, 'note type');
}

/** The rest glyph for a MusicXML `<rest>` measure position... or its type. */
export function glyphForRest(type: string | undefined, wholeMeasure = false): GlyphMapping {
  if (wholeMeasure) return lookup(REST_BY_TYPE, 'whole', 'whole-measure rest');
  if (type === undefined) return miss('a rest with no <type>', 'the type is what selects a rest');
  return lookup(REST_BY_TYPE, type, 'rest type');
}

export function glyphForClef(sign: string | undefined, octaveChange = 0): GlyphMapping {
  if (sign === undefined) return miss('a clef with no sign', 'the sign is what selects a clef');
  if (octaveChange !== 0) {
    return lookup(CLEF_BY_SIGN, `${sign}${octaveChange > 0 ? '8va' : '8vb'}`, 'octave clef');
  }
  return lookup(CLEF_BY_SIGN, sign, 'clef sign');
}

export function glyphForAccidental(value: string | undefined): GlyphMapping {
  if (value === undefined)
    return miss('an accidental with no value', 'the value is what selects a glyph');
  return lookup(ACCIDENTAL_BY_VALUE, value, 'accidental');
}

export function glyphForArticulation(name: string | undefined): GlyphMapping {
  if (name === undefined)
    return miss('an articulation with no name', 'the name is what selects a glyph');
  return lookup(ARTICULATION_BY_NAME, name, 'articulation');
}

export function glyphForBarline(style: string | undefined): GlyphMapping {
  if (style === undefined || style === 'regular')
    return lookup(BARLINE_BY_STYLE, 'regular', 'barline');
  return lookup(BARLINE_BY_STYLE, style, 'barline style');
}

/** Flags are counted, not named: one flag for an eighth, two for a sixteenth. */
export function glyphForFlagCount(count: number): GlyphMapping {
  const glyphId = FLAG_BY_COUNT[count];
  if (glyphId === undefined) return miss(`${count} flags`, 'this engine draws up to three');
  const glyph = originalGlyph(glyphId);
  if (glyph !== undefined && glyph.status === 'planned') {
    return { ok: false, diagnostic: missingOriginalGlyphDiagnostic(glyphId) };
  }
  return hit(glyphId);
}

/** One dynamic mark, by its MusicXML name: "sfz", "mp", "niente". */
export function glyphForDynamic(name: string | undefined): GlyphMapping {
  if (name === undefined) return miss('a dynamic with no name', 'the name is what selects a glyph');
  return lookup(DYNAMIC_BY_NAME, name, 'dynamic');
}

/** A navigation sign: segno, coda, repeat dots. */
export function glyphForNavigation(name: string | undefined): GlyphMapping {
  if (name === undefined)
    return miss('a navigation mark with no name', 'the name is what selects a glyph');
  return lookup(NAVIGATION_BY_NAME, name, 'navigation mark');
}

export function glyphForAugmentationDot(): GlyphMapping {
  return hit('msharing.augmentationDot');
}

/**
 * Every mapping this module knows, as data -- so a test can walk the whole
 * table rather than the cases someone remembered to write.
 */
export function glyphMappingTables(): Readonly<Record<string, Readonly<Record<string, string>>>> {
  return {
    noteheadByType: NOTEHEAD_BY_TYPE,
    noteheadByShape: NOTEHEAD_BY_SHAPE,
    restByType: REST_BY_TYPE,
    clefBySign: CLEF_BY_SIGN,
    accidentalByValue: ACCIDENTAL_BY_VALUE,
    articulationByName: ARTICULATION_BY_NAME,
    barlineByStyle: BARLINE_BY_STYLE,
    flagByCount: Object.fromEntries(Object.entries(FLAG_BY_COUNT).map(([k, v]) => [String(k), v])),
    dynamicByName: DYNAMIC_BY_NAME,
    navigationByName: NAVIGATION_BY_NAME,
  };
}
