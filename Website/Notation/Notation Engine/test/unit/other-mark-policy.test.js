import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

/**
 * PLAN N.3: `other-articulation` and `other-ornament` must have a stated
 * policy, not just a diagnostic.
 *
 * MusicXML 4.0 gives both elements a `smufl` attribute whose documented
 * purpose is exactly this ("allowing application interoperability without
 * requiring every SMuFL articulation to have a MusicXML element
 * equivalent"). So a file that names a drawable mark through it states a
 * real mark, and ignoring it drops something the file said. What has no
 * drawable mark behind it -- no `smufl`, an unknown glyph, or a glyph from
 * a family that is not a note-attached mark -- stays a stable diagnostic.
 */

const score = (notations) =>
  '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
  '<measure number="1"><attributes><divisions>2</divisions>' +
  '<time><beats>4</beats><beat-type>4</beat-type></time>' +
  '<clef><sign>G</sign><line>2</line></clef></attributes>' +
  '<note><pitch><step>C</step><octave>5</octave></pitch><duration>8</duration>' +
  `<voice>1</voice><type>whole</type><notations>${notations}</notations></note>` +
  '</measure></part></score-partwise>';

const firstNote = (parsed) => {
  const measure = parsed.score.parts[0].measures[0];
  const events = measure.voices?.[0]?.events ?? measure.events;
  return events.find((event) => event.kind === 'note') ?? events[0];
};

const codesOf = (parsed) => Array.from(parsed.diagnostics, (d) => d.code);

/** Every `<text>` drawing a glyph, as {x, y}. */
function placements(svg, glyphName) {
  const target = NE.getGlyph(glyphName).char;
  const out = [];
  const re = /<text([^>]*)>([^<]*)<\/text>/g;
  let m;
  while ((m = re.exec(svg)) !== null) {
    if (m[2] !== target) continue;
    out.push({
      x: Number(/x="([^"]+)"/.exec(m[1])?.[1]),
      y: Number(/y="([^"]+)"/.exec(m[1])?.[1]),
    });
  }
  return out;
}

