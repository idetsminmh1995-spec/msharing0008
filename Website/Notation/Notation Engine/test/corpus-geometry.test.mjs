import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createGlyphLibrary, layoutScore, readMusicFile, renderLayoutSvg } from "../dist/index.js";

const PAGE_TOLERANCE = 4;
const SYSTEM_MARGIN = 16;
const MAX_SLUR_HEIGHT = 12;
const MAX_TIE_HEIGHT = 6;
const MAX_HAIRPIN_SPREAD = 2;
const supported = /\.(musicxml|mxl|mscx|mscz|abc|mei|mid|midi)$/i;
const fontBytes = readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url)));
const glyphs = createGlyphLibrary(fontBytes);

function collect(root) {
  const files = [];
  for (const name of readdirSync(root, { recursive: true })) {
    if (typeof name === "string" && supported.test(name)) files.push(fileURLToPath(new URL(name, `file://${root}/`)));
  }
  return files.sort();
}

const files = [
  ...collect(fileURLToPath(new URL("./corpus", import.meta.url))),
  ...collect(fileURLToPath(new URL("./fixtures", import.meta.url))),
];

const finite = (value, where) => assert.ok(Number.isFinite(value), `${where} is not finite`);

function union(boxes) {
  if (boxes.length === 0) return undefined;
  return {
    x1: Math.min(...boxes.map((box) => box.x1)),
    x2: Math.max(...boxes.map((box) => box.x2)),
    y1: Math.min(...boxes.map((box) => box.y1)),
    y2: Math.max(...boxes.map((box) => box.y2)),
  };
}

function glyphBox(head) {
  const scale = head.scale ?? 1;
  return { x1: head.x + head.bBox.bBoxSW[0] * scale, x2: head.x + head.bBox.bBoxNE[0] * scale, y1: head.y - head.bBox.bBoxNE[1] * scale, y2: head.y - head.bBox.bBoxSW[1] * scale };
}

function eventBox(event) {
  const boxes = event.noteheads.map(glyphBox);
  if (event.stem !== undefined) boxes.push({ x1: event.stem.x - event.stem.thickness / 2, x2: event.stem.x + event.stem.thickness / 2, y1: Math.min(event.stem.y1, event.stem.y2), y2: Math.max(event.stem.y1, event.stem.y2) });
  for (const line of event.ledgerLines) boxes.push({ x1: line.x1, x2: line.x2, y1: line.y, y2: line.y });
  for (const accidental of [event.accidental, ...(event.accidentals ?? [])].filter(Boolean)) boxes.push({ x1: accidental.x, x2: accidental.x, y1: accidental.y, y2: accidental.y });
  if (event.arpeggio !== undefined) boxes.push({ x1: event.arpeggio.x, x2: event.arpeggio.x, y1: event.arpeggio.y1, y2: event.arpeggio.y2 });
  if (event.tremolo !== undefined) boxes.push({ x1: event.tremolo.x, x2: event.tremolo.x, y1: event.tremolo.y, y2: event.tremolo.y });
  return union(boxes) ?? { x1: event.x, x2: event.x, y1: event.y, y2: event.y };
}

function spanBox(span) {
  const magnitude = Math.abs(span.height);
  const below = span.placement === "below" || span.height < 0;
  const controlY = below ? Math.max(span.y1, span.y2) + magnitude : Math.min(span.y1, span.y2) - magnitude;
  return { x1: Math.min(span.x1, span.x2), x2: Math.max(span.x1, span.x2), y1: Math.min(span.y1, span.y2, controlY), y2: Math.max(span.y1, span.y2, controlY) };
}

function elementBoxes(layout) {
  const out = [];
  const add = (label, box, pageIndex, systemIndex) => out.push({ label, box, pageIndex, systemIndex });
  const eventById = new Map(layout.events.map((event) => [event.eventId, event]));
  for (const event of layout.events) add(`event ${event.eventId}`, eventBox(event), event.pageIndex, event.systemIndex);
  for (const span of layout.spans) add(`span ${span.fromSourceId}->${span.toSourceId}`, spanBox(span), span.pageIndex, span.fromSystemIndex);
  const pageLevelSymbols = new Set(["title", "subtitle", "composer", "lyricist", "copyright", "pageNumber"]);
  for (const symbol of layout.symbols) add(`symbol ${symbol.kind} ${symbol.text ?? symbol.glyphName ?? ""}`, { x1: symbol.x, x2: symbol.textX ?? symbol.x, y1: symbol.y, y2: symbol.y }, symbol.pageIndex, pageLevelSymbols.has(symbol.kind) ? undefined : symbol.systemIndex);
  for (const mark of layout.marks) add(`mark ${mark.value}`, { x1: mark.x, x2: mark.x2 ?? mark.x, y1: mark.y, y2: mark.y2 ?? mark.y }, mark.pageIndex, undefined);
  for (const lyric of layout.lyrics) add(`lyric ${lyric.text}`, { x1: lyric.x, x2: lyric.x, y1: lyric.y, y2: lyric.y }, lyric.pageIndex, undefined);
  for (const hairpin of layout.hairpins) add(`hairpin ${hairpin.sourceId}`, { x1: hairpin.x1, x2: hairpin.x2, y1: hairpin.y - Math.max(hairpin.startSpread, hairpin.endSpread), y2: hairpin.y + Math.max(hairpin.startSpread, hairpin.endSpread) }, hairpin.pageIndex, hairpin.systemIndex);
  for (const beam of layout.beams) add(`beam ${beam.eventIds.join(",")}`, { x1: Math.min(beam.x1, beam.x2), x2: Math.max(beam.x1, beam.x2), y1: Math.min(beam.y1, beam.y2) - beam.thickness / 2, y2: Math.max(beam.y1, beam.y2) + beam.thickness / 2 }, beam.pageIndex ?? eventById.get(beam.eventIds[0])?.pageIndex, undefined);
  for (const tuplet of layout.tuplets) add(`tuplet ${tuplet.eventIds.join(",")}`, { x1: tuplet.x1, x2: tuplet.x2, y1: tuplet.y, y2: tuplet.y }, tuplet.pageIndex ?? eventById.get(tuplet.eventIds[0])?.pageIndex, undefined);
  for (const chord of layout.chordSymbols) add(`chord ${chord.value}`, { x1: chord.x, x2: chord.x, y1: chord.y, y2: chord.y }, chord.pageIndex, chord.systemIndex);
  for (const figure of layout.figuredBass) add(`figured ${figure.value}`, { x1: figure.x, x2: figure.x, y1: figure.y, y2: figure.y }, figure.pageIndex, figure.systemIndex);
  for (const ending of layout.endings) add(`ending ${ending.number}`, { x1: ending.x1, x2: ending.x2, y1: ending.y, y2: ending.y }, ending.pageIndex, ending.systemIndex);
  for (const navigation of layout.navigations) add(`navigation ${navigation.kind}`, { x1: navigation.x, x2: navigation.x, y1: navigation.y, y2: navigation.y }, navigation.pageIndex, navigation.systemIndex);
  for (const group of layout.partGroups) add(`part group ${group.id}`, { x1: group.x, x2: group.x, y1: group.top, y2: group.bottom }, group.pageIndex, group.systemIndex);
  return out;
}

