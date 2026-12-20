import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { layoutScore, readMusicFile } from "../dist/index.js";

const bravura = JSON.parse(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.json", import.meta.url)), "utf8"));
const files = [
  "bach-prelude.gp", "bends.gp4", "chords.gp5", "chords.gpx", "percussion-all.gp5",
  "serenade.gp", "slides.gp3", "tuplets.gp3", "tuplets.gp4", "tuplets.gp5",
].map((name) => fileURLToPath(new URL(`./corpus/guitarpro/${name}`, import.meta.url)));

function glyphBox(glyphName, x, y, scale = 1) {
  const b = bravura.glyphBBoxes[glyphName];
  if (b === undefined) return undefined;
  return { left: x + b.bBoxSW[0] * scale, right: x + b.bBoxNE[0] * scale, top: y - b.bBoxNE[1] * scale, bottom: y - b.bBoxSW[1] * scale };
}

function textBox(x, y, text, size = 1.3) {
  const width = Math.max(0.8, text.length * size * 0.62);
  return { left: x - width / 2, right: x + width / 2, top: y - size, bottom: y + size * 0.25 };
}

function eventBox(event) {
  const boxes = [];
  for (const head of event.noteheads) {
    const box = glyphBox(head.glyphName, head.x, head.y, head.scale ?? 1);
    if (box !== undefined) boxes.push(box);
  }
  for (const fret of event.fretTexts ?? []) boxes.push(textBox(fret.x, fret.y, fret.tied === true ? `(${fret.text})` : fret.text, 1.6));
  for (const dot of event.dots ?? []) boxes.push({ left: dot.x - 0.2, right: dot.x + 0.2, top: dot.y - 0.2, bottom: dot.y + 0.2 });
  for (const flag of event.flags ?? []) {
    const box = glyphBox(flag.glyphName, flag.x, flag.y, flag.scale ?? 1);
    if (box !== undefined) boxes.push(box);
  }
  if (event.stem !== undefined) boxes.push({ left: event.stem.x - 0.06, right: event.stem.x + 0.06, top: Math.min(event.stem.y1, event.stem.y2), bottom: Math.max(event.stem.y1, event.stem.y2) });
  if (event.restGlyph !== undefined) {
    const box = glyphBox(event.restGlyph.glyphName ?? event.restGlyph, event.x, event.y, event.restGlyph.scale ?? 1);
    if (box !== undefined) boxes.push(box);
  }
  if (boxes.length === 0) return undefined;
  return {
    left: Math.min(...boxes.map((box) => box.left)),
    right: Math.max(...boxes.map((box) => box.right)),
    top: Math.min(...boxes.map((box) => box.top)),
    bottom: Math.max(...boxes.map((box) => box.bottom)),
  };
}

function markBox(mark) {
  if (mark.glyphName !== undefined) return glyphBox(mark.glyphName, mark.x, mark.y, mark.glyphScale ?? 1);
  if (mark.shape !== undefined) return { left: Math.min(mark.x, mark.x2 ?? mark.x), right: Math.max(mark.x, mark.x2 ?? mark.x), top: Math.min(mark.y, mark.y2 ?? mark.y), bottom: Math.max(mark.y, mark.y2 ?? mark.y) };
  return textBox(mark.x, mark.y, mark.value, mark.kind === "fingering" ? 1.1 : 1);
}

function overlaps(a, b, slack = 0.02) {
  return a.left < b.right - slack && b.left < a.right - slack && a.top < b.bottom - slack && b.top < a.bottom - slack;
}

const layouts = files.map((path) => {
  const result = readMusicFile(new Uint8Array(readFileSync(path)), { filename: path });
  assert.ok(result.score, `${path} did not read`);
  return { path, layout: layoutScore(result.score) };
});

test("guitar corpus event boxes do not collide within a staff or leave the page", () => {
  for (const { path, layout } of layouts) {
    const boxes = layout.events.map((event) => ({ event, box: eventBox(event) })).filter((entry) => entry.box !== undefined);
    for (let index = 0; index < boxes.length; index += 1) {
      const current = boxes[index];
      const page = layout.pages[current.event.pageIndex];
      assert.ok(page !== undefined);
      const pageX = page.x ?? 0;
      const pageY = page.y ?? 0;
      assert.ok(current.box.left >= pageX - 0.01 && current.box.right <= pageX + page.width + 0.01, `${path}: ${current.event.eventId} leaves the page horizontally`);
      assert.ok(current.box.top >= pageY - 0.01 && current.box.bottom <= pageY + page.height + 0.01, `${path}: ${current.event.eventId} leaves the page vertically`);
      for (let other = index + 1; other < boxes.length; other += 1) {
        const next = boxes[other];
        if (next.event.partId !== current.event.partId || next.event.staffNumber !== current.event.staffNumber || next.event.systemIndex !== current.event.systemIndex) continue;
        assert.ok(!overlaps(current.box, next.box), `${path}: ${current.event.eventId} overlaps ${next.event.eventId}`);
      }
    }
  }
});

test("guitar corpus marks do not cover noteheads or fret numbers", () => {
  for (const { path, layout } of layouts) {
    for (const mark of layout.marks) {
      const box = markBox(mark);
      if (box === undefined) continue;
      for (const event of layout.events) {
        if (event.systemIndex !== layout.symbols.find((symbol) => symbol.measureIndex === mark.measureIndex && symbol.systemIndex !== undefined)?.systemIndex) continue;
        for (const head of event.noteheads) {
          const headBox = glyphBox(head.glyphName, head.x, head.y, head.scale ?? 1);
          if (headBox !== undefined) assert.ok(!overlaps(box, headBox), `${path}: ${mark.kind} ${mark.value} covers ${event.eventId} notehead`);
        }
        for (const fret of event.fretTexts ?? []) {
          assert.ok(!overlaps(box, textBox(fret.x, fret.y, fret.text, 1.6)), `${path}: ${mark.kind} ${mark.value} covers ${event.eventId} fret ${fret.text}`);
        }
      }
    }
  }
});

test("guitar corpus chord diagrams do not overlap one another", () => {
  for (const { path, layout } of layouts) {
    const diagrams = layout.chordSymbols.filter((chord) => chord.frame !== undefined);
    for (let index = 0; index < diagrams.length; index += 1) {
      for (let other = index + 1; other < diagrams.length; other += 1) {
        const a = diagrams[index];
        const b = diagrams[other];
        if (a.systemIndex !== b.systemIndex) continue;
        const widthA = Math.max(0, a.frame.strings - 1) * 0.9;
        const widthB = Math.max(0, b.frame.strings - 1) * 0.9;
        const boxA = { left: a.frameX ?? a.x, right: (a.frameX ?? a.x) + widthA, top: a.y - a.frame.frets * 0.9, bottom: a.y };
        const boxB = { left: b.frameX ?? b.x, right: (b.frameX ?? b.x) + widthB, top: b.y - b.frame.frets * 0.9, bottom: b.y };
        assert.ok(!overlaps(boxA, boxB), `${path}: ${a.value} diagram overlaps ${b.value} diagram`);
      }
    }
  }
});
