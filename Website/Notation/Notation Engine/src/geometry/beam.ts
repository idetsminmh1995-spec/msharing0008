import type { Diagnostic } from "../model.js";
import { engravingNumber } from "./glyphs.js";

export interface BeamStem {
  readonly x: number;
  readonly y: number;
}

export interface BeamSegment {
  readonly beamIndex: number;
  readonly x1: number;
  readonly x2: number;
  readonly y1: number;
  readonly y2: number;
  readonly thickness: number;
}

export function beamGeometry(
  stems: readonly BeamStem[],
  direction: "up" | "down",
  beams = 1,
  options?: { readonly thickness?: number; readonly spacing?: number },
): { readonly segments: readonly BeamSegment[]; readonly diagnostics: readonly Diagnostic[] } {
  if (stems.length < 2) {
    return {
      segments: [],
      diagnostics: [{ code: "BEAM_INSUFFICIENT_STEMS", severity: "warning", message: "A beam needs at least two stems", path: "beam" }],
    };
  }
  if (beams < 1) {
    return {
      segments: [],
      diagnostics: [{ code: "BEAM_COUNT_INVALID", severity: "warning", message: "A beam group needs at least one beam line", path: "beam" }],
    };
  }
  const xs = stems.map((stem) => stem.x);
  const ys = stems.map((stem) => stem.y);
  const x1 = Math.min(...xs);
  const x2 = Math.max(...xs);
  if (!(x2 > x1)) {
    return {
      segments: [],
      diagnostics: [{ code: "BEAM_ZERO_WIDTH", severity: "warning", message: "Beam stems share one horizontal position", path: "beam" }],
    };
  }
  const baseY = direction === "up" ? Math.max(...ys) : Math.min(...ys);
  const thickness = options?.thickness ?? engravingNumber("beamThickness", 0.5);
  const spacing = options?.spacing ?? engravingNumber("beamSpacing", 0.25);
  const segments: BeamSegment[] = [];
  for (let index = 0; index < beams; index += 1) {
    const y = baseY + (direction === "up" ? -index * spacing : index * spacing);
    segments.push({ beamIndex: index, x1, x2, y1: y, y2: y, thickness });
  }
  return { segments, diagnostics: [] };
}
