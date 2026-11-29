import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

/**
 * Four quarter notes, the last one short-spaced (a quarter after a dotted
 * half) so the engraved note positions and the linear beat grid disagree.
 */
const xml = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part-list><score-part id="P1"><part-name>Flute</part-name></score-part></part-list>
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>4</divisions>
        <time><beats>4</beats><beat-type>4</beat-type></time>
        <clef><sign>G</sign><line>2</line></clef>
      </attributes>
      <direction placement="above">
        <direction-type><metronome><beat-unit>quarter</beat-unit><per-minute>120</per-minute></metronome></direction-type>
      </direction>
      <note><pitch><step>C</step><octave>5</octave></pitch><duration>6</duration><type>half</type><dot/><stem>up</stem></note>
      <note><pitch><step>D</step><octave>5</octave></pitch><duration>2</duration><type>quarter</type><stem>up</stem></note>
      <note><pitch><step>E</step><octave>5</octave></pitch><duration>8</duration><type>half</type><stem>up</stem></note>
    </measure>
  </part>
</score-partwise>`;

const svg = NE.renderFromMusicXml(xml, { domParser }).svg;

const tempoX = () => {
  const m = svg.match(/<text x="([\d.]+)"[^>]*font-family="Bravura"[^>]*>\uECA5<\/text>/);
  assert.ok(m !== null, 'the tempo mark’s note glyph is drawn');
  return Number(m[1]);
};

const firstNoteheadX = () => {
  const m = svg.match(/<text x="([\d.]+)"[^>]*font-family="Bravura"[^>]*>\uE0A3<\/text>/);
  assert.ok(m !== null, 'the first notehead is drawn');
  return Number(m[1]);
};

describe('a tempo mark sits over the note it describes (PLAN L.17)', () => {
  test('the metronome note is drawn at the first note’s own x, not at the beat grid’s', () => {
    assert.equal(tempoX(), firstNoteheadX());
  });

  test('the BPM text follows the metronome note', () => {
    const m = svg.match(/<text x="([\d.]+)"[^>]*font-family="Manrope[^"]*"[^>]*>= 120<\/text>/);
    assert.ok(m !== null, 'the "= 120" text is drawn');
    assert.ok(Number(m[1]) > tempoX(), 'the text starts to the right of the note glyph');
  });
});
