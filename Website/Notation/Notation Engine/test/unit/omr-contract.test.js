import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const MUSIC_XML =
  '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
  '<measure number="1"><attributes><divisions>4</divisions>' +
  '<time><beats>4</beats><beat-type>4</beat-type></time>' +
  '<clef><sign>G</sign><line>2</line></clef></attributes>' +
  '<note><pitch><step>C</step><octave>4</octave></pitch><duration>16</duration>' +
  '<voice>1</voice><type>whole</type></note></measure></part></score-partwise>';

const payload = (extra = {}) => ({
  contractVersion: '1.0',
  source: { provider: 'test-recogniser', documentId: 'doc-1', page: 1 },
  musicXml: MUSIC_XML,
  ...extra,
});

const codes = (diagnostics) => Array.from(diagnostics, (d) => d.code);

describe('OMR contract: a versioned, validated boundary in front of the existing parser', () => {
  test("a well-formed payload imports, and the score is the parser's own", () => {
    const imported = NE.importOmrResult(payload(), { domParser });
    assert.equal(imported.parsed.score.parts[0].measures[0].voices[0].events.length, 1);
    assert.equal(imported.source.provider, 'test-recogniser');
    assert.equal(imported.source.documentId, 'doc-1');
    assert.deepEqual(codes(imported.contractDiagnostics), []);
  });

  test('the score the OMR boundary hands over is the score plain MusicXML produces', () => {
    const viaOmr = NE.importOmrResult(payload(), { domParser }).parsed;
    const plain = NE.parseMusicXml(MUSIC_XML, { domParser });
    assert.deepEqual(
      JSON.parse(JSON.stringify(viaOmr.score)),
      JSON.parse(JSON.stringify(plain.score)),
      'no second score model, no second parse',
    );
  });

  test('a future major version is refused, and says which version it speaks', () => {
    const { result, diagnostics } = NE.validateOmrResult(payload({ contractVersion: '2.0' }));
    assert.equal(result, undefined);
    const refused = diagnostics.find((d) => d.code === 'OMR_CONTRACT_UNSUPPORTED_VERSION');
    assert.ok(refused);
    assert.match(refused.message, /1\.0/);
  });

  test('a missing version is refused the same way', () => {
    const { contractVersion, ...withoutVersion } = payload();
    assert.ok(contractVersion);
    assert.ok(
      codes(NE.validateOmrResult(withoutVersion).diagnostics).includes(
        'OMR_CONTRACT_UNSUPPORTED_VERSION',
      ),
    );
  });

  test('a minor version bump within 1.x is accepted', () => {
    const { result } = NE.validateOmrResult(payload({ contractVersion: '1.7' }));
    assert.ok(result, '1.7 is still contract 1');
  });

  test('a payload with no score is refused: the engine imports no other model', () => {
    const { musicXml, ...withoutScore } = payload();
    assert.ok(musicXml);
    const { result, diagnostics } = NE.validateOmrResult(withoutScore);
    assert.equal(result, undefined);
    assert.ok(codes(diagnostics).includes('OMR_MISSING_MUSICXML'));
  });

  test('a payload with no source is refused: provenance is not optional', () => {
    const { source, ...withoutSource } = payload();
    assert.ok(source);
    assert.ok(
      codes(NE.validateOmrResult(withoutSource).diagnostics).includes('OMR_MISSING_SOURCE'),
    );
  });

  test('an object that is not a payload at all comes back as a diagnostic, not a throw', () => {
    const { result, diagnostics } = NE.validateOmrResult('not an object');
    assert.equal(result, undefined);
    assert.ok(codes(diagnostics).includes('OMR_INVALID_PAYLOAD'));
  });

  test('unknown top-level fields are kept and reported, never read', () => {
    const { result, unknownFields } = NE.validateOmrResult(
      payload({ vendorTrace: { run: 7 }, staffSkew: 0.3 }),
    );
    assert.deepEqual(Object.keys(unknownFields).sort(), ['staffSkew', 'vendorTrace']);
    assert.deepEqual(result.vendorTrace, { run: 7 });
  });
});

describe('OMR confidence: advisory metadata that never moves ink', () => {
  const withConfidence = payload({
    confidence: [
      {
        target: { level: 'note', partId: 'P1', measureNumber: 1, voiceId: 1, eventIndex: 0 },
        value: 0.42,
      },
      { target: { level: 'measure', partId: 'P1', measureNumber: 1 }, value: 0.9 },
    ],
  });

  test('confidence is carried on the import and reachable per element', () => {
    const imported = NE.importOmrResult(withConfidence, { domParser });
    const entry = NE.confidenceFor(imported, {
      level: 'note',
      partId: 'P1',
      measureNumber: 1,
      voiceId: 1,
      eventIndex: 0,
    });
    assert.equal(entry.value, 0.42);
  });

  test('an out-of-range confidence is clamped, with a warning', () => {
    const { result, diagnostics } = NE.validateOmrResult(
      payload({ confidence: [{ target: { level: 'note' }, value: 4 }] }),
    );
    assert.equal(result.confidence[0].value, 1);
    assert.ok(codes(diagnostics).includes('OMR_INVALID_CONFIDENCE'));
  });

  test('an entry with an unknown level is dropped, and the import still happens', () => {
    const { result, diagnostics } = NE.validateOmrResult(
      payload({ confidence: [{ target: { level: 'nebula' }, value: 0.5 }] }),
    );
    assert.ok(result, 'the score is unaffected by a bad confidence entry');
    assert.deepEqual([...result.confidence], []);
    assert.ok(codes(diagnostics).includes('OMR_INVALID_CONFIDENCE'));
  });

  test('confidence changes nothing that is drawn', () => {
    const withValues = NE.importOmrResult(withConfidence, { domParser });
    const without = NE.importOmrResult(payload(), { domParser });
    const a = NE.renderParsedMusicXml(withValues.parsed, { domParser }).svg;
    const b = NE.renderParsedMusicXml(without.parsed, { domParser }).svg;
    assert.equal(a, b, 'a low-confidence note is still drawn as that note');
  });

  test('a payload with no confidence at all is accepted', () => {
    const imported = NE.importOmrResult(payload(), { domParser });
    assert.deepEqual([...imported.confidence], []);
  });
});

