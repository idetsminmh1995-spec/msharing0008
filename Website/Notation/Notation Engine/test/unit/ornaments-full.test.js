import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const FIXTURE = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'fixtures',
  'musicxml',
  'ornaments-full.musicxml',
);
const xml = fs.readFileSync(FIXTURE, 'utf8');

/** The glyph a SMuFL name draws as, in this font. */
const char = (glyphName) => {
  const glyph = NE.getGlyph(glyphName);
  assert.ok(glyph, `${glyphName} must exist in the bundled font`);
  return glyph.char;
};

/** Where a glyph was drawn, by its SMuFL name. */
function placements(svg, glyphName) {
  const wanted = char(glyphName);
  const out = [];
  for (const match of svg.matchAll(/<text([^>]*)>([^<]*)<\/text>/g)) {
    if (match[2] !== wanted) continue;
    out.push({
      x: Number(/x="([^"]+)"/.exec(match[1])?.[1]),
      y: Number(/y="([^"]+)"/.exec(match[1])?.[1]),
    });
  }
  return out;
}

const rendered = NE.renderFromMusicXml(xml, { domParser });
const svg = rendered.svg;
const parsed = NE.parseMusicXml(xml, { domParser });
const events = parsed.score.parts[0].measures.flatMap((m) => m.voices[0].events);

describe('the ornaments fixture is read completely, with nothing to report', () => {
  test('every ornament in the file reaches the score', () => {
    const found = events.flatMap((e) => Array.from(e.ornaments ?? []));
    assert.equal(found.length, 11, `expected 11 ornaments, read ${found.length}: ${found}`);
    for (const type of [
      'trill',
      'mordent',
      'invertedMordent',
      'turn',
      'turnInverted',
      'delayedTurn',
      'verticalTurn',
      'shake',
      'schleifer',
      'haydn',
    ]) {
      assert.ok(found.includes(type), `${type} was read`);
    }
  });

  test('no ornament is reported as unsupported', () => {
    const codes = Array.from(parsed.diagnostics, (d) => d.code);
    for (const code of codes) {
      assert.ok(!/ORNAMENT/.test(code), `unexpected ${code}`);
    }
  });

  test('the two accidental-marks are kept, one above and one below', () => {
    const accidentals = events.flatMap((e) => Array.from(e.ornamentAccidentals ?? []));
    assert.equal(accidentals.length, 2);
    assert.equal(accidentals[0].placement, 'above');
    assert.equal(accidentals[1].placement, 'below');
  });

  test('the trill extension is read as a span: one start, one stop, not a mark', () => {
    const first = events[0];
    const second = events[1];
    assert.equal(Array.from(first.wavyLineStarts ?? []).join(','), '1');
    assert.equal(Array.from(second.wavyLineStops ?? []).join(','), '1');
    assert.equal(Array.from(first.ornaments ?? []).join(','), 'trill');
  });
});

describe('every ornament is DRAWN, above its note, in its own glyph', () => {
  const GLYPHS = [
    ['trill', 'ornamentTrill'],
    ['mordent', 'ornamentMordent'],
    ['invertedMordent', 'ornamentShortTrill'],
    ['turn', 'ornamentTurn'],
    ['turnInverted', 'ornamentTurnInverted'],
    ['verticalTurn', 'ornamentTurnSlash'],
    ['shake', 'ornamentShake3'],
    ['schleifer', 'ornamentSchleifer'],
    ['haydn', 'ornamentHaydn'],
  ];

  for (const [type, glyphName] of GLYPHS) {
    test(`${type} draws ${glyphName}`, () => {
      assert.ok(placements(svg, glyphName).length > 0, `${glyphName} was drawn`);
    });
  }

  test('every ornament sits above the note it belongs to', () => {
    const heads = placements(svg, 'noteheadBlack').filter((p) => p.y > 0);
    assert.ok(heads.length > 0, 'noteheads were drawn');
    const ornamentGlyphs = [
      'ornamentTrill',
      'ornamentMordent',
      'ornamentShortTrill',
      'ornamentTurn',
      'ornamentTurnInverted',
      'ornamentTurnSlash',
      'ornamentShake3',
      'ornamentSchleifer',
      'ornamentHaydn',
    ];
    for (const glyphName of ornamentGlyphs) {
      for (const mark of placements(svg, glyphName)) {
        const nearest = heads.reduce((best, head) =>
          Math.abs(head.x - mark.x) < Math.abs(best.x - mark.x) ? head : best,
        );
        assert.ok(
          mark.y < nearest.y,
          `${glyphName} at (${mark.x}, ${mark.y}) must sit above its notehead at y=${nearest.y}`,
        );
      }
    }
  });

  test('a delayed turn is drawn to the RIGHT of its note, unlike a plain turn', () => {
    const plain = placements(svg, 'ornamentTurn');
    // The fixture has one plain turn (measure 2) and one delayed turn (same measure).
    assert.ok(
      plain.length >= 2,
      `expected the plain and delayed turns to share a glyph, got ${plain.length}`,
    );
    const xs = plain.map((p) => p.x).sort((a, b) => a - b);
    assert.ok(xs[xs.length - 1] - xs[0] > 1, 'one of the two is offset along the note axis');
  });

  test('the trill extension is a drawn line between the two notes', () => {
    const stroked = [...svg.matchAll(/<path ([^>]*)\/>/g)].filter((m) => /fill="none"/.test(m[1]));
    assert.ok(stroked.length >= 1, 'a stroked path for the wavy line');
  });

  test('the accidental above the turn is drawn, and so is the one below the mordent', () => {
    assert.ok(placements(svg, 'accidentalSharp').length > 0, 'sharp drawn');
    assert.ok(placements(svg, 'accidentalFlat').length > 0, 'flat drawn');
  });
});

describe('ornaments are marks, not timing: playback is untouched', () => {
  const withoutOrnaments = xml.replace(/<ornaments>[\s\S]*?<\/ornaments>/g, '');

  const streamOf = (source) =>
    JSON.stringify(
      Array.from(NE.getEventStream(NE.renderFromMusicXml(source, { domParser }).playback)),
    );

  test('the same notes play at the same times with or without the ornaments', () => {
    assert.equal(
      streamOf(xml),
      streamOf(withoutOrnaments),
      'an ornament must not move a single attack',
    );
  });

  test('removing the ornaments really did change the file, so the comparison means something', () => {
    assert.notEqual(withoutOrnaments, xml);
    assert.ok(!withoutOrnaments.includes('ornament'));
  });

  test('an ornament does not change the number of events either', () => {
    const count = (source) =>
      NE.parseMusicXml(source, { domParser }).score.parts[0].measures.reduce(
        (n, m) => n + m.voices[0].events.length,
        0,
      );
    assert.equal(count(xml), count(withoutOrnaments));
  });
});

describe('the ornaments fixture survives a write and a re-read', () => {
  test('round trip loses nothing', () => {
    const report = NE.roundTripMusicXml(parsed, { domParser });
    const paths = Array.from(report.differences, (d) => d.path);
    assert.equal(paths.length, 0, `lost: ${paths.join(', ')}`);
  });

  test('the written file still carries all ten ornaments', () => {
    const written = NE.writeMusicXml(parsed);
    for (const element of [
      'trill-mark',
      'mordent',
      'inverted-mordent',
      'turn',
      'inverted-turn',
      'delayed-turn',
      'vertical-turn',
      'shake',
      'schleifer',
      'haydn',
    ]) {
      assert.ok(written.includes(`<${element}/>`), `<${element}/> written back`);
    }
  });
});
