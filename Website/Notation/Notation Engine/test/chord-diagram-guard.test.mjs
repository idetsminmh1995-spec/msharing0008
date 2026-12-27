import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createGlyphLibrary, layoutScore, readMusicFile, renderSvg } from "../dist/index.js";
import {
  CHORD_FRAME_SPACING, CHORD_NAME_ASCENT, CHORD_NAME_DESCENT,
  chordFrameHeight, chordFrameTop, chordFrameWidth, chordSymbolTextWidth,
} from "../dist/chord-frame.js";
import { corpusFiles } from "./corpus-metrics.mjs";
import { guitarChordDiagramScore } from "./fixtures/guitar-review-scores.mjs";

const root = fileURLToPath(new URL("./corpus", import.meta.url));
const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const NAME_SIZE = 1.5;

function box(left, right, top, bottom) {
  return { left: Math.min(left, right), right: Math.max(left, right), top: Math.min(top, bottom), bottom: Math.max(top, bottom) };
}

function overlaps(a, b) {
  return a.left < b.right - 0.01 && b.left < a.right - 0.01 && a.top < b.bottom - 0.01 && b.top < a.bottom - 0.01;
}

function frameBox(chord) {
  const frame = chord.frame;
  const x = chord.frameX;
  const top = chordFrameTop(chord.y, frame, chord.placement);
  return box(x, x + chordFrameWidth(frame), top, top + chordFrameHeight(frame));
}

function nameBox(chord) {
  const width = chordSymbolTextWidth(chord.value);
  return box(chord.nameX - width / 2, chord.nameX + width / 2, chord.nameY - CHORD_NAME_ASCENT, chord.nameY + CHORD_NAME_DESCENT);
}

function markerBoxes(chord) {
  const frame = chord.frame;
  const top = chordFrameTop(chord.y, frame, chord.placement);
  const boxes = [];
  for (const note of frame.notes) {
    if (note.fret !== 0) continue;
    const x = chord.frameX + (note.string - 1) * CHORD_FRAME_SPACING;
    boxes.push({ what: `open marker ${note.string}`, ...box(x - 0.25, x + 0.25, top - 0.8, top - 0.1) });
  }
  return boxes;
}

function dotBoxes(chord) {
  const frame = chord.frame;
  const firstFret = frame.firstFret ?? 1;
  const top = chordFrameTop(chord.y, frame, chord.placement);
  return frame.notes.filter((note) => note.fret > 0).map((note) => {
    const x = chord.frameX + (note.string - 1) * CHORD_FRAME_SPACING;
    const row = Math.min(frame.frets, Math.max(1, note.fret - firstFret + 1));
    const y = top + (row - 0.5) * CHORD_FRAME_SPACING;
    return { what: `dot ${note.string}:${note.fret}`, ...box(x - 0.2, x + 0.2, y - 0.2, y + 0.2) };
  });
}

function baseFretBox(chord) {
  const frame = chord.frame;
  const firstFret = frame.firstFret ?? 1;
  if (firstFret <= 1) return undefined;
  const top = chordFrameTop(chord.y, frame, chord.placement);
  const baseline = top + CHORD_FRAME_SPACING * 0.5 + 0.22;
  return { what: `base fret ${firstFret}`, ...box(chord.frameX - 0.75, chord.frameX - 0.35, baseline - 0.4, baseline + 0.1) };
}

