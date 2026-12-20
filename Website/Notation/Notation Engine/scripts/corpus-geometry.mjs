import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { layoutScore, readMusicFile } from "../dist/index.js";
import { corpusFiles } from "../test/corpus-metrics.mjs";

const root = fileURLToPath(new URL("../test/corpus", import.meta.url));
const round = (value) => Math.round(value * 1000) / 1000;

function bboxOf(layout) {
  const points = [];
  for (const page of layout.pages) {
    points.push([page.x ?? 0, page.y ?? 0], [(page.x ?? 0) + page.width, (page.y ?? 0) + page.height]);
  }
  for (const system of layout.systems) points.push([system.x, system.y], [system.x + system.width, system.y + system.height]);
  for (const staff of layout.staves) points.push([staff.x, staff.y], [staff.x + staff.width, staff.y + staff.height]);
  for (const measure of layout.measures) points.push([measure.x, measure.y], [measure.x + measure.width, measure.y + measure.height]);
  for (const event of layout.events) {
    points.push([event.x, event.y]);
    for (const head of event.noteheads) {
      const scale = head.scale ?? 1;
      points.push([head.x + head.bBox.bBoxSW[0] * scale, head.y - head.bBox.bBoxNE[1] * scale], [head.x + head.bBox.bBoxNE[0] * scale, head.y - head.bBox.bBoxSW[1] * scale]);
    }
    for (const fret of event.fretTexts ?? []) points.push([fret.x, fret.y - 0.8], [fret.x + 0.6, fret.y + 0.8]);
    for (const flag of event.flags ?? []) points.push([flag.x, flag.y]);
    if (event.stem !== undefined) points.push([event.stem.x, Math.min(event.stem.y1, event.stem.y2)], [event.stem.x, Math.max(event.stem.y1, event.stem.y2)]);
  }
  for (const mark of layout.marks) points.push([mark.x, mark.y]);
  for (const symbol of layout.symbols) points.push([symbol.x, symbol.y]);
  for (const chord of layout.chordSymbols) points.push([chord.nameX ?? chord.x, chord.nameY ?? chord.y]);
  const xs = points.map((point) => point[0]);
  const ys = points.map((point) => point[1]);
  return { left: round(Math.min(...xs)), top: round(Math.min(...ys)), right: round(Math.max(...xs)), bottom: round(Math.max(...ys)) };
}

const files = {};
for (const entry of corpusFiles(root)) {
  const result = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
  if (result.score === undefined) continue;
  const layout = layoutScore(result.score);
  files[entry.key] = {
    format: result.format,
    pages: layout.pages.length,
    systems: layout.systems.length,
    staves: layout.staves.length,
    measures: layout.measures.length,
    events: layout.events.length,
    bbox: bboxOf(layout),
    pageBoxes: layout.pages.map((page) => ({ width: round(page.width), height: round(page.height) })),
    systemBoxes: layout.systems.map((system) => ({ x: round(system.x), y: round(system.y), width: round(system.width), height: round(system.height) })),
    staffBoxes: layout.staves.map((staff) => ({ x: round(staff.x), y: round(staff.y), width: round(staff.width), height: round(staff.height) })),
    measureBoxes: layout.measures.map((measure) => ({ x: round(measure.x), y: round(measure.y), width: round(measure.width), height: round(measure.height) })),
  };
}

writeFileSync(new URL("../test/corpus/geometry-baseline.json", import.meta.url), `${JSON.stringify({ version: 1, files }, null, 2)}\n`);
console.log(`wrote ${Object.keys(files).length} corpus geometry baselines`);
