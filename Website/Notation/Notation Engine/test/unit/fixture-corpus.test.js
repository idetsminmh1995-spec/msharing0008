import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const FIXTURES = path.join(packageDir, 'test', 'fixtures');

/** Every fixture file the corpus ships. */
function fixtureFiles() {
  const out = [];
  for (const dir of ['musicxml', 'cross-software', 'mxl']) {
    const full = path.join(FIXTURES, dir);
    if (!fs.existsSync(full)) continue;
    for (const name of fs.readdirSync(full)) {
      if (/\.(musicxml|mxl)$/.test(name)) out.push(name);
    }
  }
  return out;
}

/** Every test/helper file's source, once, for the reference check. */
function testSources() {
  const out = [];
  for (const dir of ['unit', 'visual', 'perf', 'helpers']) {
    const full = path.join(packageDir, 'test', dir);
    if (!fs.existsSync(full)) continue;
    for (const file of fs.readdirSync(full)) {
      if (file.endsWith('.js')) out.push(fs.readFileSync(path.join(full, file), 'utf8'));
    }
  }
  return out;
}

/**
 * The fixture matrix (`Documentation/MusicXML-Fixture-Matrix.md`) is generated
 * and `fixtures:check` keeps it honest about WHAT each fixture contains. This
 * guard covers the other half of Part D's "keep it maintained": a fixture
 * nothing reads is dead weight that will silently stop being exercised.
 */
describe('the fixture corpus stays maintained (PLAN.md Part D)', () => {
  const sources = testSources();

  test('every fixture is referenced by at least one test', () => {
    const orphans = fixtureFiles().filter((name) => !sources.some((src) => src.includes(name)));
    assert.deepEqual(
      orphans,
      [],
      `these fixtures are not referenced by any test -- add a test or delete them:\n${orphans.join('\n')}`,
    );
  });
});

/**
 * Ink outside the viewBox is silently deleted by every SVG renderer: the
 * music is not merely close to the edge, it is gone. Six fixtures used to
 * lose a drum beam or a tab clef this way, because the scroll-mode box was
 * a fixed 16-space reserve and a drum chart stacks a beam above the stem
 * that reserve was sized for. The box is now a minimum that grows to hold
 * whatever was drawn, and this guard keeps it that way.
 */
describe('no fixture draws outside its own viewBox', () => {
  const NE = loadEngine();
  const domParser = testDomParser();

  test('every musicxml fixture keeps all its ink inside the viewBox', () => {
    const dir = path.join(FIXTURES, 'musicxml');
    const clipped = [];
    for (const name of fs
      .readdirSync(dir)
      .filter((f) => f.endsWith('.musicxml'))
      .sort()) {
      const { svg } = NE.renderFromMusicXml(fs.readFileSync(path.join(dir, name), 'utf8'), {
        domParser,
      });
      const box = svg.match(/viewBox="([^"]+)"/);
      if (box === null) continue;
      const [minX, minY, width, height] = box[1].split(/\s+/).map(Number);
      // The background rect IS the viewBox, so comparing it with itself
      // proves nothing -- and its edge lands exactly on the boundary.
      const escaped = NE.measureSvgBoxes(svg).filter(
        (b) =>
          b.kind !== 'rect' &&
          (b.y < minY - 1e-9 ||
            b.y + b.height > minY + height + 1e-9 ||
            b.x < minX - 1e-9 ||
            b.x + b.width > minX + width + 1e-9),
      );
      if (escaped.length > 0) {
        const [{ kind, x, y, width: w, height: h }] = escaped;
        clipped.push(
          `${name}: ${escaped.length} element(s) outside the box, e.g. ${kind} ` +
            `at x=${x.toFixed(2)} y=${y.toFixed(2)} w=${w.toFixed(2)} h=${h.toFixed(2)}`,
        );
      }
    }
    assert.deepEqual(clipped, [], `these fixtures clip their own ink:\n${clipped.join('\n')}`);
  });
});
