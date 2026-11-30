import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RENDER = path.join(__dirname, '..', '..', 'src', 'render');

const NE = loadEngine();

/**
 * A stroked line is a colour and a width, declared once.
 *
 * Twelve `render/` option interfaces spelled that pair out themselves --
 * and each one carried its own comment saying the width comes from
 * `lineWidth()`, so a file's `<line-width>` and `minStrokeWidth` both
 * apply. Twelve copies of a rule is twelve chances for one to be skipped:
 * a stem that ignores the file's width looks correct until a score asks
 * for a thinner one.
 */
describe('line ink: one declaration', () => {
  const read = (name) =>
    fs
      .readFileSync(path.join(RENDER, name), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/\/\/[^\n]*/g, ' ');

  const files = fs
    .readdirSync(RENDER)
    .filter((name) => name.endsWith('.ts') && name !== 'stroke.ts')
    .map((name) => ({ name, text: read(name) }));

  test('no render module declares its own color + thickness pair', () => {
    const offenders = files
      .filter(
        ({ text }) =>
          /readonly color: string;/.test(text) && /readonly thickness: number;/.test(text),
      )
      .map(({ name }) => name);
    assert.deepEqual(offenders, [], `re-declared the line pair in: ${offenders.join(', ')}`);
  });

  test('the option interfaces that are only a line pair ARE LineInkOptions', () => {
    const aliasOf = (name, type) => {
      assert.match(
        read(name),
        new RegExp(`export type ${type} = LineInkOptions;`),
        `${type} in ${name} should be a LineInkOptions alias`,
      );
    };
    aliasOf('arpeggio.ts', 'RenderArpeggioOptions');
    aliasOf('hairpin.ts', 'RenderHairpinOptions');
    aliasOf('pedal.ts', 'RenderPedalLineOptions');
    aliasOf('tuplet.ts', 'RenderTupletBracketOptions');
    aliasOf('lyric.ts', 'RenderExtenderLineOptions');
  });

  test('the interfaces that add fields extend it', () => {
    const extendsLine = (name, type) => {
      assert.match(
        read(name),
        new RegExp(`export interface ${type} extends LineInkOptions \\{`),
        `${type} in ${name} should extend LineInkOptions`,
      );
    };
    extendsLine('slide.ts', 'RenderSlideOptions');
    extendsLine('stem.ts', 'RenderStemOptions');
    extendsLine('beam.ts', 'RenderBeamOptions');
    extendsLine('bracket.ts', 'BracketLinesOptions');
    extendsLine('cursor.ts', 'RenderCursorOptions');
    extendsLine('ledger-line.ts', 'RenderLedgerLinesOptions');
  });

  test('a stroked line still draws with the width and colour it was handed', () => {
    const line = NE.renderExtenderLine(
      { startX: 0, y: 3, endX: 4 },
      { color: '#123456', thickness: 0.16 },
    );
    assert.match(line, /stroke="#123456"/);
    assert.match(line, /stroke-width="0.16"/);
  });
});
