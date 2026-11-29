/**
 * XML escaping, for the two places text can appear in markup.
 *
 * The renderer, the MusicXML writer and the SVG exporter each had their
 * own copy of these two functions -- four copies in all, with the
 * attribute one written out character-by-character twice. An escaper that
 * misses a character produces markup that parses differently than it was
 * meant to, so which characters are escaped is not a detail any one
 * caller should get to decide.
 */

/** Escapes a value for XML character data: `&`, `<` and `>`. */
export function escapeXmlText(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Escapes a value for a double-quoted XML attribute: text plus `"`. */
export function escapeXmlAttribute(value: string): string {
  return escapeXmlText(value).replace(/"/g, '&quot;');
}
