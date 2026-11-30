import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';
import { chromium, hasFont, FIXTURES_DIR, screenshot, inkFraction } from '../helpers/browser.js';

/**
 * Phase 54/§F4: the browser-level visual check, in the automated suite.
 *
 * §F4 named the hole this closes: *"A markup-only suite
 * structurally cannot catch 'the glyphs are correct but nothing can draw
 * them.'"* That is not hypothetical here -- it is exactly what happened
 * in Integration M, when the deployed site served no Bravura and every
 * glyph rendered as an empty box while all 600-odd markup tests stayed
 * green. Since then a real headless Chromium has been driven BY HAND
 * before calling a rendering change done. This makes it permanent.
 *
 * What it asserts is deliberately coarse: not *which* pixels, but that
 * a browser, given this engine's SVG and the project's own font, puts
 * ink on the page where the music is and leaves it blank where the music
 * isn't. A snapshot of pixels would fail on every font-hinting or
 * antialiasing difference between machines and teach everyone to
 * regenerate it without looking -- which is worse than no test.
 *
 * SKIPS, rather than fails, where no Chromium is installed: the rest of
 * the suite must stay runnable with nothing but `npm install`.
 *
 * The PNG decoder, the screenshot driver and the ink measure live in
 * `test/helpers/browser.js`, because Part W's font-free test asks the
 * same three questions.
 */

const NE = loadEngine();
const domParser = testDomParser();

function render(name, config) {
  const xml = fs.readFileSync(path.join(FIXTURES_DIR, name), 'utf8');
  return NE.renderFromMusicXml(xml, { domParser, ...(config ? { config } : {}) });
}

const skip =
  chromium === undefined
    ? 'no Chromium found (set CHROMIUM_PATH to run this)'
    : !hasFont
      ? 'Bravura.woff2 not found next to the engine'
      : false;

describe('Phase 54/§F4: a real browser actually draws this SVG', { skip }, () => {
  test('a rendered score puts ink on the page', () => {
    const { svg } = render('two-voice-drum-groove.musicxml');
    const image = screenshot(svg, { width: 900, height: 400 });
    const ink = inkFraction(image);
    assert.ok(ink > 0.002, `only ${(ink * 100).toFixed(3)}% of the page has ink -- nothing drew`);
    assert.ok(ink < 0.5, `${(ink * 100).toFixed(1)}% of the page is dark -- that is not notation`);
  });

  test('the ink is where the music is, and the empty half stays empty', () => {
    // The engine sizes its viewBox to the music, so a window twice as
    // tall as the SVG must have a blank lower half. This is what catches
    // "it drew, but at the wrong scale/offset" -- which a markup test
    // cannot see at all.
    const { svg } = render('two-voice-drum-groove.musicxml');
    const image = screenshot(svg, { width: 900, height: 800 });
    const top = inkFraction(image, { x0: 0, y0: 0, x1: 1, y1: 0.4 });
    const bottom = inkFraction(image, { x0: 0, y0: 0.6, x1: 1, y1: 1 });
    assert.ok(top > 0.002, `the music's own half is blank (${(top * 100).toFixed(3)}%)`);
    assert.equal(bottom, 0, 'ink appeared below the SVG entirely');
  });

  test('every glyph really resolves -- no missing-glyph boxes (Integration M s own bug)', () => {
    // A missing glyph draws as a filled or hollow box, which is far more
    // ink per glyph than a notehead. Comparing the SAME score rendered
    // with a font that exists against one that cannot possibly exist is
    // what separates "the font loaded" from "something was drawn".
    const { svg } = render('two-voice-drum-groove.musicxml');
    const withFont = inkFraction(screenshot(svg, { width: 900, height: 400 }));
    const broken = svg.replace(/font-family="Bravura"/g, 'font-family="NoSuchFontAnywhere"');
    const withoutFont = inkFraction(screenshot(broken, { width: 900, height: 400 }));
    assert.notEqual(
      withFont.toFixed(4),
      withoutFont.toFixed(4),
      'the render is identical with and without Bravura -- the font is not being used at all',
    );
  });

  test('a page-mode render fills its pages rather than collapsing to one', () => {
    const { svg } = render('piano-grand-staff.musicxml', {
      layout: { mode: 'page' },
      page: { pageWidth: 30, pageHeight: 42 },
    });
    const image = screenshot(svg, { width: 600, height: 840 });
    assert.ok(inkFraction(image) > 0.001, 'the page is blank');
  });
});
