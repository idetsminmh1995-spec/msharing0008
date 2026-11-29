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
];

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
    const xml = fixture('beamed-eighths.musicxml');
    const base = render(xml);
    for (const [knob] of WIRED) {
      assert.equal(
        render(xml, doubled(knob)),
        base,
        `${knob} changed a plain beamed score, which draws none of its subject`,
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
