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
    // The noteheads are drawn and the round cluster head is not, so one score
    // that uses both proves the two paths coexist instead of one quietly
    // replacing the other. (This used to use <pppp>, which was undrawn then;
    // Phase 1 drew the whole dynamic ladder, so the example moved to a head
    // that is still `planned`.)
    const xml = SCORE.replace(
      '<note><rest/><duration>2</duration><type>half</type></note>',
      '<note><pitch><step>B</step><octave>3</octave></pitch><duration>1</duration>' +
        '<type>quarter</type><notehead>cluster</notehead></note>',
    );
    const uses = new Map();
    NE.setGlyphUseRecorder((glyph, used) => uses.set(glyph, used));
    const { svg } = render(xml, { glyphs: { source: 'original' } });
    NE.setGlyphUseRecorder(undefined);
    assert.ok(drawnGlyphs(svg).length > 0, 'the drawn glyphs are still drawn');
    assert.equal(uses.get('noteheadBlack'), 'original');
    assert.equal(uses.get('noteheadClusterRoundBlack'), 'font');
    assert.match(svg, /font-family="Bravura"/, 'the undrawn notehead falls back to the font');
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

/**
 * Part W Phase 1: the dynamic ladder, end to end.
 *
 * The unit tests above check that the *mapping* has an answer for every
 * level. This one checks the thing a reader of a score actually sees: that
 * the production render path asks the font for each level's mark and gets
 * this engine's artwork back instead. Having artwork in the inventory is not
 * the same as using it -- a glyph is found by the SMuFL name the renderer
 * asks for, so one misspelt name sends that level quietly back to the font.
 */
describe('Part W Phase 1: every dynamic level draws from our own artwork', () => {
  const dynamicScore = (name) => `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>1</divisions>
        <clef><sign>G</sign><line>2</line></clef>
      </attributes>
      <direction placement="below">
        <direction-type><dynamics><${name}/></dynamics></direction-type>
      </direction>
      <note>
        <pitch><step>C</step><octave>4</octave></pitch>
        <duration>4</duration><type>quarter</type>
      </note>
    </measure>
  </part>
</score-partwise>`;

  /** Every dynamic glyph name the render path touched, with its source. */
  const dynamicUses = (name) => {
    const uses = new Map();
    NE.setGlyphUseRecorder((glyph, used) => uses.set(glyph, used));
    try {
      render(dynamicScore(name), { glyphs: { source: 'original' } });
    } finally {
      NE.setGlyphUseRecorder(undefined);
    }
    return [...uses].filter(([glyph]) => glyph.startsWith('dynamic'));
  };

  test('the ladder is the twenty-five levels the engine says it draws', () => {
    assert.equal(NE.DYNAMIC_LEVELS.length, 25);
  });

  test('all twenty-five levels draw from artwork, with no font fallback at all', () => {
    const fromFont = [];
    const drawn = [];
    for (const level of NE.DYNAMIC_LEVELS) {
      const uses = dynamicUses(level);
      assert.ok(uses.length > 0, `${level} drew no dynamic glyph at all`);
      for (const [glyph, used] of uses) {
        if (used !== 'original') fromFont.push(`${level} -> ${glyph} (${used})`);
        else drawn.push(`${level} -> ${glyph}`);
      }
    }
    assert.deepEqual(fromFont, [], `levels still coming from the font:\n  ${fromFont.join('\n  ')}`);
    assert.equal(drawn.length, 25, `expected 25 levels drawn, got ${drawn.length}`);
  });

  test('each level draws its own mark, not a neighbour with fewer letters', () => {
    // A level whose id spells a different number of letters is drawing the
    // wrong mark: `pppp` landing on `ppp` is four bowls drawn as three.
    const wordIds = { mf: 'mezzoForte', ff: 'fortissimo', rf: 'rfz', n: 'niente' };
    const ids = new Set();
    for (const level of NE.DYNAMIC_LEVELS) {
      const uses = dynamicUses(level);
      assert.equal(uses.length, 1, `${level} drew ${uses.length} glyphs`);
      const [glyphName] = uses[0];
      const glyph = NE.originalGlyph(glyphName);
      assert.ok(glyph !== undefined, `${level} asks for "${glyphName}", which has no artwork`);
      const spelled = glyph.id.slice('msharing.dynamic.'.length);
      assert.equal(
        spelled,
        wordIds[level] ?? level,
        `${level} resolved to ${glyph.id}`,
      );
      ids.add(glyph.id);
    }
    // Every level has its own artwork; none is a duplicate of another.
    assert.equal(ids.size, NE.DYNAMIC_LEVELS.length);
  });

  test('the artwork a level draws is the one its own mapping names', () => {
    for (const level of NE.DYNAMIC_LEVELS) {
      const mapping = NE.glyphForDynamic(level);
      assert.equal(mapping.ok, true, `${level} has no mapping`);
      const [glyphName] = dynamicUses(level)[0];
      const drawn = NE.originalGlyph(glyphName);
      assert.equal(drawn?.id, mapping.glyphId, `${level} maps to ${mapping.glyphId} but drew ${drawn?.id}`);
    }
  });

  test('the font source is still the default, and still draws no artwork', () => {
    assert.equal(NE.resolveConfig({}).glyphs.source, 'font');
    const uses = new Map();
    NE.setGlyphUseRecorder((glyph, used) => uses.set(glyph, used));
    try {
      render(dynamicScore('sfz'));
    } finally {
      NE.setGlyphUseRecorder(undefined);
    }
    assert.equal(
      [...uses].filter(([, used]) => used === 'original').length,
      0,
      'the default source drew original artwork',
    );
  });
});
