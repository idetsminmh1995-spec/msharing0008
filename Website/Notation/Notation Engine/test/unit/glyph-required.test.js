import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();

/**
 * A missing glyph is a broken page, so the renderers that cannot carry on
 * have to say which mark failed. They all say it the same way now: the
 * role, the glyph name, and the font that was consulted -- so a diagnostic
 * from a clef and one from a rest read alike.
 */
describe('glyph lookup: one failure, one wording', () => {
  test('a notehead, a rest, a clef and a mark all name their role', () => {
    const bad = 'notARealGlyph';
    const calls = [
      () => NE.renderNotehead(bad, { x: 0, y: 0, color: '#000000', fontFamily: 'Bravura' }),
      () => NE.renderRest(bad, { x: 0, y: 0, color: '#000000', fontFamily: 'Bravura' }),
      () => NE.renderMark(bad, { x: 0, y: 0, color: '#000000', fontFamily: 'Bravura' }),
      () => NE.renderAccidental(bad, { x: 0, y: 0, color: '#000000', fontFamily: 'Bravura' }),
    ];
    for (const call of calls) {
      assert.throws(call, (err) => {
        assert.match(err.message, /^No glyph found for /);
        assert.ok(err.message.includes(bad), err.message);
        assert.match(err.message, / in Bravura \d/, 'names the font that was consulted');
        return true;
      });
    }
  });

  test('the role says what was being drawn, not just which glyph was missing', () => {
    assert.throws(
      () => NE.renderRest('notARealGlyph', { x: 0, y: 0, color: '#000000', fontFamily: 'Bravura' }),
      /No glyph found for rest "notARealGlyph"/,
    );
    assert.throws(
      () =>
        NE.renderNotehead('notARealGlyph', { x: 0, y: 0, color: '#000000', fontFamily: 'Bravura' }),
      /No glyph found for notehead "notARealGlyph"/,
    );
  });

  test('a stem asks for the notehead anchor it needs by name', () => {
    assert.throws(
      () =>
        NE.stemGeometry({
          noteheadGlyphName: 'gClef',
          noteX: 0,
          noteY: 0,
          direction: 'up',
          length: 3.5,
          thickness: 0.12,
          color: '#000000',
        }),
      /has no stemUpSE anchor/,
    );
  });
});
