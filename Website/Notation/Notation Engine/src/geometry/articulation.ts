import type { VerticalSide } from '../core/direction.js';
import type { ArticulationType } from '../core/note.js';
import type { StemDirection } from './stem.js';

// §9.19's type is DECLARED in core/note.ts (the layer that owns the Note
// these attach to) and re-exported here, so geometry callers keep
// importing it from geometry exactly as before -- one declaration, not
// two that can drift. Same shape as geometry/flag.ts's DurationType
// re-export.
export type { ArticulationType };
export type ArticulationSide = VerticalSide;

/**
 * Where on the note an articulation is drawn.
 *
 * Three families, and the difference is not cosmetic:
 *
 *   - `noteheadSide` -- the ordinary mark that hugs the head and flips
 *     with the stem (staccato, accent, tenuto, ...). §9.19's default.
 *   - `aboveStaff` -- a mark that belongs to the phrase rather than to the
 *     head (a breath mark, a caesura, and marcato's own named exception).
 *     It never flips with the stem, because it is not describing the
 *     note's attack direction.
 *   - `besideHead` -- a mark that sits to one SIDE of the head (a scoop
 *     and a plop before the note, a doit and a falloff after it). Its
 *     meaning is "the pitch arrives this way", which is a horizontal
 *     relationship the vertical families cannot express.
 *
 * Spelling the families out means the renderer has one `switch` instead of
 * a growing pile of per-type exceptions, and a new articulation has to
 * declare which family it belongs to before it can be drawn at all.
 */
export type ArticulationPlacement =
  | { readonly kind: 'noteheadSide' }
  | { readonly kind: 'aboveStaff' }
  | { readonly kind: 'besideHead'; readonly side: 'left' | 'right' };

const PLACEMENTS: Readonly<Record<ArticulationType, ArticulationPlacement>> = {
  accent: { kind: 'noteheadSide' },
  staccato: { kind: 'noteheadSide' },
  tenuto: { kind: 'noteheadSide' },
  marcato: { kind: 'aboveStaff' },
  staccatissimo: { kind: 'noteheadSide' },
  sforzato: { kind: 'noteheadSide' },
  detachedLegato: { kind: 'noteheadSide' },
  stress: { kind: 'noteheadSide' },
  unstress: { kind: 'noteheadSide' },
  breathMark: { kind: 'aboveStaff' },
  caesura: { kind: 'aboveStaff' },
  scoop: { kind: 'besideHead', side: 'left' },
  plop: { kind: 'besideHead', side: 'left' },
  doit: { kind: 'besideHead', side: 'right' },
  falloff: { kind: 'besideHead', side: 'right' },
};

/** Which family this articulation belongs to -- see `ArticulationPlacement`. */
export function articulationPlacement(type: ArticulationType): ArticulationPlacement {
  return PLACEMENTS[type];
}

/**
 * §9.19's default rule ("notehead side") is the exact same relationship
 * ties already use (§9.15): opposite the stem. Marcato is the one named
 * exception -- always above in single-voice writing, regardless of stem
 * direction, confirmed with zero disagreement across every source
 * consulted.
 *
 * The two newer families answer `above` for every stem direction: a
 * breath mark, a caesura and a marcato never flip, and a beside-the-head
 * mark's side is horizontal, so a vertical side is meaningless for it.
 * Keeping the function total (every type answers something) is what lets
 * a caller that only cares about the ordinary family still call it.
 */
export function articulationSide(
  type: ArticulationType,
  stemDirection: StemDirection,
): ArticulationSide {
  if (PLACEMENTS[type].kind !== 'noteheadSide') {
    return 'above';
  }
  return stemDirection === 'down' ? 'above' : 'below';
}

/**
 * Each articulation's real, pre-drawn SMuFL glyph.
 *
 * Every articulation that HAS a separate Above/Below variant names both;
 * the ones that do not (a breath comma, a caesura, the four brass
 * gestures) name one glyph for both sides, because the mark itself has no
 * upright/inverted form. Mapping `unstress` to `articUnstress*` rather
 * than to a flipped stress is the same distinction: the font draws the
 * open parenthesis, and a transform would draw a different mark.
 */
const GLYPH_NAMES: Readonly<Record<ArticulationType, Readonly<Record<ArticulationSide, string>>>> =
  {
    accent: { above: 'articAccentAbove', below: 'articAccentBelow' },
    staccato: { above: 'articStaccatoAbove', below: 'articStaccatoBelow' },
    tenuto: { above: 'articTenutoAbove', below: 'articTenutoBelow' },
    marcato: { above: 'articMarcatoAbove', below: 'articMarcatoBelow' },
    staccatissimo: { above: 'articStaccatissimoAbove', below: 'articStaccatissimoBelow' },
    sforzato: { above: 'articSoftAccentAbove', below: 'articSoftAccentBelow' },
    detachedLegato: { above: 'articTenutoStaccatoAbove', below: 'articTenutoStaccatoBelow' },
    stress: { above: 'articStressAbove', below: 'articStressBelow' },
    unstress: { above: 'articUnstressAbove', below: 'articUnstressBelow' },
    breathMark: { above: 'breathMarkComma', below: 'breathMarkComma' },
    caesura: { above: 'caesura', below: 'caesura' },
    scoop: { above: 'brassScoop', below: 'brassScoop' },
    plop: { above: 'brassPlop', below: 'brassPlop' },
    doit: { above: 'brassDoitMedium', below: 'brassDoitMedium' },
    // `house`: SMuFL draws four fall families (lip, rough, smooth, each in
    // a short/medium/long axis) and MusicXML names none of them.
    // Smooth-medium is the middle of the set -- the shape a reader expects
    // under a "fall" without claiming a brass technique the file did not
    // state.
    falloff: { above: 'brassFallSmoothMedium', below: 'brassFallSmoothMedium' },
  };

/**
 * The real, pre-drawn SMuFL glyph for this articulation+side -- every
 * articulation has its own separate Above/Below variant (confirmed
 * against glyphnames.json before assuming a single glyph needing a
 * transform), so this is a lookup, not a computed rotation.
 */
export function articulationGlyphName(type: ArticulationType, side: ArticulationSide): string {
  return GLYPH_NAMES[type][side];
}

/** True when the same glyph is drawn on both sides, i.e. the mark has no upright/inverted form. */
export function articulationIsSideSymmetric(type: ArticulationType): boolean {
  return GLYPH_NAMES[type].above === GLYPH_NAMES[type].below;
}
