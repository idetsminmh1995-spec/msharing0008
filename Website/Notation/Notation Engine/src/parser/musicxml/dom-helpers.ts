/** Only the ELEMENT children of a node (skips text/comment nodes). */
export function childElements(el: Element): Element[] {
  const result: Element[] = [];
  for (const child of Array.from(el.children)) {
    result.push(child);
  }
  return result;
}

/** The first child element with a given tag name, if any. */
export function firstChildNamed(el: Element, name: string): Element | undefined {
  for (const child of childElements(el)) {
    if (child.tagName === name) return child;
  }
  return undefined;
}

/** Every child element with a given tag name, in document order. */
export function childrenNamed(el: Element, name: string): Element[] {
  return childElements(el).filter((child) => child.tagName === name);
}

/** Trimmed text content of an element, or undefined if the element itself is undefined. */
export function textOf(el: Element | undefined): string | undefined {
  if (el === undefined) return undefined;
  const text = el.textContent;
  return text === null ? undefined : text.trim();
}

/** Text content parsed as an integer, or undefined if missing/unparseable. */
export function intOf(el: Element | undefined): number | undefined {
  const text = textOf(el);
  if (text === undefined) return undefined;
  const n = Number.parseInt(text, 10);
  return Number.isNaN(n) ? undefined : n;
}

/** Text content parsed as an XML decimal, including fractional semitone values. */
export function numberOf(el: Element | undefined): number | undefined {
  const text = textOf(el);
  if (text === undefined || !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return undefined;
  const value = Number(text);
  return Number.isFinite(value) ? value : undefined;
}

/** An attribute's value, or undefined if absent. */
export function attrOf(el: Element, name: string): string | undefined {
  return el.hasAttribute(name) ? (el.getAttribute(name) ?? undefined) : undefined;
}

/**
 * An attribute read as a DECIMAL, or undefined if absent or unparseable.
 *
 * Used for `<defaults>`' own numbers -- `<font-size>`, `<page>` -- which
 * the format types as decimals, not integers.
 */
export function decimalAttrOf(el: Element, name: string): number | undefined {
  const raw = attrOf(el, name);
  if (raw === undefined) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

/**
 * A `number` attribute as an integer, defaulting to 1.
 *
 * One is MusicXML's own default for the numbering on `<slur>`, `<tuplet>`,
 * `<beam>`, `<lyric>` and a direction's `<pedal>`/`<wedge>`: an element
 * that states no number is the first of its kind, not an unknown. The
 * default lives here rather than in each caller because three parsers
 * read `number` and all three mean the same thing by its absence.
 */
export function numberedAttr(el: Element): number {
  const raw = attrOf(el, 'number');
  if (raw === undefined) return 1;
  const n = Number.parseInt(raw, 10);
  return Number.isNaN(n) ? 1 : n;
}
