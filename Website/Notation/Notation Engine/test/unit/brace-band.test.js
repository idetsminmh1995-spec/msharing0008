import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const xml = (staves, extra = '') => `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Piano</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>1</divisions>
        <time><beats>4</beats><beat-type>4</beat-type></time>
        <staves>${staves}</staves>
        <clef number="1"><sign>G</sign><line>2</line></clef>
        ${staves > 1 ? '<clef number="2"><sign>F</sign><line>4</line></clef>' : ''}
      </attributes>
      ${extra}
      <note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration><type>whole</type><staff>1</staff></note>
      ${
        staves > 1
          ? '<backup><duration>4</duration></backup><note><pitch><step>C</step><octave>3</octave></pitch><duration>4</duration><type>whole</type><staff>2</staff></note>'
          : ''
      }
    </measure>
  </part>
</score-partwise>`;

const render = (staves, extra) => NE.renderFromMusicXml(xml(staves, extra), { domParser }).svg;

const firstStaffX = (svg) => Number(svg.match(/<line x1="([\d.]+)" y1="[\d.]+"/)[1]);
const braceTranslate = (svg) => {
  const m = svg.match(
    /<g transform="translate\(([-\d.]+) ([\d.]+)\) scale\(1 [\d.]+\)"><text[^>]*>\uE000/,
  );
  return m === null ? undefined : { x: Number(m[1]), y: Number(m[2]) };
};

describe('the left edge of a system: a brace gets its own room (PLAN L.16)', () => {
  test('a grand staff starts its staves a brace’s width in, so the brace does not sit on the staff lines', () => {
    const svg = render(2);
    const brace = braceTranslate(svg);
    assert.ok(brace !== undefined, 'a braced part draws the brace glyph');
    const advance = NE.getGlyph('brace').advanceWidth;
    const staffX = firstStaffX(svg);
    assert.ok(staffX > 0, 'the staff does not start where the brace does');
    assert.ok(
      Math.abs(brace.x + advance + NE.LEFT_SYMBOL_GAP - staffX) < 1e-9 ||
        Math.abs(brace.x + advance - staffX) < 1e-9,
      `the brace's right edge meets the staff's left edge: ${brace.x} + ${advance} vs ${staffX}`,
    );
  });

  test('the brace spans exactly the two staves it connects', () => {
    const svg = render(2);
    const ys = [
      ...new Set(
        [...svg.matchAll(/<line x1="[\d.]+" y1="([\d.]+)" x2="[\d.]+" y2="\1"/g)].map((m) =>
          Number(m[1]),
        ),
      ),
    ].sort((a, b) => a - b);
    assert.equal(ys.length, 10);
    const brace = braceTranslate(svg);
    assert.ok(
      Math.abs(brace.y - ys[9]) < 1e-9,
      'the brace is anchored at the bottom staff’s bottom line',
    );
  });

  test('a single-staff score keeps its staff at the page margin -- no band is reserved for a brace it does not have', () => {
    assert.equal(firstStaffX(render(1)), 0);
    assert.equal(braceTranslate(render(1)), undefined);
  });

  test('both staves start at the same x as each other', () => {
    const svg = render(2);
    const xs = [
      ...new Set(
        [...svg.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="[\d.]+" y2="\2"/g)].map((m) =>
          Number(m[1]),
        ),
      ),
    ];
    assert.equal(xs.length, 1, `one left edge for the whole system, got ${xs.join(', ')}`);
  });
});
