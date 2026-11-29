import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

/**
 * PLAN N.3: "do not silently drop unsupported elements -- keep the
 * diagnostic and the source preservation."
 *
 * `<sound>` is where MusicXML puts playback-only instructions, and it has
 * seventeen attributes. This engine applies exactly one, `tempo`. The other
 * sixteen would each change how the music sounds or where it jumps, so they
 * cannot be dropped without a trace.
 */

const score = (extra) =>
  '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
  `<measure number="1">${extra}<attributes><divisions>4</divisions>` +
  '<time><beats>4</beats><beat-type>4</beat-type></time>' +
  '<clef><sign>G</sign><line>2</line></clef></attributes>' +
  '<note><pitch><step>C</step><octave>5</octave></pitch><duration>16</duration>' +
  '<voice>1</voice><type>whole</type></note></measure></part></score-partwise>';

const codesOf = (parsed) => Array.from(parsed.diagnostics, (d) => d.code);
// Array.from, not .map: `segments` comes from the vm sandbox, so a mapped
// copy would carry the sandbox's Array prototype and fail deepEqual.
const bpms = (svgResult) =>
  Array.from(svgResult.playback.tempoMap.segments, (s) =>
    Math.round(60e6 / s.microsecondsPerQuarter),
  );

describe('<sound> attributes are applied or reported, never silently dropped (PLAN N.3)', () => {
  test('<sound tempo> is still applied as a playback tempo', () => {
    const parsed = NE.parseMusicXml(score('<sound tempo="90"/>'), { domParser });
    assert.deepEqual(codesOf(parsed), [], 'tempo is applied, so it must not report');
    assert.deepEqual(
      bpms(NE.renderFromMusicXml(score('<sound tempo="90"/>'), { domParser })),
      [90],
    );
  });

  test('a <sound> with no tempo still applies nothing, so the default tempo stands', () => {
    assert.deepEqual(bpms(NE.renderFromMusicXml(score(''), { domParser })), [120]);
  });

  test('an unapplied attribute on a bare <sound> reports UNSUPPORTED_SOUND_ATTRIBUTE', () => {
    const parsed = NE.parseMusicXml(score('<sound dynamics="80"/>'), { domParser });
    assert.deepEqual(codesOf(parsed), ['UNSUPPORTED_SOUND_ATTRIBUTE']);
    assert.match(parsed.diagnostics[0].message, /dynamics/);
  });

  test('an unapplied attribute inside <direction> reports too', () => {
    const parsed = NE.parseMusicXml(
      score(
        '<direction><direction-type><words>dolce</words></direction-type>' +
          '<sound dynamics="70"/></direction>',
      ),
      { domParser },
    );
    assert.deepEqual(codesOf(parsed), ['UNSUPPORTED_SOUND_ATTRIBUTE']);
  });

  test('one diagnostic names every unapplied attribute, not one each', () => {
    const parsed = NE.parseMusicXml(score('<sound dacapo="yes" fine="F" pan="30"/>'), {
      domParser,
    });
    const reported = Array.from(parsed.diagnostics, (d) => d.code).filter(
      (code) => code === 'UNSUPPORTED_SOUND_ATTRIBUTE',
    );
    assert.equal(reported.length, 1, 'three attributes must not produce three diagnostics');
    for (const name of ['dacapo', 'fine', 'pan']) {
      assert.match(parsed.diagnostics[0].message, new RegExp(`"${name}"`));
    }
  });

  test('tempo alongside an unapplied attribute applies the tempo AND reports the rest', () => {
    const source = score('<sound tempo="90" dynamics="50"/>');
    const parsed = NE.parseMusicXml(source, { domParser });
    assert.deepEqual(codesOf(parsed), ['UNSUPPORTED_SOUND_ATTRIBUTE']);
    assert.match(parsed.diagnostics[0].message, /dynamics/);
    assert.doesNotMatch(parsed.diagnostics[0].message, /"tempo"/, 'tempo IS applied');
    assert.deepEqual(bpms(NE.renderFromMusicXml(source, { domParser })), [90]);
  });

  test('every attribute MusicXML 4.0 defines is either applied or reported', () => {
    // The `sound` complexType's own attribute list, so a future MusicXML
    // attribute cannot be added to the engine's blind spot by omission.
    const APPLIED = new Set(['tempo']);
    const attributes = [
      'tempo',
      'dynamics',
      'dacapo',
      'segno',
      'dalsegno',
      'coda',
      'tocoda',
      'divisions',
      'forward-repeat',
      'fine',
      'time-only',
      'pizzicato',
      'pan',
      'elevation',
      'damper-pedal',
      'soft-pedal',
      'sostenuto-pedal',
    ];
    for (const name of attributes) {
      const value = name === 'tempo' || name === 'dynamics' || name === 'pan' ? '1' : 'yes';
      const parsed = NE.parseMusicXml(score(`<sound ${name}="${value}"/>`), { domParser });
      const reported = codesOf(parsed).includes('UNSUPPORTED_SOUND_ATTRIBUTE');
      if (APPLIED.has(name)) {
        assert.equal(reported, false, `"${name}" is applied, so it must not report`);
      } else {
        assert.equal(reported, true, `"${name}" is unapplied, so it must report`);
        assert.match(parsed.diagnostics[0].message, new RegExp(`"${name}"`));
      }
    }
  });
});