test("every corpus and fixture page keeps its geometry inside the page and system", () => {
  for (const file of files) {
    const name = file.split("/").slice(-2).join("/");
    const read = readMusicFile(new Uint8Array(readFileSync(file)), { filename: file.split("/").pop() });
    // MIDI is event data, not a Score; the Plan deliberately has no MIDI-to-notation renderer.
    if (read.score === undefined) continue;
    const layout = layoutScore(read.score);
    const nominalWidth = layout.pages[0].width;
    const nominalHeight = layout.pages[0].height;
    for (const page of layout.pages) {
      finite(page.width, `${name} page ${page.index} width`);
      finite(page.height, `${name} page ${page.index} height`);
      assert.ok(page.width >= nominalWidth * 0.5 && page.width <= nominalWidth * 3, `${name} page ${page.index} width ${page.width} leaves [0.5, 3] x ${nominalWidth}`);
      assert.ok(page.height >= nominalHeight * 0.5 && page.height <= nominalHeight * 3, `${name} page ${page.index} height ${page.height} leaves [0.5, 3] x ${nominalHeight}`);
    }
    for (const span of layout.spans) {
      const limit = span.kind === "slur" ? MAX_SLUR_HEIGHT : span.kind === "tie" ? MAX_TIE_HEIGHT : undefined;
      if (limit !== undefined) assert.ok(Math.abs(span.height) <= limit, `${name} ${span.kind} ${span.fromSourceId} height ${span.height} exceeds ${limit}`);
    }
    for (const hairpin of layout.hairpins) {
      assert.ok(hairpin.startSpread <= MAX_HAIRPIN_SPREAD && hairpin.endSpread <= MAX_HAIRPIN_SPREAD, `${name} hairpin ${hairpin.sourceId} spread exceeds ${MAX_HAIRPIN_SPREAD}`);
    }
    for (const { label, box, pageIndex, systemIndex } of elementBoxes(layout)) {
      for (const [key, value] of Object.entries(box)) finite(value, `${name} ${label} ${key}`);
      if (pageIndex === undefined) continue;
      const page = layout.pages[pageIndex];
      assert.ok(page !== undefined, `${name} ${label} has no page ${pageIndex}`);
      assert.ok(box.x1 >= -PAGE_TOLERANCE && box.x2 <= page.width + PAGE_TOLERANCE, `${name} ${label} x ${box.x1}..${box.x2} leaves page width ${page.width}`);
      assert.ok(box.y1 >= -PAGE_TOLERANCE && box.y2 <= page.height + PAGE_TOLERANCE, `${name} ${label} y ${box.y1}..${box.y2} leaves page height ${page.height}`);
      if (systemIndex === undefined) continue;
      const system = layout.systems[systemIndex];
      assert.ok(system !== undefined, `${name} ${label} has no system ${systemIndex}`);
      const outside = box.x2 < system.x - SYSTEM_MARGIN || box.x1 > system.x + system.width + SYSTEM_MARGIN || box.y2 < system.y - SYSTEM_MARGIN || box.y1 > system.y + system.height + SYSTEM_MARGIN;
      assert.ok(!outside, `${name} ${label} lies outside system ${systemIndex} by more than ${SYSTEM_MARGIN}`);
    }
    const svg = renderLayoutSvg(layout, { glyphs, ink: "#000" });
    const viewBox = /viewBox="0 0 ([^ ]+) ([^"]+)"/.exec(svg);
    assert.ok(viewBox !== null, `${name} has no viewBox`);
    const expectedWidth = Math.max(...layout.pages.map((page) => page.width));
    const expectedHeight = layout.pages.reduce((sum, page) => sum + page.height, 0);
    assert.ok(Math.abs(Number(viewBox[1]) - expectedWidth) < 1e-6, `${name} viewBox width ${viewBox[1]} != ${expectedWidth}`);
    assert.ok(Math.abs(Number(viewBox[2]) - expectedHeight) < 1e-6, `${name} viewBox height ${viewBox[2]} != ${expectedHeight}`);
  }
});
