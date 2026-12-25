import assert from "node:assert/strict";
import test from "node:test";
import { DRUM_INSTRUMENTS, noteheadGlyphFor } from "../dist/index.js";

test("two instruments on one lane never share a rendered notehead unless they are aliases", () => {
  const lanes = new Map();
  for (const mapping of Object.values(DRUM_INSTRUMENTS)) {
    const lane = `${mapping.step}${mapping.octave}`;
    const entries = lanes.get(lane) ?? [];
    entries.push(mapping);
    lanes.set(lane, entries);
  }
  for (const [lane, entries] of lanes) {
    const byGlyph = new Map();
    for (const mapping of entries) {
      const glyph = noteheadGlyphFor(4, mapping.notehead);
      const keys = byGlyph.get(glyph) ?? [];
      keys.push(mapping);
      byGlyph.set(glyph, keys);
    }
    for (const [glyph, keys] of byGlyph) {
      if (keys.length < 2) continue;
      const hiHatPair = keys.every((mapping) => mapping.key === 42 || mapping.key === 46);
      if (hiHatPair) continue;
      assert.ok(keys.every((mapping) => keys.some((other) => mapping === other || mapping.aliasOf === other.key || other.aliasOf === mapping.key)), `${lane} ${glyph} is shared by non-alias keys ${keys.map((mapping) => mapping.key).join(", ")}`);
    }
  }
  assert.equal(noteheadGlyphFor(4, DRUM_INSTRUMENTS[42].notehead), "noteheadXBlack");
  assert.equal(noteheadGlyphFor(4, DRUM_INSTRUMENTS[46].notehead), "noteheadXBlack");
});
