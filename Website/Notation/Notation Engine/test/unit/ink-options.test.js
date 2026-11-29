import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(__dirname, '..', '..', 'src');
const RENDER = path.join(SRC, 'render');

const NE = loadEngine();

/**
 * The pair every drawing call is handed, declared once.
 *
 * Twenty-two `render/` option interfaces each spelled out `color` and
 * `fontFamily`. The typing was never the problem -- the disagreement was:
 * a `fontFamily` documented in one file as the music font and in another
 * as the text font means a caller can pass the wrong one and every type
 * still checks. One declaration, and the two files that actually choose
 * (music vs prose) say which they mean.
 */
describe('ink options: one declaration', () => {
  const files = fs
    .readdirSync(RENDER)
    .filter((name) => name.endsWith('.ts') && name !== 'ink.ts')
    .map((name) => ({
      name,
      text: fs
        .readFileSync(path.join(RENDER, name), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/\/\/[^\n]*/g, ' '),
    }));

  test('no render module declares its own color + fontFamily pair', () => {
    const offenders = files
      .filter(
        ({ text }) =>
          /readonly color: string;/.test(text) && /readonly fontFamily: string;/.test(text),
      )
      .map(({ name }) => name);
    assert.deepEqual(offenders, [], `re-declared the ink pair in: ${offenders.join(', ')}`);
  });

  test('the option interfaces that are only an ink pair ARE InkOptions', () => {
    const aliasOf = (name, type) => {
      const file = files.find((entry) => entry.name === name);
      assert.ok(file, `${name} is missing`);
      assert.match(file.text, new RegExp(`export type ${type} = InkOptions;`));
    };
    aliasOf('glyph.ts', 'DrawGlyphOptions');
    aliasOf('system.ts', 'RenderBraceOptions');
    aliasOf('tremolo.ts', 'RenderTremoloOptions');
    aliasOf('tuplet.ts', 'RenderTupletNumberOptions');
  });

  test('the interfaces that add fields extend it', () => {
    const extendsInk = (name, type) => {
      const file = files.find((entry) => entry.name === name);
      assert.ok(file, `${name} is missing`);
      assert.match(
        file.text,
        new RegExp(`export interface ${type} extends InkOptions \\{`),
        `${type} should extend InkOptions`,
      );
    };
    extendsInk('clef.ts', 'RenderClefOptions');
    extendsInk('barline.ts', 'RenderBarlineOptions');
    extendsInk('barline.ts', 'RenderBarNumberOptions');
    extendsInk('flag.ts', 'RenderFlagOptions');
    extendsInk('key-signature.ts', 'RenderKeySignatureOptions');
    extendsInk('key-signature.ts', 'RenderCancellationOptions');
    extendsInk('time-signature.ts', 'RenderTimeSignatureOptions');
    extendsInk('augmentation-dot.ts', 'RenderDotsOptions');
    extendsInk('octave-shift.ts', 'RenderOctaveShiftOptions');
    extendsInk('volta.ts', 'RenderVoltaOptions');
    extendsInk('volta.ts', 'RenderRepeatCountOptions');
    extendsInk('lyric.ts', 'RenderLyricRowOptions');
    extendsInk('tab.ts', 'RenderTabNumberOptions');
    extendsInk('text.ts', 'RenderTextOptions');
    extendsInk('expression-mark.ts', 'RenderWordsOptions');
    extendsInk('expression-mark.ts', 'RenderRehearsalMarkOptions');
    extendsInk('glyph.ts', 'GlyphAtPointOptions');
    extendsInk('glyph.ts', 'DrawTextScaledGlyphOptions');
  });

  test('every renderer still draws with the colour and font it was handed', () => {
    const ink = { color: '#123456', fontFamily: 'Bravura' };
    const clef = NE.renderClef(NE.TREBLE_CLEF, { x: 0, y: 0, ...ink });
    assert.match(clef, /fill="#123456"/);
    assert.match(clef, /font-family="Bravura"/);
    const brace = NE.renderBrace(NE.computeBraceShape(0, 12), ink);
    assert.match(brace, /fill="#123456"/);
    assert.match(brace, /font-family="Bravura"/);
  });
});
