import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(__dirname, '..', '..', 'src');

/** Every .ts file under src, comments stripped so a doc mention is not a declaration. */
function sources() {
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.ts')) files.push(full);
    }
  };
  walk(SRC);
  return files.map((file) => ({
    file: path.relative(SRC, file),
    text: fs
      .readFileSync(file, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/\/\/[^\n]*/g, ' '),
  }));
}

/**
 * The vocabularies that are the same words wherever they are spoken.
 *
 * "Up or down" and "above or below" are not each module's own opinion --
 * they are two answers, and every module that asks the question is asking
 * the same one. They were declared eight times over: a stem, a beam and
 * an arpeggio each spelled `'up' | 'down'`, and an arc, an articulation,
 * a fermata and an octave bracket each spelled `'above' | 'below'`.
 *
 * The NAMES stay (`StemDirection`, `ArcSide`, ...), because "which way a
 * stem points" and "which way an arc bulges" are different questions. Only
 * the answer is shared, so this test checks the answers and not the names.
 */
describe('direction vocabularies: one declaration each', () => {
  const all = sources();

  test('up/down is declared once, in core/direction.ts', () => {
    const offenders = all
      .filter(({ file }) => file !== path.join('core', 'direction.ts'))
      .filter(({ text }) => /export type \w+ = 'up' \| 'down';/.test(text))
      .map(({ file }) => file);
    assert.deepEqual(offenders, [], `re-declared 'up' | 'down' in: ${offenders.join(', ')}`);
  });

  test('above/below is declared once, in core/direction.ts', () => {
    const offenders = all
      .filter(({ file }) => file !== path.join('core', 'direction.ts'))
      .filter(({ text }) => /export type \w+ = 'above' \| 'below';/.test(text))
      .map(({ file }) => file);
    assert.deepEqual(offenders, [], `re-declared 'above' | 'below' in: ${offenders.join(', ')}`);
  });

  test('the eight names that used to own the vocabulary still exist, as aliases', () => {
    const direction = all.find(({ file }) => file === path.join('core', 'direction.ts'));
    assert.ok(direction, 'core/direction.ts is missing');
    assert.match(direction.text, /export type VerticalDirection = 'up' \| 'down';/);
    assert.match(direction.text, /export type VerticalSide = 'above' \| 'below';/);

    const expected = [
      ['core/note.ts', 'FermataPlacement', 'VerticalSide'],
      ['core/note.ts', 'ArpeggioDirection', 'VerticalDirection'],
      ['geometry/beam-shape.ts', 'BeamDirection', 'VerticalDirection'],
      ['geometry/stem.ts', 'StemDirection', 'VerticalDirection'],
      ['notation-defaults/drum-kit.ts', 'StemDirection', 'VerticalDirection'],
      ['geometry/arc.ts', 'ArcSide', 'VerticalSide'],
      ['geometry/articulation.ts', 'ArticulationSide', 'VerticalSide'],
      ['geometry/octave-shift.ts', 'OctaveShiftSide', 'VerticalSide'],
    ];
    for (const [file, name, base] of expected) {
      const found = all.find((entry) => entry.file === file);
      assert.ok(found, `${file} is missing`);
      assert.match(
        found.text,
        new RegExp(`export type ${name} = ${base};`),
        `${file}: ${name} should alias ${base}`,
      );
    }
  });

  test('core/direction.ts imports nothing, so any layer may read it', () => {
    const direction = all.find(({ file }) => file === path.join('core', 'direction.ts'));
    assert.doesNotMatch(
      direction.text,
      /\bimport\b/,
      'core/direction.ts must stay dependency-free',
    );
  });
});
