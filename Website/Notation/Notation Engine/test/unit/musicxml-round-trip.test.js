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

const fixtureNames = () =>
  fs
    .readdirSync(FIXTURES)
    .filter((name) => name.endsWith('.musicxml'))
    .sort();
const read = (name) => fs.readFileSync(path.join(FIXTURES, name), 'utf8');
const parse = (xml) => NE.parseMusicXml(xml, { domParser });

/** The engine lives in a vm realm, so its arrays are not this realm's -- rebuild them. */
const paths = (differences) => Array.from(differences, (d) => d.path);
const codes = (diagnostics) => Array.from(diagnostics, (d) => d.code);

/** A one-measure score wrapping a `<note>` body, so a test names only what it means. */
const noteScore = (noteBody, attributes = '') =>
  '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
  `<measure number="1"><attributes><divisions>4</divisions>${attributes}</attributes>${noteBody}</measure>` +
  '</part></score-partwise>';

const quarter = (extra = '') =>
  '<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration>' +
  `<voice>1</voice><type>quarter</type>${extra}</note>`;

describe('round trip: every fixture survives a write and a re-read', () => {
  for (const name of fixtureNames()) {
    test(`${name} comes back identical`, () => {
      const parsed = parse(read(name));
      const report = NE.roundTripMusicXml(parsed, { domParser });
      assert.equal(
        paths(report.differences).length,
        0,
        `lost fields: ${report.differences.map((d) => `${d.path} ${JSON.stringify(d.before)} -> ${JSON.stringify(d.after)}`).join('; ')}`,
      );
      assert.equal(report.identical, true);
      assert.equal(
        codes(report.newDiagnostics).join(','),
        '',
        'the write introduced a complaint the original file did not raise',
      );
    });
  }

  test('the fixture list is not empty, so the sweep above means something', () => {
    assert.ok(fixtureNames().length >= 40, `only ${fixtureNames().length} fixtures found`);
  });
});

describe('round trip: writing twice is byte-identical', () => {
  test('a written file re-read and written again does not drift', () => {
    for (const name of fixtureNames()) {
      const parsed = parse(read(name));
      assert.equal(
        NE.isWriteStable(parsed, { domParser }),
        true,
        `${name} drifts on a second write`,
      );
    }
  });
});

describe('round trip: the writer used to drop these, silently', () => {
  const ARTICULATIONS = [
    ['accent', 'accent'],
    ['strong-accent', 'marcato'],
    ['staccato', 'staccato'],
    ['tenuto', 'tenuto'],
    ['staccatissimo', 'staccatissimo'],
    ['soft-accent', 'sforzato'],
    ['detached-legato', 'detachedLegato'],
    ['stress', 'stress'],
    ['unstress', 'unstress'],
    ['breath-mark', 'breathMark'],
    ['caesura', 'caesura'],
    ['scoop', 'scoop'],
    ['plop', 'plop'],
    ['doit', 'doit'],
    ['falloff', 'falloff'],
  ];

  test('all fifteen articulations come back, not the six that used to', () => {
    for (const [element, type] of ARTICULATIONS) {
      const parsed = parse(
        noteScore(quarter(`<notations><articulations><${element}/></articulations></notations>`)),
      );
      const written = NE.writeMusicXml(parsed);
      assert.ok(written.includes(`<${element}/>`), `<${element}> must be written back`);
      const report = NE.roundTripMusicXml(parsed, { domParser });
      assert.equal(paths(report.differences).length, 0, `${type} survives`);
    }
  });

  const ORNAMENTS = [
    ['trill-mark', 'trill'],
    ['mordent', 'mordent'],
    ['inverted-mordent', 'invertedMordent'],
    ['turn', 'turn'],
    ['inverted-turn', 'turnInverted'],
    ['delayed-turn', 'delayedTurn'],
    ['vertical-turn', 'verticalTurn'],
    ['shake', 'shake'],
    ['schleifer', 'schleifer'],
    ['haydn', 'haydn'],
  ];

  test('all ten ornaments come back, not the four that used to', () => {
    for (const [element, type] of ORNAMENTS) {
      const parsed = parse(
        noteScore(quarter(`<notations><ornaments><${element}/></ornaments></notations>`)),
      );
      assert.ok(
        NE.writeMusicXml(parsed).includes(`<${element}/>`),
        `<${element}> must be written back`,
      );
      const report = NE.roundTripMusicXml(parsed, { domParser });
      assert.equal(paths(report.differences).length, 0, `${type} survives`);
    }
  });

  test('a single-staff part does not grow a <staff> element it never had', () => {
    const parsed = parse(noteScore(quarter()));
    assert.equal(parsed.score.parts[0].measures[0].voices[0].events[0].staff, undefined);
    assert.ok(!NE.writeMusicXml(parsed).includes('<staff>'));
  });

  test('a note that DOES name a staff keeps it', () => {
    const parsed = parse(noteScore(quarter('<staff>2</staff>')));
    assert.equal(parsed.score.parts[0].measures[0].voices[0].events[0].staff, 2);
    assert.ok(NE.writeMusicXml(parsed).includes('<staff>2</staff>'));
  });

  test('a file with no title does not acquire one called "Untitled score"', () => {
    const parsed = parse(noteScore(quarter()));
    assert.ok(!NE.writeMusicXml(parsed).includes('Untitled score'));
    assert.equal(paths(NE.roundTripMusicXml(parsed, { domParser }).differences).length, 0);
  });

  test('a file WITH a title keeps it', () => {
    const xml =
      '<score-partwise><work><work-title>Etude</work-title></work>' +
      '<part-list><score-part id="P1"/></part-list><part id="P1">' +
      '<measure number="1"><attributes><divisions>4</divisions></attributes>' +
      `${quarter()}</measure></part></score-partwise>`;
    assert.ok(NE.writeMusicXml(parse(xml)).includes('<work-title>Etude</work-title>'));
  });
});

describe('diffScores: the report names the field, not just "different"', () => {
  test('a changed leaf reports its own path', () => {
    const differences = NE.diffScores(
      { parts: [{ measures: [{ voices: [{ events: [{ staff: 1 }] }] }] }] },
      { parts: [{ measures: [{ voices: [{ events: [{ staff: 2 }] }] }] }] },
    );
    assert.equal(paths(differences).join(','), 'parts[0].measures[0].voices[0].events[0].staff');
    assert.equal(differences[0].before, 1);
    assert.equal(differences[0].after, 2);
  });

  test('an absent key and an undefined value are the same thing', () => {
    assert.equal(NE.diffScores({ a: undefined }, {}).length, 0);
    assert.equal(NE.diffScores({}, { a: undefined }).length, 0);
  });

  test('a missing array element is reported, not skipped', () => {
    const differences = NE.diffScores({ list: [1, 2] }, { list: [1] });
    assert.equal(paths(differences).join(','), 'list[1]');
  });

  test('null is a value: it differs from absent', () => {
    assert.equal(NE.diffScores({ a: null }, {}).length, 1);
  });

  test('two equal scores differ in nothing', () => {
    const parsed = parse(read('beamed-eighths.musicxml'));
    assert.equal(paths(NE.diffScores(parsed.score, parsed.score)).length, 0);
  });
});
