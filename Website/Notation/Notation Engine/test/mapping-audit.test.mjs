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
  percussionStemRule,
} from "../dist/index.js";

const cataloguePath = fileURLToPath(new URL("../../Notation Doc/MAPPING.md", import.meta.url));
const STEPS = new Set(["A", "B", "C", "D", "E", "F", "G"]);
const NOTEHEADS = new Set(["normal", "x", "x-open", "diamond", "triangle", "cross", "circle-x", "square", "slash"]);
const expectedKeys = [
  ...Array.from({ length: 8 }, (_, index) => 27 + index),
  ...Array.from({ length: 47 }, (_, index) => 35 + index),
  ...Array.from({ length: 6 }, (_, index) => 82 + index),
];
const lane = (mapping) => `${mapping.step}${mapping.octave}:${mapping.notehead}`;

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
    assert.ok(Number.isInteger(mapping.octave) && mapping.octave >= 3 && mapping.octave <= 7, `GM key ${key} has octave ${mapping.octave}`);
    assert.ok(NOTEHEADS.has(mapping.notehead), `GM key ${key} has notehead ${mapping.notehead}`);
    assert.ok(mapping.stem === "up" || mapping.stem === "down", `GM key ${key} has stem ${mapping.stem}`);
    if (mapping.aliasOf !== undefined) {
      assert.ok(DRUM_INSTRUMENTS[mapping.aliasOf] !== undefined, `GM key ${key} aliases missing key ${mapping.aliasOf}`);
      assert.equal(DRUM_INSTRUMENTS[mapping.aliasOf].aliasOf, undefined, `GM key ${key} aliases another alias`);
    }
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

test("mapping audit: every written drum lane resolves back to its own instrument", () => {
  for (const key of expectedKeys) {
    const mapping = DRUM_INSTRUMENTS[key];
    const resolved = drumKeyForPitch({ step: mapping.step, octave: mapping.octave }, mapping.notehead);
    assert.ok(resolved !== undefined, `GM key ${key} lane ${lane(mapping)} does not resolve`);
    const target = DRUM_INSTRUMENTS[resolved];
    assert.ok(target !== undefined);
    assert.equal(lane(target), lane(mapping), `GM key ${key} resolved to another lane`);
    assert.equal(resolved, mapping.aliasOf ?? key, `GM key ${key} resolved to ${resolved}`);
  }
});

test("mapping audit: different instruments never share a lane", () => {
  for (const [label, keys] of [["GM 35-81", expectedKeys.filter((key) => key >= 35 && key <= 81)], ["all GM", expectedKeys]]) {
    const byLane = new Map();
    for (const key of keys) {
      const mapping = DRUM_INSTRUMENTS[key];
      if (mapping.aliasOf !== undefined) continue;
      const name = lane(mapping);
      assert.ok(!byLane.has(name), `${label}: GM ${key} (${mapping.name}) shares lane ${name} with GM ${byLane.get(name)}`);
      byLane.set(name, key);
    }
  }
});

test("mapping audit: no two non-alias instruments share a (step, octave, notehead)", () => {
  const byLane = new Map();
  for (const key of expectedKeys) {
    const mapping = DRUM_INSTRUMENTS[key];
    if (mapping.aliasOf !== undefined) continue;
    const laneKey = `${mapping.step}${mapping.octave}:${mapping.notehead}`;
    const previous = byLane.get(laneKey);
    assert.equal(previous, undefined, `GM ${key} (${mapping.name}) shares ${laneKey} with GM ${previous}`);
    byLane.set(laneKey, key);
  }
  assert.deepEqual(
    expectedKeys.filter((key) => DRUM_INSTRUMENTS[key].aliasOf !== undefined),
    [36, 40, 57, 59],
    "only the documented alias keys may repeat a lane",
  );
});

