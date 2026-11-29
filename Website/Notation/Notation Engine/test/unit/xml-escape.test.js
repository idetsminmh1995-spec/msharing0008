import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';

const NE = loadEngine();

describe('XML escaping, one home for both contexts', () => {
  test('text escaping handles the three characters that end character data', () => {
    assert.equal(NE.escapeXmlText('a & b < c > d'), 'a &amp; b &lt; c &gt; d');
    // A quote is harmless in character data, so it stays as it is.
    assert.equal(NE.escapeXmlText('say "hi"'), 'say "hi"');
  });

  test('attribute escaping is text escaping plus the quote', () => {
    assert.equal(NE.escapeXmlAttribute('say "hi" & <bye>'), 'say &quot;hi&quot; &amp; &lt;bye&gt;');
  });

  test('the ampersand is escaped first, so nothing is double-escaped', () => {
    assert.equal(NE.escapeXmlText('&amp;'), '&amp;amp;');
    assert.equal(NE.escapeXmlAttribute('&quot;'), '&amp;quot;');
  });
});
