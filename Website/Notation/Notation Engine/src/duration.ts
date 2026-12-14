import { fraction, multiplyFractions, type Fraction } from "./fraction.js";

export type DurationBase = 1 | 2 | 4 | 8 | 16 | 32 | 64 | 128;

export interface TupletRatio {
  readonly actual: number;
  readonly normal: number;
  readonly bracket?: boolean;
}

export interface WrittenDuration {
  readonly base: DurationBase;
  readonly dots?: number;
  readonly tuplet?: TupletRatio;
}

export const BEAT_UNITS: ReadonlySet<number> = new Set([1, 2, 4, 8, 16, 32, 64, 128]);
export const DURATION_BASES: readonly DurationBase[] = [1, 2, 4, 8, 16, 32, 64, 128];

export function writtenDurationToFraction(value: WrittenDuration): Fraction {
  const dots = value.dots ?? 0;
  const dotFactor = 2 - 1 / 2 ** dots;
  const base = fraction(1, value.base);
  const dotted = multiplyFractions(base, fraction(Math.round(dotFactor * 2 ** dots), 2 ** dots));
  if (value.tuplet === undefined) return dotted;
  return multiplyFractions(dotted, fraction(value.tuplet.normal, value.tuplet.actual));
}

export function isValidWrittenDuration(value: unknown): value is WrittenDuration {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<WrittenDuration>;
  if (!DURATION_BASES.includes(candidate.base as DurationBase)) return false;
  if (candidate.dots !== undefined && (!Number.isInteger(candidate.dots) || candidate.dots < 0 || candidate.dots > 3)) return false;
  if (candidate.tuplet !== undefined) {
    const tuplet = candidate.tuplet;
    if (typeof tuplet !== "object" || tuplet === null) return false;
    if (!Number.isInteger(tuplet.actual) || !Number.isInteger(tuplet.normal) || tuplet.actual <= 0 || tuplet.normal <= 0) return false;
    if (tuplet.bracket !== undefined && typeof tuplet.bracket !== "boolean") return false;
  }
  return true;
}
