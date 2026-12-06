import { fraction, isValidFraction, multiplyFractions, type Fraction } from "./fraction.js";

export type DurationBase = 1 | 2 | 4 | 8 | 16 | 32 | 64 | 128;

export interface TupletRatio {
  readonly actual: number;
  readonly normal: number;
}

export interface WrittenDuration {
  readonly base: DurationBase;
  readonly dots?: number;
  readonly tuplet?: TupletRatio;
}

export const DURATION_BASES: readonly DurationBase[] = [1, 2, 4, 8, 16, 32, 64, 128];
export const BEAT_UNITS: ReadonlySet<number> = new Set(DURATION_BASES);

export function isValidTupletRatio(value: unknown): value is TupletRatio {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const candidate = value as { actual?: unknown; normal?: unknown };
  return (
    Number.isInteger(candidate.actual) &&
    Number.isInteger(candidate.normal) &&
    (candidate.actual as number) > 0 &&
    (candidate.normal as number) > 0
  );
}

export function isValidWrittenDuration(value: unknown): value is WrittenDuration {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const candidate = value as { base?: unknown; dots?: unknown; tuplet?: unknown };
  if (!DURATION_BASES.includes(candidate.base as DurationBase)) return false;
  if (candidate.dots !== undefined && (!Number.isInteger(candidate.dots) || (candidate.dots as number) < 0 || (candidate.dots as number) > 3)) return false;
  if (candidate.tuplet !== undefined && !isValidTupletRatio(candidate.tuplet)) return false;
  return true;
}

/** Convert a written duration (including dots and a tuplet) to whole-note units. */
export function writtenDurationToFraction(value: WrittenDuration): Fraction {
  if (!isValidWrittenDuration(value)) throw new RangeError("Invalid written duration");
  let result = fraction(1, value.base);
  const dots = value.dots ?? 0;
  if (dots > 0) {
    result = multiplyFractions(result, fraction(2 ** (dots + 1) - 1, 2 ** dots));
  }
  if (value.tuplet !== undefined) {
    result = multiplyFractions(result, fraction(value.tuplet.normal, value.tuplet.actual));
  }
  return result;
}

export function isPositiveDuration(value: unknown): value is Fraction {
  return isValidFraction(value) && value.numerator > 0;
}
