export interface Fraction {
  readonly numerator: number;
  readonly denominator: number;
}

const MAX_SAFE = BigInt(Number.MAX_SAFE_INTEGER);
const MIN_SAFE = -MAX_SAFE;

function gcd(left: bigint, right: bigint): bigint {
  let a = left < 0n ? -left : left;
  let b = right < 0n ? -right : right;
  while (b !== 0n) {
    const next = a % b;
    a = b;
    b = next;
  }
  return a === 0n ? 1n : a;
}

function toBigInt(value: number, label: string): bigint {
  if (!Number.isSafeInteger(value)) throw new RangeError(`${label} must be a safe integer`);
  return BigInt(value);
}

function fromBigInt(value: bigint): number {
  if (value > MAX_SAFE || value < MIN_SAFE) throw new RangeError("Fraction result exceeds the safe integer range");
  return Number(value);
}

function reduce(numerator: bigint, denominator: bigint): Fraction {
  if (denominator === 0n) throw new RangeError("Fraction denominator must not be zero");
  const sign = denominator < 0n ? -1n : 1n;
  const divisor = gcd(numerator, denominator);
  return {
    numerator: fromBigInt((sign * numerator) / divisor),
    denominator: fromBigInt((sign < 0n ? -denominator : denominator) / divisor),
  };
}

export function fraction(numerator: number, denominator = 1): Fraction {
  return reduce(toBigInt(numerator, "Fraction numerator"), toBigInt(denominator, "Fraction denominator"));
}

export const ZERO = fraction(0, 1);

export function isValidFraction(value: unknown): value is Fraction {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as Partial<Fraction>;
  if (!Number.isSafeInteger(candidate.numerator) || !Number.isSafeInteger(candidate.denominator)) return false;
  if ((candidate.denominator as number) <= 0) return false;
  return gcd(BigInt(candidate.numerator as number), BigInt(candidate.denominator as number)) === 1n;
}

export function addFractions(left: Fraction, right: Fraction): Fraction {
  return reduce(
    BigInt(left.numerator) * BigInt(right.denominator) + BigInt(right.numerator) * BigInt(left.denominator),
    BigInt(left.denominator) * BigInt(right.denominator),
  );
}

export function subtractFractions(left: Fraction, right: Fraction): Fraction {
  return reduce(
    BigInt(left.numerator) * BigInt(right.denominator) - BigInt(right.numerator) * BigInt(left.denominator),
    BigInt(left.denominator) * BigInt(right.denominator),
  );
}

export function multiplyFractions(left: Fraction, right: Fraction): Fraction {
  return reduce(BigInt(left.numerator) * BigInt(right.numerator), BigInt(left.denominator) * BigInt(right.denominator));
}

export function divideFractions(left: Fraction, right: Fraction): Fraction {
  if (right.numerator === 0) throw new RangeError("Cannot divide by zero");
  return reduce(BigInt(left.numerator) * BigInt(right.denominator), BigInt(left.denominator) * BigInt(right.numerator));
}

export function compareFractions(left: Fraction, right: Fraction): number {
  const difference = BigInt(left.numerator) * BigInt(right.denominator) - BigInt(right.numerator) * BigInt(left.denominator);
  return difference === 0n ? 0 : difference > 0n ? 1 : -1;
}

export function fractionEquals(left: Fraction, right: Fraction): boolean {
  return compareFractions(left, right) === 0;
}

export function fractionToNumber(value: Fraction): number {
  return value.numerator / value.denominator;
}
