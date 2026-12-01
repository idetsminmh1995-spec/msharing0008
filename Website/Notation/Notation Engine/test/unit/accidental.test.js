import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

describe('accidental state machine (Phase 19)', () => {
  test('C major (fifths=0): a natural C draws nothing, a C# draws a sharp', () => {
    let state = NE.createAccidentalState(0);
    const d1 = NE.evaluateAccidental(state, 'C', 4, 0);
    assert.equal(d1.shouldDraw, false);
    state = d1.newState;
    const d2 = NE.evaluateAccidental(state, 'C', 4, 1); // C#4, same measure
    assert.equal(d2.shouldDraw, true);
  });

  test('D major (fifths=2, F#/C#): a written F# draws nothing (already implied by the key)', () => {
    const state = NE.createAccidentalState(2);
    const d = NE.evaluateAccidental(state, 'F', 4, 1); // F#4 matches the key signature
    assert.equal(d.shouldDraw, false);
  });

  test('D major: a written F natural DOES need an accidental (contradicts the key)', () => {
    const state = NE.createAccidentalState(2);
    const d = NE.evaluateAccidental(state, 'F', 4, 0); // F natural, but key says F#
    assert.equal(d.shouldDraw, true);
  });

  test('an accidental carries for the rest of the measure at the same step+octave', () => {
    let state = NE.createAccidentalState(0);
    const first = NE.evaluateAccidental(state, 'C', 4, 1); // C#4 -- needs a sharp
    assert.equal(first.shouldDraw, true);
    state = first.newState;
    const second = NE.evaluateAccidental(state, 'C', 4, 1); // another C#4, same measure
    assert.equal(second.shouldDraw, false); // already established, no need to redraw
  });

  test('an accidental does NOT carry to a different octave of the same step', () => {
    let state = NE.createAccidentalState(0);
    const c4sharp = NE.evaluateAccidental(state, 'C', 4, 1);
    state = c4sharp.newState;
    const c5sharp = NE.evaluateAccidental(state, 'C', 5, 1); // different octave
    assert.equal(c5sharp.shouldDraw, true); // needs its own accidental
  });

  test('resetMeasure clears in-measure overrides but keeps the key signature', () => {
    let state = NE.createAccidentalState(2); // D major
    const cSharpFirst = NE.evaluateAccidental(state, 'C', 4, 1);
    state = cSharpFirst.newState;
    const cSharpAgain = NE.evaluateAccidental(state, 'C', 4, 1);
    assert.equal(cSharpAgain.shouldDraw, false); // still carrying within the measure

    state = NE.resetMeasure(cSharpAgain.newState);
    const afterReset = NE.evaluateAccidental(state, 'C', 4, 1);
    // C# is implied by D major's own key signature, so even after reset,
    // writing C# again needs no accidental -- confirms the key signature
    // itself survived the reset (this isn't testing measure-carry, it's
    // testing the key signature wasn't wiped too).
    assert.equal(afterReset.shouldDraw, false);

    // But a note that WAS carrying purely from the previous measure (not
    // from the key signature) should need to be redrawn after reset.
    let state2 = NE.createAccidentalState(0); // C major, no key-implied sharps
    const gSharp = NE.evaluateAccidental(state2, 'G', 4, 1);
    state2 = NE.resetMeasure(gSharp.newState);
    const gSharpNextMeasure = NE.evaluateAccidental(state2, 'G', 4, 1);
    assert.equal(gSharpNextMeasure.shouldDraw, true);
  });

  test('an explicit MusicXML accidental forces a draw even when not musically necessary', () => {
    const state = NE.createAccidentalState(0); // C major
    const d = NE.evaluateAccidental(state, 'C', 4, 0, true); // natural C, but hasExplicitAccidental
    assert.equal(d.shouldDraw, true);
  });
});

describe('accidental glyph selection (Phase 19)', () => {
  test('accidentalGlyphName maps every supported alter to its real glyph', () => {
    assert.equal(NE.accidentalGlyphName(-2), 'accidentalDoubleFlat');
    assert.equal(NE.accidentalGlyphName(-1), 'accidentalFlat');
    assert.equal(NE.accidentalGlyphName(0), 'accidentalNatural');
    assert.equal(NE.accidentalGlyphName(1), 'accidentalSharp');
    assert.equal(NE.accidentalGlyphName(2), 'accidentalDoubleSharp');
  });

  test('every accidental glyph name resolves via getGlyph', () => {
    for (const alter of [-2, -1, 0, 1, 2]) {
      assert.notEqual(NE.getGlyph(NE.accidentalGlyphName(alter)), undefined, String(alter));
    }
  });

  test('an out-of-range alter throws', () => {
    assert.equal(NE.accidentalGlyphName(3), 'accidentalTripleSharp');
    assert.throws(() => NE.accidentalGlyphName(4), /No accidental glyph/);
  });
});

