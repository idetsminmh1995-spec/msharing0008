import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { layoutScore, readMusicFile } from "../dist/index.js";
import { corpusFiles } from "./corpus-metrics.mjs";

const root = fileURLToPath(new URL("./corpus", import.meta.url));
const baseline = JSON.parse(readFileSync(new URL("./corpus/geometry-baseline.json", import.meta.url), "utf8"));
const TOLERANCE = 0.01;

function bboxOf(layout) {
  const xs = [];
  const ys = [];
  const add = (x, y) => { xs.push(x); ys.push(y); };
  for (const page of layout.pages) { add(page.x ?? 0, page.y ?? 0); add((page.x ?? 0) + page.width, (page.y ?? 0) + page.height); }
  for (const system of layout.systems) { add(system.x, system.y); add(system.x + system.width, system.y + system.height); }
  for (const staff of layout.staves) { add(staff.x, staff.y); add(staff.x + staff.width, staff.y + staff.height); }
  for (const measure of layout.measures) { add(measure.x, measure.y); add(measure.x + measure.width, measure.y + measure.height); }
  for (const event of layout.events) {
    add(event.x, event.y);
    for (const head of event.noteheads) { const scale = head.scale ?? 1; add(head.x + head.bBox.bBoxSW[0] * scale, head.y - head.bBox.bBoxNE[1] * scale); add(head.x + head.bBox.bBoxNE[0] * scale, head.y - head.bBox.bBoxSW[1] * scale); }
    for (const fret of event.fretTexts ?? []) { add(fret.x, fret.y - 0.8); add(fret.x + 0.6, fret.y + 0.8); }
    for (const flag of event.flags ?? []) add(flag.x, flag.y);
    if (event.stem !== undefined) { add(event.stem.x, Math.min(event.stem.y1, event.stem.y2)); add(event.stem.x, Math.max(event.stem.y1, event.stem.y2)); }
  }
  for (const mark of layout.marks) add(mark.x, mark.y);
  for (const symbol of layout.symbols) add(symbol.x, symbol.y);
  for (const chord of layout.chordSymbols) add(chord.nameX ?? chord.x, chord.nameY ?? chord.y);
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}

function close(actual, expected, path) {
  assert.equal(typeof actual, typeof expected, `${path} type changed`);
  if (typeof actual === "number") assert.ok(Math.abs(actual - expected) <= TOLERANCE, `${path}: ${actual} != ${expected}`);
  else assert.equal(actual, expected, `${path} changed`);
}

function compare(actual, expected, path) {
  if (Array.isArray(expected)) {
    assert.equal(actual.length, expected.length, `${path} length changed`);
    expected.forEach((value, index) => compare(actual[index], value, `${path}[${index}]`));
    return;
  }
  if (expected !== null && typeof expected === "object") {
    for (const key of Object.keys(expected)) compare(actual?.[key], expected[key], `${path}.${key}`);
    return;
  }
  close(actual, expected, path);
}

test("every corpus file keeps its structural geometry baseline", () => {
  const seen = new Set();
  for (const entry of corpusFiles(root)) {
    const expected = baseline.files[entry.key];
    assert.ok(expected !== undefined, `${entry.key} has no geometry baseline; run npm run corpus:geometry`);
    seen.add(entry.key);
    const result = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
    assert.ok(result.score !== undefined, `${entry.key} did not read`);
    const layout = layoutScore(result.score);
    compare({
      format: result.format,
      pages: layout.pages.length,
      systems: layout.systems.length,
      staves: layout.staves.length,
      measures: layout.measures.length,
      events: layout.events.length,
      bbox: bboxOf(layout),
      pageBoxes: layout.pages.map((page) => ({ width: page.width, height: page.height })),
      systemBoxes: layout.systems.map((system) => ({ x: system.x, y: system.y, width: system.width, height: system.height })),
      staffBoxes: layout.staves.map((staff) => ({ x: staff.x, y: staff.y, width: staff.width, height: staff.height })),
      measureBoxes: layout.measures.map((measure) => ({ x: measure.x, y: measure.y, width: measure.width, height: measure.height })),
    }, expected, entry.key);
  }
  assert.deepEqual([...seen].sort(), Object.keys(baseline.files).sort(), "geometry baseline has stale files");
});
