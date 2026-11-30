import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();
const xml = fs.readFileSync(
  new URL('../fixtures/musicxml/simple-single-voice.musicxml', import.meta.url),
  'utf8',
);

const render = (config) =>
  NE.renderFromMusicXml(xml, { domParser, ...(config === undefined ? {} : { config }) });

const codes = (diagnostics) => [...diagnostics].map((d) => d.code);

// Bravura's answers, captured once: a provider must answer from its OWN
// font, so it cannot call getGlyph/getEngravingDefault -- those consult the
// active provider, and a provider that forwards to them calls itself.
const BRAVURA = NE.musicFontMetricsFor('Bravura');

function provider(fontName, verified) {
  return {
    fontName,
    fontVersion: '1.0',
    verified,
    glyph: (name) => BRAVURA.glyph(name),
    engravingDefault: (key) => BRAVURA.engravingDefault(key),
    engravingDefaults: () => BRAVURA.engravingDefaults(),
  };
}

describe('one metrics provider per music font', () => {
  test('the bundled font is a registered, verified provider', () => {
    const names = NE.registeredMusicFontMetrics().map((p) => p.fontName);
    assert.ok(names.includes('Bravura'), `Bravura is registered, got ${names.join(', ')}`);
    assert.equal(NE.musicFontMetricsFor('Bravura').verified, true);
    assert.equal(NE.activeMusicFontMetrics().fontName, 'Bravura', 'Bravura is the default');
  });

  test('a font with no registered metrics still warns, and still draws Bravura geometry', () => {
    const { diagnostics } = render({ fonts: { musicFont: 'Unheard Of' } });
    assert.ok(codes(diagnostics).includes('MUSIC_FONT_METRICS'));
    assert.equal(NE.activeMusicFontMetrics().fontName, 'Bravura', 'no provider, so Bravura stays');
  });

  test('a registered verified provider draws with its own metrics and earns no diagnostic', () => {
    NE.registerMusicFontMetrics(provider('Measured Font', true));
    const { diagnostics, svg } = render({ fonts: { musicFont: 'Measured Font' } });
    assert.ok(!codes(diagnostics).includes('MUSIC_FONT_METRICS'));
    assert.ok(!codes(diagnostics).includes('MUSIC_FONT_METRICS_UNVERIFIED'));
    assert.ok(
      svg.includes('font-family="Measured Font"'),
      'the glyphs are drawn in the asked-for font',
    );
  });

  test('a registered but unverified provider says so', () => {
    NE.registerMusicFontMetrics(provider('Assumed Font', false));
    const { diagnostics } = render({ fonts: { musicFont: 'Assumed Font' } });
    assert.ok(codes(diagnostics).includes('MUSIC_FONT_METRICS_UNVERIFIED'));
    assert.ok(!codes(diagnostics).includes('MUSIC_FONT_METRICS'), 'one diagnostic, not two');
  });

  test('the provider a render selected does not leak into the next render', () => {
    NE.registerMusicFontMetrics(provider('Measured Font', true));
    render({ fonts: { musicFont: 'Measured Font' } });
    assert.equal(NE.activeMusicFontMetrics().fontName, 'Measured Font');
    render();
    assert.equal(
      NE.activeMusicFontMetrics().fontName,
      'Bravura',
      'a plain render starts from Bravura',
    );
  });

  test('glyph lookups follow the active provider', () => {
    const marker = {
      ...provider('Marker Font', true),
      glyph: (name) =>
        name === 'noteheadBlack'
          ? {
              name,
              codepoint: 'U+E0A4',
              char: '\uE0A4',
              description: 'black notehead',
              advanceWidth: 99,
            }
          : BRAVURA.glyph(name),
    };
    NE.registerMusicFontMetrics(marker);
    assert.equal(NE.selectMusicFontMetrics('Marker Font').fontName, 'Marker Font');
    assert.equal(NE.getGlyph('noteheadBlack').advanceWidth, 99, 'the provider answers');
    NE.resetMusicFontMetrics();
    assert.notEqual(NE.getGlyph('noteheadBlack').advanceWidth, 99, 'and Bravura answers again');
  });

  test('a missing glyph names the font whose metrics were active', () => {
    NE.registerMusicFontMetrics({
      ...provider('Empty Font', true),
      glyph: () => undefined,
    });
    NE.selectMusicFontMetrics('Empty Font');
    assert.throws(() => NE.requireGlyph('noteheadBlack', 'notehead'), /Empty Font/);
    NE.resetMusicFontMetrics();
  });
});