describe('the five core accidentals reach the page (Part W Phase 1)', () => {
  // PLAN.md W.1 is explicit: a glyph referenced in code is not "implemented".
  // These render a real score and read the `data-glyph` the SVG carries, so a
  // glyph name that resolves but never reaches a draw call still fails.
  const score = (accidentalXml) =>
    `<?xml version="1.0"?><score-partwise version="4.0">` +
    `<part-list><score-part id="P1"><part-name>Accidentals</part-name></score-part></part-list>` +
    `<part id="P1"><measure number="1"><attributes><divisions>4</divisions>` +
    `<time><beats>4</beats><beat-type>4</beat-type></time>` +
    `<clef><sign>G</sign><line>2</line></clef></attributes>` +
    `<note><pitch><step>B</step><alter>0</alter><octave>4</octave></pitch>` +
    `<duration>16</duration><voice>1</voice><type>whole</type>` +
    accidentalXml +
    `</note></measure></part></score-partwise>`;

  const drawnAccidentals = (accidentalXml) => {
    const { svg } = NE.renderFromMusicXml(score(accidentalXml), {
      domParser,
      config: { glyphs: { source: 'original' } },
    });
    return [...new Set([...svg.matchAll(/data-glyph="(accidental[A-Za-z]+)"/g)].map((m) => m[1]))];
  };

  test('sharp, flat, natural, double sharp and double flat each draw their own glyph', () => {
    const cases = [
      ['sharp', 'accidentalSharp'],
      ['flat', 'accidentalFlat'],
      ['natural', 'accidentalNatural'],
      ['double-sharp', 'accidentalDoubleSharp'],
      ['flat-flat', 'accidentalDoubleFlat'],
    ];
    for (const [musicXmlValue, glyphName] of cases) {
      assert.deepEqual(
        drawnAccidentals(`<accidental>${musicXmlValue}</accidental>`),
        [glyphName],
        `${musicXmlValue} must draw ${glyphName}`,
      );
    }
  });

  test('the drawn glyph comes from our own artwork, not a fallback font', () => {
    const { svg } = NE.renderFromMusicXml(score('<accidental>double-sharp</accidental>'), {
      domParser,
      config: { glyphs: { source: 'original' } },
    });
    assert.ok(svg.includes('data-glyph="accidentalDoubleSharp"'));
    assert.ok(
      svg.includes('data-original-id="msharing.accidental.doubleSharp"'),
      'the double sharp must be the glyph this repository draws',
    );
  });

  test('the Bravura path draws all five as their own SMuFL codepoints', () => {
    // The other door: with `source: "bravura"` an accidental is a <text> node
    // in the music font, not a path. Both doors must be correct, so this
    // checks the codepoint the font is asked for, not just that text exists.
    const codepoints = {
      sharp: 0xe262,
      flat: 0xe260,
      natural: 0xe261,
      'double-sharp': 0xe263,
      'flat-flat': 0xe264,
    };
    for (const [musicXmlValue, expected] of Object.entries(codepoints)) {
      const { svg, diagnostics } = NE.renderFromMusicXml(
        score(`<accidental>${musicXmlValue}</accidental>`),
        { domParser, config: { glyphs: { source: 'bravura' } } },
      );
      assert.deepEqual([...diagnostics], [], musicXmlValue);

      const drawn = [
        ...svg.matchAll(/<text[^>]*font-family="Bravura"[^>]*>([^<]*)<\/text>/g),
      ].flatMap((m) => [...m[1]].map((c) => c.codePointAt(0)));

      assert.ok(
        drawn.includes(expected),
        `${musicXmlValue} must ask Bravura for U+${expected.toString(16).toUpperCase()}, got ${drawn
          .filter((c) => c >= 0xe000)
          .map((c) => 'U+' + c.toString(16).toUpperCase())
          .join(',')}`,
      );
    }
  });
});

describe('accidental stacking (Phase 19)', () => {
  test('two widely-spaced accidentals both land in column 0 (no collision)', () => {
    const placements = NE.assignAccidentalColumns([-4, 0]); // 4 staff-spaces apart
    assert.equal(placements[0].column, 0);
    assert.equal(placements[1].column, 0);
  });

  test('two close accidentals (within 2.5sp) get different columns', () => {
    const placements = NE.assignAccidentalColumns([-2, -1]); // 1sp apart
    assert.notEqual(placements[0].column, placements[1].column);
  });

  test('three close accidentals need three separate columns', () => {
    const placements = NE.assignAccidentalColumns([-2, -1, 0]);
    const columns = new Set([...placements].map((p) => p.column));
    assert.equal(columns.size, 3);
  });

  test('placement order matches input order, not sorted order', () => {
    const placements = NE.assignAccidentalColumns([0, -4]); // lowest pitch first this time
    assert.equal(placements.length, 2);
    assert.equal(placements[0].y, 0);
    assert.equal(placements[1].y, -4);
  });

  test('a lone accidental gets column 0', () => {
    const placements = NE.assignAccidentalColumns([-2]);
    assert.equal(placements[0].column, 0);
  });
});

describe('accidental horizontal placement (Phase 19)', () => {
  test('column 0 sits one accidental-width plus the 0.16sp gap left of the notehead', () => {
    const x = NE.accidentalX(10, 1.0, 0);
    assert.ok(Math.abs(x - (10 - 0.16 - 1.0)) < 1e-9);
  });

  test('column 1 sits a further accidental-width to the left of column 0', () => {
    const col0 = NE.accidentalX(10, 1.0, 0);
    const col1 = NE.accidentalX(10, 1.0, 1);
    assert.ok(Math.abs(col0 - col1 - 1.0) < 1e-9);
  });
});