test("mapping audit: convention lanes name their convention and source", () => {
  const conventionKeys = [39, 41, 43, 45, 47, 48, 50, 52, 54, 55, 56, ...Array.from({ length: 26 }, (_, index) => 60 + index), 86, 87];
  for (const key of conventionKeys) {
    assert.equal(DRUM_INSTRUMENTS[key].convention, "house", `GM ${key} is missing its convention field`);
  }
  const text = readFileSync(fileURLToPath(new URL("../../Notation Doc/PERCUSSION_MAPPING.md", import.meta.url)), "utf8");
  for (const source of ["SMuFL", "Gould", "Behind Bars", "drum-notation"]) assert.match(text, new RegExp(source));
  for (const key of conventionKeys) assert.match(text, new RegExp(`^\\| ${key} \\|.*\\| house \\| .+ \\|$`, "m"), `GM ${key} is missing from PERCUSSION_MAPPING.md`);
});

test("mapping audit: the kick lane F4 holds only the two kick aliases", () => {
  const kick = expectedKeys.filter((key) => {
    const mapping = DRUM_INSTRUMENTS[key];
    return mapping.step === "F" && mapping.octave === 4;
  });
  assert.deepEqual(kick, [35, 36]);
  for (const key of kick) {
    assert.equal(DRUM_INSTRUMENTS[key].notehead, "normal");
    assert.equal(DRUM_INSTRUMENTS[key].stem, "down");
  }
  assert.ok([35, 36].includes(drumKeyForPitch({ step: "F", octave: 4 }, "normal")));
});

test("mapping audit: aliases declare their target and share its lane", () => {
  const aliases = expectedKeys.filter((key) => DRUM_INSTRUMENTS[key].aliasOf !== undefined);
  assert.deepEqual(aliases, [36, 40, 57, 59]);
  for (const key of aliases) {
    const mapping = DRUM_INSTRUMENTS[key];
    const target = DRUM_INSTRUMENTS[mapping.aliasOf];
    assert.equal(lane(mapping), lane(target), `GM key ${key} does not share its target lane`);
  }
});

test("mapping audit: MAPPING.md lists the canonical table exactly", () => {
  const text = readFileSync(cataloguePath, "utf8");
  const rows = [...text.matchAll(/^\| (\d+) \| ([^|]+) \| ([A-G])(\d) \| ([^|]+) \| (up|down) \| ([^|]+) \|$/gm)].map((row) => ({
    key: Number(row[1]),
    name: row[2].trim(),
    step: row[3],
    octave: Number(row[4]),
    notehead: row[5].trim(),
    stem: row[6],
    aliasOf: row[7].trim() === "—" ? undefined : Number(row[7]),
  }));
  const expected = expectedKeys.map((key) => {
    const mapping = DRUM_INSTRUMENTS[key];
    return { key, name: mapping.name, step: mapping.step, octave: mapping.octave, notehead: mapping.notehead, stem: mapping.stem, aliasOf: mapping.aliasOf };
  });
  assert.deepEqual(rows, expected, "MAPPING.md is stale; run npm run mapping:update");
});

test("mapping audit: stems follow the hand/feet rule, with a stated reason for every exception", () => {
  for (let key = 35; key <= 87; key += 1) {
    const mapping = DRUM_INSTRUMENTS[key];
    const expected = percussionStemRule(key);
    if (mapping.stem !== expected) {
      assert.ok(mapping.stemReason !== undefined && mapping.stemReason.trim().length > 0, `GM ${key} ${mapping.name} breaks the stem rule without a stemReason`);
    }
  }
  assert.equal(percussionStemRule(41), "up");
  assert.equal(percussionStemRule(43), "up");
  assert.equal(percussionStemRule(45), "up");
  assert.equal(percussionStemRule(47), "up");
  assert.equal(percussionStemRule(48), "up");
  assert.equal(percussionStemRule(50), "up");
  assert.equal(percussionStemRule(35), "down");
  assert.equal(percussionStemRule(36), "down");
  assert.equal(percussionStemRule(44), "down");
  assert.equal(DRUM_INSTRUMENTS[86].stemReason, "low surdo sits below the staff and keeps a down stem");
});

