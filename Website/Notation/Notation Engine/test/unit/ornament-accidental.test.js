import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

/** One whole note under a trill, its `<accidental-mark>` as given. */
const scoreWith = (ornamentsXml) =>
  '<score-partwise><part-list><score-part id="P1"/></part-list>' +
  '<part id="P1"><measure number="1"><attributes><divisions>2</divisions>' +
  '<time><beats>4</beats><beat-type>4</beat-type></time>' +
  '<clef><sign>G</sign><line>2</line></clef></attributes>' +
  '<note><pitch><step>B</step><octave>4</octave></pitch><duration>8</duration>' +
  '<voice>1</voice><type>whole</type>' +
  '<notations><ornaments>' +
  ornamentsXml +
  '</ornaments></notations></note></measure></part></score-partwise>';

const TRILL_WITH = (mark) => scoreWith('<trill-mark/>' + mark);

const firstNote = (parsed) =>
  parsed.score.parts[0].measures[0].voices[0].events.find((event) => event.kind !== 'rest');

/** Every `<text>` glyph the page draws, as {attrs, char}. */
const glyphTexts = (svg) =>
  [...svg.matchAll(/<text ([^>]*)>([^<]*)</g)].map((m) => ({ attrs: m[1], char: m[2] }));

const attrOfText = (attrs, name) => {
  const match = new RegExp(`${name}="([^"]+)"`).exec(attrs);
  return match?.[1];
};

