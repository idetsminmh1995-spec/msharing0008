import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

/**
 * PLAN N.3: a mark the parser read and the renderer drew must survive the
 * trip back out to MusicXML.
 *
 * The writer keeps its own name->element tables, and they had drifted: they
 * held six of MusicXML 4.0's fifteen articulations and four of its ten
 * ornaments. The parser read all of them, the renderer drew all of them, and
 * the writer silently discarded the rest -- so `stress`, `breath-mark`,
 * `scoop`, `plop`, `doit`, `falloff`, `detached-legato`, `unstress`,
 * `caesura`, `inverted-mordent`, `delayed-turn`, `vertical-turn`, `shake`,
 * `schleifer` and `haydn` were all lost on round-trip.
 *
 * The tests below are the two halves of the fix: every name in the engine's
 * own vocabulary must be writable, and a file carrying all of them must come
 * back with all of them.
 */

/** MusicXML 4.0 §9.19's fixed articulation elements. */
const ARTICULATION_ELEMENTS = [
  'accent',
  'strong-accent',
  'staccato',
  'tenuto',
  'staccatissimo',
  'soft-accent',
  'detached-legato',
  'stress',
  'unstress',
  'breath-mark',
  'caesura',
  'scoop',
  'plop',
  'doit',
  'falloff',
];

/** MusicXML 4.0 §9.20's fixed ornament elements. */
const ORNAMENT_ELEMENTS = [
  'trill-mark',
  'mordent',
  'inverted-mordent',
  'turn',
  'inverted-turn',
  'delayed-turn',
  'vertical-turn',
  'shake',
  'schleifer',
  'haydn',
];

function score(notations) {
  return (
    '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
    '<measure number="1"><attributes><divisions>2</divisions>' +
    '<time><beats>4</beats><beat-type>4</beat-type></time>' +
    '<clef><sign>G</sign><line>2</line></clef></attributes>' +
    '<note><pitch><step>C</step><octave>5</octave></pitch><duration>8</duration>' +
    `<voice>1</voice><type>whole</type><notations>${notations}</notations></note>` +
    '</measure></part></score-partwise>'
  );
}

/** The note of a parsed score, however the voice is nested. */
function firstNote(parsed) {
  const measure = parsed.score.parts[0].measures[0];
  const events = measure.voices?.[0]?.events ?? measure.events;
  return events.find((event) => event.kind === 'note') ?? events[0];
}

/** What the written document says inside one `<articulations>`/`<ornaments>`. */
function writtenTags(xml, container) {
  const m = new RegExp(`<${container}>([\\s\\S]*?)</${container}>`).exec(xml);
  if (m === null) return [];
  return [...m[1].matchAll(/<([a-z-]+)\s*\/?>/g)].map((x) => x[1]);
}

describe('every mark the engine can draw survives the writer (PLAN N.3)', () => {
  test('all fifteen articulations are parsed into the model', () => {
    const parsed = NE.parseMusicXml(
      score(
        `<articulations>${ARTICULATION_ELEMENTS.map((e) => `<${e}/>`).join('')}</articulations>`,
      ),
      { domParser },
    );
    const note = firstNote(parsed);
    assert.equal(note.articulations.length, ARTICULATION_ELEMENTS.length);
    // No complaints: this is the complete supported set, not a fallback.
    const ignored = Array.from(parsed.diagnostics).filter(
      (d) => d.code === 'UNSUPPORTED_ARTICULATION',
    );
    assert.equal(ignored.length, 0, `unexpected diagnostics: ${ignored.map((d) => d.message)}`);
  });

  test('all ten ornaments are parsed into the model', () => {
    const parsed = NE.parseMusicXml(
      score(`<ornaments>${ORNAMENT_ELEMENTS.map((e) => `<${e}/>`).join('')}</ornaments>`),
      { domParser },
    );
    const note = firstNote(parsed);
    assert.equal(note.ornaments.length, ORNAMENT_ELEMENTS.length);
    const ignored = Array.from(parsed.diagnostics).filter((d) => d.code === 'UNSUPPORTED_ORNAMENT');
    assert.equal(ignored.length, 0, `unexpected diagnostics: ${ignored.map((d) => d.message)}`);
  });

  test('a file carrying every articulation writes every articulation back', () => {
    const parsed = NE.parseMusicXml(
      score(
        `<articulations>${ARTICULATION_ELEMENTS.map((e) => `<${e}/>`).join('')}</articulations>`,
      ),
      { domParser },
    );
    const written = writtenTags(NE.writeMusicXml(parsed), 'articulations');
    assert.deepEqual(written, ARTICULATION_ELEMENTS);
  });

  test('a file carrying every ornament writes every ornament back', () => {
    const parsed = NE.parseMusicXml(
      score(`<ornaments>${ORNAMENT_ELEMENTS.map((e) => `<${e}/>`).join('')}</ornaments>`),
      { domParser },
    );
    const written = writtenTags(NE.writeMusicXml(parsed), 'ornaments');
    assert.deepEqual(written, ORNAMENT_ELEMENTS);
  });

  test('the written file reads back as the same marks, so the round trip is a fixpoint', () => {
    const first = NE.parseMusicXml(
      score(
        `<articulations>${ARTICULATION_ELEMENTS.map((e) => `<${e}/>`).join('')}</articulations>` +
          `<ornaments>${ORNAMENT_ELEMENTS.map((e) => `<${e}/>`).join('')}</ornaments>`,
      ),
      { domParser },
    );
    const second = NE.parseMusicXml(NE.writeMusicXml(first), { domParser });
    const a = firstNote(first);
    const b = firstNote(second);
    assert.deepEqual([...b.articulations], [...a.articulations]);
    assert.deepEqual([...b.ornaments], [...a.ornaments]);
  });
});
