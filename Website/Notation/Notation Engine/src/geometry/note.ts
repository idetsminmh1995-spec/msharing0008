import type { Diagnostic } from "../model.js";
import type { WrittenDuration } from "../duration.js";
import {
  engravingNumber,
  requireGlyph,
  type BravuraBoundingBox,
} from "./glyphs.js";
import { ledgerLineYs } from "./staff.js";

export const DEFAULT_STEM_LENGTH = 3.5;
export const DEFAULT_LEDGER_LINE_WIDTH = 1.4;

export interface GlyphPlacement {
  readonly glyphName: string;
  readonly x: number;
  readonly y: number;
  readonly path: string;
  readonly advanceWidth: number;
  readonly bBox: BravuraBoundingBox;
  readonly anchors?: Readonly<Record<string, readonly [number, number]>>;
}

export interface NoteheadGeometry extends GlyphPlacement {
  readonly centerX: number;
  readonly staffPosition: number;
}

export interface StemGeometry {
  readonly x: number;
  readonly y1: number;
  readonly y2: number;
  readonly thickness: number;
  readonly direction: "up" | "down";
}

export interface FlagGeometry extends GlyphPlacement {
  readonly direction: "up" | "down";
}

export interface DotGeometry extends GlyphPlacement {
  readonly index: number;
}

export interface AccidentalGeometry extends GlyphPlacement {
  readonly alter: number;
}

export interface RestGeometry extends GlyphPlacement {
  readonly base: number;
  readonly dots: number;
}

export interface LedgerLineGeometry {
  readonly y: number;
  readonly x1: number;
  readonly x2: number;
  readonly thickness: number;
}

function placement(name: string, x: number, y: number): { readonly placement?: GlyphPlacement; readonly diagnostics: readonly Diagnostic[] } {
  const result = requireGlyph(name);
  if (result.glyph === undefined) return { diagnostics: result.diagnostics };
  return {
    placement: {
      glyphName: name,
      x,
      y,
      path: result.glyph.path,
      advanceWidth: result.glyph.advanceWidth,
      bBox: result.glyph.bBox,
      ...(result.glyph.anchors === undefined ? {} : { anchors: result.glyph.anchors }),
    },
    diagnostics: [],
  };
}

export function noteheadGlyphName(writtenDuration: WrittenDuration, requested?: string): { readonly name: string; readonly diagnostics: readonly Diagnostic[] } {
  if (requested !== undefined && requested !== "normal") {
    const normalized = requested.toLowerCase().replace(/[_\s]+/g, "-");
    if (normalized === "x" || normalized === "cross") {
      if (writtenDuration.base === 1) return { name: "noteheadXWhole", diagnostics: [] };
      if (writtenDuration.base === 2) return { name: "noteheadXHalf", diagnostics: [] };
      return { name: "noteheadXBlack", diagnostics: [] };
    }
    if (normalized === "diamond") {
      if (writtenDuration.base === 1) return { name: "noteheadDiamondWhole", diagnostics: [] };
      if (writtenDuration.base === 2) return { name: "noteheadDiamondHalf", diagnostics: [] };
      return { name: "noteheadDiamondBlack", diagnostics: [] };
    }
    if (normalized === "triangle" || normalized === "triangle-up") return { name: "noteheadTriangleUpBlack", diagnostics: [] };
    if (normalized === "triangle-down") return { name: "noteheadTriangleDownBlack", diagnostics: [] };
    if (normalized === "slash") return { name: "noteheadSlashHorizontalEnds", diagnostics: [] };
    if (normalized === "slash-vertical") return { name: "noteheadSlashVerticalEnds", diagnostics: [] };
    if (normalized === "none" || normalized === "null") return { name: "noteheadNull", diagnostics: [] };
    return {
      name: writtenDuration.base === 1 ? "noteheadWhole" : writtenDuration.base === 2 ? "noteheadHalf" : "noteheadBlack",
      diagnostics: [{ code: "UNSUPPORTED_NOTEHEAD", severity: "warning", message: `Notehead ${requested} is not in the bounded glyph set`, path: requested }],
    };
  }
  if (writtenDuration.base === 1) return { name: "noteheadWhole", diagnostics: [] };
  if (writtenDuration.base === 2) return { name: "noteheadHalf", diagnostics: [] };
  return { name: "noteheadBlack", diagnostics: [] };
}

