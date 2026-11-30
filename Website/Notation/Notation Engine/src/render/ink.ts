import type { GlyphSource } from '../config/config.js';

/**
 * The two facts every drawing call is handed.
 *
 * `render/` turns geometry into SVG, and every one of its functions needs
 * the same pair: what colour the ink is, and which font it is drawn in. A
 * barline, a clef, a flag, a tremolo, a tuplet number and a rehearsal mark
 * are all "this shape, in this ink, in this font".
 *
 * Twenty-two option interfaces used to declare both members themselves.
 * The cost was not the typing -- it was that they could disagree. A
 * `fontFamily` documented in one file as "the music font" and in another
 * as "the text font" is how a lyric ends up set in Bravura and a chord
 * symbol's quality mark in the host's serif: the callers pass
 * `config.fonts.*` by hand, and a doc comment is the only thing telling
 * them which. Stated once, the distinction has to be made by the caller
 * who actually knows -- see `RenderTextOptions` for text and
 * `DrawGlyphOptions` for music.
 */
export interface InkOptions {
  readonly color: string;
  /**
   * Which artwork draws this glyph: the bundled font, or the engine's own
   * geometry (`config.glyphs.source`). Optional because most callers draw
   * text, and text has no artwork to choose.
   */
  readonly glyphSource?: GlyphSource | undefined;
  /**
   * The font the ink is drawn in: `config.fonts.musicFont` for anything
   * from the SMuFL font, `config.fonts.textFont` (or `lyricFont`) for
   * prose. Always the caller's decision -- this layer never picks a
   * font.
   */
  readonly fontFamily: string;
}

/**
 * The ink of a mark that mixes music glyphs with prose.
 *
 * A chord symbol and a metronome mark are the two things this engine
 * draws that are half glyph and half words: `C#m7` sets its letters in the
 * text font and its sharp, its quality marks and its slash in the SMuFL
 * font, and `♩ = 120` sets the note in the SMuFL font and the rest in the
 * text font. Both renderers were handed the same four facts, spelled out
 * separately in each -- and spelling them separately is how a caller
 * passes one font where the other belongs and every type still checks.
 *
 * Naming the pair together means a mixed mark cannot be given only one
 * font: the two names say which is which, at the call site, in the order
 * the reader of the score would read them.
 */
export interface MixedInkOptions {
  readonly color: string;
  /** The SMuFL font the glyphs come from -- `config.fonts.musicFont`. */
  readonly musicFont: string;
  /** The ordinary text font the letters are set in -- `config.fonts.textFont`. */
  readonly textFont: string;
  /** Both fonts' size, in staff spaces. */
  readonly fontSize: number;
  /** `config.glyphs.source`: whether the music symbols come from the font or from this engine's own artwork. */
  readonly glyphSource?: GlyphSource | undefined;
}
