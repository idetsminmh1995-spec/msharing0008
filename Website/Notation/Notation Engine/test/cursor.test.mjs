import assert from "node:assert/strict";
import test from "node:test";
import { computeCursorShape, cursorSvg } from "../dist/index.js";

test("the playhead is a rounded capsule that ends in a point", () => {
  const shape = computeCursorShape({ x: 20, staffTop: 10, staffBottom: 14, label: "14" });
  assert.equal(shape.left, 19.25);
  assert.equal(shape.right, 20.75);
  assert.equal(shape.top, 8.8);
  assert.equal(shape.bottom, 15.5);
  assert.match(shape.path, /^M 19.25 9.55 A 0.75 0.75 0 0 1 20.75 9.55/);
  assert.match(shape.path, /L 20.75 14.7/);
  assert.match(shape.path, /20 15.5/);
  assert.equal(shape.labelX, 20);
  assert.equal(shape.labelY, 9.85);
});

test("cursorSvg draws the capsule and its measure number in the theme colour", () => {
  const svg = cursorSvg({ x: 20, staffTop: 10, staffBottom: 14, label: "14", color: "#FF0006" });
  assert.match(svg, /data-cursor="playhead"/);
  assert.match(svg, /fill="none" stroke="#FF0006" stroke-width="0.22"/);
  assert.match(svg, /<text[^>]*fill="#FF0006"[^>]*>14<\/text>/);
});

test("a cursor with no measure number draws only the outline", () => {
  const svg = cursorSvg({ x: 20, staffTop: 10, staffBottom: 14, color: "#FF0006" });
  assert.doesNotMatch(svg, /<text/);
});
