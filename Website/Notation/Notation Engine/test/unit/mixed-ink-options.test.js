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
 * A mark that is half glyph, half words gets its two fonts named once.
 *
 * A chord symbol and a metronome mark are the only two things this engine
 * draws that mix the SMuFL font with the text font on one baseline. Each
 * used to declare `musicFont`, `textFont`, `fontSize` and `color` itself.
 * The risk is specific: the two fonts are both `string`, so a caller that
 * swaps them compiles, and the score renders a `C` in Bravura with a `#`
 * in Manrope.
 */
describe('mixed ink: one declaration', () => {
  const read = (name) =>
    fs
      .readFileSync(path.join(RENDER, name), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/\/\/[^\n]*/g, ' ');

  test('only ink.ts declares the two-font pair', () => {
    const offenders = fs
      .readdirSync(RENDER)
      .filter((name) => name.endsWith('.ts') && name !== 'ink.ts')
      .filter((name) => {
        const text = read(name);
        return /readonly musicFont: string;/.test(text) && /readonly textFont: string;/.test(text);
      });
    assert.deepEqual(offenders, [], `re-declared the font pair in: ${offenders.join(', ')}`);
  });

  test('the chord symbol is exactly the mixed pair', () => {
    assert.match(
      read('chord-symbol.ts'),
      /export type RenderChordSymbolOptions = MixedInkOptions;/,
    );
  });

  test('the metronome mark extends it rather than respelling it', () => {
    assert.match(
      read('metronome.ts'),
      /export interface RenderMetronomeMarkOptions extends MixedInkOptions \{/,
    );
  });

  test('both renderers still use each font for the part it belongs to', () => {
    const metronome = NE.renderMetronomeMark('metNoteQuarterUp', undefined, 120, {
      x: 0,
      y: 0,
      color: '#000000',
      musicFont: 'Bravura',
      textFont: 'Manrope',
      fontSize: 2,
      noteToEqualsGap: 0.2,
    });
    assert.match(metronome, /font-family="Bravura"/);
    assert.match(metronome, /font-family="Manrope"/);
  });
});
