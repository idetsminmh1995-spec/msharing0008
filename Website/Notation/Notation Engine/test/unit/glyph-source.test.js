import { test, describe, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const FIXTURES_DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'fixtures',
  'musicxml',
);

const NE = loadEngine();
const domParser = testDomParser();

afterEach(() => NE.setGlyphUseRecorder(undefined));

function render(xml, config) {
  return NE.renderFromMusicXml(xml, { domParser, config });
}

const SCORE = `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>1</divisions>
        <key><fifths>-1</fifths></key>
        <time><beats>4</beats><beat-type>4</beat-type></time>
        <clef><sign>F</sign><line>4</line></clef>
      </attributes>
      <note>
        <pitch><step>B</step><alter>-1</alter><octave>3</octave></pitch>
        <duration>1</duration><type>quarter</type>
        <notations><articulations><staccato/></articulations></notations>
      </note>
      <note><rest/><duration>2</duration><type>half</type></note>
    </measure>
  </part>
</score-partwise>`;

const drawnGlyphs = (svg) => [...svg.matchAll(/data-glyph="([^"]+)"/g)].map((match) => match[1]);

describe('glyph source: the font, or our own artwork (Part W.6)', () => {
  test('the default source is the font, so existing scores are untouched', () => {
    const { svg } = render(SCORE);
    assert.equal(drawnGlyphs(svg).length, 0);
    assert.match(svg, /font-family="Bravura"/);
    assert.equal(NE.resolveConfig({}).glyphs.source, 'font');
  });

  test('source "original" draws noteheads, clefs, accidentals, rests and digits from geometry', () => {
    const { svg } = render(SCORE, { glyphs: { source: 'original' } });
    const drawn = drawnGlyphs(svg);
    assert.ok(drawn.includes('msharing.clef.f'), `clef from artwork: ${drawn.join(', ')}`);
    assert.ok(drawn.includes('msharing.accidental.flat'));
    assert.ok(drawn.includes('msharing.notehead.filled'));
    assert.ok(drawn.includes('msharing.rest.half'));
    assert.ok(drawn.includes('msharing.timeSignature.4'));
    // and they are real paths, not text
    assert.match(svg, /<path d="M[^"]*" fill="#[0-9a-fA-F]{3,6}"/);
  });

  test('a glyph we have not drawn still comes from the font, so nothing disappears', () => {
    // The noteheads are drawn and pppp is not, so one score that uses both
    // proves the two paths coexist instead of one quietly replacing the other.
    const xml = SCORE.replace(
      '</measure>',
      '<direction placement="below"><direction-type><dynamics><pppp/></dynamics></direction-type></direction>' +
        '</measure>',
    );
    const uses = new Map();
    NE.setGlyphUseRecorder((glyph, used) => uses.set(glyph, used));
    const { svg } = render(xml, { glyphs: { source: 'original' } });
    NE.setGlyphUseRecorder(undefined);
    assert.ok(drawnGlyphs(svg).length > 0, 'the drawn glyphs are still drawn');
    assert.equal(uses.get('noteheadBlack'), 'original');
    assert.equal(uses.get('dynamicPPPP'), 'font');
    assert.match(svg, /font-family="Bravura"/, 'the undrawn dynamic falls back to the font');
  });

  test('the recorder reports every glyph and where it came from', () => {
    const uses = new Map();
    NE.setGlyphUseRecorder((name, used) => uses.set(name, used));
    render(SCORE, { glyphs: { source: 'original' } });
    assert.equal(uses.get('noteheadBlack'), 'original');
    assert.equal(uses.get('fClef'), 'original');
    assert.equal(uses.get('timeSig4'), 'original');
    assert.ok(
      [...uses].some(([name, used]) => name.startsWith('articStaccato') && used === 'original'),
      `staccato from artwork: ${[...uses].map(([n, u]) => `${n}:${u}`).join(', ')}`,
    );
  });

  test('the same score drawn twice is byte-identical: the switch has no hidden state', () => {
    const a = render(SCORE, { glyphs: { source: 'original' } }).svg;
    const b = render(SCORE, { glyphs: { source: 'original' } }).svg;
    assert.equal(a, b);
  });

  test('switching back to the font restores the font output exactly', () => {
    const font = render(SCORE).svg;
    render(SCORE, { glyphs: { source: 'original' } });
    assert.equal(render(SCORE).svg, font);
  });

  test('geometry output carries no font reference at all', () => {
    const { svg } = render(SCORE, { glyphs: { source: 'original' } });
    const head = drawnGlyphs(svg)[0];
    const glyphMarkup = svg.slice(svg.indexOf(`data-glyph="${head}"`) - 60);
    assert.doesNotMatch(glyphMarkup.slice(0, 400), /font-family/);
  });

  test('no drawn glyph is unreachable: every fixture that asks for one gets it', () => {
    // Three renderers drew their glyphs with their own local option object
    // and quietly kept the font (time signatures, repeat dots, metronome
    // marks). Drawing a glyph nobody can reach is worse than not drawing
    // it, so this walks the whole corpus and names the offenders.
    const unreachable = new Map();
    for (const name of fs.readdirSync(FIXTURES_DIR).filter((f) => f.endsWith('.musicxml'))) {
      const xml = fs.readFileSync(path.join(FIXTURES_DIR, name), 'utf8');
      const uses = new Map();
      NE.setGlyphUseRecorder((glyph, used) => uses.set(glyph, used));
      render(xml, { glyphs: { source: 'original' } });
      NE.setGlyphUseRecorder(undefined);
      for (const [glyph, used] of uses) {
        if (used === 'font' && NE.originalGlyph(glyph)?.status === 'implemented') {
          unreachable.set(glyph, name);
        }
      }
    }
    assert.deepEqual(
      [...unreachable].map(([glyph, name]) => `${glyph} (${name})`),
      [],
      'these glyphs have artwork but still came from the font',
    );
  });
});