describe('§9.20 <accidental-mark> -- the accidental an ornament is played with', () => {
  test('parsed into one glyph name and a placement, not a MusicXML value', () => {
    const parsed = NE.parseMusicXml(
      TRILL_WITH('<accidental-mark placement="above">sharp</accidental-mark>'),
      { domParser },
    );
    const note = firstNote(parsed);
    assert.deepEqual(Array.from(note.ornaments), ['trill']);
    assert.deepEqual(
      Array.from(note.ornamentAccidentals, (mark) => ({ ...mark })),
      [{ glyphName: 'accidentalSharp', placement: 'above' }],
    );
  });

  test('placement defaults to above, and below is honoured', () => {
    const above = firstNote(
      NE.parseMusicXml(TRILL_WITH('<accidental-mark>flat</accidental-mark>'), { domParser }),
    );
    assert.equal(above.ornamentAccidentals[0].placement, 'above');
    assert.equal(above.ornamentAccidentals[0].glyphName, 'accidentalFlat');

    const below = firstNote(
      NE.parseMusicXml(TRILL_WITH('<accidental-mark placement="below">natural</accidental-mark>'), {
        domParser,
      }),
    );
    assert.equal(below.ornamentAccidentals[0].placement, 'below');
    assert.equal(below.ornamentAccidentals[0].glyphName, 'accidentalNatural');
  });

  test('an explicit SMuFL glyph wins over the value, and a second mark is kept', () => {
    const note = firstNote(
      NE.parseMusicXml(
        TRILL_WITH(
          '<accidental-mark placement="above" smufl="accidentalDoubleFlat">flat-flat</accidental-mark>' +
            '<accidental-mark placement="below">natural</accidental-mark>',
        ),
        { domParser },
      ),
    );
    assert.deepEqual(
      Array.from(note.ornamentAccidentals, (mark) => [mark.glyphName, mark.placement]),
      [
        ['accidentalDoubleFlat', 'above'],
        ['accidentalNatural', 'below'],
      ],
    );
  });

  test('an accidental this engine cannot draw is reported, not silently dropped', () => {
    const parsed = NE.parseMusicXml(TRILL_WITH('<accidental-mark>kangaroo</accidental-mark>'), {
      domParser,
    });
    const note = firstNote(parsed);
    assert.equal(note.ornamentAccidentals, undefined, 'no accidentals recorded');
    assert.ok(
      parsed.diagnostics.some((d) => d.code === 'UNSUPPORTED_ORNAMENT_ACCIDENTAL'),
      'and the file is told why',
    );
  });

  test('the mark is drawn to the right of the ornament, small, above or below it', () => {
    const trill = NE.getGlyph('ornamentTrill');
    const sharp = NE.getGlyph('accidentalSharp');
    const scaled = NE.DEFAULT_CONFIG.style.ornament.accidentalScale;

    for (const placement of ['above', 'below']) {
      const svg = NE.renderFromMusicXml(
        TRILL_WITH(`<accidental-mark placement="${placement}">sharp</accidental-mark>`),
        { domParser },
      ).svg;
      const texts = glyphTexts(svg);
      const ornament = texts.find((t) => t.char === trill.char);
      const accidental = texts.find((t) => t.char === sharp.char);
      assert.ok(ornament !== undefined && accidental !== undefined, `${placement}: both drawn`);
      assert.ok(
        Number(attrOfText(accidental.attrs, 'x')) > Number(attrOfText(ornament.attrs, 'x')),
        `${placement}: beside the ornament, not on it`,
      );
      assert.equal(
        Number(attrOfText(accidental.attrs, 'font-size')),
        Number(attrOfText(ornament.attrs, 'font-size')) * scaled,
        `${placement}: drawn at the style's own scale`,
      );
      const ornamentY = Number(attrOfText(ornament.attrs, 'y'));
      const accidentalY = Number(attrOfText(accidental.attrs, 'y'));
      if (placement === 'above') {
        assert.ok(accidentalY < ornamentY, 'above placement sits higher on the page');
      } else {
        assert.ok(accidentalY > ornamentY, 'below placement sits lower on the page');
      }
    }
  });

  test('the scale and the gap are style leaves, not constants', () => {
    const sharp = NE.getGlyph('accidentalSharp');
    const svg = NE.renderFromMusicXml(
      TRILL_WITH('<accidental-mark placement="above">sharp</accidental-mark>'),
      { domParser, config: { style: { ornament: { accidentalScale: 0.5 } } } },
    ).svg;
    const accidental = glyphTexts(svg).find((t) => t.char === sharp.char);
    assert.equal(Number(attrOfText(accidental.attrs, 'font-size')), 4 * 0.5);
  });

  test('a note with no accidental-mark draws no extra glyph, and reads back unchanged', () => {
    const plain = NE.renderFromMusicXml(TRILL_WITH(''), { domParser });
    const sharp = NE.getGlyph('accidentalSharp');
    assert.equal(
      glyphTexts(plain.svg).some((t) => t.char === sharp.char),
      false,
    );

    const parsed = NE.parseMusicXml(TRILL_WITH(''), { domParser });
    assert.equal(firstNote(parsed).ornamentAccidentals, undefined);
    assert.ok(
      NE.writeMusicXml(parsed).includes('<ornaments><trill-mark/></ornaments>'),
      'and the writer emits exactly what it did before',
    );
  });

  test('the writer re-emits the mark, and the model survives the round trip', () => {
    for (const placement of ['above', 'below']) {
      const xml = TRILL_WITH(
        `<accidental-mark placement="${placement}">sharp</accidental-mark>` +
          `<accidental-mark placement="${placement === 'above' ? 'below' : 'above'}">flat-flat</accidental-mark>`,
      );
      const parsed = NE.parseMusicXml(xml, { domParser });
      const written = NE.writeMusicXml(parsed);
      assert.ok(
        written.includes(`<accidental-mark placement="${placement}">sharp</accidental-mark>`),
      );
      const other = placement === 'above' ? 'below' : 'above';
      assert.ok(
        written.includes(`<accidental-mark placement="${other}">flat-flat</accidental-mark>`),
        'a double flat keeps the value that draws it',
      );
      const again = NE.parseMusicXml(written, { domParser });
      assert.deepEqual(
        Array.from(firstNote(again).ornamentAccidentals, (mark) => [
          mark.glyphName,
          mark.placement,
        ]),
        Array.from(firstNote(parsed).ornamentAccidentals, (mark) => [
          mark.glyphName,
          mark.placement,
        ]),
      );
    }
  });
});
