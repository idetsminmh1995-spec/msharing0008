import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES_DIR = path.join(__dirname, '..', 'fixtures', 'musicxml');
const NE = loadEngine();
const domParser = testDomParser();

const char = (glyphName) => NE.getGlyph(glyphName).char;

/** Every `<text>` drawing a glyph, as {x, y}, in document order. */
function glyphPlacements(svg, glyphName) {
  const ch = char(glyphName);
  const out = [];
  const re = /<text([^>]*)>([^<]*)<\/text>/g;
  let m;
  while ((m = re.exec(svg)) !== null) {
    if (m[2] !== ch) continue;
    out.push({
      x: Number(/x="([^"]+)"/.exec(m[1])?.[1]),
      y: Number(/y="([^"]+)"/.exec(m[1])?.[1]),
    });
  }
  return out;
}

function renderFixture(name, config) {
  const xml = fs.readFileSync(path.join(FIXTURES_DIR, name), 'utf8');
  return NE.renderFromMusicXml(xml, { domParser, ...(config === undefined ? {} : { config }) });
}

function renderInline(measureBody, config) {
  const xml =
    '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
    '<measure number="1"><attributes><divisions>2</divisions>' +
    '<time><beats>4</beats><beat-type>4</beat-type></time>' +
    '<clef><sign>G</sign><line>2</line></clef></attributes>' +
    measureBody +
    '</measure></part></score-partwise>';
  return NE.renderFromMusicXml(xml, { domParser, ...(config === undefined ? {} : { config }) });
}

const note = (step, octave, notations) =>
  `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch>` +
  `<duration>2</duration><voice>1</voice><type>quarter</type>` +
  (notations === undefined ? '' : `<notations>${notations}</notations>`) +
  '</note>';

describe('the full MusicXML articulation set (PLAN Part L)', () => {
  const ARTICULATIONS = [
    ['accent', 'accent'],
    ['staccato', 'staccato'],
    ['tenuto', 'tenuto'],
    ['strong-accent', 'marcato'],
    ['staccatissimo', 'staccatissimo'],
    ['soft-accent', 'sforzato'],
    ['detached-legato', 'detachedLegato'],
    ['stress', 'stress'],
    ['unstress', 'unstress'],
    ['breath-mark', 'breathMark'],
    ['caesura', 'caesura'],
    ['scoop', 'scoop'],
    ['plop', 'plop'],
    ['doit', 'doit'],
    ['falloff', 'falloff'],
  ];

  test('the parser reads every fixed MusicXML articulation into the engine vocabulary', () => {
    for (const [element, type] of ARTICULATIONS) {
      const { diagnostics } = renderInline(
        note('C', 5, `<articulations><${element}/></articulations>`),
      );
      assert.deepEqual(
        Array.from(diagnostics).filter((d) => d.code === 'UNSUPPORTED_ARTICULATION'),
        [],
        `<${element}> must be understood`,
      );
      // The type is what the note carries; assert through the geometry that
      // every readable element reached a type with a real glyph.
      assert.notEqual(NE.getGlyph(NE.articulationGlyphName(type, 'above')), undefined, element);
    }
  });

  test('<other-articulation> gets its own code, so "free text" and "unknown element" stay apart', () => {
    const { diagnostics } = renderInline(
      note('C', 5, '<articulations><other-articulation/></articulations>'),
    );
    const codes = Array.from(diagnostics, (d) => d.code);
    assert.ok(codes.includes('UNSUPPORTED_OTHER_ARTICULATION'));
    assert.ok(!codes.includes('UNSUPPORTED_ARTICULATION'));
  });

  test('every articulation type resolves to a real glyph on both sides', () => {
    for (const [, type] of ARTICULATIONS) {
      for (const side of ['above', 'below']) {
        const name = NE.articulationGlyphName(type, side);
        assert.notEqual(NE.getGlyph(name), undefined, `${type}/${side} -> ${name}`);
      }
    }
  });

  test('a mark with no upright/inverted form names ONE glyph; the rest name two', () => {
    const symmetric = ['breathMark', 'caesura', 'scoop', 'plop', 'doit', 'falloff'];
    for (const type of symmetric) {
      assert.equal(NE.articulationIsSideSymmetric(type), true, type);
    }
    for (const [, type] of ARTICULATIONS.filter(([, t]) => !symmetric.includes(t))) {
      assert.equal(NE.articulationIsSideSymmetric(type), false, type);
      assert.notEqual(
        NE.articulationGlyphName(type, 'above'),
        NE.articulationGlyphName(type, 'below'),
        type,
      );
    }
  });

  test('each articulation belongs to exactly one placement family', () => {
    const families = {
      noteheadSide: [
        'accent',
        'staccato',
        'tenuto',
        'staccatissimo',
        'sforzato',
        'detachedLegato',
        'stress',
        'unstress',
      ],
      aboveStaff: ['marcato', 'breathMark', 'caesura'],
    };
    for (const [family, types] of Object.entries(families)) {
      for (const type of types) {
        assert.equal(NE.articulationPlacement(type).kind, family, type);
      }
    }
    const beside = { scoop: 'left', plop: 'left', doit: 'right', falloff: 'right' };
    for (const [type, side] of Object.entries(beside)) {
      const placement = NE.articulationPlacement(type);
      assert.equal(placement.kind, 'besideHead', type);
      assert.equal(placement.side, side, type);
    }
  });
});

