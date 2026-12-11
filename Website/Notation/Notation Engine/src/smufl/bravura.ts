import opentype, { type Font } from "opentype.js";
import { BRAVURA_METADATA } from "./bravura-metadata.js";
import type { BravuraMetadata, Glyph } from "./types.js";

export interface BravuraFont {
  readonly font: Font;
  readonly metadata: BravuraMetadata;
}

export interface GlyphSvgOptions {
  readonly size?: number;
  readonly width?: number;
  readonly height?: number;
  readonly fill?: string;
  readonly className?: string;
  readonly ariaLabel?: string;
}

export class MissingGlyphError extends Error {
  readonly code = "MISSING_GLYPH";
  readonly glyphName: string;

  constructor(glyphName: string) {
    super(`Bravura has no glyph named ${glyphName}`);
    this.name = "MissingGlyphError";
    this.glyphName = glyphName;
  }
}

function toArrayBuffer(bytes: Uint8Array | ArrayBuffer): ArrayBuffer {
  if (bytes instanceof ArrayBuffer) return bytes;
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

function parseCodepoint(value: string): number {
  const match = /^U\+([0-9A-Fa-f]+)$/.exec(value);
  if (match === null) throw new RangeError(`Invalid SMuFL codepoint ${value}`);
  return Number.parseInt(match[1]!, 16);
}

function escapeAttribute(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function rounded(value: number): string {
  return String(Number(value.toFixed(4)));
}

export function createBravuraFont(bytes: Uint8Array | ArrayBuffer): BravuraFont {
  return { font: opentype.parse(toArrayBuffer(bytes)), metadata: BRAVURA_METADATA };
}


export interface GlyphLibrary {
  readonly font: BravuraFont;
  glyph(name: string): Glyph;
  glyphSvg(name: string, options?: GlyphSvgOptions): string;
  hasGlyph(name: string): boolean;
  hasGlyphOutline(name: string): boolean;
  names(): readonly string[];
}

export function createGlyphLibrary(bytes: Uint8Array | ArrayBuffer): GlyphLibrary {
  const font = createBravuraFont(bytes);
  return {
    font,
    glyph: (name) => glyph(font, name),
    glyphSvg: (name, options) => glyphSvg(font, name, options),
    hasGlyph,
    hasGlyphOutline: (name) => hasGlyphOutline(font, name),
    names: glyphNames,
  };
}

export function glyphNames(): readonly string[] {
  return Object.keys(BRAVURA_METADATA.glyphnames).sort();
}

/** True when the SMuFL metadata names the glyph; it does not promise drawable ink. */
export function hasGlyph(name: string): boolean {
  return Object.prototype.hasOwnProperty.call(BRAVURA_METADATA.glyphnames, name);
}

/** True only when the font also provides a non-empty outline for the glyph. */
export function hasGlyphOutline(font: BravuraFont, name: string): boolean {
  try {
    glyph(font, name);
    return true;
  } catch {
    return false;
  }
}

export function glyph(font: BravuraFont, name: string): Glyph {
  const entry = font.metadata.glyphnames[name];
  if (entry === undefined) throw new MissingGlyphError(name);
  const bBox = font.metadata.glyphBBoxes[name];
  if (bBox === undefined) throw new MissingGlyphError(name);
  const outline = font.font.charToGlyph(String.fromCodePoint(parseCodepoint(entry.codepoint)));
  const path = outline.path.toPathData(4);
  if (path.trim().length === 0) throw new MissingGlyphError(name);
  return {
    name,
    codepoint: entry.codepoint,
    description: entry.description,
    path,
    bBox,
    anchors: font.metadata.glyphsWithAnchors[name] ?? {},
    advanceWidth: font.metadata.glyphAdvanceWidths[name] ?? outline.advanceWidth / font.font.unitsPerEm,
    unitsPerEm: font.font.unitsPerEm,
  };
}

export function glyphSvg(font: BravuraFont, name: string, options: GlyphSvgOptions = {}): string {
  const value = glyph(font, name);
  const unitsPerStaffSpace = value.unitsPerEm / 4;
  const width = value.advanceWidth * unitsPerStaffSpace;
  const height = (value.bBox.bBoxNE[1] - value.bBox.bBoxSW[1]) * unitsPerStaffSpace;
  if (!(width > 0) || !(height > 0)) throw new MissingGlyphError(name);
  const top = value.bBox.bBoxNE[1] * unitsPerStaffSpace;
  const fill = options.fill ?? "currentColor";
  const className = options.className === undefined ? "" : ` class="${escapeAttribute(options.className)}"`;
  const label = options.ariaLabel === undefined ? "" : ` role="img" aria-label="${escapeAttribute(options.ariaLabel)}"`;
  const size = options.size;
  const widthAttribute = options.width ?? size;
  const heightAttribute = options.height ?? size;
  const dimensions = `${widthAttribute === undefined ? "" : ` width="${rounded(widthAttribute)}"`}${heightAttribute === undefined ? "" : ` height="${rounded(heightAttribute)}"`}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${rounded(width)} ${rounded(height)}"${dimensions}${className}${label}><path d="${value.path}" transform="translate(0 ${rounded(top)}) scale(1 -1)" fill="${escapeAttribute(fill)}"/></svg>`;
}

export { BRAVURA_METADATA };
