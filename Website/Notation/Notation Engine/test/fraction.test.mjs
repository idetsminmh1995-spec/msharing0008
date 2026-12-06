import assert from "node:assert/strict";
import test from "node:test";
import {
  addFractions,
  compareFractions,
  divideFractions,
  fraction,
  fractionEquals,
  fractionToNumber,
  isValidFraction,
  multiplyFractions,
  subtractFractions,
} from "../dist/index.js";

test("fractions reduce and normalize signs", () => {
  assert.deepEqual(fraction(2, 4), { numerator: 1, denominator: 2 });
  assert.deepEqual(fraction(-2, -4), { numerator: 1, denominator: 2 });
  assert.deepEqual(fraction(2, -4), { numerator: -1, denominator: 2 });
  assert.deepEqual(fraction(0, 5), { numerator: 0, denominator: 1 });
});

test("fraction arithmetic is exact", () => {
  assert.deepEqual(addFractions(fraction(1, 3), fraction(1, 6)), fraction(1, 2));
  assert.deepEqual(subtractFractions(fraction(1, 2), fraction(1, 6)), fraction(1, 3));
  assert.deepEqual(multiplyFractions(fraction(1, 3), fraction(3, 2)), fraction(1, 2));
  assert.deepEqual(divideFractions(fraction(1, 3), fraction(2, 3)), fraction(1, 2));
  assert.equal(compareFractions(fraction(1, 3), fraction(1, 2)), -1);
  assert.equal(compareFractions(fraction(1, 2), fraction(1, 2)), 0);
  assert.equal(fractionEquals(fraction(2, 4), fraction(1, 2)), true);
  assert.equal(fractionToNumber(fraction(1, 8)), 0.125);
});

test("invalid fractions are rejected", () => {
  assert.throws(() => fraction(1, 0), /denominator/);
  assert.throws(() => fraction(1.5, 2), /integers/);
  assert.equal(isValidFraction({ numerator: 2, denominator: 4 }), false);
  assert.equal(isValidFraction({ numerator: 1, denominator: 2 }), true);
  assert.equal(isValidFraction({ numerator: 1, denominator: 0 }), false);
  assert.equal(isValidFraction("1/2"), false);
});