describe('placement of the newer marks on the page (PLAN Part L)', () => {
  test('the fixture parses and draws with exactly two diagnostics -- the two free-form escapes', () => {
    const { diagnostics } = renderFixture('articulations-full.musicxml');
    assert.deepEqual(Array.from(diagnostics, (d) => d.code).sort(), [
      'UNSUPPORTED_OTHER_ARTICULATION',
      'UNSUPPORTED_OTHER_ORNAMENT',
    ]);
  });

  test('a breath mark and a caesura sit ABOVE the staff, not beside their notehead', () => {
    const { svg } = renderFixture('articulations-full.musicxml');
    // y grows DOWN the page, so "above every notehead on that staff" is a
    // strictly smaller y -- and the marks must be higher than the topmost
    // head, not merely higher than their own note.
    const heads = glyphPlacements(svg, 'noteheadBlack');
    const topmostHead = Math.min(...heads.map((p) => p.y));
    for (const glyph of ['breathMarkComma', 'caesura']) {
      const placed = glyphPlacements(svg, glyph);
      assert.ok(placed.length > 0, glyph);
      for (const mark of placed) assert.ok(mark.y < topmostHead, `${glyph} sits above the staff`);
    }
  });

  test('a scoop and a plop are drawn LEFT of the notehead and a doit/falloff RIGHT of it', () => {
    const { svg } = renderFixture('articulations-full.musicxml');
    const heads = glyphPlacements(svg, 'noteheadBlack').map((p) => p.x);
    const left = glyphPlacements(svg, 'brassScoop')[0];
    const left2 = glyphPlacements(svg, 'brassPlop')[0];
    const right = glyphPlacements(svg, 'brassDoitMedium')[0];
    const right2 = glyphPlacements(svg, 'brassFallSmoothMedium')[0];
    for (const mark of [left, left2]) {
      assert.notEqual(mark, undefined);
      assert.ok(
        heads.some((x) => mark.x < x && x - mark.x < 4),
        'left-of-head',
      );
    }
    for (const mark of [right, right2]) {
      assert.notEqual(mark, undefined);
      assert.ok(
        heads.some((x) => mark.x > x && mark.x - x < 4),
        'right-of-head',
      );
    }
  });

  test('a delayed turn is drawn to the RIGHT of its note, unlike every other ornament', () => {
    // Same music, same position: only the ornament element differs, so every
    // difference in x is the delayed turn's own offset.
    const plain = glyphPlacements(
      renderInline(note('C', 5, '<ornaments><turn/></ornaments>')).svg,
      'ornamentTurn',
    );
    const delayed = glyphPlacements(
      renderInline(note('C', 5, '<ornaments><delayed-turn/></ornaments>')).svg,
      'ornamentTurn',
    );
    assert.equal(plain.length, 1);
    assert.equal(delayed.length, 1);
    assert.ok(delayed[0].x > plain[0].x, 'delayed turn starts further right');
    assert.equal(plain[0].y, delayed[0].y, 'and on the same band');
  });
});

describe('the full MusicXML ornament set (PLAN Part L)', () => {
  const ORNAMENTS = [
    ['trill-mark', 'trill'],
    ['mordent', 'mordent'],
    ['inverted-mordent', 'invertedMordent'],
    ['turn', 'turn'],
    ['inverted-turn', 'turnInverted'],
    ['delayed-turn', 'delayedTurn'],
    ['vertical-turn', 'verticalTurn'],
    ['shake', 'shake'],
    ['schleifer', 'schleifer'],
    ['haydn', 'haydn'],
  ];

  test('the parser reads every fixed MusicXML ornament into the engine vocabulary', () => {
    for (const [element, type] of ORNAMENTS) {
      const { diagnostics } = renderInline(note('C', 5, `<ornaments><${element}/></ornaments>`));
      assert.deepEqual(
        Array.from(diagnostics).filter((d) => d.code === 'UNSUPPORTED_ORNAMENT'),
        [],
        `<${element}> must be understood`,
      );
      assert.notEqual(NE.getGlyph(NE.ornamentGlyphName(type)), undefined, element);
    }
  });

  test('the inverted mordent draws a DIFFERENT glyph from the mordent, not a flipped copy', () => {
    assert.equal(NE.ornamentGlyphName('invertedMordent'), 'ornamentShortTrill');
    assert.notEqual(NE.ornamentGlyphName('invertedMordent'), NE.ornamentGlyphName('mordent'));
  });

  test('every ornament except the delayed turn draws on the note itself', () => {
    for (const [, type] of ORNAMENTS) {
      const expected = type === 'delayedTurn' ? 1.6 : 0;
      assert.equal(NE.ornamentXOffset(type), expected, type);
    }
  });
});
