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

/** The SMuFL name of every glyph drawn from artwork, in drawing order. */
const drawnGlyphs = (svg) => [...svg.matchAll(/data-glyph="([^"]+)"/g)].map((match) => match[1]);

/** The engine's own id for every glyph drawn from artwork, in drawing order. */
const drawnIds = (svg) =>
  [...svg.matchAll(/data-original-id="([^"]+)"/g)].map((match) => match[1]);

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
    const ids = drawnIds(svg);
    assert.ok(ids.includes('msharing.clef.f'), `clef from artwork: ${ids.join(', ')}`);
    assert.ok(ids.includes('msharing.accidental.flat'));
    assert.ok(ids.includes('msharing.notehead.filled'));
    assert.ok(ids.includes('msharing.rest.half'));
    assert.ok(ids.includes('msharing.timeSignature.4'));
    // `data-glyph` names the SMuFL glyph, so a score names its glyphs the
    // way the notation does.
    assert.ok(drawn.includes('fClef'), `SMuFL names: ${drawn.join(', ')}`);
    // and they are real paths, not text
    assert.match(svg, /<path d="M[^"]*" fill="#[0-9a-fA-F]{3,6}"/);
  });

  test('a glyph we have not drawn is never borrowed from a font', () => {
    // W.12.2: `original` mode has one source. A mark the artwork does not
    // carry is left out and reported -- the recorder says `missing`, and no
    // font-family appears anywhere in the output. The old behaviour (fall
    // back to the font per glyph) is what made a substituted shape invisible.
    const uses = new Map();
    NE.setGlyphUseRecorder((glyph, used) => uses.set(glyph, used));
    const undrawn = NE.renderNamedGlyph('brassMuteClosed', 'a glyph nobody drew', {
      x: 0,
      y: 0,
      color: '#000',
      fontFamily: 'Bravura',
      glyphSource: 'original',
    });
    NE.setGlyphUseRecorder(undefined);
    assert.equal(undrawn, '');
    assert.equal(uses.get('brassMuteClosed'), 'missing');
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

  test('a glyph the artwork cannot draw is reported, never substituted', () => {
    const seen = [];
    NE.setMissingGlyphReporter((name, what) => seen.push([name, what]));
    const markup = NE.renderNamedGlyph('brassMuteClosed', 'mute', {
      x: 0,
      y: 0,
      color: '#000',
      glyphSource: 'original',
    });
    NE.setMissingGlyphReporter(undefined);
    assert.equal(markup, '', 'nothing was drawn in its place');
    assert.deepEqual(seen, [['brassMuteClosed', 'mute']], 'and the caller heard about it');
  });

  test('a score that asks for undrawn artwork says so in its diagnostics', () => {
    // A composite time signature draws a plus sign between its numbers.
    // The artwork has no plus yet, so the render reports GLYPH_NOT_DRAWN
    // rather than borrowing a shape from a font it no longer ships.
    const xml = SCORE.replace(
      '<beats>4</beats><beat-type>4</beat-type>',
      '<beats>3+2</beats><beat-type>8</beat-type>',
    );
    const { svg, diagnostics } = NE.renderFromMusicXml(xml, {
      domParser,
      config: { glyphs: { source: 'original' } },
    });
    const missing = diagnostics.filter((d) => d.code === 'GLYPH_NOT_DRAWN');
    assert.ok(missing.length > 0, `expected a GLYPH_NOT_DRAWN, got ${diagnostics.map((d) => d.code).join(', ')}`);
    assert.ok(missing.some((d) => d.message.includes('timeSigPlus')), missing[0].message);
    assert.ok(!svg.includes('timeSigPlus'), 'and the mark is not faked');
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
