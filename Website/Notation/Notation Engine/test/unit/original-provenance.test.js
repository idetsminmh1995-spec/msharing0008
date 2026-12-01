import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();
const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const planDir = path.resolve(packageDir, '..', 'Notation Plan');
const recordPath = path.join(planDir, 'Documentation', 'Original-Glyph-Provenance.md');

describe('W.0 Original glyph ownership and clean-room provenance', () => {
  test('every inventory definition has exactly one complete internal provenance record', () => {
    const inventory = Array.from(NE.ORIGINAL_GLYPH_INVENTORY);
    const records = Array.from(NE.ORIGINAL_GLYPH_PROVENANCE);
    assert.equal(records.length, inventory.length);
    assert.equal(new Set(records.map((record) => record.glyphId)).size, records.length);

    for (const glyph of inventory) {
      const record = records.find((candidate) => candidate.glyphId === glyph.id);
      assert.ok(record, `missing provenance record for ${glyph.id}`);
      assert.equal(record.designSource, 'src/glyphs/original/geometry.ts');
      assert.equal(record.creator, 'M Sharing Notation Engine team');
      assert.equal(record.creationDate, '2026-11-30');
      assert.equal(record.revision, 'W.0-r1');
      assert.equal(record.provenanceStatus, 'internal-original');
      assert.equal(record.inventoryStatus, glyph.status);
      if (glyph.smuflName === undefined) assert.equal(record.smuflReference, undefined);
      else assert.equal(record.smuflReference, glyph.smuflName);
    }
  });

  test('internal IDs and SMuFL references are kept distinct from font codepoints', () => {
    for (const glyph of NE.ORIGINAL_GLYPH_INVENTORY) {
      assert.match(glyph.id, /^msharing\./);
      const providerGlyph = NE.createMSharingGlyphProvider().glyph(glyph.id);
      if (providerGlyph === undefined) continue;
      assert.equal(providerGlyph.char, '', `${glyph.id} must not require a font character`);
      assert.equal(providerGlyph.codepoint, '', `${glyph.id} must not claim a font codepoint`);
    }
  });

  test('the human-readable W.0 record declares scope, public-standard limits, and exclusions', () => {
    const record = fs.readFileSync(recordPath, 'utf8');
    for (const required of [
      'Clean-room and ownership rules',
      'SMuFL and public-standard references',
      'third-party notation program',
      'parser, MusicXML model, layout algorithms, playback/timing, SoundFont assets',
      'Bravura runtime/build removal is explicitly deferred to W.7 and W.12',
      'proprietary/internal project material',
    ]) {
      assert.match(record, new RegExp(required.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    }
  });
});
