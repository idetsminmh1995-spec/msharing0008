import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { zipSync, strToU8 } from 'fflate';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const parse = (xml) => NE.parseMusicXml(xml, { domParser });
const codes = (parsed) => Array.from(parsed.diagnostics, (d) => d.code);

const wrap = (measureBody) =>
  '<score-partwise version="4.0"><part-list><score-part id="P1"/></part-list>' +
  `<part id="P1"><measure number="1">${measureBody}</measure></part></score-partwise>`;

const note = (step = 'C', duration = 4) =>
  `<note><pitch><step>${step}</step><octave>4</octave></pitch><duration>${duration}</duration>` +
  '<voice>1</voice><type>quarter</type></note>';

/**
 * PLAN.md Q.3. The corpus is only as trustworthy as its worst input: a
 * parser that reads a well-formed file is not the same as one that survives
 * a hostile or broken one. Every case below must come back as a diagnostic,
 * not an exception and not a hang -- the same promise §10.7 makes for
 * ordinary malformed input.
 */
describe('Q.3 XML external entities are never resolved', () => {
  test('an external file entity does not put the file into the score', () => {
    const xml =
      '<?xml version="1.0"?>' +
      '<!DOCTYPE score-partwise [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>' +
      wrap(`<direction><direction-type><words>&xxe;</words></direction-type></direction>${note()}`);
    const parsed = parse(xml);
    const text = JSON.stringify(parsed.score) + JSON.stringify(parsed.directions ?? []);
    assert.ok(!text.includes('root:'), 'the entity must not resolve to file contents');
    assert.ok(!text.includes('/bin/'), 'the entity must not resolve to file contents');
  });

  test('an entity bomb does not expand into a hang', () => {
    const entities = [
      '<!ENTITY a "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa">',
      '<!ENTITY b "&a;&a;&a;&a;&a;&a;&a;&a;&a;&a;">',
      '<!ENTITY c "&b;&b;&b;&b;&b;&b;&b;&b;&b;&b;">',
      '<!ENTITY d "&c;&c;&c;&c;&c;&c;&c;&c;&c;&c;">',
      '<!ENTITY e "&d;&d;&d;&d;&d;&d;&d;&d;&d;&d;">',
    ].join('');
    const xml =
      `<?xml version="1.0"?><!DOCTYPE score-partwise [${entities}]>` +
      wrap(`<direction><direction-type><words>&e;</words></direction-type></direction>${note()}`);
    const started = Date.now();
    assert.doesNotThrow(() => parse(xml));
    assert.ok(Date.now() - started < 3000, 'entity expansion must not cost seconds');
  });
});

describe('Q.3 hostile structure is rejected or recovered, never thrown', () => {
  test('deeply nested unknown elements do not blow the stack', () => {
    const depth = 2000;
    const xml = wrap(`${'<x>'.repeat(depth)}${note()}${'</x>'.repeat(depth)}`);
    const started = Date.now();
    let parsed;
    assert.doesNotThrow(() => {
      parsed = parse(xml);
    });
    assert.ok(Array.from(parsed.diagnostics, (d) => d.code).includes('INPUT_TOO_DEEP'));
    assert.ok(Date.now() - started < 5000, `nesting took ${Date.now() - started} ms`);
  });

  test('a huge but valid score parses in bounded time', () => {
    const measures = Array.from(
      { length: 400 },
      (_, index) =>
        `<measure number="${index + 1}">` +
        (index === 0 ? '<attributes><divisions>4</divisions></attributes>' : '') +
        `${note('C')}${note('D')}${note('E')}${note('F')}</measure>`,
    ).join('');
    const xml = `<score-partwise version="4.0"><part-list><score-part id="P1"/></part-list><part id="P1">${measures}</part></score-partwise>`;
    const started = Date.now();
    const parsed = parse(xml);
    assert.equal(parsed.score.parts[0].measures.length, 400);
    assert.ok(Date.now() - started < 10000, `400 measures took ${Date.now() - started} ms`);
  });

  test('duplicate part ids do not crash and do not silently merge', () => {
    const xml =
      '<score-partwise version="4.0"><part-list>' +
      '<score-part id="P1"/><score-part id="P1"/></part-list>' +
      `<part id="P1"><measure number="1">${note()}</measure></part>` +
      `<part id="P1"><measure number="1">${note('D')}</measure></part></score-partwise>`;
    const parsed = parse(xml);
    assert.equal(parsed.score.parts.length, 2, 'two <part> elements are two parts');
    const again = parse(xml);
    assert.equal(again.score.parts.length, parsed.score.parts.length, 'deterministic');
  });

  test('an empty document and a non-score root both come back as diagnostics', () => {
    assert.ok(codes(parse('')).length > 0);
    assert.ok(codes(parse('<html/>')).includes('UNSUPPORTED_ROOT'));
    assert.ok(codes(parse('<score-partwise/>')).length >= 0, 'an empty score is not an exception');
  });
});

