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
   * The font the ink is drawn in: `config.fonts.musicFont` for anything
   * from the SMuFL font, `config.fonts.textFont` (or `lyricFont`,
   * `chordSymbolFont`) for prose. Always the caller's decision -- this
   * layer never picks a font.
   */
  readonly fontFamily: string;
}
