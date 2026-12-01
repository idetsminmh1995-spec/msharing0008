import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, describe } from 'node:test';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();
const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const docPath = path.join(
  packageDir,
  '..',
  'Notation Plan',
  'Documentation',
  'Glyph-Architecture-Inventory.md',
);
const document = fs.readFileSync(docPath, 'utf8');
const rows = new Map(
  [...document.matchAll(/^\| `(msharing\.[^`]+)` \| ([^ |]+) \|/gm)].map((match) => [
    match[1],
    match[2],
  ]),
);

describe('W.1 generated glyph architecture inventory', () => {
  test('has one row for every registry definition and no undocumented row', () => {
    const inventory = Array.from(NE.ORIGINAL_GLYPH_INVENTORY);
    assert.equal(rows.size, inventory.length);
    assert.deepEqual(
      [...rows.keys()].sort(),
      inventory.map((glyph) => glyph.id).sort(),
    );
    for (const glyph of inventory) assert.equal(rows.get(glyph.id), glyph.status);
  });

  test('records the current registry and coverage audit counts without claiming font fallback', () => {
    assert.match(document, /Registry: \*\*189 glyph definitions\*\* — 171 implemented, 16 planned, 2 unsupported/);
    assert.match(document, /Fixture coverage: \*\*75 fixtures rendered\*\*, 96 distinct glyphs requested, 0 requested glyphs still drawn from the font/);
    assert.match(document, /`glyphs\.source = "original"`/);
    assert.match(document, /Bravura is current default/);
  });

  test('keeps fitted spans distinct from stamped glyph artwork', () => {
    const spanRows = [...rows.entries()].filter(([id]) => id.startsWith('msharing.span.'));
    assert.ok(spanRows.length > 0);
    assert.ok(spanRows.some(([, status]) => status === 'unsupported'));
    assert.match(document, /slur\/tie\/tuplet\/beam continuation are renderer-fitted/);
  });
});
