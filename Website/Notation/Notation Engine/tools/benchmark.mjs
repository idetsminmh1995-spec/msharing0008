import { spawnSync } from "node:child_process";
import process from "node:process";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { engraveScore, layoutScore, parseMusicXml, renderScoreSvg } from "../dist/index.js";

const sizes = [100, 1_000, 5_000];
if (process.argv.includes("--size")) {
  const sizeIndex = process.argv.indexOf("--size");
  const count = Number(process.argv[sizeIndex + 1]);
  runOne(count);
} else {
  const results = [];
  for (const count of sizes) {
    const child = spawnSync(process.execPath, ["--expose-gc", fileURLToPath(import.meta.url), "--size", String(count)], {
      cwd: fileURLToPath(new URL("..", import.meta.url)),
      encoding: "utf8",
      maxBuffer: 5 * 1024 * 1024,
    });
    if (child.status !== 0) throw new Error(child.stderr || `benchmark subprocess failed for ${count} notes`);
    results.push(JSON.parse(child.stdout));
  }
  console.log(JSON.stringify({
    benchmark: "notation-engine-v1",
    runtime: process.version,
    platform: `${process.platform}-${process.arch}`,
    methodology: "synthetic score-partwise MusicXML; three complete parse→engrave→layout→SVG passes; median wall time; one isolated child process per event scale; RSS from Node high-water mark",
    results,
  }, null, 2));
}

function runOne(count) {
  if (!Number.isInteger(count) || count < 1 || count > 5_000) throw new RangeError("event count must be in 1..5000");
  const xml = makeMusicXml(count);
  const samples = [];
  let outputBytes = 0;
  let eventCount = 0;
  let incrementalRelayoutMs = 0;
  for (let run = 0; run < 3; run += 1) {
    globalThis.gc?.();
    const start = performance.now();
    const parsed = parseMusicXml(xml);
    if (parsed.document === null) throw new Error(`parser rejected ${count}-event fixture: ${parsed.diagnostics.map(({ code }) => code).join(",")}`);
    const geometry = engraveScore(parsed.document).geometry;
    const layout = layoutScore(geometry, { mode: "page", systemWidth: 720, pageWidth: 800, pageHeight: 1_000 });
    const rendered = renderScoreSvg(geometry, { title: `Benchmark ${count}`, document: parsed.document });
    samples.push(performance.now() - start);
    outputBytes = Buffer.byteLength(rendered.svg);
    eventCount = parsed.document.parts[0].staves[0].measures.reduce((sum, measure) => sum + measure.voices[0].events.length, 0);
    if (layout.layout.systems.length < 1) throw new Error("benchmark layout produced no systems");

    const updated = {
      ...parsed.document,
      parts: parsed.document.parts.map((part) => ({
        ...part,
        staves: part.staves.map((staff) => ({
          ...staff,
          measures: staff.measures.map((measure) => ({
            ...measure,
            voices: measure.voices.map((voice) => ({
              ...voice,
              events: voice.events.map((event, index) => index === 0 && event.kind === "note" ? { ...event, pitch: { ...event.pitch, alter: event.pitch.alter === 1 ? 0 : event.pitch.alter + 1 } } : event),
            })),
          })),
        })),
      })),
    };
    const relayoutStart = performance.now();
    const changedGeometry = engraveScore(updated).geometry;
    layoutScore(changedGeometry, { mode: "page", systemWidth: 720, pageWidth: 800, pageHeight: 1_000 });
    incrementalRelayoutMs = performance.now() - relayoutStart;
  }
  const sorted = [...samples].sort((a, b) => a - b);
  globalThis.gc?.();
  console.log(JSON.stringify({
    events: eventCount,
    inputKiB: Number((Buffer.byteLength(xml) / 1024).toFixed(1)),
    svgKiB: Number((outputBytes / 1024).toFixed(1)),
    pipelineMedianMs: Number(sorted[1].toFixed(2)),
    fullRelayoutAfterOneEventChangeMs: Number(incrementalRelayoutMs.toFixed(2)),
    rssHighWaterMiB: Number((process.resourceUsage().maxRSS / 1024).toFixed(1)),
    retainedHeapAfterGcMiB: Number((process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1)),
  }));
}

function makeMusicXml(count) {
  const measures = [];
  for (let start = 0, measureIndex = 0; start < count; start += 20, measureIndex += 1) {
    const notes = Array.from({ length: Math.min(20, count - start) }, (_, noteIndex) => {
      const index = start + noteIndex;
      const step = ["C", "D", "E", "F", "G", "A", "B"][index % 7];
      const octave = 3 + (Math.floor(index / 7) % 4);
      return `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch><duration>1</duration><type>16th</type></note>`;
    }).join("");
    const attributes = measureIndex === 0 ? `<attributes><divisions>16</divisions><time><beats>4</beats><beat-type>4</beat-type></time></attributes>` : "";
    measures.push(`<measure number="${measureIndex + 1}">${attributes}${notes}</measure>`);
  }
  return `<score-partwise><part-list><score-part id="P1"><part-name>Benchmark</part-name></score-part></part-list><part id="P1">${measures.join("")}</part></score-partwise>`;
}
