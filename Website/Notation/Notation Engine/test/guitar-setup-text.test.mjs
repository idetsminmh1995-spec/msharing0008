import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { layoutScore, readMusicFile } from "../dist/index.js";
import { chordFrameHeight } from "../dist/chord-frame.js";
import { guitarTechniqueScore } from "./fixtures/guitar-technique-score.mjs";

const chordPath = fileURLToPath(new URL("./corpus/guitarpro/chords.gpx", import.meta.url));
const chordLayout = layoutScore(readMusicFile(new Uint8Array(readFileSync(chordPath)), { filename: "chords.gpx" }).score);
const fixtureLayout = layoutScore(guitarTechniqueScore());

function textBox(x, y, text, size = 1.1) {
  const width = Math.max(0.8, text.length * size * 0.62);
  return { left: x, right: x + width, top: y - size, bottom: y + size * 0.25 };
}

function overlaps(a, b, slack = 0.01) {
  return a.left < b.right - slack && b.left < a.right - slack && a.top < b.bottom - slack && b.top < a.bottom - slack;
}

function setupSymbols(layout) {
  return layout.symbols.filter((symbol) => symbol.kind === "text" && /^(Capo|E2|E A)/.test(symbol.text ?? ""));
}

function obstacles(layout) {
  const boxes = [];
  for (const symbol of layout.symbols) {
    if (symbol.kind === "measureNumber" || symbol.kind === "tempo") boxes.push({ what: `${symbol.kind} ${symbol.text}`, ...textBox(symbol.x, symbol.y, symbol.text ?? "", symbol.kind === "tempo" ? 1.3 : 1.1) });
  }
  for (const mark of layout.marks) {
    if (mark.kind === "technique" || mark.kind === "fingering") boxes.push({ what: `${mark.kind} ${mark.value}`, ...textBox(mark.x, mark.y, mark.value || "T", 1.1) });
  }
  for (const event of layout.events) {
    for (const fret of event.fretTexts ?? []) boxes.push({ what: `fret ${fret.text}`, left: fret.x - 0.6, right: fret.x + 0.6, top: fret.y - 0.8, bottom: fret.y + 0.8 });
  }
  for (const chord of layout.chordSymbols) {
    const height = chord.frame === undefined ? 1.4 : chordFrameHeight(chord.frame);
    const width = chord.slotWidth ?? 4;
    const left = chord.frameX ?? chord.x;
    boxes.push({ what: `chord ${chord.value}`, left, right: left + width, top: (chord.y ?? 0) - height, bottom: chord.y ?? 0 });
    if (chord.nameX !== undefined && chord.nameY !== undefined) boxes.push({ what: `chord name ${chord.value}`, ...textBox(chord.nameX - 1, chord.nameY, chord.value, 1.1) });
  }
  return boxes;
}

test("chords.gpx draws tuning text once, on the first system, clear of measure numbers, frets and diagrams", () => {
  const setups = setupSymbols(chordLayout);
  assert.equal(setups.length, 1, `expected one setup text, got ${setups.length}`);
  assert.equal(setups[0].systemIndex, 0, "setup text is not on the first system");
  const box = textBox(setups[0].x, setups[0].y, setups[0].text);
  for (const obstacle of obstacles(chordLayout)) {
    assert.ok(!overlaps(box, obstacle), `setup text overlaps ${obstacle.what}`);
  }
  const page = chordLayout.pages[0];
  assert.ok(box.top >= (page.y ?? 0) + 0.5, "setup text leaves the page top");
});

test("the technique fixture keeps capo/tuning clear of fingerings and fret numbers", () => {
  const setups = setupSymbols(fixtureLayout);
  assert.equal(setups.length, 1);
  assert.equal(setups[0].systemIndex, 0);
  const box = textBox(setups[0].x, setups[0].y, setups[0].text);
  for (const obstacle of obstacles(fixtureLayout)) {
    assert.ok(!overlaps(box, obstacle), `setup text overlaps ${obstacle.what}`);
  }
});

test("a setup text wider than the page wraps or shortens and emits a diagnostic", () => {
  const layout = layoutScore(guitarTechniqueScore(), { pageWidth: 22 });
  assert.ok(layout.diagnostics.some((diagnostic) => diagnostic.code === "GUITAR_SETUP_TEXT_WRAPPED"), "no setup wrap diagnostic");
  const setups = setupSymbols(layout);
  assert.ok(setups.length >= 1);
  const page = layout.pages[0];
  for (const setup of setups) {
    const box = textBox(setup.x, setup.y, setup.text);
    assert.ok(box.right <= (page.x ?? 0) + page.width - 0.5, `setup line ${setup.text} leaves the page`);
  }
});
