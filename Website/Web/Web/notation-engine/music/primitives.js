export function duration(numerator, denominator) {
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
export function greatestCommonDivisor(left, right) {
    let a = Math.abs(left);
    let b = Math.abs(right);
    while (b !== 0) {
        const remainder = a % b;
        a = b;
        b = remainder;
    }
    return a || 1;
}
export function durationValue(value) {
    return value.numerator / value.denominator;
}
export function timingPosition(numerator, denominator) {
    if (!Number.isInteger(numerator) || numerator < 0) {
        throw new RangeError("Timing position numerator must be a non-negative integer");
    }
    if (!Number.isInteger(denominator) || denominator <= 0) {
        throw new RangeError("Timing position denominator must be a positive integer");
    }
    const divisor = greatestCommonDivisor(numerator, denominator);
    return Object.freeze({ numerator: numerator / divisor, denominator: denominator / divisor });
}
export function timingPositionValue(value) {
    return value.numerator / value.denominator;
}
export function effectiveTimingDuration(value, tuplet) {
    const actual = tuplet?.actual ?? 1;
    const normal = tuplet?.normal ?? 1;
    if (!Number.isInteger(actual) || actual <= 0 || !Number.isInteger(normal) || normal <= 0) {
        throw new RangeError("Tuplet ratio must contain positive integers");
    }
    return timingPosition(value.numerator * normal, value.denominator * actual);
}
export function addTimingPositions(left, right) {
    return timingPosition(left.numerator * right.denominator + right.numerator * left.denominator, left.denominator * right.denominator);
}
export function subtractTimingPositions(left, right) {
    const numerator = left.numerator * right.denominator - right.numerator * left.denominator;
    return numerator < 0 ? null : timingPosition(numerator, left.denominator * right.denominator);
}
export function compareTimingPositions(left, right) {
    return Math.sign(left.numerator * right.denominator - right.numerator * left.denominator);
}
