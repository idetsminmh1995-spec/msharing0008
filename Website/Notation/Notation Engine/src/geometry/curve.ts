import type { Diagnostic } from "../model.js";
import { engravingNumber } from "./glyphs.js";

export interface CurvePoint {
  readonly x: number;
  readonly y: number;
}

export interface CurveGeometry {
  readonly kind: "tie" | "slur";
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly controlX: number;
  readonly controlY: number;
  readonly thickness: number;
}

function curve(
  kind: "tie" | "slur",
  start: CurvePoint,
  end: CurvePoint,
  direction: "up" | "down",
  height: number,
  thickness: number,
): { readonly curve?: CurveGeometry; readonly diagnostics: readonly Diagnostic[] } {
  if (!(end.x > start.x)) {
    return {
      diagnostics: [{ code: "CURVE_ZERO_WIDTH", severity: "warning", message: `A ${kind} needs a positive horizontal span`, path: kind }],
    };
  }
  return {
    curve: {
      kind,
      x1: start.x,
      y1: start.y,
      x2: end.x,
      y2: end.y,
      controlX: (start.x + end.x) / 2,
      controlY: (start.y + end.y) / 2 + (direction === "up" ? height : -height),
      thickness,
    },
    diagnostics: [],
  };
}

export function tieGeometry(
  start: CurvePoint,
  end: CurvePoint,
  direction: "up" | "down",
  options?: { readonly height?: number },
): { readonly curve?: CurveGeometry; readonly diagnostics: readonly Diagnostic[] } {
  return curve("tie", start, end, direction, options?.height ?? 0.5, engravingNumber("tieMidpointThickness", 0.22));
}

export function slurGeometry(
  start: CurvePoint,
  end: CurvePoint,
  direction: "up" | "down",
  options?: { readonly height?: number },
): { readonly curve?: CurveGeometry; readonly diagnostics: readonly Diagnostic[] } {
  return curve("slur", start, end, direction, options?.height ?? 1, engravingNumber("slurMidpointThickness", 0.22));
}
