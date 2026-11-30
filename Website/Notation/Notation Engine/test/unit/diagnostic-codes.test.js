import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const DOC = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..',
  'Notation Plan',
  'Documentation',
  'Diagnostic-Codes.md',
);
const FIXTURES = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'fixtures',
  'musicxml',
);

const documented = () =>
  new Set(
    [...fs.readFileSync(DOC, 'utf8').matchAll(/^\| `([A-Z][A-Z0-9_]*)` \|/gm)].map((m) => m[1]),
  );

const MALFORMED = [
  '',
  'not xml',
  '<html/>',
  '<score-partwise><part-list/></score-partwise>',
  '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1"><measure number="1">' +
    '<note><pitch><step>Q</step></pitch><duration>x</duration></note>' +
    '<note><unpitched><display-step>H</display-step></unpitched><duration>4</duration>' +
    '<instrument id="nope"/></note></measure></part></score-partwise>',
  '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
    '<measure number="1"><attributes><divisions>0</divisions></attributes>' +
    '<note><pitch><step>C</step><octave>4</octave><alter>3</alter></pitch><duration>4</duration>' +
    '<voice>1</voice><type>quadruple-whole</type><accidental>gigantic</accidental>' +
    '<notations><articulations><unknown-mark/></articulations>' +
    '<ornaments><other-ornament>trill</other-ornament></ornaments></notations>' +
    '<lyric><text>x</text></lyric></note></measure></part></score-partwise>',
];

describe('U.2 every diagnostic the engine emits is a documented, stable code', () => {
  const emitted = new Map();

  const collect = (label, diagnostics) => {
    for (const diagnostic of diagnostics) {
      const known = emitted.get(diagnostic.code) ?? new Set();
      known.add(label);
      emitted.set(diagnostic.code, known);
    }
  };

  for (const name of fs.readdirSync(FIXTURES).filter((f) => f.endsWith('.musicxml'))) {
    const parsed = NE.parseMusicXml(fs.readFileSync(path.join(FIXTURES, name), 'utf8'), {
      domParser,
    });
    collect(name, parsed.diagnostics);
  }
  for (const [index, xml] of MALFORMED.entries()) {
    const parsed = NE.parseMusicXml(xml, { domParser });
    collect(`malformed#${index}`, parsed.diagnostics);
  }

  test('the sweep really did produce diagnostics', () => {
    assert.ok(emitted.size >= 15, `only ${emitted.size} distinct codes seen`);
  });

  test('each emitted code is in the generated contract document', () => {
    const doc = documented();
    const missing = [...emitted.keys()].filter((code) => !doc.has(code));
    assert.deepEqual(missing, [], `undocumented codes: ${missing.join(', ')}`);
  });

  test('each emitted code is machine-readable: uppercase, no spaces, no prose', () => {
    for (const code of emitted.keys()) {
      assert.match(code, /^[A-Z][A-Z0-9_]*$/, `${code} is not a stable code`);
    }
  });

  test('the document has no duplicates and no empty table rows', () => {
    const codes = [...fs.readFileSync(DOC, 'utf8').matchAll(/^\| `([A-Z][A-Z0-9_]*)` \|/gm)].map(
      (m) => m[1],
    );
    assert.equal(new Set(codes).size, codes.length, 'a code is listed twice');
    assert.ok(codes.length >= 60, `only ${codes.length} codes documented`);
  });

  test('codes a host already maps are still spelled the same way', () => {
    // These are the ones hosts are most likely to have translations for.
    const doc = documented();
    for (const code of [
      'UNKNOWN_ELEMENT',
      'UNSUPPORTED_ACCIDENTAL',
      'MISSING_DIVISIONS',
      'INVALID_PITCH_STEP',
      'MEASURE_OVERRUN',
      'UNSUPPORTED_ROOT',
    ]) {
      assert.ok(doc.has(code), `${code} disappeared from the contract`);
    }
  });

  test('every diagnostic carries a human message beside its code', () => {
    const parsed = NE.parseMusicXml(
      '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
        '<measure number="1"><note><pitch><step>Q</step></pitch></note></measure>' +
        '</part></score-partwise>',
      { domParser },
    );
    assert.ok(parsed.diagnostics.length > 0);
    for (const diagnostic of parsed.diagnostics) {
      assert.equal(typeof diagnostic.message, 'string');
      assert.ok(diagnostic.message.length > 0, `${diagnostic.code} has no message`);
    }
  });
});
