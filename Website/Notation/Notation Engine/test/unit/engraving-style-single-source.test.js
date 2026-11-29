import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(__dirname, '..', '..', 'src');

const NE = loadEngine();
const STYLE = NE.NotationDefaults.ENGRAVING_STYLE;

/** Every `group.key` and bare `key` the table declares. */
function leavesOf(table) {
  const out = [];
  for (const [name, value] of Object.entries(table)) {
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      for (const key of Object.keys(value)) out.push(`${name}.${key}`);
    } else {
      out.push(name);
    }
  }
  return out;
}

/** Every file under src/, comments stripped so a doc mention is not a use. */
function sourceText() {
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.ts')) files.push(full);
    }
  };
  walk(SRC);
  return files
    .map((f) =>
      fs
        .readFileSync(f, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/\/\/[^\n]*/g, ' '),
    )
    .join('\n');
}

/**
 * The keys that are deliberately not read by the renderer.
 *
 * One entry, and it has to earn its place: `spatiumMm` is a physical
 * measure the engine never converts to or from. It exists so a host that
 * places the drawing on paper has the scale to hand -- documenting a
 * number is not the same as a renderer failing to use one.
 */
const NOT_FOR_THE_RENDERER = new Set(['spatiumMm']);

/** Keys a file pulls out by destructuring, e.g. `const { clefAdvance } = ENGRAVING_STYLE.header;`. */
function destructuredFrom(source, group) {
  const names = new Set();
  let at = 0;
  while ((at = source.indexOf(`ENGRAVING_STYLE.${group}`, at)) !== -1) {
    const binding = /\{([^{}]*)\}\s*=\s*$/.exec(source.slice(Math.max(0, at - 400), at));
    if (binding) {
      for (const part of binding[1].split(',')) {
        const name = part.split(':')[0].trim();
        if (name) names.add(`${group}.${name}`);
      }
    }
    at += 1;
  }
  return names;
}

/**
 * The style table's own promise, enforced.
 *
 * Its header says each number is written down once and read by the
 * renderer. A key nothing reads is the opposite: a published value that
 * looks authoritative and decides nothing, which is worse than absent
 * because a reader tunes it and the page does not move. This test is what
 * keeps that from creeping back -- it caught sixteen such keys.
 */
describe('engraving style: one source of truth', () => {
  const source = sourceText();
  const groups = new Set(
    leavesOf(STYLE)
      .filter((leaf) => leaf.includes('.'))
      .map((leaf) => leaf.split('.')[0]),
  );
  const pulled = new Set([...groups].flatMap((group) => [...destructuredFrom(source, group)]));

  test('every key in the table is read somewhere in src', () => {
    const unread = leavesOf(STYLE).filter((leaf) => {
      if (NOT_FOR_THE_RENDERER.has(leaf)) return false;
      if (pulled.has(leaf)) return false;
      const dot = leaf.indexOf('.');
      if (dot === -1) return !new RegExp(`ENGRAVING_STYLE\\.${leaf}\\b`).test(source);
      return !new RegExp(`ENGRAVING_STYLE\\.${leaf}\\b`).test(source);
    });
    assert.deepEqual(unread, [], `unread style keys: ${unread.join(', ')}`);
  });

  test('a slur and a tie are drawn by one shared lens', () => {
    const shape = { startX: 0, endX: 6, y: 0, side: 'above', bulgeHeight: 1 };
    const options = { color: '#000000', midpointThickness: STYLE.slur.midWidth };
    assert.equal(NE.renderSlur(shape, options), NE.renderTie(shape, options));
  });

  test('the tie peak thickness is the slur peak thickness', () => {
    assert.equal(STYLE.slur.midWidth, NE.getEngravingDefault('tieMidpointThickness'));
  });
});