describe('other-articulation / other-ornament mapping policy (PLAN N.3)', () => {
  test('a smufl glyph on <other-articulation> becomes a drawable mark', () => {
    const parsed = NE.parseMusicXml(
      score('<articulations><other-articulation smufl="stringsDownBow"/></articulations>'),
      { domParser },
    );
    const note = firstNote(parsed);
    assert.deepEqual(
      Array.from(note.extensionMarks, (m) => ({ ...m })),
      [{ glyphName: 'stringsDownBow', placement: 'above', kind: 'articulation' }],
    );
    assert.deepEqual(codesOf(parsed), []);
  });

  test('a smufl glyph on <other-ornament> becomes a drawable mark', () => {
    const parsed = NE.parseMusicXml(
      score('<ornaments><other-ornament smufl="ornamentHaydn"/></ornaments>'),
      { domParser },
    );
    const note = firstNote(parsed);
    assert.deepEqual(
      Array.from(note.extensionMarks, (m) => ({ ...m })),
      [{ glyphName: 'ornamentHaydn', placement: 'above', kind: 'ornament' }],
    );
    assert.deepEqual(codesOf(parsed), []);
  });

  test('placement="below" puts the ink below the note and "above" puts it above', () => {
    const above = NE.renderFromMusicXml(
      score('<articulations><other-articulation smufl="stringsDownBow"/></articulations>'),
      { domParser },
    );
    const below = NE.renderFromMusicXml(
      score(
        '<articulations><other-articulation placement="below" smufl="stringsDownBow"/></articulations>',
      ),
      { domParser },
    );
    const aboveInk = placements(above.svg, 'stringsDownBow');
    const belowInk = placements(below.svg, 'stringsDownBow');
    assert.equal(aboveInk.length, 1, 'the above mark must be drawn exactly once');
    assert.equal(belowInk.length, 1, 'the below mark must be drawn exactly once');
    // SVG y grows downward, so a below mark's y is the larger one.
    assert.ok(
      belowInk[0].y > aboveInk[0].y,
      `below y ${belowInk[0].y} should be greater than above y ${aboveInk[0].y}`,
    );
    // Same side of the note horizontally: the side does not move it along x.
    assert.equal(belowInk[0].x, aboveInk[0].x);
  });

  test('an extension mark round-trips into the container it came from', () => {
    const source = score(
      '<articulations><other-articulation placement="below" smufl="stringsDownBow"/></articulations>' +
        '<ornaments><other-ornament smufl="ornamentHaydn"/></ornaments>',
    );
    const written = NE.writeMusicXml(NE.parseMusicXml(source, { domParser }));
    assert.match(
      written,
      /<articulations><other-articulation placement="below" smufl="stringsDownBow"\/><\/articulations>/,
    );
    assert.match(written, /<ornaments><other-ornament placement="above" smufl="ornamentHaydn"\/>/);
    // ... and reads back as the same two marks.
    const reread = firstNote(NE.parseMusicXml(written, { domParser }));
    assert.deepEqual(
      Array.from(reread.extensionMarks, (m) => ({ ...m })),
      [
        { glyphName: 'stringsDownBow', placement: 'below', kind: 'articulation' },
        { glyphName: 'ornamentHaydn', placement: 'above', kind: 'ornament' },
      ],
    );
  });

  test('no smufl attribute reports the diagnostic and draws nothing', () => {
    const source = score(
      '<articulations><other-articulation>an unrecognised mark</other-articulation></articulations>',
    );
    const parsed = NE.parseMusicXml(source, { domParser });
    assert.deepEqual(codesOf(parsed), ['UNSUPPORTED_OTHER_ARTICULATION']);
    assert.equal(firstNote(parsed).extensionMarks, undefined);
    const { svg } = NE.renderFromMusicXml(source, { domParser });
    // The free-form text is a description, never a mark to set.
    assert.ok(!svg.includes('an unrecognised mark'));
  });

  test('an unknown smufl glyph reports the diagnostic instead of drawing nothing silently', () => {
    const parsed = NE.parseMusicXml(
      score('<articulations><other-articulation smufl="notAGlyph"/></articulations>'),
      { domParser },
    );
    assert.deepEqual(codesOf(parsed), ['UNSUPPORTED_OTHER_ARTICULATION']);
    assert.match(parsed.diagnostics[0].message, /notAGlyph/);
  });

  test('a glyph that is not a note-attached mark is refused, not drawn as a mark', () => {
    // A clef is a real glyph in the font, but drawing one above a notehead
    // would be worse than saying the file asked for something unsupported.
    for (const glyph of ['gClef', 'noteheadBlack', 'accidentalSharp']) {
      const parsed = NE.parseMusicXml(
        score(`<articulations><other-articulation smufl="${glyph}"/></articulations>`),
        { domParser },
      );
      assert.deepEqual(codesOf(parsed), ['UNSUPPORTED_OTHER_ARTICULATION'], `${glyph} must be refused`);
      assert.equal(firstNote(parsed).extensionMarks, undefined, `${glyph} must not become a mark`);
    }
  });

  test('the predicate accepts every fixed articulation and ornament glyph', () => {
    const ARTICULATIONS = [
      'accent',
      'staccato',
      'tenuto',
      'marcato',
      'staccatissimo',
      'sforzato',
      'detachedLegato',
      'stress',
      'unstress',
      'breathMark',
      'caesura',
      'scoop',
      'plop',
      'doit',
      'falloff',
    ];
    const ORNAMENTS = [
      'trill',
      'mordent',
      'invertedMordent',
      'turn',
      'turnInverted',
      'delayedTurn',
      'verticalTurn',
      'shake',
      'schleifer',
      'haydn',
    ];
    for (const type of ARTICULATIONS) {
      for (const side of ['above', 'below']) {
        const name = NE.articulationGlyphName(type, side);
        assert.ok(NE.isDrawableMarkGlyphName(name), `${type}/${side} -> ${name}`);
      }
    }
    for (const type of ORNAMENTS) {
      const name = NE.ornamentGlyphName(type);
      assert.ok(NE.isDrawableMarkGlyphName(name), `${type} -> ${name}`);
    }
  });
});
