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
  'unknown-element.musicxml',
);

const parse = (xml) => NE.parseMusicXml(xml, { domParser });
const fragmentsOf = (parsed) => Array.from(parsed.preservedFragments);

const score = (measureBody) =>
  '<score-partwise version="4.0"><part-list><score-part id="P1"/></part-list>' +
  `<part id="P1">${measureBody}</part></score-partwise>`;

const measure = (number, body) =>
  `<measure number="${number}">` +
  (number === 1 ? '<attributes><divisions>4</divisions></attributes>' : '') +
  body +
  '<note><pitch><step>C</step><octave>4</octave></pitch><duration>16</duration>' +
  '<voice>1</voice><type>whole</type></note>' +
  '</measure>';

describe('P.1 an element the parser does not understand is kept, not dropped', () => {
  test('the fixture that has one now yields a preserved fragment', () => {
    const fragments = fragmentsOf(parse(fs.readFileSync(FIXTURE, 'utf8')));
    assert.equal(fragments.length, 1);
    assert.equal(fragments[0].partId, 'P1');
    assert.equal(fragments[0].measureNumber, 1);
    assert.ok(fragments[0].xml.includes('<bookmark'), fragments[0].xml);
  });

  test('the diagnostic is still there: the caller is told AND the bytes are kept', () => {
    const parsed = parse(fs.readFileSync(FIXTURE, 'utf8'));
    const codes = Array.from(parsed.diagnostics, (d) => d.code);
    assert.ok(codes.includes('UNKNOWN_ELEMENT'));
    assert.equal(fragmentsOf(parsed).length, 1);
  });

  test('a fragment with children is kept whole, not just its tag name', () => {
    const xml = score(
      measure(
        1,
        '<future-notation><layer depth="2"><marker>keep me</marker></layer></future-notation>',
      ),
    );
    const fragments = fragmentsOf(parse(xml));
    assert.equal(fragments.length, 1);
    assert.ok(fragments[0].xml.includes('<layer depth="2">'));
    assert.ok(fragments[0].xml.includes('<marker>keep me</marker>'));
    assert.ok(fragments[0].xml.includes('</future-notation>'));
  });

  test('a known element is not preserved, because it was not lost', () => {
    const xml = score(
      measure(1, '<direction><direction-type><words>dolce</words></direction-type></direction>'),
    );
    assert.equal(fragmentsOf(parse(xml)).length, 0);
  });

  test('the score model holds no trace of it: preserved data is not music', () => {
    const parsed = parse(score(measure(1, '<future-notation><marker/></future-notation>')));
    const events = parsed.score.parts[0].measures[0].voices[0].events;
    assert.equal(events.length, 1, 'one note, nothing invented');
    assert.ok(!JSON.stringify(events).includes('future-notation'));
  });
});

describe('P.1 writing puts it back where it came from', () => {
  test('the written file contains the unknown element again', () => {
    const parsed = parse(fs.readFileSync(FIXTURE, 'utf8'));
    assert.ok(NE.writeMusicXml(parsed).includes('<bookmark id="B1"/>'));
  });

  test('a fragment from measure 2 lands in measure 2, not measure 1', () => {
    const xml = score(measure(1, '') + measure(2, '<late-extension kind="x"/>'));
    const written = NE.writeMusicXml(parse(xml));
    const measure2 = written.slice(written.indexOf('<measure number="2">'));
    assert.ok(measure2.includes('<late-extension kind="x"/>'));
    const measure1 = written.slice(
      written.indexOf('<measure number="1">'),
      written.indexOf('<measure number="2">'),
    );
    assert.ok(!measure1.includes('late-extension'), 'it must not migrate to the first measure');
  });

  test('writing twice does not duplicate it', () => {
    const parsed = parse(fs.readFileSync(FIXTURE, 'utf8'));
    const once = NE.writeMusicXml(parsed);
    const twice = NE.writeMusicXml(NE.parseMusicXml(once, { domParser }));
    const count = (text) => text.split('<bookmark').length - 1;
    assert.equal(count(once), 1);
    assert.equal(count(twice), 1, 'the round trip must not copy it again');
  });

  test('a second read of the written file finds the same fragment, so the policy is stable', () => {
    const first = parse(fs.readFileSync(FIXTURE, 'utf8'));
    const second = parse(NE.writeMusicXml(first));
    assert.deepEqual(
      fragmentsOf(second).map((f) => `${f.partId}/${f.measureNumber}/${f.xml}`),
      fragmentsOf(first).map((f) => `${f.partId}/${f.measureNumber}/${f.xml}`),
    );
  });

  test('the fragment survives a full round trip with no semantic loss', () => {
    const parsed = parse(fs.readFileSync(FIXTURE, 'utf8'));
    const report = NE.roundTripMusicXml(parsed, { domParser });
    assert.equal(Array.from(report.differences).length, 0);
    assert.equal(Array.from(report.reparsed.preservedFragments).length, 1);
  });
});

describe('P.1 the invalidation rule: the host says when a fragment is stale', () => {
  test('fragments are written back by default', () => {
    const parsed = parse(fs.readFileSync(FIXTURE, 'utf8'));
    assert.ok(NE.writeMusicXml(parsed).includes('<bookmark'));
  });

  test('preserveUnknown: false drops them, for a host that edited the measure', () => {
    const parsed = parse(fs.readFileSync(FIXTURE, 'utf8'));
    const written = NE.writeMusicXml(parsed, { preserveUnknown: false });
    assert.ok(!written.includes('<bookmark'), 'the stale fragment must not be written');
    assert.ok(written.includes('<note>'), 'the music itself is still written');
  });

  test('dropping them is a choice the caller makes, not something that happens quietly', () => {
    const parsed = parse(fs.readFileSync(FIXTURE, 'utf8'));
    assert.equal(fragmentsOf(parsed).length, 1, 'the parse still reports what it kept');
  });
});
