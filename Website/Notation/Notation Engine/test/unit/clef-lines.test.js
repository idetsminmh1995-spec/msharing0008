import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const FIXTURES = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'fixtures',
  'musicxml',
);

/**
 * A C clef on a line other than 3 or 4 used to be drawn as SOPRANO, because
 * `mapClef` answered every C clef it did not recognise with the soprano
 * definition. Mezzo-soprano (line 2) and baritone (line 5) scores therefore
 * put every note a third to a fifth away from where the clef said, and the
 * renderer reported nothing -- a wrong answer is worse than a missing mark.
 */
const scoreWithClef = (clefXml) =>
  `<?xml version="1.0"?><score-partwise version="4.0">` +
  `<part-list><score-part id="P1"><part-name>C clefs</part-name></score-part></part-list>` +
  `<part id="P1"><measure number="1"><attributes><divisions>4</divisions>` +
  `<time><beats>4</beats><beat-type>4</beat-type></time>` +
  clefXml +
  `</attributes>` +
  `<note><pitch><step>C</step><octave>4</octave></pitch><duration>16</duration><voice>1</voice><type>whole</type></note>` +
  `</measure></part></score-partwise>`;

const clefXml = (line) =>
  line === undefined
    ? `<clef><sign>C</sign></clef>`
    : `<clef><sign>C</sign><line>${line}</line></clef>`;

const render = (line) =>
  NE.renderFromMusicXml(scoreWithClef(clefXml(line)), {
    domParser,
    config: { glyphs: { source: 'original' } },
  });

/** The `y` of the first `translate(x y)` on the group carrying `glyph`. */
function glyphY(svg, glyph) {
  const tag = [...svg.matchAll(/<g [^>]*>/g)]
    .map((m) => m[0])
    .find((t) => t.includes(`data-glyph="${glyph}"`));
  assert.notEqual(tag, undefined, `no <g> for ${glyph}`);
  const tr = tag.match(/transform="translate\(([-\d.]+)\s+([-\d.]+)\)/);
  assert.notEqual(tr, null, `no translate on ${glyph}`);
  return Number(tr[2]);
}

describe('C clef placement per line (Part W Phase 1)', () => {
  test('each line draws the clef at its own height, not all at the soprano height', () => {
    const ys = [1, 2, 3, 4, 5].map((line) => glyphY(render(line).svg, 'cClef'));
    assert.deepEqual(ys, [8, 7, 6, 5, 4]);
    assert.equal(new Set(ys).size, 5, 'every C clef line must draw at a distinct height');
  });

  test('the clef glyph and the C4 notehead agree on every line', () => {
    for (const line of [1, 2, 3, 4, 5]) {
      const { svg } = render(line);
      assert.equal(
        glyphY(svg, 'cClef'),
        glyphY(svg, 'noteheadWhole'),
        `line ${line}: C4 must sit on the line its clef names`,
      );
    }
  });

  test('an omitted <line> takes the spec default, which for C is line 3 (alto)', () => {
    assert.equal(glyphY(render(undefined).svg, 'cClef'), glyphY(render(3).svg, 'cClef'));
  });

  test('line 3 and line 4 keep the alto/tenor positions they already had', () => {
    // Guards against fixing 1/2/5 by moving the two lines that were right.
    assert.equal(glyphY(render(3).svg, 'cClef'), 6);
    assert.equal(glyphY(render(4).svg, 'cClef'), 5);
  });

  test('every C clef line renders without diagnostics', () => {
    for (const line of [1, 2, 3, 4, 5, undefined]) {
      assert.equal(render(line).diagnostics.length, 0, `line ${String(line)}`);
    }
  });

  test('the c-clef-lines fixture puts C4 on the line each clef names', () => {
    const xml = fs.readFileSync(path.join(FIXTURES, 'c-clef-lines.musicxml'), 'utf8');
    const { svg, diagnostics } = NE.renderFromMusicXml(xml, {
      domParser,
      config: { glyphs: { source: 'original' } },
    });
    assert.deepEqual([...diagnostics], []);

    // Each part is laid out on its own system, so absolute Y carries a
    // per-system offset. The invariant that matters is the OFFSET: a C clef
    // names the line middle C sits on, so C4's notehead must sit exactly on
    // the clef's own line -- an offset of 0 -- in every staff. Before the
    // fix, the three unrecognised lines drew as soprano and still measured 0
    // here, which is why the per-line test above compares heights instead.
    const clefYs = [...svg.matchAll(/<g [^>]*data-glyph="cClef"[^>]*>/g)].map((m) => {
      const tr = m[0].match(/transform="translate\([-\d.]+\s+([-\d.]+)\)/);
      assert.notEqual(tr, null, `no translate on ${m[0].slice(0, 120)}`);
      return Number(tr[1]);
    });
    const noteheadYs = [...svg.matchAll(/<g [^>]*data-glyph="noteheadWhole"[^>]*>/g)].map((m) => {
      const tr = m[0].match(/transform="translate\([-\d.]+\s+([-\d.]+)\)/);
      assert.notEqual(tr, null, `no translate on ${m[0].slice(0, 120)}`);
      return Number(tr[1]);
    });
    assert.equal(clefYs.length, 5, 'one clef per part');
    assert.equal(noteheadYs.length, 5, 'one notehead per part');

    for (let i = 0; i < 5; i++) {
      assert.equal(noteheadYs[i] - clefYs[i], 0, `part ${i + 1}: C4 must sit on its clef's line`);
    }
  });
});

describe('unengravable key signature is reported, not dropped (Part W Phase 1)', () => {
  const withKey = (sign, line) =>
    `<?xml version="1.0"?><score-partwise version="4.0">` +
    `<part-list><score-part id="P1"><part-name>Key</part-name></score-part></part-list>` +
    `<part id="P1"><measure number="1"><attributes><divisions>4</divisions>` +
    `<key><fifths>2</fifths></key>` +
    `<time><beats>4</beats><beat-type>4</beat-type></time>` +
    `<clef><sign>${sign}</sign><line>${line}</line></clef></attributes>` +
    `<note><pitch><step>C</step><octave>4</octave></pitch><duration>16</duration><voice>1</voice><type>whole</type></note>` +
    `</measure></part></score-partwise>`;

  const render = (sign, line) =>
    NE.renderFromMusicXml(withKey(sign, line), {
      domParser,
      config: { glyphs: { source: 'original' } },
    });

  test('a clef with no verified key-signature positions warns instead of dropping it', () => {
    // Soprano, mezzo-soprano and baritone have no verified accidental
    // positions, so the signature cannot be engraved. The width pass catches
    // the same throw to reserve no space, which used to skip the drawing
    // block -- and the warning lived inside it, so the file's key signature
    // disappeared without a word. A silent wrong render is the worst outcome.
    for (const line of [1, 2, 5]) {
      const codes = render('C', line).diagnostics.map((d) => d.code);
      assert.ok(
        codes.includes('UNSUPPORTED_KEY_SIGNATURE_CLEF'),
        `line ${line} must warn, got ${JSON.stringify(codes)}`,
      );
    }
  });

  test('clefs that do have positions draw their signature with no warning', () => {
    for (const [sign, line] of [
      ['G', 2],
      ['C', 3],
      ['C', 4],
    ]) {
      const { svg, diagnostics } = render(sign, line);
      assert.deepEqual([...diagnostics], [], `${sign}${line}`);
      assert.equal(
        [...svg.matchAll(/data-glyph="accidentalSharp"/g)].length,
        2,
        `${sign}${line} must draw both sharps of fifths=2`,
      );
    }
  });
});
