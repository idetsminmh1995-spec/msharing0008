import type { GuitarTechnique, GuitarTechniqueKind } from "../model.js";

export const GUITAR_TEXT_SIZE = 1.1;
export const GUITAR_GLYPH_HEIGHT = GUITAR_TEXT_SIZE;
export const GUITAR_MARK_BASE = 2.4;
export const GUITAR_MARK_LANE_GAP = 0.9;
export const GUITAR_MARK_MAX_LANES = 5;
export const GUITAR_MARK_MAX_ABOVE = GUITAR_MARK_BASE + (GUITAR_MARK_MAX_LANES - 1) * GUITAR_MARK_LANE_GAP;

/** Lanes are assigned in this order; source order breaks ties within a kind. */
export const GUITAR_MARK_LANE_ORDER: readonly GuitarTechniqueKind[] = [
  "vibrato", "tap", "pick-up", "pick-down", "bend", "whammy-bar",
  "harmonic", "rasgueado", "palm-mute", "let-ring", "slide", "hammer-on", "pull-off",
];

export function guitarMarkLane(kind: GuitarTechniqueKind): number {
  const index = GUITAR_MARK_LANE_ORDER.indexOf(kind);
  return index < 0 ? GUITAR_MARK_LANE_ORDER.length : index;
}

export function guitarMarkLaneY(topY: number, lane: number, lineSpacing: number): number {
  return topY - (GUITAR_MARK_BASE + lane * GUITAR_MARK_LANE_GAP) * lineSpacing;
}

/** A glyph mark is scaled from its own Bravura bBox so every glyph reads at the text height. */
export function guitarGlyphScale(bBox: { readonly bBoxNE: readonly [number, number]; readonly bBoxSW: readonly [number, number] }): number {
  const height = bBox.bBoxNE[1] - bBox.bBoxSW[1];
  return height > 0 ? GUITAR_GLYPH_HEIGHT / height : 1;
}

export function guitarTextWidth(text: string): number {
  return Math.max(0.8, text.length * GUITAR_TEXT_SIZE * 0.62);
}

export function guitarTechniqueText(technique: GuitarTechnique): string {
  const table: Readonly<Record<string, string>> = {
    bend: "", "hammer-on": "H", "pull-off": "P", vibrato: "", slide: "sl.",
    "palm-mute": "P.M.", "let-ring": "let ring", harmonic: "harm.", tap: "",
    "dead-note": "x", "ghost-note": "( )", "whammy-bar": "whammy",
    "pick-up": "∨", "pick-down": "∧", rasgueado: "Rasg.",
  };
  if (technique.kind === "bend") return "";
  if (technique.kind === "rasgueado" || technique.kind === "pick-up" || technique.kind === "pick-down") return table[technique.kind] ?? technique.kind;
  return technique.text ?? table[technique.kind] ?? technique.kind;
}

export function bendHeight(alter: number | undefined, lineSpacing: number): number {
  const semitones = Math.max(0.25, Math.min(4, Math.abs(alter ?? 2)));
  return semitones * lineSpacing;
}

export function bendLabel(alter: number | undefined): string {
  const semitones = Math.abs(alter ?? 2);
  if (semitones <= 0.25) return "1/4";
  if (semitones <= 0.5) return "1/2";
  if (semitones <= 1) return "1/2";
  if (semitones <= 2) return "full";
  if (semitones <= 3) return "1½";
  return "2";
}
