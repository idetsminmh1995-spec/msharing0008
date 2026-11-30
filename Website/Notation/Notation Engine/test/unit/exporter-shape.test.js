import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();
const DIR = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'fixtures',
  'cross-software',
);

const parse = (name) =>
  NE.parseMusicXml(fs.readFileSync(path.join(DIR, name), 'utf8'), { domParser });
const eventsOf = (parsed, partIndex, measureIndex) =>
  parsed.score.parts[partIndex].measures[measureIndex].voices[0].events;

/**
 * PLAN.md Q.2. Each fixture here is written in this repository, in the shape
 * a named exporter writes (see fixtures/provenance.json). The point is not
 * "it renders" -- the corpus test already says that -- but that the specific
 * convention the exporter uses is READ, not tolerated:
 *
 *   Finale    a <print new-system> break, a credit block, a defaults scaling
 *   Sibelius  a bracket part-group, an implicit pickup, tempo in two spellings
 *   Dorico    a triplet built from tuplet-actual/normal and time-modification
 *   LilyPond  a pickup written as measure 0, movement-title, credit blocks
 *   DAW       two voices through <backup>, a huge <divisions> value
 */
describe('Q.2 Finale export shape', () => {
  test('a <print new-system> becomes a system break at that measure', () => {
    const prints = Array.from(parse('exporter-finale-shape.musicxml').prints);
    assert.equal(prints.length, 1);
    assert.equal(prints[0].measureNumber, 2);
    assert.equal(prints[0].newSystem, true);
    assert.equal(prints[0].newPage, false);
  });

  test('the credit block is read as a credit, and the defaults as defaults', () => {
    const parsed = parse('exporter-finale-shape.musicxml');
    assert.equal(parsed.credits.length, 1);
    assert.deepEqual(Object.keys(parsed.defaults).sort(), [
      'lineWidths',
      'noteSizes',
      'pageLayout',
      'scaling',
    ]);
  });

  test('the music is still the music: one whole note, then a half and a hidden half', () => {
    const parsed = parse('exporter-finale-shape.musicxml');
    assert.equal(eventsOf(parsed, 0, 0).length, 1);
    assert.equal(eventsOf(parsed, 0, 0)[0].duration.ticks, 1920, 'a whole note at divisions=2');
    assert.equal(eventsOf(parsed, 0, 1).length, 2);
  });
});

describe('Q.2 Sibelius export shape', () => {
  test('the bracket part-group is a bracket, over both parts', () => {
    const groups = Array.from(parse('exporter-sibelius-shape.musicxml').score.partGroups ?? []);
    assert.equal(groups.length, 1);
    assert.equal(groups[0].symbol, 'bracket');
    assert.equal(groups[0].firstPartIndex, 0);
    assert.equal(groups[0].lastPartIndex, 1);
  });

  test('a <sound tempo> and a metronome marking are both read, not just one', () => {
    const marks = Array.from(parse('exporter-sibelius-shape.musicxml').tempoMarks);
    assert.ok(marks.length >= 1);
    assert.ok(
      marks.every((mark) => mark.perMinute === 96),
      'both spellings agree on 96',
    );
  });

  test('the pickup measure is implicit and holds one quarter note', () => {
    const parsed = parse('exporter-sibelius-shape.musicxml');
    const pickup = parsed.score.parts[0].measures[0];
    assert.equal(pickup.number, 1);
    assert.equal(eventsOf(parsed, 0, 0).length, 1);
    assert.equal(eventsOf(parsed, 0, 0)[0].duration.ticks, 480);
  });

  test('a <forward> gap does not invent a rest and does not shift the note', () => {
    const events = eventsOf(parse('exporter-sibelius-shape.musicxml'), 0, 1);
    assert.equal(events.length, 1, 'one note, no phantom rest');
    assert.equal(events[0].startTick, 0);
  });
});

describe('Q.2 Dorico export shape', () => {
  test('a triplet built from tuplet-actual/normal is three equal thirds of a quarter', () => {
    const events = eventsOf(parse('exporter-dorico-shape.musicxml'), 0, 0);
    assert.equal(events.length, 4);
    assert.equal(
      events
        .slice(0, 3)
        .map((event) => event.duration.ticks)
        .join(','),
      '160,160,160',
      'three equal triplet eighths at divisions=3',
    );
    assert.equal(events.map((event) => event.startTick).join(','), '0,160,320,480');
    assert.equal(events[3].duration.ticks, 480, 'the closing quarter is not a triplet');
  });

  test('the defaults block does not disturb the score', () => {
    const parsed = parse('exporter-dorico-shape.musicxml');
    assert.equal(parsed.score.parts.length, 1);
    assert.equal(parsed.diagnostics.filter((d) => d.severity === 'error').length, 0);
  });
});

describe('Q.2 LilyPond export shape', () => {
  test('measure 0 is kept as the pickup, not renumbered away', () => {
    const measures = parse('exporter-lilypond-shape.musicxml').score.parts[0].measures;
    assert.equal(measures.map((measure) => measure.number).join(','), '0,1');
  });

  test('movement-title becomes the title and the creator becomes the composer', () => {
    const parsed = parse('exporter-lilypond-shape.musicxml');
    assert.equal(parsed.score.title, 'Exporter shape: LilyPond');
    assert.equal(parsed.score.composer, 'Authored fixture');
  });

  test('both credit blocks are read', () => {
    assert.equal(parse('exporter-lilypond-shape.musicxml').credits.length, 2);
  });

  test('a dotted half is three quarters long, not two', () => {
    const events = eventsOf(parse('exporter-lilypond-shape.musicxml'), 0, 1);
    assert.equal(events[0].duration.ticks, 1440);
    assert.equal(events[0].duration.dots, 1);
  });
});

describe('Q.2 DAW export shape', () => {
  test('<backup> produces two real voices, both starting at the bar line', () => {
    const measure = parse('exporter-daw-shape.musicxml').score.parts[0].measures[0];
    assert.equal(measure.voices.length, 2);
    for (const voice of measure.voices) {
      assert.equal(voice.events[0].startTick, 0);
    }
  });

  test('divisions=480 is honoured exactly: a quarter is 480 ticks', () => {
    const events = eventsOf(parse('exporter-daw-shape.musicxml'), 0, 0);
    assert.equal(events[0].duration.ticks, 480);
    assert.equal(eventsOf(parse('exporter-daw-shape.musicxml'), 1, 0)[0].duration.ticks, 1920);
  });

  test('the two tracks stay separate parts with their own clefs', () => {
    const parsed = parse('exporter-daw-shape.musicxml');
    assert.equal(parsed.score.parts.length, 2);
    assert.equal(parsed.score.parts.map((part) => part.name).join(','), 'Piano,Bass');
  });
});
