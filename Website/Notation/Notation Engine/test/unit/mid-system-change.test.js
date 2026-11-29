import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();
const H = NE.NotationDefaults.ENGRAVING_STYLE.header;

/**
 * A mid-bar clef/key/time change is laid out by `computeMidSystemChange`
 * and drawn from the same answer. These tests pin the one property that
 * matters: the room reserved before the change equals the room its ink
 * occupies, so the note that follows never lands under a clef or on a
 * key signature.
 */
describe('mid-system change layout', () => {
  test('a clef change reserves exactly one clef advance plus the pad', () => {
    const change = NE.computeMidSystemChange({
      clefChanged: true,
      naturalCount: 0,
      accidentalCount: 0,
      timeChanged: false,
    });
    assert.equal(change.clefX, 0);
    assert.equal(change.width, H.clefAdvance);
    assert.equal(change.pad, H.midSystemPad);
  });

  test('a key change puts the cancellations first, then the new accidentals', () => {
    const change = NE.computeMidSystemChange({
      clefChanged: false,
      naturalCount: 2,
      accidentalCount: 3,
      timeChanged: false,
    });
    assert.equal(change.naturalsX, 0);
    assert.equal(change.keySignatureX, 2 * H.keySignatureAdvance + H.keySignatureRightMargin);
    assert.equal(change.width, 5 * H.keySignatureAdvance + 2 * H.keySignatureRightMargin);
  });

  test('a time change stacks after whatever came before it', () => {
    const change = NE.computeMidSystemChange({
      clefChanged: true,
      naturalCount: 0,
      accidentalCount: 1,
      timeChanged: true,
    });
    assert.equal(change.clefX, 0);
    assert.equal(change.keySignatureX, H.clefAdvance);
    assert.equal(
      change.timeSignatureX,
      H.clefAdvance + H.keySignatureAdvance + H.keySignatureRightMargin,
    );
    assert.equal(
      change.width,
      H.clefAdvance + H.keySignatureAdvance + H.keySignatureRightMargin + H.timeSignatureAdvance,
    );
  });

  test('nothing drawn reserves nothing', () => {
    const change = NE.computeMidSystemChange({
      clefChanged: false,
      naturalCount: 0,
      accidentalCount: 0,
      timeChanged: false,
    });
    assert.equal(change.width, 0);
    assert.equal(change.clefX, undefined);
    assert.equal(change.keySignatureX, undefined);
    assert.equal(change.timeSignatureX, undefined);
  });

  test('the drawn key-signature spacing is the advance the layout reserved', () => {
    assert.equal(H.keySignatureAdvance, 1.0);
  });
});
