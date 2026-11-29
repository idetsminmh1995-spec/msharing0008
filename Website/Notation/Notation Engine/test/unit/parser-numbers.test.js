import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PARSER = path.join(__dirname, '..', '..', 'src', 'parser', 'musicxml');

const NE = loadEngine();

/**
 * Reading a number out of the XML happens in one place.
 *
 * `<defaults>` types its own numbers as decimals; `<slur>`, `<tuplet>`,
 * `<beam>`, `<lyric>` and a direction's `<pedal>`/`<wedge>` number
 * themselves as integers that default to 1 when absent. Those are two
 * different questions, and three modules had answered each of them
 * locally -- `numberAttr` twice, identically, plus a private `numberOf`
 * and `numberAttrOf` that re-derived what `dom-helpers` already had.
 *
 * The copy is not the danger; the divergence is. A parser that reads
 * `Number.parseInt` where another reads `Number` will disagree about
 * `number="2.0"` and about `number=""`, and the disagreement shows up as
 * a slur attaching to the wrong slur.
 */
describe('parser numbers: one reader each', () => {
  const modules = fs
    .readdirSync(PARSER)
    .filter((name) => name.endsWith('.ts') && name !== 'dom-helpers.ts')
    .map((name) => ({
      name,
      text: fs
        .readFileSync(path.join(PARSER, name), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/\/\/[^\n]*/g, ' '),
    }));

  test('no parser module re-implements the number attribute reader', () => {
    const offenders = modules
      .filter(({ text }) => /function numberAttr\s*\(|function numberAttrOf\s*\(/.test(text))
      .map(({ name }) => name);
    assert.deepEqual(
      offenders,
      [],
      `re-declared a number attribute reader in: ${offenders.join(', ')}`,
    );
  });

  test('no parser module re-implements child-text number parsing', () => {
    const offenders = modules
      .filter(({ text }) => /function numberOf\s*\(/.test(text))
      .map(({ name }) => name);
    assert.deepEqual(
      offenders,
      [],
      `re-declared child-text number parsing in: ${offenders.join(', ')}`,
    );
  });

  test('the shared reader defaults an absent number to 1', () => {
    const xml =
      '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
      '<measure number="1"><attributes><divisions>2</divisions></attributes>' +
      '<note><pitch><step>C</step><octave>4</octave></pitch><duration>2</duration><voice>1</voice>' +
      '<type>quarter</type><notations><slur type="start"/><slur number="2" type="start"/></notations></note>' +
      '</measure></part></score-partwise>';
    const { score } = NE.parseMusicXml(xml, { domParser: testDomParser() });
    const event = score.parts[0].measures[0].voices[0].events[0];
    assert.deepEqual([...event.slurStarts], [1, 2]);
  });

  test('<defaults> still reads its decimals as decimals', () => {
    const xml =
      '<score-partwise><part-list><score-part id="P1"/></part-list>' +
      '<defaults><scaling><millimeters>7</millimeters><tenths>40</tenths></scaling></defaults>' +
      '<part id="P1"><measure number="1"/></part></score-partwise>';
    const { defaults } = NE.parseMusicXml(xml, { domParser: testDomParser() });
    assert.equal(defaults.scaling.staffSpaceMm, 1.75);
  });
});
