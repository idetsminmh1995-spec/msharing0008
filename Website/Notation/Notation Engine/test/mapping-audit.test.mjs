import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  DRUM_DISPLAY,
  DRUM_DISPLAY_XG,
  DRUM_INSTRUMENTS,
  drumDisplayFor,
  drumInstrumentFor,
  drumKeyForPitch,
} from "../dist/index.js";

const cataloguePath = fileURLToPath(new URL("../../Notation Doc/MAPPING.md", import.meta.url));
const STEPS = new Set(["A", "B", "C", "D", "E", "F", "G"]);
const NOTEHEADS = new Set(["normal", "x", "x-open"]);
const expectedKeys = [
  ...Array.from({ length: 8 }, (_, index) => 27 + index),
  ...Array.from({ length: 47 }, (_, index) => 35 + index),
  ...Array.from({ length: 6 }, (_, index) => 82 + index),
];

test("mapping audit: every GM percussion key names one complete instrument mapping", () => {
  assert.deepEqual(Object.keys(DRUM_INSTRUMENTS).map(Number).sort((left, right) => left - right), expectedKeys);
  const names = new Set();
  for (const key of expectedKeys) {
    const mapping = DRUM_INSTRUMENTS[key];
    assert.ok(mapping !== undefined, `GM key ${key} has no mapping`);
    assert.equal(mapping.key, key, `GM key ${key} reports another key`);
    assert.ok(mapping.name.trim().length > 0, `GM key ${key} has no instrument name`);
    assert.ok(!names.has(mapping.name), `instrument name ${mapping.name} is duplicated`);
    names.add(mapping.name);
    assert.ok(STEPS.has(mapping.step), `GM key ${key} has step ${mapping.step}`);
    assert.ok(Number.isInteger(mapping.octave) && mapping.octave >= 4 && mapping.octave <= 7, `GM key ${key} has octave ${mapping.octave}`);
    assert.ok(NOTEHEADS.has(mapping.notehead), `GM key ${key} has notehead ${mapping.notehead}`);
    assert.ok(mapping.stem === "up" || mapping.stem === "down", `GM key ${key} has stem ${mapping.stem}`);
  }
});

test("mapping audit: the table and every instrument entry are frozen", () => {
  assert.ok(Object.isFrozen(DRUM_INSTRUMENTS));
  assert.ok(Object.isFrozen(DRUM_DISPLAY));
  assert.ok(Object.isFrozen(DRUM_DISPLAY_XG));
  for (const key of expectedKeys) {
    const mapping = DRUM_INSTRUMENTS[key];
    assert.ok(Object.isFrozen(mapping), `GM key ${key} is mutable`);
    assert.throws(() => { mapping.stem = "up"; }, TypeError, `GM key ${key} accepted a stem change`);
    assert.throws(() => { DRUM_INSTRUMENTS[key] = mapping; }, TypeError, `GM key ${key} accepted a table replacement`);
    const value = drumDisplayFor(key);
    assert.ok(value !== undefined && Object.isFrozen(value), `GM key ${key} display is mutable`);
    assert.throws(() => { value.notehead = "normal"; }, TypeError, `GM key ${key} display accepted a notehead change`);
  }
  assert.throws(() => { DRUM_INSTRUMENTS[36].name = "Other"; }, TypeError);
});

test("mapping audit: the display is derived from the instrument entry, not edited separately", () => {
  for (const key of expectedKeys) {
    const mapping = DRUM_INSTRUMENTS[key];
    const display = DRUM_DISPLAY[key];
    assert.ok(display !== undefined, `GM key ${key} has no display`);
    assert.equal(display.step, mapping.step);
    assert.equal(display.octave, mapping.octave);
    assert.equal(display.stem, mapping.stem);
    assert.equal(display.notehead, mapping.notehead === "normal" ? undefined : mapping.notehead);
    assert.equal(drumInstrumentFor(key), mapping);
  }
  assert.equal(drumInstrumentFor(36)?.name, "Bass Drum 1");
  assert.equal(drumInstrumentFor(38)?.name, "Acoustic Snare");
  assert.equal(drumInstrumentFor(46)?.name, "Open Hi-Hat");
});

test("mapping audit: every written drum position resolves to a matching instrument entry", () => {
  for (const key of expectedKeys) {
    const mapping = DRUM_INSTRUMENTS[key];
    const resolved = drumKeyForPitch({ step: mapping.step, octave: mapping.octave }, mapping.notehead === "normal" ? "normal" : mapping.notehead);
    assert.ok(resolved !== undefined, `GM key ${key} position ${mapping.step}${mapping.octave} does not resolve`);
    const target = DRUM_INSTRUMENTS[resolved];
    assert.ok(target !== undefined);
    assert.equal(target.step, mapping.step, `GM key ${key} resolved to another position`);
    assert.equal(target.octave, mapping.octave, `GM key ${key} resolved to another octave`);
  }
});

test("mapping audit: MAPPING.md lists the canonical table exactly", () => {
  const text = readFileSync(cataloguePath, "utf8");
  const rows = [...text.matchAll(/^\| (\d+) \| ([^|]+) \| ([A-G])(\d) \| ([^|]+) \| (up|down) \|$/gm)].map((row) => ({
    key: Number(row[1]),
    name: row[2].trim(),
    step: row[3],
    octave: Number(row[4]),
    notehead: row[5].trim(),
    stem: row[6],
  }));
  const expected = expectedKeys.map((key) => {
    const mapping = DRUM_INSTRUMENTS[key];
    return { key, name: mapping.name, step: mapping.step, octave: mapping.octave, notehead: mapping.notehead, stem: mapping.stem };
  });
  assert.deepEqual(rows, expected, "MAPPING.md is stale; run npm run mapping:update");
});