export function noteheadGeometry(input: {
  readonly centerX: number;
  readonly staffPosition: number;
  readonly writtenDuration: WrittenDuration;
  readonly notehead?: string;
}): { readonly notehead?: NoteheadGeometry; readonly diagnostics: readonly Diagnostic[] } {
  const glyphName = noteheadGlyphName(input.writtenDuration, input.notehead);
  const result = placement(glyphName.name, 0, 0);
  if (result.placement === undefined) return { diagnostics: [...glyphName.diagnostics, ...result.diagnostics] };
  const glyph = result.placement;
  const glyphX = input.centerX - (glyph.bBox.xMin + glyph.bBox.xMax) / 2;
  const glyphY = input.staffPosition - (glyph.bBox.yMin + glyph.bBox.yMax) / 2;
  return {
    notehead: { ...glyph, x: glyphX, y: glyphY, centerX: input.centerX, staffPosition: input.staffPosition },
    diagnostics: glyphName.diagnostics,
  };
}

export function stemGeometry(notehead: NoteheadGeometry, direction: "up" | "down", options?: { readonly stemLength?: number }): { readonly stem?: StemGeometry; readonly diagnostics: readonly Diagnostic[] } {
  const anchorName = direction === "up" ? "stemUpSE" : "stemDownNW";
  const anchor = notehead.anchors?.[anchorName];
  if (anchor === undefined) {
    return {
      diagnostics: [{ code: "MISSING_STEM_ANCHOR", severity: "error", message: `${notehead.glyphName} has no ${anchorName} anchor`, path: notehead.glyphName }],
    };
  }
  const length = options?.stemLength ?? DEFAULT_STEM_LENGTH;
  const startY = notehead.y + anchor[1];
  return {
    stem: {
      x: notehead.x + anchor[0],
      y1: startY,
      y2: startY + (direction === "up" ? length : -length),
      thickness: engravingNumber("stemThickness", 0.12),
      direction,
    },
    diagnostics: [],
  };
}

export function flagGlyphName(base: number, direction: "up" | "down"): { readonly name?: string; readonly diagnostics: readonly Diagnostic[] } {
  const suffix = direction === "up" ? "Up" : "Down";
  if (base === 8) return { name: `flag8th${suffix}`, diagnostics: [] };
  if (base === 16) return { name: `flag16th${suffix}`, diagnostics: [] };
  if (base === 32) return { name: `flag32nd${suffix}`, diagnostics: [] };
  if (base === 64) return { name: `flag64th${suffix}`, diagnostics: [] };
  if (base === 128) return { name: `flag128th${suffix}`, diagnostics: [] };
  return {
    diagnostics: [{ code: "UNSUPPORTED_FLAG", severity: "warning", message: `No bounded flag for a 1/${base} note`, path: String(base) }],
  };
}

export function flagGeometry(stem: StemGeometry, writtenDuration: WrittenDuration): { readonly flag?: FlagGeometry; readonly diagnostics: readonly Diagnostic[] } {
  if (writtenDuration.base <= 4) return { diagnostics: [] };
  const name = flagGlyphName(writtenDuration.base, stem.direction);
  if (name.name === undefined) return { diagnostics: name.diagnostics };
  const result = placement(name.name, stem.x, stem.y2);
  if (result.placement === undefined) return { diagnostics: [...name.diagnostics, ...result.diagnostics] };
  return { flag: { ...result.placement, direction: stem.direction }, diagnostics: name.diagnostics };
}

