/** Collapses XML line breaks and runs of whitespace into the single line a text renderer can draw. */
export function singleLineText(value: string): string {
  return value.replace(/\s+/gu, " ").trim();
}