function check(label, layout) {
  const framed = layout.chordSymbols.filter((chord) => chord.frame !== undefined && (chord.placement ?? "above") !== "below");
  const bySystem = new Map();
  for (const chord of framed) {
    const key = `${chord.pageIndex}:${chord.systemIndex}`;
    const entry = bySystem.get(key) ?? [];
    entry.push(chord);
    bySystem.set(key, entry);
  }
  for (const [key, chords] of bySystem) {
    const tops = chords.map((chord) => chordFrameTop(chord.y, chord.frame, chord.placement));
    const shared = tops[0];
    for (const top of tops) assert.ok(Math.abs(top - shared) <= 0.01, `${label} ${key}: grid tops differ (${tops.join(", ")})`);
    const nameYs = chords.map((chord) => chord.nameY);
    for (const nameY of nameYs) assert.ok(Math.abs(nameY - nameYs[0]) <= 0.01, `${label} ${key}: name baselines differ (${nameYs.join(", ")})`);
  }
  for (const chord of framed) {
    const frame = frameBox(chord);
    const name = nameBox(chord);
    const markers = markerBoxes(chord);
    const dots = dotBoxes(chord);
    const base = baseFretBox(chord);
    for (const marker of markers) assert.ok(!overlaps(name, marker), `${label} ${chord.value}: name overlaps ${marker.what}`);
    assert.ok(!overlaps(name, frame), `${label} ${chord.value}: name overlaps grid`);
    for (const dot of dots) assert.ok(!overlaps(name, dot), `${label} ${chord.value}: name overlaps ${dot.what}`);
    if (base !== undefined) {
      for (const dot of dots) assert.ok(!overlaps(base, dot), `${label} ${chord.value}: ${base.what} overlaps ${dot.what}`);
      assert.ok(!overlaps(base, frame), `${label} ${chord.value}: ${base.what} overlaps grid`);
    }
    for (const dot of dots) {
      const centerX = (dot.left + dot.right) / 2;
      const centerY = (dot.top + dot.bottom) / 2;
      assert.ok(centerX >= frame.left - 0.01 && centerX <= frame.right + 0.01, `${label} ${chord.value}: ${dot.what} centre is outside the grid horizontally`);
      assert.ok(centerY >= frame.top - 0.01 && centerY <= frame.bottom + 0.01, `${label} ${chord.value}: ${dot.what} centre is outside the grid vertically`);
    }
  }
}

test("every corpus chord diagram shares a grid top and keeps name, marker, base-fret and dots clear", () => {
  for (const entry of corpusFiles(root)) {
    const read = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
    assert.ok(read.score, `${entry.key} produced no score`);
    check(entry.key, layoutScore(read.score));
  }
});

test("muted chord strings expose one layout marker and one SVG marker", () => {
  const score = guitarChordDiagramScore();
  const layout = layoutScore(score);
  const svg = renderSvg(score, { glyphs });
  for (const [value, expected] of [["D", 1], ["Bm", 1], ["C", 0], ["G", 0], ["F", 0]]) {
    const chord = layout.chordSymbols.find((candidate) => candidate.value === value);
    assert.ok(chord?.frame !== undefined, `${value} has no frame`);
    const layoutCount = layout.symbols.filter((symbol) => symbol.kind === "chordMarker" && symbol.chordMarker === "muted" && symbol.sourceId === chord.sourceId).length;
    assert.equal(layoutCount, expected, `${value} layout muted-marker count`);
    const frameMatch = svg.match(new RegExp(`<g class="chord-frame"[^>]*data-source-id="${chord.sourceId}"[^>]*>([\\s\\S]*?)</g>`));
    assert.ok(frameMatch, `${value} SVG frame is missing`);
    assert.equal((frameMatch[1].match(/class="chord-muted"/g) ?? []).length, expected, `${value} SVG muted-marker count`);
  }
});

test("F barre spans the first and last string centres with a butt cap", () => {
  const layout = layoutScore(guitarChordDiagramScore());
  const chord = layout.chordSymbols.find((candidate) => candidate.value === "F");
  assert.ok(chord?.frame !== undefined && chord.frameX !== undefined);
  const svg = renderSvg(guitarChordDiagramScore(), { glyphs });
  const match = svg.match(/class="chord-barre"[^>]*x1="([\d.-]+)"[^>]*x2="([\d.-]+)"[^>]*stroke-width="([\d.-]+)"[^>]*stroke-linecap="([^"]+)"/);
  assert.ok(match, "F barre SVG line is missing");
  const [, x1, x2, width, cap] = match;
  const first = chord.frameX;
  const last = chord.frameX + (chord.frame.strings - 1) * CHORD_FRAME_SPACING;
  assert.ok(Math.abs(Number(x1) - first) <= 0.01);
  assert.ok(Math.abs(Number(x2) - last) <= 0.01);
  assert.equal(cap, "butt");
  assert.ok(Number(x1) >= first - 0.01);
  assert.ok(Number(x2) <= last + 0.01);
});
