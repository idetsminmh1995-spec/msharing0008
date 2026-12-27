import { addFractions, divideFractions, fraction, multiplyFractions, compareFractions, type Fraction } from "./fraction.js";
import type { TupletRatio } from "./duration.js";

function assertPositiveInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new RangeError(`${name} must be a positive safe integer`);
  }
}

/** Create a normalized positive musical duration. */
export function duration(numerator: number, denominator = 1): Fraction {
  assertPositiveInteger(numerator, "duration numerator");
  assertPositiveInteger(denominator, "duration denominator");
  return fraction(numerator, denominator);
}

/** Create a normalized non-negative position from the start of a measure. */
export function timingPosition(numerator: number, denominator = 1): Fraction {
  if (!Number.isSafeInteger(numerator) || numerator < 0) {
    throw new RangeError("timing position numerator must be a non-negative safe integer");
  }
  assertPositiveInteger(denominator, "timing position denominator");
  return fraction(numerator, denominator);
}

export function addTimingPositions(left: Fraction, right: Fraction): Fraction {
  if (compareFractions(left, fraction(0, 1)) < 0 || compareFractions(right, fraction(0, 1)) < 0) {
    throw new RangeError("timing positions must be non-negative");
  }
  return addFractions(left, right);
}

/** Apply a written tuplet ratio to an exact duration without floating-point rounding. */
export function effectiveTimingDuration(value: Fraction, tuplet?: TupletRatio): Fraction {
  if (tuplet === undefined) return value;
  assertPositiveInteger(tuplet.actual, "tuplet actual");
  assertPositiveInteger(tuplet.normal, "tuplet normal");
  return divideFractions(multiplyFractions(value, fraction(tuplet.normal, 1)), fraction(tuplet.actual, 1));
}
