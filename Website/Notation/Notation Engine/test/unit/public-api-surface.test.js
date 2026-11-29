import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const names = (list) => Array.from(list, (x) => (typeof x === 'string' ? x : x.name));

describe('the host contract is the barrel, and the barrel keeps its promises', () => {
  test('every documented entry point exists with the kind it claims', () => {
    for (const entry of NE.PUBLIC_API) {
      const actual = typeof NE[entry.name];
      const isFunction = actual === 'function';
      assert.notEqual(actual, 'undefined', `${entry.name} is promised but missing`);
      assert.equal(
        isFunction,
        entry.kind === 'function',
        `${entry.name} is documented as a ${entry.kind}, exported as ${actual}`,
      );
    }
  });

  test('the contract names no duplicate', () => {
    const all = names(NE.PUBLIC_API);
    assert.equal(
      new Set(all).size,
      all.length,
      `duplicates: ${all.filter((n, i) => all.indexOf(n) !== i)}`,
    );
  });

  test('every group is populated, so a host reads a complete list', () => {
    const groups = NE.describePublicApi();
    for (const [group, members] of Object.entries(groups)) {
      assert.ok(members.length > 0, `group "${group}" is empty`);
    }
  });

  test('publicApiNames() is the contract, in declaration order', () => {
    assert.equal(names(NE.publicApiNames()).join(','), names(NE.PUBLIC_API).join(','));
  });

  test('the API version is a version, and the build report carries both numbers', () => {
    assert.match(NE.ENGINE_API_VERSION, /^\d+\.\d+$/);
    const build = NE.describeEngineBuild(NE.ENGINE_VERSION);
    assert.equal(build.apiVersion, NE.ENGINE_API_VERSION);
    assert.equal(build.engineVersion, NE.ENGINE_VERSION);
  });

  test('a breaking rename would be caught: the list is a promise, not a snapshot of whatever exists', () => {
    // If someone deletes parseMusicXml, this test fails here -- before a host does.
    assert.ok(names(NE.PUBLIC_API).includes('parseMusicXml'));
    assert.ok(names(NE.PUBLIC_API).includes('renderFromMusicXml'));
    assert.ok(names(NE.PUBLIC_API).includes('writeMusicXml'));
  });
});

describe('the engine owns no host: no DOM, storage, network or UI in the surface', () => {
  const HOST_PATTERNS = [
    /^(mount|attach|renderInto|createApp|createComponent)/i,
    /(React|Hook|Component$)/,
    /(R2|S3|Bucket|Upload|Download|Fetch|Request|Http)/,
    /(LocalStorage|SessionStorage|IndexedDB|Cookie)/,
    /(AudioContext|WebAudio|Play\(|Speaker)/,
  ];

  test('no export is named like a host concern', () => {
    const offenders = Object.keys(NE).filter((name) => HOST_PATTERNS.some((p) => p.test(name)));
    assert.deepEqual(offenders, [], `host-shaped exports: ${offenders.join(', ')}`);
  });

  test('the core paths run with no browser global at all', () => {
    const saved = { DOMParser: globalThis.DOMParser, document: globalThis.document };
    globalThis.DOMParser = undefined;
    globalThis.document = undefined;
    try {
      const svg = NE.renderFromMusicXml(
        '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
          '<measure number="1"><attributes><divisions>4</divisions></attributes>' +
          '<note><pitch><step>C</step><octave>4</octave></pitch><duration>16</duration>' +
          '<voice>1</voice><type>whole</type></note></measure></part></score-partwise>',
        { domParser },
      ).svg;
      assert.ok(svg.includes('<svg'), 'an injected parser is enough');
    } finally {
      globalThis.DOMParser = saved.DOMParser;
      globalThis.document = saved.document;
    }
  });
});

describe('error behaviour: user input is a diagnostic, never an exception', () => {
  const BAD_INPUTS = [
    ['empty', ''],
    ['whitespace', '   \n\t '],
    ['not xml', 'this is not xml at all'],
    ['wrong root', '<html><body><p>hi</p></body></html>'],
    ['truncated', '<score-partwise><part-list><score-part id="P1"/>'],
    ['no parts', '<score-partwise><part-list/></score-partwise>'],
    [
      'empty measure',
      '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1"><measure number="1"/></part></score-partwise>',
    ],
    [
      'garbage note',
      '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1"><measure number="1"><note><pitch><step>Q</step></pitch></note></measure></part></score-partwise>',
    ],
    ['null byte', '<score-partwise>\u0000</score-partwise>'],
  ];

  for (const [label, xml] of BAD_INPUTS) {
    test(`parseMusicXml survives ${label}`, () => {
      const result = NE.parseMusicXml(xml, { domParser });
      assert.ok(result, 'a result, not a throw');
      assert.ok(Array.isArray(Array.from(result.diagnostics)));
    });

    test(`renderFromMusicXml survives ${label}`, () => {
      const result = NE.renderFromMusicXml(xml, { domParser });
      assert.equal(typeof result.svg, 'string');
    });
  }

  test('a bad payload at the OMR boundary is a value, not a throw', () => {
    const result = NE.validateOmrResult({ contractVersion: '9.9' });
    assert.equal(result.result, undefined);
    assert.ok(result.diagnostics.length > 0);
  });

  test('the engine never mutates what it was handed', () => {
    const xml =
      '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
      '<measure number="1"><attributes><divisions>4</divisions></attributes>' +
      '<note><pitch><step>C</step><octave>4</octave></pitch><duration>16</duration>' +
      '<voice>1</voice><type>whole</type></note></measure></part></score-partwise>';
    const before = xml;
    const first = NE.renderFromMusicXml(xml, { domParser }).svg;
    const second = NE.renderFromMusicXml(xml, { domParser }).svg;
    assert.equal(xml, before, 'the input string is untouched');
    assert.equal(first, second, 'rendering twice gives the same bytes');
  });
});

describe('bundle and module entry agree', () => {
  test('the shipped bundle exposes the same contract version', () => {
    const bundle = fs.readFileSync(
      new URL('../../dist/notation-engine.js', import.meta.url),
      'utf8',
    );
    assert.ok(
      bundle.includes(`ENGINE_API_VERSION = "${NE.ENGINE_API_VERSION}"`),
      'bundle and source agree',
    );
  });
});
