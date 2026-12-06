/** An exact rational number. The denominator is always positive and reduced. */
export interface Fraction {
  readonly numerator: number;
  readonly denominator: number;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x === 0 ? 1 : x;
}

/** Build a reduced fraction. Throws for non-integers or a zero denominator. */
export function fraction(numerator: number, denominator = 1): Fraction {
  if (!Number.isInteger(numerator) || !Number.isInteger(denominator)) {
    throw new RangeError("Fraction parts must be integers");
  }
  if (denominator === 0) throw new RangeError("Fraction denominator must not be zero");
  const sign = denominator < 0 ? -1 : 1;
  const n = numerator * sign;
  const d = denominator * sign;
  const divisor = gcd(n, d);
  return { numerator: n / divisor, denominator: d / divisor };
}

export const ZERO: Fraction = { numerator: 0, denominator: 1 };
export const ONE: Fraction = { numerator: 1, denominator: 1 };

export function addFractions(left: Fraction, right: Fraction): Fraction {
  return fraction(
    left.numerator * right.denominator + right.numerator * left.denominator,
    left.denominator * right.denominator,
  );
}

export function subtractFractions(left: Fraction, right: Fraction): Fraction {
  return fraction(
    left.numerator * right.denominator - right.numerator * left.denominator,
    left.denominator * right.denominator,
  );
}

export function multiplyFractions(left: Fraction, right: Fraction): Fraction {
  return fraction(left.numerator * right.numerator, left.denominator * right.denominator);
}

export function divideFractions(left: Fraction, right: Fraction): Fraction {
  if (right.numerator === 0) throw new RangeError("Cannot divide by a zero fraction");
  return fraction(left.numerator * right.denominator, left.denominator * right.numerator);
}

/** Negative when left < right, zero when equal, positive when left > right. */
export function compareFractions(left: Fraction, right: Fraction): number {
  return left.numerator * right.denominator - right.numerator * left.denominator;
}

export function fractionEquals(left: Fraction, right: Fraction): boolean {
  return compareFractions(left, right) === 0;
}

export function isZeroFraction(value: Fraction): boolean {
  return value.numerator === 0;
}

export function isPositiveFraction(value: Fraction): boolean {
  return value.numerator > 0;
}

export function isNegativeFraction(value: Fraction): boolean {
  return value.numerator < 0;
}

export function fractionToNumber(value: Fraction): number {
  return value.numerator / value.denominator;
}

export function isValidFraction(value: unknown): value is Fraction {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const candidate = value as { numerator?: unknown; denominator?: unknown };
  if (!Number.isInteger(candidate.numerator) || !Number.isInteger(candidate.denominator)) return false;
  if ((candidate.denominator as number) <= 0) return false;
  try {
    const reduced = fraction(candidate.numerator as number, candidate.denominator as number);
    return reduced.numerator === candidate.numerator && reduced.denominator === candidate.denominator;
  } catch {
    return false;
  }
}

export function fractionToString(value: Fraction): string {
  return `${value.numerator}/${value.denominator}`;
}
