import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE = path.join(__dirname, '..', 'fixtures', 'musicxml', 'style-probe.musicxml');

const NE = loadEngine();
const XML = fs.readFileSync(FIXTURE, 'utf8');

/**
 * `style-probe.musicxml` exists so a style knob can be checked by "did the
 * page move" instead of by reading the source. Each override below names one
 * knob and one value far enough from the house number that a renderer which
 * ignored it would produce byte-identical SVG.
 *
 * This is the second half of `style-coverage.test.js`: that test proves a
 * drawing pass NAMES the knob, this one proves naming it changes the ink.
 */
function renderWith(style) {
  return NE.renderFromMusicXml(XML, { domParser: testDomParser(), config: { style } }).svg;
}

const BASE = renderWith({});

/** `section.field` -> a value that must move the page. */
const MOVES = {
  'articulation.mag': 1.6,
  'fermata.inkGap': 3.0,
  'ornament.inkGap': 3.0,
  'ornament.wavyAmplitude': 0.9,
  'octaveShift.gapAboveStaff': 9.0,
  'hairpin.spread': 3.0,
  'timeSignature.symbolBaseline': -4,
  'measure.trailingMargin': 6,
  'measure.minWidth': 20,
  'header.clefAdvance': 8,
  'barlineSpacing.barNoteDistance': 3,
  'note.accidentalColumnClearance': 0.5,
  'note.ledgerLineLength': 4.0,
  'note.stemWidth': 0.3,
};

describe('the style probe fixture', () => {
  test('renders without a style complaint', () => {
    const { diagnostics } = NE.renderFromMusicXml(XML, { domParser: testDomParser() });
    const style = diagnostics.filter((d) => d.path?.startsWith('style.'));
    assert.equal(style.length, 0, `style complaints: ${style.map((d) => d.path).join(', ')}`);
  });

  for (const [path, value] of Object.entries(MOVES)) {
    const [section, field] = path.split('.');
    test(`style.${path} reaches the ink`, () => {
      const svg = renderWith({ [section]: { [field]: value } });
      assert.notEqual(svg, BASE, `style.${path} was accepted and drew the house picture anyway`);
    });
  }

  test('the house style is unchanged by a knob left alone', () => {
    assert.equal(renderWith({}), BASE);
  });
});

/**
 * PLAN N.4: a knob must move its own ink and nothing else.
 *
 * "It changed the SVG" is a weak proof -- an override that reflowed the
 * whole page would pass it. The strong statement is that the page still
 * contains the same marks: the same glyphs in the same order, and the same
 * number of lines, paths and rects. Only the geometry and the weights of
 * those marks may differ. That is what separates "this knob is read" from
 * "this knob perturbed the layout".
 */
function glyphSequence(svg) {
  return [...svg.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
}

/** Counts of the primitive shapes, which no style override may add or drop. */
function shapeCounts(svg) {
  const count = (tag) => (svg.match(new RegExp(`<${tag}[ >]`, 'g')) ?? []).length;
  return { line: count('line'), path: count('path'), rect: count('rect') };
}

describe('a knob moves its own ink and leaves the rest of the page alone', () => {
  test('the probe fixture has a page worth protecting', () => {
    // A fixture that drew one note would make the invariance below trivial.
    const glyphs = glyphSequence(BASE);
    assert.ok(glyphs.length > 20, `only ${glyphs.length} glyphs to compare`);
    assert.ok(shapeCounts(BASE).line > 5, 'the staff lines are drawn');
  });

  for (const [path, value] of Object.entries(MOVES)) {
    const [section, field] = path.split('.');
    test(`style.${path} changes the ink, not the content`, () => {
      const svg = renderWith({ [section]: { [field]: value } });
      assert.notEqual(svg, BASE, 'the override drew the house picture');
      assert.deepEqual(
        glyphSequence(svg),
        glyphSequence(BASE),
        'the same glyphs must still be there, in the same order',
      );
      assert.deepEqual(
        shapeCounts(svg),
        shapeCounts(BASE),
        'no line, path or rect may appear or vanish',
      );
    });
  }
});
