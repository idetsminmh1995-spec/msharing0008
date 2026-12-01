export type PitchStep = "C" | "D" | "E" | "F" | "G" | "A" | "B";

export interface Pitch {
  readonly step: PitchStep;
  readonly alter: number;
  readonly octave: number;
}

export interface WrittenDuration {
  readonly numerator: number;
  readonly denominator: number;
}

export interface TupletRatio {
  readonly actual: number;
  readonly normal: number;
}

export interface Meter {
  readonly beats: number;
  readonly beatUnit: number;
}

export type ClefSign = "G" | "F" | "C" | "percussion" | "TAB";

export interface Clef {
  readonly sign: ClefSign;
  readonly line?: number;
  readonly octaveChange?: number;
}

export interface KeySignature {
  readonly fifths: number;
  readonly mode: "major" | "minor";
}

export interface Tempo {
  readonly beatsPerMinute: number;
  readonly beatUnit: number;
}

export function duration(numerator: number, denominator: number): WrittenDuration {
  if (!Number.isInteger(numerator) || numerator <= 0) {
    throw new RangeError("Duration numerator must be a positive integer");
  }
  if (!Number.isInteger(denominator) || denominator <= 0) {
    throw new RangeError("Duration denominator must be a positive integer");
  }

  const divisor = greatestCommonDivisor(numerator, denominator);
  return Object.freeze({
    numerator: numerator / divisor,
    denominator: denominator / divisor,
  });
}

export function greatestCommonDivisor(left: number, right: number): number {
  let a = Math.abs(left);
  let b = Math.abs(right);
  while (b !== 0) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return a || 1;
}

export function durationValue(value: WrittenDuration): number {
  return value.numerator / value.denominator;
}
