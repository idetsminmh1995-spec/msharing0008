import type { Diagnostic } from "../model.js";
import { requireGlyph } from "./glyphs.js";
import type { GlyphPlacement, NoteheadGeometry } from "./note.js";

export interface ArticulationGeometry extends GlyphPlacement {
  readonly articulation: string;
  readonly placement: "above" | "below";
}

export interface DynamicGeometry extends GlyphPlacement {
  readonly level: string;
}

export interface FermataGeometry extends GlyphPlacement {
  readonly placement: "above" | "below";
}

export interface OrnamentGeometry extends GlyphPlacement {
  readonly ornament: string;
}

function place(name: string, x: number, y: number): { readonly placement?: GlyphPlacement; readonly diagnostics: readonly Diagnostic[] } {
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

const ARTICULATION_NAMES: Readonly<Record<string, string>> = {
  staccato: "Staccato",
  accent: "Accent",
  tenuto: "Tenuto",
  marcato: "Marcato",
  staccatissimo: "Staccatissimo",
  "accent-staccato": "AccentStaccato",
  "tenuto-staccato": "TenutoStaccato",
  "tenuto-accent": "TenutoAccent",
};

export function articulationGlyphName(name: string, placement: "above" | "below"): { readonly name?: string; readonly diagnostics: readonly Diagnostic[] } {
  const suffix = ARTICULATION_NAMES[name];
  if (suffix === undefined) {
    return {
      diagnostics: [{ code: "UNSUPPORTED_ARTICULATION", severity: "warning", message: `Articulation ${name} is not in the bounded glyph set`, path: name }],
    };
  }
  return { name: `artic${suffix}${placement === "above" ? "Above" : "Below"}`, diagnostics: [] };
}

export function articulationGeometry(name: string, notehead: NoteheadGeometry, placement: "above" | "below"): { readonly articulation?: ArticulationGeometry; readonly diagnostics: readonly Diagnostic[] } {
  const glyphName = articulationGlyphName(name, placement);
  if (glyphName.name === undefined) return { diagnostics: glyphName.diagnostics };
  const y = placement === "above" ? notehead.y + notehead.bBox.yMax + 0.5 : notehead.y + notehead.bBox.yMin - 0.5;
  const result = place(glyphName.name, notehead.centerX, y);
  if (result.placement === undefined) return { diagnostics: [...glyphName.diagnostics, ...result.diagnostics] };
  return { articulation: { ...result.placement, articulation: name, placement }, diagnostics: glyphName.diagnostics };
}

const DYNAMIC_NAMES: Readonly<Record<string, string>> = {
  p: "dynamicPiano",
  mf: "dynamicMezzo",
  f: "dynamicForte",
  rf: "dynamicRinforzando",
  sfz: "dynamicSforzando",
  z: "dynamicZ",
  n: "dynamicNiente",
};

export function dynamicGlyphName(level: string): { readonly name?: string; readonly diagnostics: readonly Diagnostic[] } {
  const name = DYNAMIC_NAMES[level];
  if (name === undefined) {
    return {
      diagnostics: [{ code: "UNSUPPORTED_DYNAMIC", severity: "warning", message: `Dynamic ${level} is not in the bounded glyph set`, path: level }],
    };
  }
  return { name, diagnostics: [] };
}

export function dynamicGeometry(level: string, x: number, y: number): { readonly dynamic?: DynamicGeometry; readonly diagnostics: readonly Diagnostic[] } {
  const glyphName = dynamicGlyphName(level);
  if (glyphName.name === undefined) return { diagnostics: glyphName.diagnostics };
  const result = place(glyphName.name, x, y);
  if (result.placement === undefined) return { diagnostics: [...glyphName.diagnostics, ...result.diagnostics] };
  return { dynamic: { ...result.placement, level }, diagnostics: glyphName.diagnostics };
}

export function fermataGeometry(placement: "above" | "below", x: number, y: number): { readonly fermata?: FermataGeometry; readonly diagnostics: readonly Diagnostic[] } {
  const name = placement === "above" ? "fermataAbove" : "fermataBelow";
  const result = place(name, x, y);
  if (result.placement === undefined) return { diagnostics: result.diagnostics };
  return { fermata: { ...result.placement, placement }, diagnostics: [] };
}

const ORNAMENT_NAMES: Readonly<Record<string, string>> = {
  "trill-mark": "ornamentTrill",
  turn: "ornamentTurn",
  mordent: "ornamentMordent",
  "inverted-mordent": "ornamentShortTrill",
  tremblement: "ornamentTremblement",
};

export function ornamentGlyphName(name: string): { readonly name?: string; readonly diagnostics: readonly Diagnostic[] } {
  const glyphName = ORNAMENT_NAMES[name];
  if (glyphName === undefined) {
    return {
      diagnostics: [{ code: "UNSUPPORTED_ORNAMENT", severity: "warning", message: `Ornament ${name} is not in the bounded glyph set`, path: name }],
    };
  }
  return { name: glyphName, diagnostics: [] };
}

export function ornamentGeometry(name: string, notehead: NoteheadGeometry): { readonly ornament?: OrnamentGeometry; readonly diagnostics: readonly Diagnostic[] } {
  const glyphName = ornamentGlyphName(name);
  if (glyphName.name === undefined) return { diagnostics: glyphName.diagnostics };
  const result = place(glyphName.name, notehead.centerX, notehead.y + notehead.bBox.yMax + 1);
  if (result.placement === undefined) return { diagnostics: [...glyphName.diagnostics, ...result.diagnostics] };
  return { ornament: { ...result.placement, ornament: name }, diagnostics: glyphName.diagnostics };
}