describe('Q.3 a broken .mxl is a diagnostic, not a crash', () => {
  const container = (fullPath) =>
    strToU8(
      '<?xml version="1.0" encoding="UTF-8"?>' +
        '<container><rootfiles><rootfile full-path="' +
        fullPath +
        '"/></rootfiles></container>',
    );

  test('random bytes are not a ZIP', () => {
    const result = NE.unzipMxl(new Uint8Array([1, 2, 3, 4, 5]), domParser);
    assert.equal(result.xmlText, undefined);
    assert.ok(Array.from(result.diagnostics, (d) => d.code).includes('MXL_INVALID_ARCHIVE'));
  });

  test('a ZIP with no container.xml says so', () => {
    const bytes = zipSync({ 'score.musicxml': strToU8(wrap(note())) });
    const result = NE.unzipMxl(bytes, domParser);
    assert.equal(result.xmlText, undefined);
    assert.ok(Array.from(result.diagnostics, (d) => d.code).includes('MXL_MISSING_CONTAINER'));
  });

  test('a container pointing at a missing entry says so', () => {
    const bytes = zipSync({
      'META-INF/container.xml': container('scores/missing.musicxml'),
      'score.musicxml': strToU8(wrap(note())),
    });
    const result = NE.unzipMxl(bytes, domParser);
    assert.equal(result.xmlText, undefined);
    assert.ok(Array.from(result.diagnostics, (d) => d.code).includes('MXL_MISSING_SCORE_FILE'));
  });

  test('a good archive still works, so the guards above are not just refusals', () => {
    const bytes = zipSync({
      'META-INF/container.xml': container('score.musicxml'),
      'score.musicxml': strToU8(wrap(note())),
    });
    const result = NE.unzipMxl(bytes, domParser);
    assert.ok(typeof result.xmlText === 'string' && result.xmlText.length > 0);
    assert.equal(parse(result.xmlText).score.parts[0].measures[0].voices[0].events.length, 1);
  });
});

describe('Q.3 the limits are the parser’s, and a caller can tighten them', () => {
  test('an input over the byte limit is refused before it is parsed', () => {
    const parsed = NE.parseMusicXml(wrap(note()), { domParser, maxBytes: 10 });
    assert.ok(Array.from(parsed.diagnostics, (d) => d.code).includes('INPUT_TOO_LARGE'));
    assert.equal(parsed.score.parts.length, 0);
  });

  test('a depth limit a caller sets is the one enforced', () => {
    const deep = wrap(`${'<x>'.repeat(8)}${note()}${'</x>'.repeat(8)}`);
    assert.equal(
      NE.parseMusicXml(deep, { domParser, maxDepth: 4 }).score.parts.length,
      0,
      'refused at 8 deep',
    );
    assert.ok(NE.parseMusicXml(deep, { domParser, maxDepth: 32 }).score.parts.length > 0);
  });

  test('ordinary files are nowhere near either limit', () => {
    const parsed = NE.parseMusicXml(wrap(note()), { domParser });
    assert.equal(parsed.score.parts.length, 1);
    assert.deepEqual(
      Array.from(parsed.diagnostics, (d) => d.code).filter((code) =>
        ['INPUT_TOO_DEEP', 'INPUT_TOO_LARGE'].includes(code),
      ),
      [],
    );
  });
});

describe('Q.3/T.3 an over-budget score is refused, not truncated', () => {
  const note =
    '<note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><voice>1</voice><type>quarter</type></note>';
  const measure = (number) => `<measure number="${number}">${note}</measure>`;
  const score = (body) =>
    '<score-partwise version="4.0"><part-list><score-part id="P1"/></part-list>' +
    `<part id="P1">${body}</part></score-partwise>`;

  test('too many measures is SCORE_TOO_LARGE and the score comes back empty', () => {
    const xml = score(Array.from({ length: 12 }, (_, index) => measure(index + 1)).join(''));
    const parsed = NE.parseMusicXml(xml, { domParser, maxMeasures: 10 });
    assert.ok(Array.from(parsed.diagnostics, (d) => d.code).includes('SCORE_TOO_LARGE'));
    assert.equal(parsed.score.parts.length, 0);
  });

  test('too many notes and too many parts are refused the same way', () => {
    assert.ok(
      Array.from(
        NE.parseMusicXml(score(measure(1)), { domParser, maxNotes: 0 }).diagnostics,
        (d) => d.code,
      ).includes('SCORE_TOO_LARGE'),
    );
    assert.ok(
      Array.from(
        NE.parseMusicXml(score(measure(1)), { domParser, maxParts: 0 }).diagnostics,
        (d) => d.code,
      ).includes('SCORE_TOO_LARGE'),
    );
  });

  test('the refusal names the element and the limit, so a caller can act on it', () => {
    const xml = score(Array.from({ length: 12 }, (_, index) => measure(index + 1)).join(''));
    const [diagnostic] = Array.from(
      NE.parseMusicXml(xml, { domParser, maxMeasures: 10 }).diagnostics,
    ).filter((d) => d.code === 'SCORE_TOO_LARGE');
    assert.match(diagnostic.message, /12 <measure> elements/);
    assert.match(diagnostic.message, /more than 10/);
  });
});
