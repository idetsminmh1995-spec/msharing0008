import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();
const FIXTURES_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'fixtures',
  'musicxml',
);

/** Every grace glyph drawn, with its origin and its own ink box. */
function graceGlyphs(svg) {
  const names = [
    'graceNoteAcciaccaturaStemUp',
    'graceNoteAcciaccaturaStemDown',
    'graceNoteAppoggiaturaStemUp',
    'graceNoteAppoggiaturaStemDown',
  ];
  const chars = new Map(names.map((n) => [NE.getGlyph(n).char, n]));
  const out = [];
  for (const [, attrs, text] of svg.matchAll(/<text([^>]*)>([^<]*)<\/text>/g)) {
    const name = chars.get(text);
    if (name === undefined) continue;
    const x = Number(/x="([^"]+)"/.exec(attrs)?.[1]);
    const bounds = NE.getGlyph(name).bBox;
    out.push({ x, glyphName: name, left: x + bounds.bBoxSW[0], right: x + bounds.bBoxNE[0] });
  }
  return out;
}

describe('grace notes (Phase 34)', () => {
  test('all 4 kind x direction combinations resolve to real, mutually distinct glyphs', () => {
    const kinds = ['acciaccatura', 'appoggiatura'];
    const directions = ['up', 'down'];
    const seen = new Set();
    for (const kind of kinds) {
      for (const direction of directions) {
        const name = NE.graceNoteGlyphName(kind, direction);
        assert.notEqual(NE.getGlyph(name), undefined, `${kind}/${direction}`);
        assert.ok(!seen.has(name), `duplicate glyph name: ${name}`);
        seen.add(name);
      }
    }
    assert.equal(seen.size, 4);
  });

  test('acciaccatura and appoggiatura never resolve to the same glyph for the same direction (the slash distinction is real)', () => {
    assert.notEqual(
      NE.graceNoteGlyphName('acciaccatura', 'up'),
      NE.graceNoteGlyphName('appoggiatura', 'up'),
    );
    assert.notEqual(
      NE.graceNoteGlyphName('acciaccatura', 'down'),
      NE.graceNoteGlyphName('appoggiatura', 'down'),
    );
  });

  test('the same kind resolves to a different glyph for each direction (direction-aware, not a single shared glyph)', () => {
    assert.notEqual(
      NE.graceNoteGlyphName('acciaccatura', 'up'),
      NE.graceNoteGlyphName('acciaccatura', 'down'),
    );
    assert.notEqual(
      NE.graceNoteGlyphName('appoggiatura', 'up'),
      NE.graceNoteGlyphName('appoggiatura', 'down'),
    );
  });

  test('a grace note renders via the shared renderMark function', () => {
    const name = NE.graceNoteGlyphName('acciaccatura', 'up');
    const svg = NE.renderMark(name, { x: 4, y: 6, color: '#000000', fontFamily: 'Bravura' });
    assert.match(svg, /x="4" y="6"/);
  });

  test('a run of grace notes spreads left to right instead of stacking on one x (R7)', () => {
    const xml = fs.readFileSync(path.join(FIXTURES_DIR, 'v2-elements.musicxml'), 'utf8');
    const { svg } = NE.renderFromMusicXml(xml, { domParser });
    const glyphs = graceGlyphs(svg).sort((a, b) => a.x - b.x);
    assert.equal(glyphs.length, 2);
    // Distinct origins, and the ink boxes really clear each other -- the
    // bug was two origins both at x = 9.5 with 0.78 of overlap.
    assert.ok(glyphs[1].x > glyphs[0].x, 'the second grace must sit right of the first');
    assert.ok(
      glyphs[1].left >= glyphs[0].right,
      `grace ink overlaps: ${glyphs[0].left}..${glyphs[0].right} vs ${glyphs[1].left}..${glyphs[1].right}`,
    );
  });
});
