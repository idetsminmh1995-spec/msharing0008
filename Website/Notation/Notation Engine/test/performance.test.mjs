import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { performance } from "node:perf_hooks";
import test from "node:test";
import {
  buildPlaybackTimeline, createGlyphLibrary, fraction, layoutScore, makeAttributes, makeClef, makeKey, makeMeasure,
  makeNote, makePart, makePitch, makeScore, makeStaff, makeTempo, makeTime, makeVoice, makeWrittenDuration, readMusicFile,
  renderScore,
} from "../dist/index.js";

const BUDGETS = {
  layout200MeasuresMs: 1500,
  render100MeasuresMs: 2500,
  playback200MeasuresMs: 1000,
  readMusicXmlMs: 500,
};
const font = readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url)));
const glyphs = createGlyphLibrary(font);
const quarter = makeWrittenDuration(4);
const attributes = makeAttributes({ clef: makeClef("G", 2), key: makeKey(0), time: makeTime(4, 4), tempo: makeTempo(120, 4) });

function scoreWithMeasures(count) {
  const measures = Array.from({ length: count }, (_, measureIndex) => makeMeasure({
    id: `m${measureIndex}`, number: String(measureIndex + 1), attributes,
    voices: [makeVoice({ id: `v${measureIndex}`, number: 1, events: Array.from({ length: 4 }, (_, noteIndex) => makeNote({
      id: `n${measureIndex}-${noteIndex}`, position: fraction(noteIndex, 4), writtenDuration: quarter, pitch: makePitch("C", 0, 4),
    })) })],
  }));
  return makeScore({ id: "performance", title: "Performance", parts: [makePart({ id: "p1", name: "Piano", staves: [makeStaff({ id: "s1", number: 1, measures })] })] });
}

function elapsed(operation) {
  const start = performance.now();
  const result = operation();
  return { result, ms: performance.now() - start };
}

test("published performance budgets hold", () => {
  const layoutScoreValue = scoreWithMeasures(200);
  const layout = elapsed(() => layoutScore(layoutScoreValue));
  assert.ok(layout.result.measures.length === 200);
  assert.ok(layout.ms < BUDGETS.layout200MeasuresMs, `layout ${layout.ms.toFixed(1)} ms exceeds ${BUDGETS.layout200MeasuresMs} ms`);

  const renderScoreValue = scoreWithMeasures(100);
  renderScore(renderScoreValue, { glyphs });
  const render = elapsed(() => renderScore(renderScoreValue, { glyphs }));
  assert.ok(render.result.svg.length > 1000);
  assert.ok(render.ms < BUDGETS.render100MeasuresMs, `render ${render.ms.toFixed(1)} ms exceeds ${BUDGETS.render100MeasuresMs} ms`);

  const playback = elapsed(() => buildPlaybackTimeline(layoutScoreValue));
  assert.ok(playback.result.notes.length > 0);
  assert.ok(playback.ms < BUDGETS.playback200MeasuresMs, `playback ${playback.ms.toFixed(1)} ms exceeds ${BUDGETS.playback200MeasuresMs} ms`);

  const source = readFileSync(fileURLToPath(new URL("./fixtures/simple.musicxml", import.meta.url)));
  const read = elapsed(() => readMusicFile(source, { filename: "simple.musicxml" }));
  assert.ok(read.result.document !== null);
  assert.ok(read.ms < BUDGETS.readMusicXmlMs, `read ${read.ms.toFixed(1)} ms exceeds ${BUDGETS.readMusicXmlMs} ms`);

  console.log(`performance budgets: layout ${layout.ms.toFixed(1)}/${BUDGETS.layout200MeasuresMs} ms, render ${render.ms.toFixed(1)}/${BUDGETS.render100MeasuresMs} ms, playback ${playback.ms.toFixed(1)}/${BUDGETS.playback200MeasuresMs} ms, read ${read.ms.toFixed(1)}/${BUDGETS.readMusicXmlMs} ms`);
});
