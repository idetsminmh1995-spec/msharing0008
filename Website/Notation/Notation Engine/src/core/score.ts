import type { Part } from './part.js';

/** The whole piece: every Part, plus optional piece-level metadata. */
/**
 * MusicXML's `<group-symbol>`: what is drawn down the left edge of a
 * `<part-group>`. `bracketSquare` is MusicXML's own `bracket-square`
 * (a bracket whose corners are square rather than slightly rounded);
 * `brace` is the curly brace a keyboard or harp group uses.
 */
export type PartGroupSymbol = 'bracket' | 'brace' | 'square' | 'line' | 'bracketSquare';

/**
 * A `<part-group>`: parts that are bracketed together down the left edge of
 * every system -- orchestral families (woodwind, brass, strings), a choir's
 * SA/TB, the manuals of an organ. This is the STRUCTURAL version of §9.18's
 * brace, which joins one part's own staves; a group spans several parts.
 *
 * Membership is by INDEX into `Score.parts`, inclusive, and resolved at
 * parse time -- so a caller does not have to know MusicXML's `number`
 * bookkeeping, while a writer can reconstruct it.
 */
export interface PartGroup {
  /** MusicXML's `number`, kept so a writer can re-emit the same nesting identity. */
  readonly number: number;
  /** Absent for `<group-symbol>none</group-symbol>`: a group that only groups barlines. */
  readonly symbol?: PartGroupSymbol;
  /** `<group-barline>yes`: barlines run through every member, not one per part. */
  readonly barline: boolean;
  /** `<group-name>`, when the source named the group. */
  readonly name?: string;
  /** First member, as an index into `Score.parts`. */
  readonly firstPartIndex: number;
  /** Last member, inclusive. Never less than `firstPartIndex`. */
  readonly lastPartIndex: number;
}

export interface Score {
  readonly parts: readonly Part[];
  /** Work title, falling back to the movement title when no work title is provided. */
  readonly title?: string;
  /** The creator marked as the composer in the source metadata, when present. */
  readonly composer?: string;
  /**
   * `<part-group>`s, outer-first. Absent when the source grouped nothing,
   * which is the overwhelmingly common case and keeps a plain score's
   * shape unchanged.
   */
  readonly partGroups?: readonly PartGroup[];
}

export interface ScoreInit {
  parts: readonly Part[];
  title?: string;
  composer?: string;
  partGroups?: readonly PartGroup[];
}

export function score(init: ScoreInit): Score {
  return { ...init };
}
