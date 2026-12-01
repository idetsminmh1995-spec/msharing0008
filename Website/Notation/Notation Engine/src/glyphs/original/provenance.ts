/**
 * W.0 clean-room provenance for the Original Music Glyph System.
 *
 * This is deliberately metadata about the definitions in this repository,
 * not a second source of artwork. The registry remains the source of shape,
 * metrics, anchors, and mapping behavior; this record makes ownership and
 * provenance auditable for every registry entry.
 */
import type { GlyphStatus, OriginalGlyphDefinition } from './types.js';

export type OriginalGlyphProvenanceStatus = 'internal-original';

export interface OriginalGlyphProvenance {
  readonly glyphId: string;
  readonly designSource: 'src/glyphs/original/geometry.ts';
  readonly creator: 'M Sharing Notation Engine team';
  readonly creationDate: '2026-11-30';
  readonly revision: 'W.0-r1';
  readonly provenanceStatus: OriginalGlyphProvenanceStatus;
  readonly inventoryStatus: GlyphStatus;
  /** SMuFL names are interoperability labels only, never artwork sources. */
  readonly smuflReference?: string;
  /** Registry identity this record documents. */
  readonly provenanceReference: string;
}

const COMMON_RECORD = {
  designSource: 'src/glyphs/original/geometry.ts',
  creator: 'M Sharing Notation Engine team',
  creationDate: '2026-11-30',
  revision: 'W.0-r1',
  provenanceStatus: 'internal-original',
} as const;

/**
 * Produce one complete, immutable record for each definition in the current
 * inventory. Deriving this from the registry prevents a hand-maintained list
 * from silently omitting a newly added glyph.
 */
export function originalGlyphProvenance(
  inventory: readonly OriginalGlyphDefinition[],
): readonly OriginalGlyphProvenance[] {
  return Object.freeze(
    inventory.map((glyph) =>
      Object.freeze({
        ...COMMON_RECORD,
        glyphId: glyph.id,
        provenanceReference: `original-glyph:${glyph.id}`,
        inventoryStatus: glyph.status,
        ...(glyph.smuflName === undefined ? {} : { smuflReference: glyph.smuflName }),
      }),
    ),
  );
}
