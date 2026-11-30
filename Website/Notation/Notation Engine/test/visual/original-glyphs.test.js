import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';
import { chromium, FIXTURES_DIR, screenshot, inkFraction } from '../helpers/browser.js';

/**
 * Part W.8: the test that would have caught Integration M for the right
 * reason.
 *
 * Every other Part W test checks markup. This one loads a page with **no
 * font at all** -- no `@font-face`, nothing to fall back to -- renders a
 * score from this engine's own glyph geometry, and asks a real browser
 * whether ink appeared. If our artwork is wrong, missing, or drawn
 * off-page, this is the only test in the suite that notices.
 *
 * The score deliberately exercises the families that are drawn today:
 * a bass clef, a flat, a filled notehead, a half rest and a 4/4
 * signature. Glyphs that are still `planned` fall back to the font, and
 * a page with no font shows those as blank -- so the assertions are about
 * ink *existing* and being where the music is, not about a pixel count
 * matching the font's.
 */
const NE = loadEngine();
const domParser = testDomParser();

const SCORE = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>1</divisions>
        <key><fifths>-1</fifths></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
        <clef><sign>F</sign><line>4</line></clef>
      </attributes>
      <note>
        <pitch><step>B</step><alter>-1</alter><octave>3</octave></pitch>
        <duration>1</duration><type>quarter</type>
      </note>
      <note>
        <pitch><step>D</step><octave>3</octave></pitch>
        <duration>1</duration><type>quarter</type>
      </note>
      <note><rest/><duration>2</duration><type>half</type></note>
    </measure>
  </part>
</score-partwise>`;

const drawn = () =>
  NE.renderFromMusicXml(SCORE, { domParser, config: { glyphs: { source: 'original' } } });

const skip = chromium === undefined ? 'no Chromium found (set CHROMIUM_PATH to run this)' : false;

describe('Part W.8: our own glyphs draw with no font loaded', { skip }, () => {
  test('the score puts ink on a page that has no music font', () => {
    const { svg } = drawn();
    const image = screenshot(svg, { width: 900, height: 400, font: null });
    const ink = inkFraction(image);
    assert.ok(
      ink > 0.001,
      `only ${(ink * 100).toFixed(3)}% ink without a font -- the artwork did not draw`,
    );
    assert.ok(ink < 0.5, `${(ink * 100).toFixed(1)}% of the page is dark -- that is not notation`);
  });

  test('the ink is where the music is, and below the SVG stays blank', () => {
    const { svg } = drawn();
    const image = screenshot(svg, { width: 900, height: 800, font: null });
    const top = inkFraction(image, { x0: 0, y0: 0, x1: 1, y1: 0.4 });
    const bottom = inkFraction(image, { x0: 0, y0: 0.6, x1: 1, y1: 1 });
    assert.ok(top > 0.001, `the music's own half is blank (${(top * 100).toFixed(3)}%)`);
    assert.equal(bottom, 0, 'ink appeared below the SVG entirely');
  });

  test('our glyphs are the same order of magnitude of ink as the font s', () => {
    // A drawn notehead that came out as a sliver, or a clef at ten times
    // the size, would still put ink on the page. Comparing against the
    // font render of the same score catches gross scale errors without
    // pinning any pixel to any particular design.
    const { svg } = drawn();
    const ours = inkFraction(screenshot(svg, { width: 900, height: 400, font: null }));
    const font = inkFraction(
      screenshot(NE.renderFromMusicXml(SCORE, { domParser }).svg, {
        width: 900,
        height: 400,
      }),
    );
    assert.ok(font > 0);
    const ratio = ours / font;
    assert.ok(
      ratio > 0.3 && ratio < 3,
      `our ink is ${ratio.toFixed(2)}x the font's -- a glyph is probably the wrong size`,
    );
  });

  test('every fixture that asks for drawn artwork puts ink on a fontless page', () => {
    // A fixture that draws no glyph at all (an empty part) has nothing to
    // show, so it is excluded by measurement rather than by name. Any
    // fixture that does ask for artwork we have drawn must draw it.
    const names = fs.readdirSync(FIXTURES_DIR).filter((name) => name.endsWith('.musicxml'));
    const blank = [];
    for (const name of names) {
      const xml = fs.readFileSync(path.join(FIXTURES_DIR, name), 'utf8');
      const uses = new Map();
      NE.setGlyphUseRecorder((glyph, used) => uses.set(glyph, used));
      const { svg } = NE.renderFromMusicXml(xml, {
        domParser,
        config: { glyphs: { source: 'original' } },
      });
      NE.setGlyphUseRecorder(undefined);
      if (![...uses.values()].includes('original')) continue;
      if (inkFraction(screenshot(svg, { width: 900, height: 400, font: null })) === 0)
        blank.push(name);
    }
    assert.deepEqual(blank, [], 'these fixtures drew nothing without a font');
  });

  test('glyph-families.musicxml asks for one of every drawn family, and gets it', () => {
    const xml = fs.readFileSync(path.join(FIXTURES_DIR, 'glyph-families.musicxml'), 'utf8');
    const uses = new Map();
    NE.setGlyphUseRecorder((glyph, used) => uses.set(glyph, used));
    const { svg } = NE.renderFromMusicXml(xml, {
      domParser,
      config: { glyphs: { source: 'original' } },
    });
    NE.setGlyphUseRecorder(undefined);

    // One representative per family, by SMuFL name: if a renderer stops
    // threading the source, the family it draws goes back to the font and
    // this fails on that family by name.
    for (const glyph of [
      'gClef',
      'noteheadBlack',
      'noteheadHalf',
      'accidentalSharp',
      'timeSig4',
      'restQuarter',
      'restHalf',
      'articStaccatoBelow',
      'augmentationDot',
    ]) {
      assert.equal(uses.get(glyph), 'original', `${glyph} did not come from our artwork`);
    }
    assert.ok(inkFraction(screenshot(svg, { width: 900, height: 400, font: null })) > 0.001);
  });
});
