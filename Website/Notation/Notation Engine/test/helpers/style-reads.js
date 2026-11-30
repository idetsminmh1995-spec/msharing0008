import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * One detector for "does the engine actually read this style knob?", shared
 * by the coverage test and the single-source test so the two can never
 * disagree about what counts as a reader.
 *
 * A knob is read when a drawing pass names it. There are four spellings,
 * and all four are real reads:
 *
 *   - the table itself: `ENGRAVING_STYLE.header.clefLeftMargin`;
 *   - a resolved style table: `style.header.clefLeftMargin`, `theme.style...`;
 *   - a destructured binding: `const { clefLeftMargin } = style.header`;
 *   - a path string: `styleValueAt(style, 'header.clefLeftMargin')`.
 *
 * The spellings that do NOT count are the load-time copies:
 * `const GAP = ENGRAVING_STYLE.marks.tempoGap;` freezes the value before a
 * host's override exists, so the page never moves -- the same defect as a
 * missing reader, one step later.
 */
export function engineSources(root) {
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(path);
        continue;
      }
      if (!entry.name.endsWith('.ts')) continue;
      // The table declares every name; `style.ts` holds the unread list and
      // the resolver, so counting either as a reader would make this a no-op.
      if (path.endsWith('notation-defaults/engraving-style.ts')) continue;
      if (path.endsWith('config/style.ts')) continue;
      out.push({ path, text: readFileSync(path, 'utf8') });
    }
  };
  walk(join(root, 'src'));
  return out;
}

/** The same sources with comments stripped, so a doc mention is not a use. */
export function strippedSource(sources) {
  return sources
    .map((source) => source.text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, ' '))
    .join('\n');
}

/**
 * The names a file pulls out of a group by destructuring, e.g.
 * `const { clefAdvance, timeSignatureAdvance } = style.header;`.
 *
 * The receiver is not fixed. A render reads `theme.style.slide`, an option
 * table reads `(options.style ?? ENGRAVING_STYLE).slide`, and a local copy
 * reads `timeStyle`, which was itself taken from `.timeSignature`. All of
 * them name the same leaves, so a binding counts when its right-hand side
 * ends in the group -- either directly, or through a variable that was
 * assigned from it.
 */
function destructuredFrom(source, group) {
  const names = new Set();
  const add = (block) => {
    for (const part of block.split(',')) {
      const name = part.split(':')[0].split('=')[0].trim();
      if (name) names.add(`${group}.${name}`);
    }
  };

  // `const { a, b } = <anything>.group` -- across newlines, since a long
  // binding list is usually wrapped.
  const direct = new RegExp(`\\{([^{}]*)\\}\\s*=\\s*[^;{}]*\\.${group}\\b`, 'g');
  let match;
  while ((match = direct.exec(source)) !== null) add(match[1]);

  // `const local = <anything>.group` then `const { a, b } = local`.
  const holders = new Set();
  const assigned = new RegExp(`\\b(\\w+)\\s*=\\s*[^;{}]*\\.${group}\\b`, 'g');
  while ((match = assigned.exec(source)) !== null) holders.add(match[1]);
  for (const holder of holders) {
    const indirect = new RegExp(`\\{([^{}]*)\\}\\s*=\\s*${holder}\\b`, 'g');
    while ((match = indirect.exec(source)) !== null) add(match[1]);
  }

  return names;
}

/**
 * A line that only copies a leaf into a module constant. It is excluded
 * before matching, so a frozen copy can never pass for a read.
 */
const COPY_ONLY = /^[^\n]*=\s*ENGRAVING_STYLE\.\w+\.\w+\s*;[^\n]*$/gm;

/**
 * Whether any drawing pass reads `group.key`.
 *
 * `leaf` is the right unit: every spelling above spells the leaf out, and a
 * line that only copies the table value into a module constant is excluded
 * by `COPY_ONLY`.
 *
 * `aliases` maps a superseded spelling to the canonical one it sets, so an
 * alias is "read" exactly when its target is: `note.stemWidth` moves the
 * page because it sets `stroke.stem`, and nothing reads the old name.
 */
export function makeStyleReader(sources, groups, aliases = {}) {
  const source = strippedSource(sources).replace(COPY_ONLY, ' ');
  const destructured = new Map(groups.map((group) => [group, destructuredFrom(source, group)]));

  const read = (path) => {
    const dot = path.indexOf('.');
    if (dot === -1) return new RegExp(`ENGRAVING_STYLE\\.${path}\\b`).test(source);
    const [group, leaf] = [path.slice(0, dot), path.slice(dot + 1)];
    // Any receiver counts: `ENGRAVING_STYLE.beam.width`, `style.beam.width`,
    // `theme.style.beam.width`, `(options.style ?? ENGRAVING_STYLE).beam.width`.
    if (new RegExp(`\\.${group}\\.${leaf}\\b`).test(source)) return true;
    if (source.includes(`'${path}'`) || source.includes(`"${path}"`)) return true;
    return destructured.get(group)?.has(`${group}.${leaf}`) ?? false;
  };

  return function isRead(path) {
    const target = aliases[path];
    return target === undefined ? read(path) : read(target);
  };
}
