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

/**
 * Keys a file pulls out by destructuring, e.g. `const { clefAdvance } = ENGRAVING_STYLE.header;`
 * or, since the renderer reads the RESOLVED table, `const { braceDistance } = theme.style.staff;`.
 */
function destructuredFrom(source, group) {
  const names = new Set();
  // Both spellings are searched in ONE walk: `ENGRAVING_STYLE.staff` is the
  // default table, `.style.staff` the resolved one the renderer reads.
  const needles = [`ENGRAVING_STYLE.${group}`, `style.${group}`];
  let at = 0;
  for (;;) {
    const hits = needles.map((needle) => source.indexOf(needle, at)).filter((hit) => hit !== -1);
    if (hits.length === 0) break;
    const next = Math.min(...hits);
    const binding = /\{([^{}]*)\}\s*=\s*$/.exec(source.slice(Math.max(0, next - 400), next));
    if (binding) {
      for (const part of binding[1].split(',')) {
        const name = part.split(':')[0].trim();
        if (name) names.add(`${group}.${name}`);
      }
    }
    at = next + 1;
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

  /**
   * Whether the drawing code names this leaf. The renderer reads the
   * RESOLVED table (`theme.style`), not the default one, so a reader is
   * `ENGRAVING_STYLE.staff.braceDistance` OR `theme.style.staff.braceDistance`
   * -- both spell the leaf out, and the second is the one a host override
   * actually reaches.
   */
  const isRead = (leaf) => {
    const escaped = leaf.replace(/\./g, '\\.');
    // A reader either names the leaf on the table (`ENGRAVING_STYLE.staff.x`,
    // `theme.style.staff.x`) or looks it up by NAME (`'stroke.staff'` in
    // STROKE_STYLE_PATHS, `styleValueAt(style, 'header.x')`).
    return (
      new RegExp(`(?:ENGRAVING_STYLE|\\bstyle)\\.${escaped}\\b`).test(source) ||
      source.includes(`'${leaf}'`) ||
      source.includes(`\`${leaf}\``)
    );
  };
  /** The knobs `config/style.ts` already documents as unread, with reasons. */
  const documentedUnread = new Set(Object.keys(NE.UNWIRED_STYLE_PATHS));

  test('every key in the table is read somewhere in src', () => {
    const unread = leavesOf(STYLE).filter((leaf) => {
      if (NOT_FOR_THE_RENDERER.has(leaf)) return false;
      if (documentedUnread.has(leaf)) return false;
      if (pulled.has(leaf)) return false;
      return !isRead(leaf);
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
