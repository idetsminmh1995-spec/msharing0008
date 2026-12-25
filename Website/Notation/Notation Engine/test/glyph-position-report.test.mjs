import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = fileURLToPath(new URL("..", import.meta.url));
const report = JSON.parse(readFileSync(new URL("./fixtures/glyph-sheets/glyph-sheets.json", import.meta.url), "utf8"));
const review = readFileSync(new URL("../../Notation Doc/GLYPH_VISUAL_REVIEW.md", import.meta.url), "utf8");
const FAMILIES = ["clefs", "rests", "noteheads", "accidentals", "ornaments", "percussion"];
const TOLERANCE = 0.02;

function family(id) {
  const found = report.families.find((candidate) => candidate.id === id);
  assert.ok(found, `${id} has no glyph sheet`);
  return found;
}

function staffTopFor(svg, x, y) {
  const lines = [...svg.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)" stroke="#000" stroke-width="0.08"\/>/g)]
    .map((match) => ({ x1: Number(match[1]), y1: Number(match[2]), x2: Number(match[3]) }))
    .filter((line) => line.x1 <= x && x <= line.x2);
  const nearest = lines.reduce((best, line) => Math.abs(line.y1 - y) < Math.abs(best.y1 - y) ? line : best, lines[0]);
  const staff = lines.filter((line) => Math.abs(line.y1 - nearest.y1) <= 5);
  assert.ok(staff.length >= 5, `no five-line staff at x ${x}`);
  return Math.min(...staff.map((line) => line.y1));
}

function firstCaption(svg, glyph) {
  const match = new RegExp(`<g data-caption="[^"]*" data-glyph="${glyph}" data-x="([\\d.]+)" data-y="([\\d.]+)"`).exec(svg);
  assert.ok(match, `${glyph} has no caption`);
  return { x: Number(match[1]), y: Number(match[2]) };
}

test("every anchor-family row is within 0.02 staff spaces", () => {
  for (const id of FAMILIES) {
    const rows = family(id).entries.filter((entry) => entry.expectedY !== undefined);
    assert.ok(rows.length > 0, `${id} has no anchor rows`);
    for (const entry of rows) {
      assert.ok(Number.isFinite(entry.expectedY) && Number.isFinite(entry.renderedY), `${id} ${entry.glyph} has no position`);
      assert.ok(Math.abs(entry.difference) <= TOLERANCE, `${id} ${entry.glyph}: rendered ${entry.renderedY} vs expected ${entry.expectedY} (${entry.difference} spaces)`);
    }
  }
});

test("the visual review carries the position table for each anchor family", () => {
  assert.match(review, /## Position report/);
  for (const id of FAMILIES) {
    assert.ok(review.includes(`### ${family(id).title}`), `${id} has no position table`);
  }
});

test("the drawn clefs sit on their MusicXML lines, counted from the bottom", () => {
  const svg = readFileSync(new URL("./fixtures/glyph-sheets/clefs.svg", import.meta.url), "utf8");
  for (const [glyph, line, fromTop] of [["gClef", 2, 3], ["fClef", 4, 1], ["cClef", 3, 2]]) {
    const caption = firstCaption(svg, glyph);
    const staffTop = staffTopFor(svg, caption.x, caption.y);
    assert.equal(caption.y, staffTop + fromTop, `${glyph} must sit on line ${line} from the bottom`);
  }
});

test("noteheads and accidentals sit on line 3 while ornaments sit 1.5 spaces above", () => {
  for (const [id, glyph, offset] of [["noteheads", "noteheadDoubleWhole", 2], ["accidentals", "accidentalSharp", 2], ["ornaments", "ornamentTrill", -1.5], ["rests", "restWhole", 1], ["rests", "restHalf", 2]]) {
    const svg = readFileSync(new URL(`./fixtures/glyph-sheets/${id}.svg`, import.meta.url), "utf8");
    const caption = firstCaption(svg, glyph);
    const staffTop = staffTopFor(svg, caption.x, caption.y);
    assert.equal(caption.y, staffTop + offset, `${glyph} must sit at staffTop ${offset}`);
  }
});
