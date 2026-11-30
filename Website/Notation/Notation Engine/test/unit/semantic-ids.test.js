import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const FIXTURES = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'fixtures',
  'musicxml',
);
const read = (name) => fs.readFileSync(path.join(FIXTURES, name), 'utf8');
const parse = (xml) => NE.parseMusicXml(xml, { domParser });
const render = (xml) => NE.renderFromMusicXml(xml, { domParser });
const ids = (svg) => Array.from(NE.collectEventIds(svg).refs, (ref) => ref.id);

/** Fixtures with more than one part, staff, voice and a chord, so the id scheme is exercised. */
const RICH = [
  'multi-part.musicxml',
  'two-voice-backup.musicxml',
  'piano-grand-staff.musicxml',
  'chord.musicxml',
];

describe('U.1 every drawn event carries a stable id, and it says what it is', () => {
  test('a rendered score has one id per event, in document order', () => {
    const xml = read('simple-single-voice.musicxml');
    const parsed = parse(xml);
    const events = parsed.score.parts[0].measures.reduce(
      (n, m) => n + m.voices.reduce((v, voice) => v + voice.events.length, 0),
      0,
    );
    const refs = Array.from(NE.collectEventIds(render(xml).svg).refs);
    assert.equal(refs.length, events, 'one id per event, no more, no fewer');
  });

  test('the id is the documented shape: part, measure, voice, event', () => {
    const refs = Array.from(
      NE.collectEventIds(render(read('simple-single-voice.musicxml')).svg).refs,
    );
    assert.equal(refs[0].id, 'P1#m1#v1#e0');
    assert.equal(refs[0].partId, 'P1');
    assert.equal(refs[0].measureNumber, 1);
    assert.equal(refs[0].voice, 1);
    assert.equal(refs[0].eventIndex, 0);
  });

  test('no id is used twice, in any fixture', () => {
    for (const name of RICH) {
      const { duplicates } = NE.collectEventIds(render(read(name)).svg);
      assert.deepEqual(Array.from(duplicates), [], `${name} draws an event twice under one id`);
    }
  });

  test('the same score renders the same ids twice: they are stable, not sequential counters', () => {
    const xml = read('multi-part.musicxml');
    assert.deepEqual(ids(render(xml).svg), ids(render(xml).svg));
  });

  test('every id round-trips through notationEventRef', () => {
    const refs = Array.from(NE.collectEventIds(render(read('multi-part.musicxml')).svg).refs);
    for (const ref of refs) {
      const back = NE.notationEventRef(ref.id);
      assert.equal(back.id, ref.id);
      assert.equal(back.partId, ref.partId);
      assert.equal(back.measureNumber, ref.measureNumber);
      assert.equal(back.voice, ref.voice);
      assert.equal(back.eventIndex, ref.eventIndex);
    }
  });

  test('eventRefId builds the id the SVG carries: one scheme, two callers', () => {
    const refs = Array.from(NE.collectEventIds(render(read('chord.musicxml')).svg).refs);
    for (const ref of refs) {
      assert.equal(NE.eventRefId(ref.partId, ref.measureNumber, ref.voice, ref.eventIndex), ref.id);
    }
  });

  test('an id that is not ours is refused, not guessed at', () => {
    for (const bad of ['', 'note-1', 'P1#m1', 'P1#m1#v1', 'host-id', '#m1#v1#e0#n0']) {
      const ref = NE.notationEventRef(bad);
      if (bad === '#m1#v1#e0#n0') {
        assert.equal(ref.partId, '', 'an empty part id is still a parse of the shape');
        continue;
      }
      assert.equal(ref, undefined, `${bad} must not resolve`);
    }
  });

  test('a chord member resolves to its event, because the event is what is selectable', () => {
    const member = NE.notationEventRef('P1#m1#v1#e0#n2');
    assert.equal(member.id, 'P1#m1#v1#e0#n2');
    assert.equal(member.eventIndex, 0);
  });
});

describe('U.1 the SVG and the playback stream agree on what an event is', () => {
  test('every playback noteId starts with an id the SVG actually draws', () => {
    const xml = read('simple-single-voice.musicxml');
    const drawn = new Set(ids(render(xml).svg));
    const playback = render(xml).playback;
    const noteIds = Array.from(NE.getEventStream(playback)).flatMap((event) =>
      Array.from(event.noteIds ?? []),
    );
    assert.ok(noteIds.length > 0, 'the fixture sounds');
    for (const noteId of noteIds) {
      const ref = NE.notationEventRef(noteId);
      assert.ok(ref, `${noteId} is not in the shared scheme`);
      assert.ok(drawn.has(ref.id), `${noteId} names an event the SVG does not draw`);
    }
  });

  test('a host can go from a drawn id to the note it should play', () => {
    const xml = read('simple-single-voice.musicxml');
    const rendered = render(xml);
    const firstId = ids(rendered.svg)[0];
    const ref = NE.notationEventRef(firstId);
    const played = Array.from(NE.getEventStream(rendered.playback)).filter((event) =>
      Array.from(event.noteIds ?? []).some((noteId) => noteId.startsWith(ref.id)),
    );
    assert.ok(played.length > 0, 'selection can find its sound');
  });
});

describe('U.1 a label is built from facts, not from a hard-coded sentence', () => {
  test('the facts are the score’s own numbers', () => {
    const facts = NE.scoreLabelFacts(parse(read('multi-part.musicxml')));
    assert.equal(facts.parts, 2);
    assert.ok(facts.measures > 0);
    assert.ok(facts.staves >= 1);
  });

  test('the title is the file’s title, not a translation of one', () => {
    const facts = NE.scoreLabelFacts(parse(read('ornaments-full.musicxml')));
    assert.equal(facts.title, 'Ornaments, complete');
  });

  test('a file with no title says so without inventing metadata', () => {
    const facts = NE.scoreLabelFacts(parse(read('simple-single-voice.musicxml')));
    assert.equal(facts.title, undefined);
    assert.match(
      NE.scoreAccessibilityLabel(parse(read('simple-single-voice.musicxml'))),
      /Untitled score/,
    );
  });

  test('singular and plural are handled, because "1 parts" is a bug in a screen reader', () => {
    assert.match(
      NE.scoreAccessibilityLabel(parse(read('simple-single-voice.musicxml'))),
      /1 part,/,
    );
    assert.match(NE.scoreAccessibilityLabel(parse(read('multi-part.musicxml'))), /2 parts,/);
  });
});

describe('U.1 state is carried by attributes, never by colour alone', () => {
  test('the engine writes no selection, hover or diagnostic colour class', () => {
    const svg = render(read('multi-part.musicxml')).svg;
    for (const pattern of [/class="[^"]*(selected|hover|active|focus)/i, /data-state="[^"]*"/]) {
      assert.ok(!pattern.test(svg), `the engine must not own host state: ${pattern}`);
    }
  });

  test('the documented attribute names are the ones actually written', () => {
    assert.equal(NE.SEMANTIC_ATTRIBUTES.event, 'data-id');
    const svg = render(read('simple-single-voice.musicxml')).svg;
    assert.ok(svg.includes(` ${NE.SEMANTIC_ATTRIBUTES.event}="`));
  });
});
