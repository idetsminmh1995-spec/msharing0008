import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import {
  buildNotationGeometry,
  buildPlaybackTimeline,
  checkDisplaySoundConsistency,
  fraction,
  layoutScore,
  makeAttributes,
  makeClef,
  makeInstrument,
  makeKey,
  makeMeasure,
  makeNote,
  makePart,
  makePitch,
  makeScore,
  makeStaff,
  makeTempo,
  makeTime,
  makeVoice,
  makeWrittenDuration,
  renderSvg,
  serializeScore,
} from "../dist/index.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const quarter = makeWrittenDuration(4);

function buildScore(parts, measures) {
  const instruments = [];
  const scoreParts = [];
  for (let partIndex = 0; partIndex < parts; partIndex += 1) {
    const partId = `P${partIndex + 1}`;
    const instrumentId = `${partId}-I1`;
    instruments.push(makeInstrument({ id: instrumentId, name: `Part ${partIndex + 1}` }));
    const measureList = [];
    for (let measureIndex = 0; measureIndex < measures; measureIndex += 1) {
      const measureId = `${partId}-M${measureIndex + 1}`;
      const events = [0, 1, 2, 3].map((beat) => makeNote({
        id: `${measureId}-E${beat + 1}`,
        position: fraction(beat, 4),
        writtenDuration: quarter,
        pitch: makePitch(["C", "D", "E", "F"][beat], 0, 4 + (partIndex % 2)),
      }));
      measureList.push(makeMeasure({
        id: measureId,
        number: String(measureIndex + 1),
        ...(measureIndex === 0 ? { attributes: makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(120, 4) }) } : {}),
        voices: [makeVoice({ id: `${measureId}-V1`, number: 1, events })],
      }));
    }
    scoreParts.push(makePart({ id: partId, name: `Part ${partIndex + 1}`, instrumentId, staves: [makeStaff({ id: `${partId}-S1`, number: 1, measures: measureList })] }));
  }
  return makeScore({ id: "benchmark-score", title: "Benchmark", instruments, parts: scoreParts });
}

const sizes = [
  { name: "small", parts: 1, measures: 8 },
  { name: "medium", parts: 4, measures: 100 },
  { name: "large", parts: 8, measures: 200 },
];

const budgets = {
  small: { serialize: 20, timeline: 30, geometry: 50, layout: 30, svg: 150, consistency: 100 },
  medium: { serialize: 100, timeline: 300, geometry: 500, layout: 200, svg: 2000, consistency: 1000 },
  large: { serialize: 500, timeline: 1500, geometry: 2500, layout: 1000, svg: 10000, consistency: 5000 },
};

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function measure(operation, score) {
  operation(score);
  const samples = [];
  for (let index = 0; index < 3; index += 1) {
    const start = performance.now();
    operation(score);
    samples.push(performance.now() - start);
  }
  return median(samples);
}

const results = [];
let failed = false;
for (const size of sizes) {
  const score = buildScore(size.parts, size.measures);
  const operations = {
    serialize: (value) => serializeScore(value),
    timeline: (value) => buildPlaybackTimeline(value),
    geometry: (value) => buildNotationGeometry(value),
    layout: (value) => layoutScore(value),
    svg: (value) => renderSvg(value, { pageWidth: 80, pageHeight: 110 }),
    consistency: (value) => checkDisplaySoundConsistency(value),
  };
  const row = { name: size.name, events: size.parts * size.measures * 4, values: {} };
  for (const [name, operation] of Object.entries(operations)) {
    const elapsed = measure(operation, score);
    row.values[name] = elapsed;
    if (elapsed > budgets[size.name][name]) failed = true;
  }
  results.push(row);
}

const lines = [
  "# Notation Engine performance",
  "",
  `Measured: ${new Date().toISOString()}`,
  `Node: ${process.version}`,
  "",
  "Budgets are milliseconds for one operation after one warm-up, using the median of three runs.",
  "A run over budget fails the benchmark command; no compliance is claimed without this measurement.",
  "",
  "| Size | Events | Serialize | Timeline | Geometry | Layout | SVG | Consistency |",
  "|---|---:|---:|---:|---:|---:|---:|---:|",
];
for (const row of results) {
  const cells = ["serialize", "timeline", "geometry", "layout", "svg", "consistency"].map((name) => `${row.values[name].toFixed(1)} ms`);
  lines.push(`| ${row.name} | ${row.events} | ${cells.join(" | ")} |`);
}
lines.push("", "## Budgets", "", "| Size | Serialize | Timeline | Geometry | Layout | SVG | Consistency |", "|---|---:|---:|---:|---:|---:|---:|");
for (const size of sizes) {
  const cells = ["serialize", "timeline", "geometry", "layout", "svg", "consistency"].map((name) => `${budgets[size.name][name]} ms`);
  lines.push(`| ${size.name} | ${cells.join(" | ")} |`);
}
lines.push("", `Result: ${failed ? "OVER BUDGET" : "within budget"}.`, "");
writeFileSync(join(root, "..", "Notation Doc", "PERFORMANCE.md"), lines.join("\n"));
process.stdout.write(lines.join("\n"));
if (failed) process.exit(1);
