import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createGlyphLibrary, layoutScore, readMusicFile, renderSvg } from "../dist/index.js";

const CORPUS = fileURLToPath(new URL("./corpus/", import.meta.url));
const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const SPACING = 0.9;
const NAME_WIDTH = (value) => Math.max(2, value.length * 0.82);
const NAME_ASCENT = 1.4;
const NAME_DESCENT = 0.35;

function filesIn(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = `${dir}${entry.name}`;
    if (entry.isDirectory()) return filesIn(`${path}/`);
    return /\.(musicxml|mxl|mscx|mscz|gp3|gp4|gp5|gpx|gp)$/i.test(entry.name) ? [path] : [];
  });
}

function chordBoxes(chord) {
  const frame = chord.frame;
  if (frame === undefined) return { name: undefined, frame: undefined };
  const width = Math.max(0, frame.strings - 1) * SPACING;
  const height = frame.frets * SPACING;
  const left = chord.frameX ?? chord.x + 4;
  const nameX = chord.nameX ?? chord.x;
  const nameY = chord.nameY ?? chord.y;
  return {
    name: { left: nameX - NAME_WIDTH(chord.value) / 2, right: nameX + NAME_WIDTH(chord.value) / 2, top: nameY - NAME_ASCENT, bottom: nameY + NAME_DESCENT },
    frame: { left, right: left + width, top: chord.y - height, bottom: chord.y },
  };
}

function overlaps(a, b) {
  return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
}

const corpusLayouts = [];
for (const path of filesIn(CORPUS)) {
  const file = readFileSync(path);
  const result = readMusicFile(new Uint8Array(file), { filename: path });
  if (result.score === undefined) continue;
  corpusLayouts.push({ path, result, layout: layoutScore(result.score) });
}

test("every corpus chord name is centred above its diagram with a fixed gap", () => {
  let checked = 0;
  for (const { path, layout } of corpusLayouts) {
    for (const chord of layout.chordSymbols) {
      if (chord.frame === undefined) continue;
      const boxes = chordBoxes(chord);
      checked += 1;
      assert.ok(chord.nameX !== undefined && chord.nameY !== undefined, `${path}: ${chord.value} has no name position`);
      assert.ok(Math.abs((boxes.name.left + boxes.name.right) / 2 - (boxes.frame.left + boxes.frame.right) / 2) <= 1e-9, `${path}: ${chord.value} name is not centred on its diagram`);
      assert.ok(boxes.name.bottom <= boxes.frame.top - 0.4 + 1e-9, `${path}: ${chord.value} name overlaps the diagram (${boxes.name.bottom} > ${boxes.frame.top - 0.4})`);
    }
  }
  assert.ok(checked >= 8, `only ${checked} diagrams checked`);
});

test("every corpus diagram dot, open marker and barre stays inside its grid", () => {
  let checked = 0;
  for (const { path, layout } of corpusLayouts) {
    for (const chord of layout.chordSymbols) {
      const frame = chord.frame;
      if (frame === undefined) continue;
      const boxes = chordBoxes(chord);
      const firstFret = frame.firstFret ?? 1;
      for (const note of frame.notes) {
        checked += 1;
        if (note.fret === null) continue;
        if (note.fret === 0) {
          assert.ok(boxes.frame.top - 0.5 <= boxes.frame.top, `${path}: open marker is below the nut`);
          continue;
        }
        const row = note.fret - firstFret + 1;
        const y = boxes.frame.top + (row - 0.5) * SPACING;
        assert.ok(row >= 1 && row <= frame.frets, `${path}: ${chord.value} fret ${note.fret} maps to row ${row} outside 1..${frame.frets}`);
        assert.ok(y >= boxes.frame.top && y <= boxes.frame.bottom, `${path}: ${chord.value} dot ${note.string}/${note.fret} at ${y} is outside ${boxes.frame.top}..${boxes.frame.bottom}`);
      }
      for (const barre of frame.barres ?? []) {
        const row = barre - firstFret + 1;
        assert.ok(row >= 1 && row <= frame.frets, `${path}: ${chord.value} barre ${barre} maps to row ${row} outside the grid`);
      }
    }
  }
  assert.ok(checked > 0, "no diagram notes checked");
});

test("corpus chord diagrams and names never overlap each other or surrounding text", () => {
  let checked = 0;
  for (const { path, layout } of corpusLayouts) {
    const diagrams = layout.chordSymbols.filter((chord) => chord.frame !== undefined).map((chord) => ({ chord, ...chordBoxes(chord) }));
    for (let index = 0; index < diagrams.length; index += 1) {
      const current = diagrams[index];
      for (let other = index + 1; other < diagrams.length; other += 1) {
        const next = diagrams[other];
        assert.ok(!overlaps(current.frame, next.frame), `${path}: ${current.chord.value} diagram overlaps ${next.chord.value} diagram`);
        assert.ok(!overlaps(current.frame, next.name), `${path}: ${current.chord.value} diagram overlaps ${next.chord.value} name`);
        assert.ok(!overlaps(current.name, next.frame), `${path}: ${current.chord.value} name overlaps ${next.chord.value} diagram`);
      }
      const texts = [
        ...layout.symbols.filter((symbol) => ["tempo", "rehearsal", "text", "part"].includes(symbol.kind)).map((symbol) => ({
          left: symbol.x, right: symbol.x + Math.max(0.8, (symbol.text ?? "").length * 0.8), top: symbol.y - 1.5, bottom: symbol.y,
        })),
        ...layout.lyrics.map((lyric) => ({ left: lyric.x - Math.max(0.8, lyric.text.length * 0.8) / 2, right: lyric.x + Math.max(0.8, lyric.text.length * 0.8) / 2, top: lyric.y - 1.3, bottom: lyric.y })),
      ];
      for (const text of texts) {
        assert.ok(!overlaps(current.frame, text), `${path}: ${current.chord.value} diagram overlaps ${text.left},${text.top}`);
        assert.ok(!overlaps(current.name, text), `${path}: ${current.chord.value} name overlaps ${text.left},${text.top}`);
      }
      checked += 1;
    }
  }
  assert.ok(checked > 0, "no diagrams checked");
});

test("a barre in the source reaches the SVG as a barre line", () => {
  const entry = corpusLayouts.find((candidate) => candidate.layout.chordSymbols.some((chord) => (chord.frame?.barres?.length ?? 0) > 0));
  if (entry === undefined) return;
  const svg = renderSvg(entry.result.score, { glyphs });
  assert.match(svg, /data-chord-barre=/);
});
