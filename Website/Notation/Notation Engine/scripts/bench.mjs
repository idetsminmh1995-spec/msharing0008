#!/usr/bin/env node
/**
 * PLAN.md Part T: the benchmark, and the record of where it ran.
 *
 * A performance number without its environment is not a measurement, it is
 * an anecdote -- the same engine is four times slower under jsdom than in
 * Chromium (see test/perf/budget.test.js), so "parse took 40ms" means
 * nothing until you know which. This script therefore prints the runtime,
 * the CPU, the commit and the tier sizes beside the timings, and writes the
 * same facts to a JSON report a CI job can keep as an artifact.
 *
 * What it measures, per tier, separately:
 *
 *   parse      MusicXML text -> ParseResult
 *   render     ParseResult -> SVG string (layout and drawing, fused)
 *   stream     PlaybackData -> flat event stream (tempo map + unfolding)
 *   export     ParseResult -> MusicXML text
 *
 * Best of N, with a warm-up run that is never timed: a budget asks "can it
 * do this", and the fastest run is the least noise-polluted answer on a
 * shared machine. The mean would be a fact about the box, not the engine.
 *
 * Run: npm run bench [-- --json path/to/report.json]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { JSDOM } from 'jsdom';
import { loadEngine } from '../test/helpers/load-engine.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// The same loader the tests use: the built bundle, in a vm sandbox. A
// benchmark that loaded the source some other way would be measuring a
// different artifact from the one that ships.
const NE = loadEngine();
const domParser = new JSDOM().window.DOMParser;

const { generateScore } = await import('../test/helpers/score-generator.js');

function best(fn, runs = 5) {
  fn();
  let min = Infinity;
  for (let index = 0; index < runs; index += 1) {
    const started = performance.now();
    fn();
    min = Math.min(min, performance.now() - started);
  }
  return min;
}

const TIERS = ['small', 'medium', 'large'];
const rows = [];

for (const tier of TIERS) {
  const xml = generateScore(tier);
  const parsed = NE.parseMusicXml(xml, { domParser });
  const notes = parsed.score.parts.reduce(
    (total, part) =>
      total +
      part.measures.reduce(
        (n, measure) => n + measure.voices.reduce((v, voice) => v + voice.events.length, 0),
        0,
      ),
    0,
  );
  const rendered = NE.renderFromMusicXml(xml, { domParser });

  rows.push({
    tier,
    measures: parsed.score.parts.reduce((most, part) => Math.max(most, part.measures.length), 0),
    parts: parsed.score.parts.length,
    notes,
    parseMs: best(() => NE.parseMusicXml(xml, { domParser })),
    renderMs: best(() => NE.renderFromMusicXml(xml, { domParser })),
    streamMs: best(() => Array.from(NE.getEventStream(rendered.playback))),
    exportMs: best(() => NE.writeMusicXml(parsed)),
    svgBytes: rendered.svg.length,
    exportBytes: NE.writeMusicXml(parsed).length,
    events: Array.from(NE.getEventStream(rendered.playback)).length,
  });
}

let commit = 'unknown';
try {
  commit = execSync('git rev-parse --short HEAD', { cwd: ROOT, encoding: 'utf8' }).trim();
} catch {
  // not a git checkout; the report says so rather than guessing
}

const report = {
  generatedAt: new Date().toISOString(),
  commit,
  environment: {
    node: process.version,
    platform: `${process.platform} ${process.arch}`,
    cpu: os.cpus()[0]?.model ?? 'unknown',
    cores: os.cpus().length,
    totalMemoryMb: Math.round(os.totalmem() / 1024 / 1024),
    dom: 'jsdom (the slow path; a browser is roughly 4x faster on the same machine)',
    method: 'best of 5, warm-up run not timed',
  },
  tiers: rows,
};

const pad = (value, width) => String(value).padStart(width);
console.log(
  `\n${report.environment.node} on ${report.environment.platform}, ${report.environment.cores} cores, ` +
    `${report.environment.cpu}\ncommit ${commit}, ${report.environment.method}\n`,
);
console.log('tier    measures parts  notes   parse   render   stream   export   svg KB  events');
for (const row of rows) {
  console.log(
    `${row.tier.padEnd(7)}${pad(row.measures, 8)}${pad(row.parts, 6)}${pad(row.notes, 7)}` +
      `${pad(row.parseMs.toFixed(1), 8)}${pad(row.renderMs.toFixed(1), 9)}` +
      `${pad(row.streamMs.toFixed(1), 9)}${pad(row.exportMs.toFixed(1), 9)}` +
      `${pad((row.svgBytes / 1024).toFixed(0), 9)}${pad(row.events, 8)}`,
  );
}
console.log('');

const jsonIndex = process.argv.indexOf('--json');
if (jsonIndex !== -1 && process.argv[jsonIndex + 1] !== undefined) {
  const out = path.resolve(process.argv[jsonIndex + 1]);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, `${JSON.stringify(report, null, 2)}\n`);
  console.log(`report written to ${out}\n`);
}
