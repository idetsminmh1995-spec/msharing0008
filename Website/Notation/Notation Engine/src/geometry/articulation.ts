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
 * §9.19's default rule ("notehead side") is the exact same relationship
 * ties already use (§9.15): opposite the stem. Marcato is the one named
 * exception -- always above in single-voice writing, regardless of stem
 * direction, confirmed with zero disagreement across every source
 * consulted.
 */
export function articulationSide(
  type: ArticulationType,
  stemDirection: StemDirection,
): ArticulationSide {
  if (type === 'marcato') {
    return 'above';
  }
  return stemDirection === 'down' ? 'above' : 'below';
}

const GLYPH_NAMES: Readonly<Record<ArticulationType, Readonly<Record<ArticulationSide, string>>>> =
  {
    accent: { above: 'articAccentAbove', below: 'articAccentBelow' },
    staccato: { above: 'articStaccatoAbove', below: 'articStaccatoBelow' },
    tenuto: { above: 'articTenutoAbove', below: 'articTenutoBelow' },
    marcato: { above: 'articMarcatoAbove', below: 'articMarcatoBelow' },
    staccatissimo: { above: 'articStaccatissimoAbove', below: 'articStaccatissimoBelow' },
    sforzato: { above: 'articSoftAccentAbove', below: 'articSoftAccentBelow' },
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
