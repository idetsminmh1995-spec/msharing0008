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

export interface TimingPosition {
  readonly numerator: number;
  readonly denominator: number;
}

export interface TupletRatio {
  readonly actual: number;
  readonly normal: number;
}

export type TimeSignatureSymbol = "common" | "cut";

export interface Meter {
  readonly beats: number;
  readonly beatUnit: number;
  /** MusicXML <time symbol="common|cut">; the glyph is timeSigCommon or timeSigCutCommon. */
  readonly symbol?: TimeSignatureSymbol;
}

export type ClefSign = "G" | "F" | "C" | "percussion" | "TAB";

export interface Clef {
  readonly sign: ClefSign;
  readonly line?: number;
  readonly octaveChange?: number;
}

export interface KeySignature {
  readonly fifths: number;
  readonly mode: "major" | "minor" | "none";
}

export interface Tempo {
  readonly beatsPerMinute: number;
  readonly beatUnit: number;
  readonly beatUnitDots?: number;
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

export function timingPosition(numerator: number, denominator: number): TimingPosition {
  if (!Number.isInteger(numerator) || numerator < 0) {
    throw new RangeError("Timing position numerator must be a non-negative integer");
  }
  if (!Number.isInteger(denominator) || denominator <= 0) {
    throw new RangeError("Timing position denominator must be a positive integer");
  }
  const divisor = greatestCommonDivisor(numerator, denominator);
  return Object.freeze({ numerator: numerator / divisor, denominator: denominator / divisor });
}

export function timingPositionValue(value: TimingPosition): number {
  return value.numerator / value.denominator;
}

export function effectiveTimingDuration(value: WrittenDuration, tuplet?: TupletRatio): TimingPosition {
  const actual = tuplet?.actual ?? 1;
  const normal = tuplet?.normal ?? 1;
  if (!Number.isInteger(actual) || actual <= 0 || !Number.isInteger(normal) || normal <= 0) {
    throw new RangeError("Tuplet ratio must contain positive integers");
  }
  return timingPosition(value.numerator * normal, value.denominator * actual);
}

export function addTimingPositions(left: TimingPosition, right: TimingPosition): TimingPosition {
  return timingPosition(
    left.numerator * right.denominator + right.numerator * left.denominator,
    left.denominator * right.denominator,
  );
}

export function subtractTimingPositions(left: TimingPosition, right: TimingPosition): TimingPosition | null {
  const numerator = left.numerator * right.denominator - right.numerator * left.denominator;
  return numerator < 0 ? null : timingPosition(numerator, left.denominator * right.denominator);
}

export function compareTimingPositions(left: TimingPosition, right: TimingPosition): number {
  return Math.sign(left.numerator * right.denominator - right.numerator * left.denominator);
}
