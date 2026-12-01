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

/** One measure in the given time signature, so a meter can be rendered alone. */
const meterScore = (symbol) => `<?xml version="1.0" encoding="UTF-8"?>
<score-partwise version="4.0">
  <part id="P1">
    <measure number="1">
      <attributes>
        <divisions>4</divisions>
        <time symbol="${symbol}"><beats>${symbol === 'cut' ? 2 : 4}</beats><beat-type>${symbol === 'cut' ? 2 : 4}</beat-type></time>
        <clef><sign>G</sign><line>2</line></clef>
      </attributes>
      <note><rest/><duration>16</duration><type>whole</type></note>
    </measure>
  </part>
</score-partwise>`;

const COMMON_TIME_SCORE = meterScore('common');
const CUT_TIME_SCORE = meterScore('cut');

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

  test('cut time draws its own artwork instead of reporting a missing glyph', () => {
    // W.1 lists common time and cut time together. Cut time reached the
    // renderer by SMuFL name (`timeSigCutCommon`) long before the artwork
    // carried it, so `original` mode reported GLYPH_NOT_DRAWN and drew no
    // meter at all. The two symbols share the C, so cut time must also keep
    // the common-time outline -- a cut-time C drawn to a different shape
    // would visibly reshape the letter when a score changed meter.
    const cut = CUT_TIME_SCORE;
    const { svg, diagnostics } = render(cut, { glyphs: { source: 'original' } });
    // Arrays from the engine's `vm` sandbox have their own Array prototype, so
    // compare lengths rather than `deepEqual` against a host `[]`.
    assert.equal(
      diagnostics.filter((d) => d.code === 'GLYPH_NOT_DRAWN').length,
      0,
      'cut time still reports a missing glyph',
    );
    assert.ok(
      drawnIds(svg).includes('msharing.timeSignature.cut'),
      `cut time artwork: ${drawnIds(svg).join(', ')}`,
    );
    // The meter's own markup must be pure geometry. Ordinary text elsewhere on
    // the page (the measure number) legitimately keeps a text font.
    const cutMarkup = svg.slice(svg.indexOf('data-glyph="timeSigCutCommon"') - 60);
    assert.doesNotMatch(
      cutMarkup.slice(0, 400),
      /font-family/,
      'cut time borrowed a font glyph',
    );

    const common = render(COMMON_TIME_SCORE, { glyphs: { source: 'original' } }).svg;
    const outlineOf = (out) =>
      (out.match(/data-glyph="timeSig(?:Cut)?Common"[^>]*><path d="([^"]*)"/) ?? [])[1];
    const commonOutline = outlineOf(common);
    assert.ok(commonOutline, 'common time drew no outline to compare');
    assert.ok(
      outlineOf(svg).startsWith(commonOutline),
      'cut time no longer begins with the common-time C outline',
    );
    assert.ok(
      outlineOf(svg).length > commonOutline.length,
      'cut time drew no bar through the C',
    );
  });

  test('the cut-time fixture draws every meter it changes through', () => {
    // The fixture is the corpus's only cut-time score, and it changes
    // cut -> common -> 3/4, so it covers the symbol, the shared C and the
    // digits in one render.
    const xml = fs.readFileSync(path.join(FIXTURES_DIR, 'cut-time.musicxml'), 'utf8');
    const { svg, diagnostics } = render(xml, { glyphs: { source: 'original' } });
    assert.equal(diagnostics.length, 0, 'the cut-time fixture reported a problem');
    const ids = drawnIds(svg);
    for (const id of [
      'msharing.timeSignature.cut',
      'msharing.timeSignature.common',
      'msharing.timeSignature.3',
      'msharing.timeSignature.4',
    ]) {
      assert.ok(ids.includes(id), `${id} missing from the fixture render: ${ids.join(', ')}`);
    }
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

/**
 * Every dynamic level, end to end through the production renderer.
 *
 * The mapping tests say a level has an answer. These say what a reader of a
 * score sees: the render path asks for that level's mark and gets this
 * engine's artwork back. Artwork in the inventory is not the same as artwork
 * in use -- `drawGlyph` finds a glyph by the SMuFL name it is handed, so one
 * name that disagrees with `glyphs/data/glyphnames.json` sends that level
 * quietly back to the font, and one level missing from `DYNAMIC_LEVELS` is
 * dropped by the parser before it ever reaches the renderer.
 */
describe('every dynamic level draws from our own artwork', () => {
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

  /** Every dynamic glyph the render path touched, with the source it came from. */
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

  /** The internal id a level's own mapping names, and the SMuFL name it asks for. */
  const expected = (level) => {
    const mapping = NE.glyphForDynamic(level);
    assert.equal(mapping.ok, true, `${level} has no mapping`);
    return { id: mapping.glyphId, smufl: NE.dynamicGlyphName(level) };
  };

  test('the ladder is every dynamic element MusicXML defines', () => {
    // The <dynamics> content model: 25 letter levels plus `rfz`, which the
    // parser used to drop because only the mapping table knew the name.
    const levels = [...NE.DYNAMIC_LEVELS].sort();
    assert.deepEqual(levels, [
      'f', 'ff', 'fff', 'ffff', 'fffff', 'ffffff',
      'fp', 'fz', 'mf', 'mp', 'n', 'p', 'pf',
      'pp', 'ppp', 'pppp', 'ppppp', 'pppppp',
      'rf', 'rfz', 'sf', 'sffz', 'sfp', 'sfpp', 'sfz', 'sfzp',
    ].sort());
    assert.equal(new Set(NE.DYNAMIC_LEVELS).size, NE.DYNAMIC_LEVELS.length, 'no duplicates');
  });

  test('every level is accepted by the parser', () => {
    for (const level of NE.DYNAMIC_LEVELS)
      assert.equal(NE.isDynamicLevel(level), true, `${level} is in DYNAMIC_LEVELS but not accepted`);
  });

  test('every level draws from artwork, with no font fallback at all', () => {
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
    assert.equal(drawn.length, NE.DYNAMIC_LEVELS.length);
  });

  test('each level draws its own mark, not a neighbour with fewer letters', () => {
    // A level whose artwork spells a different word is drawing the wrong
    // mark: `pppp` landing on `ppp` is four bowls drawn as three.
    const ids = new Set();
    for (const level of NE.DYNAMIC_LEVELS) {
      const uses = dynamicUses(level);
      assert.equal(uses.length, 1, `${level} drew ${uses.length} glyphs`);
      const { id } = expected(level);
      assert.equal(
        NE.originalGlyph(uses[0][0])?.id,
        id,
        `${level} drew ${uses[0][0]}, not its own ${id}`,
      );
      ids.add(id);
    }
    // Every level has its own artwork; none is a duplicate of another.
    assert.equal(ids.size, NE.DYNAMIC_LEVELS.length);
  });

  test('the artwork a level draws is the one its own mapping names', () => {
    for (const level of NE.DYNAMIC_LEVELS) {
      const { id, smufl } = expected(level);
      const [glyph] = dynamicUses(level)[0];
      assert.equal(glyph, smufl, `${level} drew ${glyph} but its mapping names ${smufl}`);
      assert.equal(NE.originalGlyph(smufl)?.id, id, `${smufl} is not ${id}`);
    }
  });

  test('no dynamic asks for a SMuFL name the specification does not publish', () => {
    const spec = JSON.parse(
      fs.readFileSync(
        path.join(
          path.dirname(fileURLToPath(import.meta.url)),
          '..',
          '..',
          'src',
          'glyphs',
          'data',
          'glyphnames.json',
        ),
        'utf8',
      ),
    );
    for (const level of NE.DYNAMIC_LEVELS) {
      const name = NE.dynamicGlyphName(level);
      assert.ok(spec[name] !== undefined, `${level} asks for "${name}", which SMuFL does not define`);
    }
  });

  test('an unsupported dynamic is reported, never silently drawn as another', () => {
    // `other-dynamics` is the content model's escape hatch for a word this
    // engine has no artwork for; it must say so rather than substitute.
    assert.equal(NE.isDynamicLevel('other-dynamics'), false);
    assert.equal(NE.isDynamicLevel('fffffff'), false);
    const { svg } = render(dynamicScore('fffffff'), { glyphs: { source: 'original' } });
    const ids = drawnIds(svg);
    assert.deepEqual(
      ids.filter((id) => id.startsWith('msharing.dynamic.')),
      [],
      'an unknown dynamic was drawn from artwork anyway',
    );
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
