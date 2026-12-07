export interface Fraction {
  readonly numerator: number;
  readonly denominator: number;
}

function gcd(a: number, b: number): number {
  let left = Math.abs(a);
  let right = Math.abs(b);
  while (right !== 0) {
    const next = left % right;
    left = right;
    right = next;
  }
  return left === 0 ? 1 : left;
}

export function fraction(numerator: number, denominator = 1): Fraction {
  if (!Number.isInteger(numerator) || !Number.isInteger(denominator)) {
    throw new RangeError("Fraction terms must be integers");
  }
  if (denominator === 0) throw new RangeError("Fraction denominator must not be zero");
  const sign = denominator < 0 ? -1 : 1;
  const divisor = gcd(numerator, denominator);
  return {
    numerator: (sign * numerator) / divisor,
    denominator: Math.abs(denominator) / divisor,
  };
}

export const ZERO = fraction(0, 1);

export function isValidFraction(value: unknown): value is Fraction {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<Fraction>;
  return Number.isInteger(candidate.numerator)
    && Number.isInteger(candidate.denominator)
    && (candidate.denominator as number) > 0
    && gcd(candidate.numerator as number, candidate.denominator as number) === 1;
}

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
  if (right.numerator === 0) throw new RangeError("Cannot divide by zero");
  return fraction(left.numerator * right.denominator, left.denominator * right.numerator);
}

export function compareFractions(left: Fraction, right: Fraction): number {
  return left.numerator * right.denominator - right.numerator * left.denominator;
}

export function fractionEquals(left: Fraction, right: Fraction): boolean {
  return compareFractions(left, right) === 0;
}

export function fractionToNumber(value: Fraction): number {
  return value.numerator / value.denominator;
}
