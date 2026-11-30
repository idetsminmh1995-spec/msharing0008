/**
 * Part W.13: the marks that live beside prose, not on the staff.
 *
 * A chord symbol's quality mark, the hyphen between two lyric syllables and
 * the slash that alters a bass note are drawn at TEXT size -- one quarter of
 * the scoring size -- which is why they have their own SMuFL names (`csym*`,
 * `lyrics*`) and why they were the last seven glyphs any fixture still asked
 * the font for.
 *
 * They are written here on the text em: a 4-staff-space em, so an x-height is
 * 2.2 spaces and a hyphen is 1.3 spaces long. The renderer draws them at
 * `fontSize / 4`, which lands them exactly beside a letter of the same
 * `config.fonts.sizes.*`. Drawing them at scoring size and hoping would put a
 * diminished circle taller than the chord symbol's own text.
 *
 * The two lyric marks are baseline marks: the hyphen sits at x-height, the
 * elision underscore just under the baseline, and both keep the same stroke
 * so a hyphenated word reads as one word.
 */
import { ellipsePath } from './design.js';
import type { OriginalGlyphDefinition } from './types.js';

/** The stroke every text-scale mark uses, in staff spaces. */
const TEXT_MARK_STROKE = 0.26;

export const TEXT_SYMBOL_GLYPHS: readonly OriginalGlyphDefinition[] = [
  {
    id: 'msharing.chordSymbol.diminished',
    category: 'textSymbol',
    status: 'implemented',
    smuflName: 'csymDiminished',
    description: 'Chord quality: a small circle, for a diminished chord.',
    advanceWidth: 2.0,
    anchors: { textCenter: [0.9, 0] },
    strokes: [{ path: ellipsePath(0.9, 0, 0.9, 0.9), width: TEXT_MARK_STROKE }],
  },
  {
    id: 'msharing.chordSymbol.halfDiminished',
    category: 'textSymbol',
    status: 'implemented',
    smuflName: 'csymHalfDiminished',
    description: 'Chord quality: a circle crossed by a slash, for half-diminished.',
    advanceWidth: 2.0,
    anchors: { textCenter: [0.9, 0] },
    strokes: [
      { path: ellipsePath(0.9, 0, 0.9, 0.9), width: TEXT_MARK_STROKE },
      { path: 'M0.26 -0.64L1.54 0.64', width: TEXT_MARK_STROKE },
    ],
  },
  {
    id: 'msharing.chordSymbol.augmented',
    category: 'textSymbol',
    status: 'implemented',
    smuflName: 'csymAugmented',
    description: 'Chord quality: a plus sign, for an augmented chord.',
    advanceWidth: 2.0,
    anchors: { textCenter: [0.9, 0] },
    strokes: [
      { path: 'M0 0L1.8 0', width: TEXT_MARK_STROKE },
      { path: 'M0.9 -0.9L0.9 0.9', width: TEXT_MARK_STROKE },
    ],
  },
  {
    id: 'msharing.chordSymbol.majorSeventh',
    category: 'textSymbol',
    status: 'implemented',
    smuflName: 'csymMajorSeventh',
    description: 'Chord extension: an open triangle, for a major seventh.',
    advanceWidth: 1.9,
    anchors: { textCenter: [0.85, 0] },
    strokes: [{ path: 'M0 -0.72L1.7 -0.72L0.85 0.86Z', width: TEXT_MARK_STROKE }],
  },
  {
    id: 'msharing.chordSymbol.minor',
    category: 'textSymbol',
    status: 'implemented',
    smuflName: 'csymMinor',
    description: 'Chord quality: a lowercase m at text size.',
    advanceWidth: 2.3,
    anchors: { textCenter: [1.0, 0] },
    strokes: [
      { path: 'M0.14 -1.1L0.14 1.1', width: 0.34 },
      {
        path: 'M0.14 0.75Q0.14 1.1 0.6 1.1Q0.98 1.1 0.98 0.7L0.98 -1.1',
        width: 0.34,
      },
      {
        path: 'M0.98 0.7Q0.98 1.1 1.44 1.1Q1.82 1.1 1.82 0.7L1.82 -1.1',
        width: 0.34,
      },
    ],
  },
  {
    id: 'msharing.chordSymbol.alteredBassSlash',
    category: 'textSymbol',
    status: 'implemented',
    smuflName: 'csymAlteredBassSlash',
    description: 'The slash after a chord symbol that names a bass note.',
    advanceWidth: 1.6,
    anchors: { textCenter: [0.8, 0] },
    strokes: [{ path: 'M0.1 -1.1L1.5 1.1', width: 0.3 }],
  },
  {
    id: 'msharing.lyrics.hyphen',
    category: 'textSymbol',
    status: 'implemented',
    smuflName: 'lyricsHyphenBaseline',
    description: 'Lyric hyphen: one short stroke between two syllables.',
    advanceWidth: 1.3,
    anchors: { textCenter: [0.65, 0.55] },
    strokes: [{ path: 'M0.05 0.55L1.25 0.55', width: TEXT_MARK_STROKE }],
  },
  {
    id: 'msharing.lyrics.elision',
    category: 'textSymbol',
    status: 'implemented',
    smuflName: 'lyricsElision',
    description: 'Lyric elision: the underscore under two syllables sung as one.',
    advanceWidth: 1.5,
    anchors: { textCenter: [0.75, -0.35] },
    strokes: [{ path: 'M0.1 -0.35L1.4 -0.35', width: TEXT_MARK_STROKE }],
  },
];
