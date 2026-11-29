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

  test("every glyph is drawn the same way: the music font, the 4x em, the caller's ink", () => {
    const options = { fontFamily: 'Bravura', color: '#123456' };
    const drawn = NE.drawGlyph(NE.getGlyph('noteheadBlack'), 3, 7, options);
    // One <text>, the music font, one em = four staff spaces (SMuFL's
    // scoring convention), the caller's colour -- and nothing else, because
    // the point of the single door is that there is nothing else to vary.
    assert.match(drawn, /^<text x="3" y="7" font-family="Bravura" font-size="4" fill="#123456">/);
    // A rest and a clef come out of the same function, so a change here is
    // a change everywhere rather than in eighteen places.
    assert.match(
      NE.drawGlyph(NE.getGlyph('restQuarter'), 0, 0, options),
      / font-family="Bravura" font-size="4" fill="#123456"/,
    );
  });

  test('every named glyph is drawn through the same door', () => {
    // A notehead, a rest, a clef, a flag, an accidental and an articulation
    // are one operation with six names. `renderNamedGlyph` is that
    // operation, so each wrapper's markup is exactly its own name's glyph.
    const options = { x: 2, y: -3, color: '#abcdef', fontFamily: 'Bravura' };
    assert.equal(
      NE.renderNotehead('noteheadBlack', options),
      NE.renderNamedGlyph('noteheadBlack', 'notehead', options),
    );
    assert.equal(
      NE.renderRest('restQuarter', options),
      NE.renderNamedGlyph('restQuarter', 'rest', options),
    );
    assert.equal(
      NE.renderMark('articAccentAbove', options),
      NE.renderNamedGlyph('articAccentAbove', 'mark', options),
    );
    // ...and the role it names is the caller's word, so a missing glyph
    // still says which kind of thing it was meant to be.
    assert.throws(
      () => NE.renderNamedGlyph('notARealGlyph', 'flag', { ...options, fontFamily: 'Bravura' }),
      /No glyph found for flag "notARealGlyph"/,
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
