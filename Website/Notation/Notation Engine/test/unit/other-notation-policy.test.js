import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const score = (notations) =>
  '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
  '<measure number="1"><attributes><divisions>4</divisions>' +
  '<time><beats>4</beats><beat-type>4</beat-type></time>' +
  '<clef><sign>G</sign><line>2</line></clef></attributes>' +
  '<note><pitch><step>C</step><octave>4</octave></pitch><duration>16</duration>' +
  `<voice>1</voice><type>whole</type><notations>${notations}</notations></note>` +
  '</measure></part></score-partwise>';

const parse = (notations) => NE.parseMusicXml(score(notations), { domParser });
const codes = (result) => Array.from(result.diagnostics, (d) => d.code);
const noteOf = (result) => result.score.parts[0].measures[0].voices[0].events[0];
const otherArticulation = (text) =>
  `<articulations><other-articulation>${text}</other-articulation></articulations>`;
const otherOrnament = (text) => `<ornaments><other-ornament>${text}</other-ornament></ornaments>`;

describe('<other-articulation> free text: rename what names a fixed mark, report the rest', () => {
  test('a text naming a fixed articulation is drawn as that articulation', () => {
    const result = parse(otherArticulation('marcato'));
    assert.deepEqual([...noteOf(result).articulations], ['marcato']);
    assert.ok(codes(result).includes('OTHER_ARTICULATION_MAPPED'));
    assert.ok(!codes(result).includes('UNSUPPORTED_OTHER_ARTICULATION'));
  });

  test('the mapped diagnostic carries the text the file wrote', () => {
    const result = parse(otherArticulation('Strong Accent'));
    const mapped = result.diagnostics.find((d) => d.code === 'OTHER_ARTICULATION_MAPPED');
    assert.ok(mapped, 'a mapped diagnostic');
    assert.match(mapped.message, /Strong Accent/);
  });

  test('spelling, case and separators do not matter', () => {
    for (const spelling of [
      'staccatissimo',
      'Staccatissimo',
      'staccat-issimo',
      'articStaccatissimoAbove',
    ]) {
      const result = parse(otherArticulation(spelling));
      assert.deepEqual(
        [...noteOf(result).articulations],
        ['staccatissimo'],
        `"${spelling}" names the staccatissimo mark`,
      );
    }
  });

  test('portato and its SMuFL spelling both land on detached legato', () => {
    for (const spelling of ['portato', 'articTenutoStaccatoAbove']) {
      assert.deepEqual(
        [...noteOf(parse(otherArticulation(spelling))).articulations],
        ['detachedLegato'],
      );
    }
  });

  test('a text naming no drawable articulation is reported WITH the text, and nothing is drawn', () => {
    const result = parse(otherArticulation('harmonic'));
    assert.deepEqual([...(noteOf(result).articulations ?? [])], []);
    const ignored = result.diagnostics.find((d) => d.code === 'UNSUPPORTED_OTHER_ARTICULATION');
    assert.ok(ignored, 'an unsupported-other diagnostic');
    assert.match(ignored.message, /harmonic/);
    assert.ok(!codes(result).includes('OTHER_ARTICULATION_MAPPED'));
  });

  test('an empty <other-articulation> says it names no mark', () => {
    const result = parse('<articulations><other-articulation/></articulations>');
    assert.deepEqual([...(noteOf(result).articulations ?? [])], []);
    assert.ok(codes(result).includes('UNSUPPORTED_OTHER_ARTICULATION'));
  });

  test('an unknown ELEMENT name still reports the old code', () => {
    const result = parse('<articulations><spiccato/></articulations>');
    assert.ok(codes(result).includes('UNSUPPORTED_ARTICULATION'));
    assert.ok(!codes(result).includes('UNSUPPORTED_OTHER_ARTICULATION'));
  });

  test('every policy spelling reaches a type the engine can draw', () => {
    for (const text of NE.otherArticulationPolicyTexts()) {
      const result = parse(otherArticulation(text));
      const drawn = noteOf(result).articulations ?? [];
      assert.equal(drawn.length, 1, `"${text}" maps to exactly one articulation`);
      assert.notEqual(
        NE.getGlyph(NE.articulationGlyphName(drawn[0], 'above')),
        undefined,
        `"${text}" -> ${drawn[0]} has a glyph`,
      );
    }
  });
});

describe('<other-ornament> free text: the same policy, one table over', () => {
  test('a text naming a fixed ornament is drawn as that ornament', () => {
    const result = parse(otherOrnament('upper-mordent'));
    assert.deepEqual([...noteOf(result).ornaments], ['invertedMordent']);
    assert.ok(codes(result).includes('OTHER_ORNAMENT_MAPPED'));
  });

  test('the SMuFL glyph name is understood', () => {
    assert.deepEqual([...noteOf(parse(otherOrnament('ornamentTrill'))).ornaments], ['trill']);
  });

  test('a text naming no drawable ornament is reported with its text', () => {
    const result = parse(otherOrnament('zigzag'));
    assert.deepEqual([...(noteOf(result).ornaments ?? [])], []);
    const ignored = result.diagnostics.find((d) => d.code === 'UNSUPPORTED_OTHER_ORNAMENT');
    assert.ok(ignored);
    assert.match(ignored.message, /zigzag/);
  });

  test('an unknown ornament ELEMENT name still reports UNSUPPORTED_ORNAMENT', () => {
    const result = parse('<ornaments><flip/></ornaments>');
    assert.ok(codes(result).includes('UNSUPPORTED_ORNAMENT'));
  });

  test('every ornament policy spelling reaches a type the engine can draw', () => {
    for (const text of NE.otherOrnamentPolicyTexts()) {
      const drawn = noteOf(parse(otherOrnament(text))).ornaments ?? [];
      assert.equal(drawn.length, 1, `"${text}" maps to exactly one ornament`);
      assert.notEqual(
        NE.getGlyph(NE.ornamentGlyphName(drawn[0])),
        undefined,
        `"${text}" -> ${drawn[0]} has a glyph`,
      );
    }
  });
});
