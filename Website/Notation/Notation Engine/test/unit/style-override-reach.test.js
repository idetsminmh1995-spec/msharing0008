import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();
const DEFAULTS = NE.NotationDefaults.ENGRAVING_STYLE;

const fixture = (name) =>
  fs.readFileSync(new URL(`../fixtures/musicxml/${name}`, import.meta.url), 'utf8');

/** A config that doubles one knob -- far enough that any reader shows it. */
const doubled = (knob) => {
  const [section, field] = knob.split('.');
  const value = DEFAULTS[section][field];
  assert.equal(typeof value, 'number', `${knob} is a number in the style table`);
  return { style: { [section]: { [field]: value * 2 } } };
};

const render = (xml, config) =>
  NE.renderFromMusicXml(xml, { domParser, ...(config === undefined ? {} : { config }) }).svg;

/**
 * A style knob is a promise: `config.style` says a host may change it. A
 * drawing pass that copied the table into a module constant at load time
 * kept the promise only for the engine's own default -- the host's number
 * never arrived. These are the knobs that used to be copied, each paired
 * with a fixture that draws its subject, so "wired" means "a host can see
 * the difference", not "a reader exists in the source".
 */
const WIRED = [
  ['spans.tupletGap', 'slur-tuplet.musicxml'],
  ['spans.tupletNumberBracketGap', 'slur-tuplet.musicxml'],
  ['spans.graceNoteGap', 'v2-elements.musicxml'],
  ['spans.arpeggioMargin', 'note-marks.musicxml'],
  ['ornament.inkGap', 'articulations-ornaments.musicxml'],
  ['marks.dynamicToHairpinGap', 'dynamics-hairpin.musicxml'],
  ['marks.chordSymbolStackClearance', 'text-layer.musicxml'],
  ['rest.toRestClearance', 'musescore-drum-notes.musicxml'],
  ['rest.toChordClearance', 'musescore-drum-notes.musicxml'],
  ['barline.repeatDotUpperY', 'repeat-voltas.musicxml'],
  ['barline.repeatDotLowerY', 'repeat-voltas.musicxml'],
  ['beam.minLength', 'dotted-eighth-sixteenth.musicxml'],
  ['lyric.hyphenRise', 'text-layer.musicxml'],
  ['lyric.extenderDrop', 'text-layer.musicxml'],
  ['tab.maskHalfHeight', 'guitar-tab-frets.musicxml'],
  ['tab.maskPadding', 'guitar-tab-frets.musicxml'],
  ['metronome.dotGap', 'tempo-mark.musicxml'],
  ['measure.trailingMargin', 'simple-single-voice.musicxml'],
  ['marks.tempoGap', 'tempo-mark.musicxml'],
  ['marks.tempoHeight', 'tempo-mark.musicxml'],
  ['marks.tempoNoteToEqualsGap', 'tempo-mark.musicxml'],
  ['marks.barNumberGap', 'simple-single-voice.musicxml'],
  ['marks.voltaBarNumberClearance', 'repeat-voltas.musicxml'],
  ['arpeggio.minWaves', 'note-marks.musicxml'],
  ['arpeggio.leanPerAmplitude', 'note-marks.musicxml'],
  ['voice.noteheadCollisionThreshold', 'two-voice-thirds.musicxml'],
  ['note.accidentalColumnClearance', 'accidental-columns.musicxml'],
  ['note.ledgerLineLength', 'simple-single-voice.musicxml'],
];

/**
 * Where a knob's subject is absent, so its override must leave the score
 * byte-identical. Two knobs have no such score: a measure's trailing
 * margin and the bar-number gap are on EVERY measure, so there is nothing
 * to compare against and the row says so.
 */
const PLAIN = {
  'measure.trailingMargin': null,
  'marks.barNumberGap': null,
  'note.ledgerLineLength': 'repeat-voltas.musicxml',
};

