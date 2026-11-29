import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

describe('fermata glyph selection', () => {
  test('normal fermata selects the exact glyph above and below', () => {
    assert.equal(NE.fermataGlyphName('normal', 'above'), 'fermataAbove');
    assert.equal(NE.fermataGlyphName('normal', 'below'), 'fermataBelow');
    assert.ok(NE.getGlyph('fermataAbove'), 'fermataAbove exists in the bundled font');
    assert.ok(NE.getGlyph('fermataBelow'), 'fermataBelow exists in the bundled font');
  });

  test('omitted shape and placement use the upright normal fermata', () => {
    assert.equal(NE.fermataGlyphName(undefined, undefined), 'fermataAbove');
  });
});

describe('fermata clearance from the glyph it marks', () => {
  const score = (body) =>
    '<?xml version="1.0"?><score-partwise version="3.1"><part-list>' +
    '<score-part id="P1"><part-name>x</part-name></score-part></part-list><part id="P1">' +
    '<measure number="1"><attributes><divisions>4</divisions>' +
    '<time><beats>4</beats><beat-type>4</beat-type></time>' +
    '<clef><sign>G</sign><line>2</line></clef></attributes>' +
    body +
    '</measure></part></score-partwise>';

  const restNote = (type, duration) =>
    `<note><rest${type === 'whole' ? ' measure="yes"' : ''}/><duration>${duration}</duration>` +
    `<voice>1</voice><type>${type}</type>`;

  const pitchedNote = (step, octave) =>
    `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch>` +
    '<duration>16</duration><voice>1</voice><type>whole</type>';

  /** Every drawn glyph with its ink box, so gaps and columns can be measured in ink rather than origins. */
  const inks = (svg) =>
    [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*>(.)<\/text>/g)]
      .map((m) => {
        const glyph = NE.getGlyphByChar(m[3]);
        if (glyph === undefined) return undefined;
        const x = Number(m[1]);
        const y = Number(m[2]);
        return {
          name: glyph.name,
          left: x + glyph.bBox.bBoxSW[0],
          right: x + glyph.bBox.bBoxNE[0],
          top: y - glyph.bBox.bBoxNE[1],
          bottom: y - glyph.bBox.bBoxSW[1],
        };
      })
      .filter((g) => g !== undefined);

  /**
   * The gap between the fermata's ink and the ink of the glyph it marks.
   *
   * The marked glyphs are those whose ink COLUMN overlaps the fermata's own,
   * which is what separates a note's marks from a time signature beside it
   * (`x` alone cannot: the fermata is placed by its ink centre while a
   * notehead is placed by its origin). The deepest (or highest) of those is
   * what the fermata has to clear, so an accent below a note wins over the
   * notehead it decorates.
   */
  const clearanceFrom = (svg, placement) => {
    const drawn = inks(svg);
    const fermataName = NE.fermataGlyphName('normal', placement);
    const fermata = drawn.find((g) => g.name === fermataName);
    assert.ok(fermata !== undefined, `${fermataName} is drawn`);

    const onSameColumn = drawn.filter(
      (g) => g.name !== fermataName && g.left < fermata.right && g.right > fermata.left,
    );
    assert.ok(onSameColumn.length > 0, 'the marked glyph is drawn');

    const marked =
      placement === 'below'
        ? onSameColumn.reduce((low, g) => (g.bottom > low.bottom ? g : low))
        : onSameColumn.reduce((high, g) => (g.top < high.top ? g : high));
    return placement === 'below' ? fermata.top - marked.bottom : marked.top - fermata.bottom;
  };

  // A fermata cannot be placed at a fixed offset from the glyph's ORIGIN,
  // because origin-to-ink distance is a property of the glyph: a quarter
  // rest reaches 1.5 staff spaces below its origin, a whole rest 0.54, and a
  // notehead exactly 0.5. Measuring from the origin therefore produced a
  // clearance of 0.000 over a quarter rest, 0.96 over a whole one, and 1.0
  // over a notehead -- while the above side was both flush against a
  // quarter rest and 2.49 over a note. Every case must read as one gap.
  for (const [label, body, placement] of [
    [
      'a quarter rest below',
      `${restNote('quarter', 4)}<notations><fermata type="upright" placement="below"/></notations></note><note><rest/><duration>12</duration><voice>1</voice><type>half</type></note>`,
      'below',
    ],
    [
      'a whole rest below',
      `${restNote('whole', 16)}<notations><fermata type="upright" placement="below"/></notations></note>`,
      'below',
    ],
    [
      'a half rest below',
      `${restNote('half', 8)}<notations><fermata type="upright" placement="below"/></notations></note><note><rest/><duration>8</duration><voice>1</voice><type>half</type></note>`,
      'below',
    ],
    [
      'a quarter rest above',
      `${restNote('quarter', 4)}<notations><fermata type="upright" placement="above"/></notations></note><note><rest/><duration>12</duration><voice>1</voice><type>half</type></note>`,
      'above',
    ],
    [
      'a notehead below',
      `${pitchedNote('C', 4)}<notations><fermata type="upright" placement="below"/></notations></note>`,
      'below',
    ],
    [
      'an accent below',
      `${pitchedNote('C', 4)}<notations><articulations><accent/></articulations><fermata type="upright" placement="below"/></notations></note>`,
      'below',
    ],
  ]) {
    test(`a fermata clears ${label} by exactly one gap`, () => {
      const { svg } = NE.renderFromMusicXml(score(body), { domParser });
      const gap = clearanceFrom(svg, placement);
      assert.ok(Math.abs(gap - 1.5) < 0.01, `expected a 1.5 staff-space ink gap, got ${gap}`);
    });
  }
});