describe("OMR diagnostics: the recogniser's complaints stay the recogniser's", () => {
  const withDiagnostics = payload({
    partial: true,
    diagnostics: [
      { code: 'OMR_STAFF_SKEW', severity: 'warning', message: 'page 1 leans 1.4 degrees', page: 1 },
      { code: 'OMR_LOW_INK', severity: 'info', message: 'faint staff lines in system 3' },
    ],
  });

  test('recognition diagnostics and engine diagnostics are returned in separate lists', () => {
    const imported = NE.importOmrResult(withDiagnostics, { domParser });
    assert.equal(
      imported.omrDiagnostics.map((d) => d.code).join(','),
      'OMR_STAFF_SKEW,OMR_LOW_INK',
    );
    assert.ok(Array.isArray(imported.engineDiagnostics));
    for (const d of imported.engineDiagnostics) {
      assert.ok(!d.code.startsWith('OMR_'), 'no engine diagnostic wears an OMR code');
    }
  });

  test('a partial recognition is reported as such, and does not stop the import', () => {
    const imported = NE.importOmrResult(withDiagnostics, { domParser });
    assert.equal(imported.partial, true);
    assert.ok(codes(imported.contractDiagnostics).includes('OMR_PARTIAL_RECOGNITION'));
    assert.equal(imported.parsed.score.parts.length, 1);
  });

  test('a malformed diagnostics entry is dropped without losing the score', () => {
    const { result, diagnostics } = NE.validateOmrResult(
      payload({ diagnostics: [{ code: 'no message' }] }),
    );
    assert.ok(result);
    assert.deepEqual([...result.diagnostics], []);
    assert.ok(codes(diagnostics).includes('OMR_INVALID_DIAGNOSTICS'));
  });

  test("the engine never claims a recogniser's note is correct", () => {
    // The contract carries no "verified" flag: a recogniser that is unsure
    // says so through confidence and its own diagnostics, and the engine
    // passes both through untouched.
    const imported = NE.importOmrResult(withDiagnostics, { domParser });
    assert.equal(Object.hasOwn(imported, 'verified'), false);
  });
});

describe('OMR adapters: the engine hardcodes no recogniser', () => {
  const adapter = {
    name: 'vendor-x',
    toOmrResult: (raw) => ({
      contractVersion: '1.0',
      source: { provider: 'vendor-x', documentId: raw.id, page: raw.page },
      musicXml: raw.xml,
    }),
  };

  test("an adapter's payload imports through the same validated boundary", () => {
    const imported = NE.importFromOmrAdapter(
      adapter,
      { id: 'scan-9', page: 2, xml: MUSIC_XML },
      { domParser },
    );
    assert.equal(imported.source.documentId, 'scan-9');
    assert.equal(imported.source.page, 2);
    assert.equal(imported.parsed.score.parts.length, 1);
  });

  test('an adapter that produces a bad payload fails validation, not the caller', () => {
    const broken = { name: 'broken', toOmrResult: () => ({ contractVersion: '1.0' }) };
    const { imported, diagnostics } = NE.tryImportOmrResult(broken.toOmrResult(), { domParser });
    assert.equal(imported, undefined);
    assert.ok(codes(diagnostics).includes('OMR_MISSING_SOURCE'));
  });

  test("a multi-page handoff keeps each page's source and imports each page's score", () => {
    const pages = [1, 2].map((page) =>
      NE.importFromOmrAdapter(adapter, { id: 'scan-9', page, xml: MUSIC_XML }, { domParser }),
    );
    assert.deepEqual(
      pages.map((p) => p.source.page),
      [1, 2],
    );
    for (const p of pages) assert.equal(p.parsed.score.parts[0].measures.length, 1);
  });
});

describe('OMR boundary regression: an ordinary import is untouched', () => {
  test('a render from plain MusicXML is byte-identical to one from the OMR path', () => {
    const plain = NE.renderFromMusicXml(MUSIC_XML, { domParser }).svg;
    const imported = NE.importOmrResult(payload(), { domParser });
    const viaOmr = NE.renderParsedMusicXml(imported.parsed, { domParser }).svg;
    assert.equal(viaOmr, plain);
  });

  test('no image, ML or UI work lives behind this boundary', () => {
    const exported = Object.keys(NE).filter((name) => /^(recogni|ocr|camera|image)/i.test(name));
    assert.deepEqual(exported, [], 'the engine exports no recognition machinery');
  });
});
