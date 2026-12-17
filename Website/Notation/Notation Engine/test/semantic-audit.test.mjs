import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createGlyphLibrary, layoutScore, readMusicFile, renderScore } from "../dist/index.js";
import { corpusFiles } from "./corpus-metrics.mjs";

const corpusRoot = fileURLToPath(new URL("./corpus", import.meta.url));
const glyphs = createGlyphLibrary(readFileSync(fileURLToPath(new URL("../third_party/bravura/Bravura.otf", import.meta.url))));
const entries = corpusFiles(corpusRoot);

function pitchName(pitch) {
  return `${pitch.step}${pitch.alter >= 0 ? "#".repeat(pitch.alter) : "b".repeat(-pitch.alter)}${pitch.octave}`;
}

function collectIds(value, ids = new Set()) {
  if (Array.isArray(value)) {
    for (const item of value) collectIds(item, ids);
  } else if (value !== null && typeof value === "object") {
    if (typeof value.id === "string") ids.add(value.id);
    for (const item of Object.values(value)) collectIds(item, ids);
  }
  return ids;
}

function modelEvents(score) {
  const events = new Map();
  for (const part of score.parts) {
    for (const staff of part.staves) {
      for (const measure of staff.measures) {
        for (const voice of measure.voices) {
          for (const event of voice.events) events.set(event.id, event);
        }
      }
    }
  }
  return events;
}

function assertFinite(value, where) {
  if (typeof value === "number") assert.ok(Number.isFinite(value), `${where} is ${value}`);
  else if (Array.isArray(value)) value.forEach((item, index) => assertFinite(item, `${where}[${index}]`));
  else if (value !== null && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) assertFinite(item, `${where}.${key}`);
  }
}

test("semantic audit: every model event survives layout and reaches the render source map", () => {
  const syntheticEvent = /^measure-rest-/;
  for (const entry of entries) {
    const read = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
    assert.ok(read.score !== undefined, `${entry.key} has no readable score`);
    const score = read.score;
    const layout = layoutScore(score);
    const rendered = renderScore(score, { glyphs });
    const events = modelEvents(score);
    const layoutById = new Map(layout.events.map((event) => [event.eventId, event]));
    for (const event of events.values()) {
      assert.ok(layoutById.has(event.id), `${entry.key} lost event ${event.id}`);
    }
    for (const event of layout.events) {
      assert.ok(events.has(event.eventId) || syntheticEvent.test(event.eventId), `${entry.key} layout invented event ${event.eventId}`);
      assert.ok(Number.isInteger(event.pageIndex) && event.pageIndex >= 0 && event.pageIndex < layout.pages.length, `${entry.key} ${event.eventId} has a bad page`);
      assert.ok(Number.isInteger(event.systemIndex) && event.systemIndex >= 0 && event.systemIndex < layout.systems.length, `${entry.key} ${event.eventId} has a bad system`);
      assertFinite(event, `${entry.key} ${event.eventId}`);
    }
    const renderedIds = new Set(rendered.sourceMap.map((item) => item.sourceId));
    for (const event of layout.events) assert.ok(renderedIds.has(event.eventId), `${entry.key} render map lost ${event.eventId}`);
    for (const item of rendered.sourceMap) assert.ok(layoutById.has(item.sourceId), `${entry.key} render map has unknown ${item.sourceId}`);
    const scoreMeasures = score.parts.reduce((total, part) => total + part.staves.reduce((count, staff) => count + staff.measures.length, 0), 0);
    assert.equal(layout.measures.length, scoreMeasures, `${entry.key} layout measure count`);
    for (const page of layout.pages) assert.ok(page.systemIndexes.length > 0, `${entry.key} page ${page.index} has no system`);
  }
});

test("semantic audit: notehead pitches are the model's written pitches", () => {
  for (const entry of entries) {
    const read = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
    const score = read.score;
    if (score === undefined) continue;
    const events = modelEvents(score);
    const layout = layoutScore(score);
    for (const layoutEvent of layout.events) {
      const event = events.get(layoutEvent.eventId);
      if (event === undefined || event.kind === "rest") continue;
      const expected = event.kind === "note" ? [pitchName(event.pitch)] : event.tones.map((tone) => pitchName(tone.pitch));
      assert.deepEqual(layoutEvent.noteheads.map((head) => head.pitch), expected, `${entry.key} ${event.id} notehead pitch`);
    }
  }
});

test("semantic audit: every mark, span, beam and tuplet names a real source object", () => {
  const syntheticNavigation = /^navigation-\d+-\d+$/;
  for (const entry of entries) {
    const read = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
    const score = read.score;
    if (score === undefined) continue;
    const ids = collectIds(score);
    const layout = layoutScore(score);
    for (const mark of layout.marks) {
      if (mark.sourceId !== undefined) assert.ok(ids.has(mark.sourceId), `${entry.key} mark ${mark.kind} points at ${mark.sourceId}`);
    }
    for (const span of layout.spans) {
      assert.ok(ids.has(span.fromSourceId), `${entry.key} ${span.kind} start ${span.fromSourceId}`);
      assert.ok(ids.has(span.toSourceId), `${entry.key} ${span.kind} stop ${span.toSourceId}`);
    }
    for (const beam of layout.beams) for (const id of beam.eventIds) assert.ok(ids.has(id), `${entry.key} beam ${id}`);
    for (const tuplet of layout.tuplets) for (const id of tuplet.eventIds) assert.ok(ids.has(id), `${entry.key} tuplet ${id}`);
    for (const chord of layout.chordSymbols) assert.ok(ids.has(chord.sourceId), `${entry.key} chord symbol ${chord.sourceId}`);
    for (const figured of layout.figuredBass) assert.ok(ids.has(figured.sourceId), `${entry.key} figured bass ${figured.sourceId}`);
    for (const hairpin of layout.hairpins) assert.ok(ids.has(hairpin.sourceId), `${entry.key} hairpin ${hairpin.sourceId}`);
    for (const navigation of layout.navigations) {
      assert.ok(ids.has(navigation.sourceId) || syntheticNavigation.test(navigation.sourceId), `${entry.key} navigation ${navigation.sourceId}`);
    }
  }
});

test("semantic audit: every glyph the layout names has Bravura ink", () => {
  const seen = new Set();
  for (const entry of entries) {
    const read = readMusicFile(new Uint8Array(readFileSync(entry.path)), { filename: entry.name });
    const score = read.score;
    if (score === undefined) continue;
    const layout = layoutScore(score);
    const add = (name) => {
      if (typeof name !== "string" || name.length === 0) return;
      seen.add(name);
      assert.ok(glyphs.hasGlyphOutline(name), `${entry.key} names glyph ${name}, which has no Bravura outline`);
    };
    for (const symbol of layout.symbols) add(symbol.glyphName);
    for (const event of layout.events) {
      for (const head of event.noteheads) add(head.glyphName);
      add(event.restGlyph);
      for (const flag of event.flags) add(flag.glyphName);
      for (const dot of event.dots) add(dot.glyphName);
      if (event.accidental !== undefined) add(event.accidental.glyphName);
      for (const accidental of event.accidentals ?? []) add(accidental.glyphName);
    }
    for (const mark of layout.marks) add(mark.glyphName);
    for (const navigation of layout.navigations) add(navigation.glyphName);
    for (const tuplet of layout.tuplets) for (const name of tuplet.glyphNames ?? []) add(name);
  }
  assert.ok(seen.size >= 50, `glyph audit only reached ${seen.size} names`);
});
