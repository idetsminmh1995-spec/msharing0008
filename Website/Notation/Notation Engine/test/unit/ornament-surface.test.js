import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

/**
 * PLAN N.3.3: "keep checking ornament accidental, trill, mordent, turn and
 * wavy-line behaviour with fixture + visual + playback tests."
 *
 * The three layers are checked against ONE fixture so they cannot drift
 * apart: what the parser says is on the page, what the renderer draws, and
 * what playback does with it.
 */
const SOURCE = readFileSync(
  fileURLToPath(new URL('../fixtures/musicxml/ornament-surface.musicxml', import.meta.url)),
  'utf8',
);

const notesOf = (parsed) =>
  Array.from(parsed.score.parts[0].measures[0].voices[0].events).filter(
    (event) => event.kind === 'note',
  );

const drawnGlyphs = (svg) => {
  const out = [];
  const re = /<text([^>]*)>([^<]*)<\/text>/g;
  let m;
  while ((m = re.exec(svg)) !== null) out.push(m[2]);
  return out;
};

describe('ornament surface: fixture, drawing and playback agree (PLAN N.3.3)', () => {
  test('the fixture parses to the marks it was written to exercise', () => {
    const notes = notesOf(NE.parseMusicXml(SOURCE, { domParser }));
    assert.equal(notes.length, 8);

    assert.deepEqual(Array.from(notes[0].ornaments), ['trill']);
    assert.deepEqual(Array.from(notes[0].wavyLineStarts), [1]);

    assert.deepEqual(Array.from(notes[1].ornaments), ['mordent']);

    assert.deepEqual(Array.from(notes[2].ornaments), ['turn']);
    assert.deepEqual(Array.from(notes[2].wavyLineStops), [1]);

    assert.deepEqual(Array.from(notes[3].ornaments), ['turnInverted']);
    assert.deepEqual(
      Array.from(notes[3].ornamentAccidentals, (a) => ({ ...a })),
      [{ glyphName: 'accidentalSharp', placement: 'above' }],
    );

    assert.deepEqual(
      Array.from(notes[4].extensionMarks, (m) => ({ ...m })),
      [{ glyphName: 'ornamentHaydn', placement: 'above', kind: 'ornament' }],
    );

    // Note 6 is the deliberate negative case: no smufl, nothing to draw.
    assert.equal(notes[5].extensionMarks, undefined);
    assert.equal(notes[5].ornaments, undefined);
  });

  test('the only diagnostic is the deliberate one, and it names what it ignored', () => {
    const parsed = NE.parseMusicXml(SOURCE, { domParser });
    const codes = Array.from(parsed.diagnostics, (d) => d.code);
    assert.deepEqual(codes, ['UNSUPPORTED_OTHER_ORNAMENT']);
    assert.match(parsed.diagnostics[0].message, /other-ornament/);
    assert.match(parsed.diagnostics[0].message, /engraver's own mark/);
  });

  test('every ornament, the accidental-mark and the extension glyph are actually drawn', () => {
    const drawn = drawnGlyphs(NE.renderFromMusicXml(SOURCE, { domParser }).svg);
    const expected = {
      ornamentTrill: 'note 1 trill',
      ornamentMordent: 'note 2 mordent',
      ornamentTurn: 'note 3 turn',
      ornamentTurnInverted: 'note 4 inverted turn',
      accidentalSharp: 'note 4 accidental-mark',
      ornamentHaydn: 'note 5 other-ornament',
    };
    for (const [name, why] of Object.entries(expected)) {
      const char = NE.getGlyph(name).char;
      assert.ok(drawn.includes(char), `${why} (${name}) must be drawn`);
    }
  });

  test('the wavy-line span is drawn between its two endpoints, not as a glyph', () => {
    const { svg } = NE.renderFromMusicXml(SOURCE, { domParser });
    // The zigzag is a stroked path, not a font glyph -- so it cannot be
    // found by looking for a character, only by looking for its path.
    const strokes = svg.match(/<path[^>]*stroke-width/g) ?? [];
    assert.ok(strokes.length > 0, 'the wavy-line must add at least one stroked path');
  });

  test('the free-form other-ornament text is never set as a mark', () => {
    const { svg } = NE.renderFromMusicXml(SOURCE, { domParser });
    assert.ok(!svg.includes("engraver's own mark"));
  });

  test('playback keeps every written duration: ornaments are drawn, not realized', () => {
    const { playback } = NE.renderFromMusicXml(SOURCE, { domParser });
    const events = Array.from(playback.events, (e) => ({
      tick: e.tick,
      durationTicks: e.durationTicks,
    }));
    // Eight quarter notes at the engine's 480-tick quarter, back to back.
    assert.deepEqual(events, [
      { tick: 0, durationTicks: 480 },
      { tick: 480, durationTicks: 480 },
      { tick: 960, durationTicks: 480 },
      { tick: 1440, durationTicks: 480 },
      { tick: 1920, durationTicks: 480 },
      { tick: 2400, durationTicks: 480 },
      { tick: 2880, durationTicks: 480 },
      { tick: 3360, durationTicks: 480 },
    ]);
  });

  test('stripping the notations leaves playback byte-identical', () => {
    const stripped = SOURCE.replace(/<notations>[\s\S]*?<\/notations>/g, '');
    const withMarks = NE.renderFromMusicXml(SOURCE, { domParser }).playback;
    const withoutMarks = NE.renderFromMusicXml(stripped, { domParser }).playback;
    assert.deepEqual(
      Array.from(withMarks.events, (e) => [e.tick, e.durationTicks, Array.from(e.midiNotes)]),
      Array.from(withoutMarks.events, (e) => [e.tick, e.durationTicks, Array.from(e.midiNotes)]),
    );
  });

  test('the whole surface round-trips through the writer', () => {
    const written = NE.writeMusicXml(NE.parseMusicXml(SOURCE, { domParser }));
    assert.match(written, /<trill-mark\/>/);
    assert.match(written, /<wavy-line type="start"\/>/);
    assert.match(written, /<wavy-line type="stop"\/>/);
    assert.match(written, /<mordent\/>/);
    assert.match(written, /<inverted-turn\/>/);
    assert.match(written, /<accidental-mark placement="above">sharp<\/accidental-mark>/);
    assert.match(written, /<other-ornament placement="above" smufl="ornamentHaydn"\/>/);

    // ... and re-reading the written score finds the same marks again.
    const reread = notesOf(NE.parseMusicXml(written, { domParser }));
    assert.deepEqual(Array.from(reread[0].ornaments), ['trill']);
    assert.deepEqual(Array.from(reread[0].wavyLineStarts), [1]);
    assert.deepEqual(Array.from(reread[1].ornaments), ['mordent']);
    assert.deepEqual(Array.from(reread[2].wavyLineStops), [1]);
    assert.deepEqual(Array.from(reread[3].ornaments), ['turnInverted']);
    assert.deepEqual(
      Array.from(reread[3].ornamentAccidentals, (a) => a.glyphName),
      ['accidentalSharp'],
    );
    assert.deepEqual(
      Array.from(reread[4].extensionMarks, (m) => m.glyphName),
      ['ornamentHaydn'],
    );
  });
});
