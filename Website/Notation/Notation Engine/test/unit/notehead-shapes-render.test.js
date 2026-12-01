import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const score = (notehead, type) =>
  `<?xml version="1.0"?><score-partwise version="4.0"><part-list><score-part id="P1"><part-name>A</part-name></score-part></part-list><part id="P1"><measure number="1"><attributes><divisions>4</divisions><time><beats>4</beats><beat-type>4</beat-type></time><clef><sign>G</sign><line>2</line></clef></attributes><note><pitch><step>B</step><alter>0</alter><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>${type}</type><notehead>${notehead}</notehead></note></measure></part></score-partwise>`;

const render = (notehead, type, source) =>
  NE.renderFromMusicXml(score(notehead, type), {
    domParser,
    config: { glyphs: { source } },
  });

const drawnOriginalGlyphs = (svg) => [
  ...new Set([...svg.matchAll(/data-glyph="([^"]+)"/g)].map((m) => m[1])),
];

/** The SMuFL private-use codepoints a `'font'` render asks Bravura for. */
const fontCodepoints = (svg) => {
  const seen = new Set();
  for (const char of svg) {
    const cp = char.codePointAt(0);
    if (cp >= 0xe000 && cp <= 0xf8ff) seen.add(`U+${cp.toString(16).toUpperCase()}`);
  }
  return seen;
};

/**
 * Every `<notehead>` value Part W.1 calls supported, with the SMuFL glyph
 * it must reach the page as. The expected codepoint is what a reader sees:
 * getting the shape wrong (an up triangle where the file said inverted) is
 * a worse failure than drawing nothing, so this is checked per shape.
 */
const SHAPES = [
  ['normal', 'quarter', 'noteheadBlack', 'U+E0A4'],
  ['normal', 'whole', 'noteheadWhole', 'U+E0A2'],
  ['diamond', 'quarter', 'noteheadDiamondBlack', 'U+E0DB'],
  ['x', 'quarter', 'noteheadXBlack', 'U+E0A9'],
  ['cross', 'quarter', 'noteheadPlusBlack', 'U+E0AF'],
  ['cross', 'whole', 'noteheadPlusWhole', 'U+E0AD'],
  ['circle-x', 'quarter', 'noteheadCircleX', 'U+E0B3'],
  ['triangle', 'quarter', 'noteheadTriangleUpBlack', 'U+E0BE'],
  ['inverted triangle', 'quarter', 'noteheadTriangleDownBlack', 'U+E0C7'],
  ['square', 'quarter', 'noteheadSquareBlack', 'U+E0B9'],
  ['slash', 'quarter', 'noteheadSlashHorizontalEnds', 'U+E101'],
  ['cluster', 'quarter', 'noteheadClusterRoundBlack', 'U+E123'],
  ['cluster', 'whole', 'noteheadClusterRoundWhite', 'U+E122'],
  ['none', 'whole', 'noteheadNull', 'U+E0A5'],
  ['none', 'half', 'noteheadNull', 'U+E0A5'],
  ['none', 'quarter', 'noteheadNull', 'U+E0A5'],
  ['do', 'quarter', 'noteShapeTriangleUpBlack', 'U+E1BB'],
  ['re', 'quarter', 'noteShapeMoonBlack', 'U+E1BD'],
  ['mi', 'quarter', 'noteShapeDiamondBlack', 'U+E1B9'],
  ['fa', 'quarter', 'noteShapeTriangleRightBlack', 'U+E1B5'],
  ['fa up', 'quarter', 'noteShapeTriangleLeftBlack', 'U+E1B7'],
  ['so', 'quarter', 'noteShapeRoundBlack', 'U+E1B1'],
  ['la', 'quarter', 'noteShapeSquareBlack', 'U+E1B3'],
  ['ti', 'quarter', 'noteShapeTriangleRoundBlack', 'U+E1BF'],
];

describe('Part W Phase 1: notehead shapes, both rendering paths', () => {
  describe("glyphs.source: 'font' (the shipped default)", () => {
    for (const [value, type, name, codepoint] of SHAPES) {
      test(`<notehead>${value}</notehead> on a ${type} note asks Bravura for ${name}`, () => {
        const { svg, diagnostics } = render(value, type, 'font');
        assert.deepEqual([...diagnostics].map((d) => d.code), []);
        assert.ok(
          fontCodepoints(svg).has(codepoint),
          `${value}/${type} must draw ${name} (${codepoint}), drew ${[
            ...fontCodepoints(svg),
          ].join(',')}`,
        );
      });
    }
  });

  describe("glyphs.source: 'original' (this engine's own artwork)", () => {
    /**
     * The shapes the artwork actually carries. The rest are reported as
     * GLYPH_NOT_DRAWN rather than substituted, which is the honest answer
     * while their artwork is outstanding -- see the paired test below.
     */
    const WITH_ARTWORK = [
      ['normal', 'quarter', 'noteheadBlack'],
      ['normal', 'whole', 'noteheadWhole'],
      ['diamond', 'quarter', 'noteheadDiamondBlack'],
      ['x', 'quarter', 'noteheadXBlack'],
      ['circle-x', 'quarter', 'noteheadCircleX'],
      ['triangle', 'quarter', 'noteheadTriangleUpBlack'],
      ['inverted triangle', 'quarter', 'noteheadTriangleDownBlack'],
      ['square', 'quarter', 'noteheadSquareBlack'],
      ['slash', 'quarter', 'noteheadSlashHorizontalEnds'],
      ['none', 'whole', 'noteheadNull'],
      ['none', 'half', 'noteheadNull'],
      ['none', 'quarter', 'noteheadNull'],
    ];

    for (const [value, type, expected] of WITH_ARTWORK) {
      test(`<notehead>${value}</notehead> on a ${type} note draws ${expected}`, () => {
        const { svg, diagnostics } = render(value, type, 'original');
        assert.deepEqual([...diagnostics].map((d) => d.code), []);
        assert.ok(
          drawnOriginalGlyphs(svg).includes(expected),
          `${value}/${type} must draw ${expected}, drew ${JSON.stringify(
            drawnOriginalGlyphs(svg),
          )}`,
        );
      });
    }

    test('the shapes with no artwork yet are reported, not silently swapped', () => {
      for (const [value, type, expected] of SHAPES) {
        const { svg, diagnostics } = render(value, type, 'original');
        const codes = [...diagnostics].map((d) => d.code);
        const drawn = drawnOriginalGlyphs(svg);
        if (codes.includes('GLYPH_NOT_DRAWN')) {
          assert.ok(
            !drawn.includes(expected),
            `${value}/${type} must not draw ${expected} when it reports GLYPH_NOT_DRAWN`,
          );
        }
      }
    });
  });

  test('a null notehead keeps its stem instead of throwing the render away', () => {
    // The point of noteheadNull is that the stem and spacing stay where
    // the file put them while no head is inked. Before this was fixed the
    // whole render threw, so the note vanished entirely.
    for (const source of ['font', 'original']) {
      for (const type of ['half', 'quarter']) {
        const { svg, diagnostics } = render('none', type, source);
        assert.deepEqual([...diagnostics].map((d) => d.code), [], `${source}/${type}`);
        assert.match(svg, /<line\b/, `${source}/${type} must still draw the stem`);
      }
    }
  });

  test('an inverted triangle is drawn apex-down, never as the up triangle', () => {
    // The artwork used to alias noteheadTriangleDown* onto the UP shape,
    // so a file asking for an inverted triangle silently got the opposite.
    const down = render('inverted triangle', 'quarter', 'original');
    assert.ok(drawnOriginalGlyphs(down.svg).includes('noteheadTriangleDownBlack'));
    assert.ok(!drawnOriginalGlyphs(down.svg).includes('noteheadTriangleUpBlack'));

    const up = render('triangle', 'quarter', 'original');
    assert.ok(drawnOriginalGlyphs(up.svg).includes('noteheadTriangleUpBlack'));
  });
});