export function dotGeometry(notehead: NoteheadGeometry, count: number): { readonly dots: readonly DotGeometry[]; readonly diagnostics: readonly Diagnostic[] } {
  if (count <= 0) return { dots: [], diagnostics: [] };
  const dots: DotGeometry[] = [];
  const diagnostics: Diagnostic[] = [];
  for (let index = 0; index < count; index += 1) {
    const x = notehead.centerX + notehead.advanceWidth / 2 + 0.25 + index * 0.4;
    const y = notehead.staffPosition + (index % 2 === 0 ? 0 : 0.5);
    const result = placement("augmentationDot", x, y);
    if (result.placement === undefined) diagnostics.push(...result.diagnostics);
    else dots.push({ ...result.placement, index });
  }
  return { dots, diagnostics };
}

export function accidentalGlyphName(alter: number): { readonly name?: string; readonly diagnostics: readonly Diagnostic[] } {
  if (alter === -2) return { name: "accidentalDoubleFlat", diagnostics: [] };
  if (alter === -1) return { name: "accidentalFlat", diagnostics: [] };
  if (alter === -0.5) return { name: "accidentalQuarterFlatEqualTempered", diagnostics: [] };
  if (alter === 1) return { name: "accidentalSharp", diagnostics: [] };
  if (alter === 2) return { name: "accidentalDoubleSharp", diagnostics: [] };
  if (alter === 0.5) return { name: "accidentalQuarterSharpEqualTempered", diagnostics: [] };
  return {
    diagnostics: [{ code: "UNSUPPORTED_ACCIDENTAL", severity: "warning", message: `Alteration ${alter} is not in the bounded glyph set`, path: String(alter) }],
  };
}

export function accidentalGeometry(alter: number, x: number, y: number): { readonly accidental?: AccidentalGeometry; readonly diagnostics: readonly Diagnostic[] } {
  if (alter === 0) return { diagnostics: [] };
  const name = accidentalGlyphName(alter);
  if (name.name === undefined) return { diagnostics: name.diagnostics };
  const result = placement(name.name, x, y);
  if (result.placement === undefined) return { diagnostics: [...name.diagnostics, ...result.diagnostics] };
  return { accidental: { ...result.placement, alter }, diagnostics: name.diagnostics };
}

export function restGlyphName(writtenDuration: WrittenDuration): { readonly name?: string; readonly diagnostics: readonly Diagnostic[] } {
  const base = writtenDuration.base;
  if (base === 1) return { name: "restWhole", diagnostics: [] };
  if (base === 2) return { name: "restHalf", diagnostics: [] };
  if (base === 4) return { name: "restQuarter", diagnostics: [] };
  if (base === 8) return { name: "rest8th", diagnostics: [] };
  if (base === 16) return { name: "rest16th", diagnostics: [] };
  if (base === 32) return { name: "rest32nd", diagnostics: [] };
  if (base === 64) return { name: "rest64th", diagnostics: [] };
  if (base === 128) return { name: "rest128th", diagnostics: [] };
  return {
    diagnostics: [{ code: "UNSUPPORTED_REST", severity: "warning", message: `No bounded rest glyph for a 1/${base} note`, path: String(base) }],
  };
}

export function restGeometry(input: {
  readonly x: number;
  readonly y?: number;
  readonly writtenDuration: WrittenDuration;
}): { readonly rest?: RestGeometry; readonly diagnostics: readonly Diagnostic[] } {
  const name = restGlyphName(input.writtenDuration);
  if (name.name === undefined) return { diagnostics: name.diagnostics };
  const result = placement(name.name, input.x, input.y ?? 0);
  if (result.placement === undefined) return { diagnostics: [...name.diagnostics, ...result.diagnostics] };
  return {
    rest: { ...result.placement, base: input.writtenDuration.base, dots: input.writtenDuration.dots ?? 0 },
    diagnostics: name.diagnostics,
  };
}

export function ledgerLineGeometry(input: {
  readonly staffPosition: number;
  readonly x: number;
  readonly width?: number;
}): readonly LedgerLineGeometry[] {
  const width = input.width ?? DEFAULT_LEDGER_LINE_WIDTH;
  return ledgerLineYs(input.staffPosition).map((y) => ({
    y,
    x1: input.x - width / 2,
    x2: input.x + width / 2,
    thickness: engravingNumber("legerLineThickness", 0.16),
  }));
}