describe('a host style override reaches the drawing that reads it', () => {
  for (const [knob, name] of WIRED) {
    test(`${knob} changes ${name}`, () => {
      const xml = fixture(name);
      assert.notEqual(
        render(xml, doubled(knob)),
        render(xml),
        `${knob} is documented as configurable but doubling it changed nothing`,
      );
    });
  }

  test('and none of them touches a score that draws none of their subjects', () => {
    for (const [knob] of WIRED) {
      const plain = knob in PLAIN ? PLAIN[knob] : 'beamed-eighths.musicxml';
      if (plain === null) continue;
      const xml = fixture(plain);
      assert.equal(
        render(xml, doubled(knob)),
        render(xml),
        `${knob} changed ${plain}, which draws none of its subject`,
      );
    }
  });
});

describe('the fermata gap is the style’s number, not a copy of it', () => {
  const score = (body) =>
    '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
    '<measure number="1"><attributes><divisions>4</divisions>' +
    '<time><beats>4</beats><beat-type>4</beat-type></time>' +
    '<clef><sign>G</sign><line>2</line></clef></attributes>' +
    body +
    '</measure></part></score-partwise>';

  const fermataOnAWholeNote =
    '<note><pitch><step>C</step><octave>4</octave></pitch><duration>16</duration>' +
    '<voice>1</voice><type>whole</type>' +
    '<notations><fermata type="upright" placement="above"/></notations></note>';

  /** The drawn fermata's origin y -- it is placed by ink, so the origin carries the gap. */
  const fermataY = (svg) => {
    const char = NE.requireGlyph('fermataAbove', 'test').char;
    const drawn = [...svg.matchAll(/<text x="[-\d.]+" y="([-\d.]+)"[^>]*>(.)<\/text>/g)].filter(
      (m) => m[2] === char,
    );
    assert.equal(drawn.length, 1, 'exactly one fermata is drawn');
    return Number(drawn[0][1]);
  };

  test('the drawn fermata moves by exactly the amount the host asked for', () => {
    const xml = score(fermataOnAWholeNote);
    const house = DEFAULTS.fermata.inkGap;
    const asked = house * 2;
    const moved =
      fermataY(render(xml)) - fermataY(render(xml, { style: { fermata: { inkGap: asked } } }));
    assert.ok(
      Math.abs(moved - (asked - house)) < 1e-6,
      `expected the fermata to rise ${asked - house} staff spaces, it rose ${moved}`,
    );
  });
});

describe('a knob whose house value is negative takes a negative override', () => {
  // The style table ships signed offsets -- the repeat dots sit ABOVE the
  // bottom line, so their house values are -1.5 and -2.5 -- and the
  // validator used to demand "non-negative" from every number. It rejected
  // the sign the table itself holds, so `resolveStyle` silently dropped the
  // host's number and the drawing kept the house one: two knobs that could
  // not be configured at all.
  const signed = ['barline.repeatDotUpperY', 'barline.repeatDotLowerY'];

  for (const knob of signed) {
    const [section, field] = knob.split('.');

    test(`${knob} accepts a value of its own sign`, () => {
      const asked = DEFAULTS[section][field] - 0.5;
      const { style } = NE.resolveStyle({ [section]: { [field]: asked } });
      assert.equal(style[section][field], asked);

      const problems = NE.styleDiagnostics({ [section]: { [field]: asked } }).filter(
        (d) => d.code === 'INVALID_CONFIG_VALUE',
      );
      assert.equal(problems.length, 0, `${knob} was accepted but still reported invalid`);
    });
  }

  test('and a knob that ships non-negative still refuses a negative width', () => {
    const asked = -1;
    const { style } = NE.resolveStyle({ stroke: { staff: asked } });
    assert.equal(style.stroke.staff, DEFAULTS.stroke.staff, 'a negative stroke width is dropped');

    const problems = NE.styleDiagnostics({ stroke: { staff: asked } }).filter(
      (d) => d.code === 'INVALID_CONFIG_VALUE',
    );
    assert.equal(problems.length, 1, 'and reported');
    assert.match(problems[0].message, /non-negative/);
  });
});
