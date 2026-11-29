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

const fixture = (name) => fs.readFileSync(path.join(FIXTURES_DIR, name), 'utf8');
const render = (xml, config) =>
  NE.renderFromMusicXml(xml, { domParser, ...(config === undefined ? {} : { config }) });
const parse = (xml) => NE.parseMusicXml(xml, { domParser });

/** One event's own drawn group, found by the id the renderer stamps on it. */
function eventGroup(svg, id) {
  const marker = svg.indexOf(`data-id="${id}"`);
  assert.ok(marker >= 0, `${id} is not in the SVG`);
  const open = svg.lastIndexOf('<g ', marker);
  assert.ok(open >= 0, `${id} has no enclosing group`);
  let depth = 0;
  let i = open;
  while (i < svg.length) {
    if (/^<g[ >]/.test(svg.slice(i, i + 3))) {
      depth += 1;
      i += 2;
      continue;
    }
    if (svg.startsWith('</g>', i)) {
      depth -= 1;
      i += 4;
      if (depth === 0) return svg.slice(open, i);
      continue;
    }
    i += 1;
  }
  throw new Error(`unbalanced group for ${id}`);
}

const noteheadY = (group) => Number(/<text[^>]*y="([-\d.]+)"/.exec(group)?.[1]);
const stemLine = (group) => {
  const m = /<line x1="[-\d.]+" y1="([-\d.]+)" x2="[-\d.]+" y2="([-\d.]+)"/.exec(group);
  return m === null ? undefined : { from: Number(m[1]), to: Number(m[2]) };
};
const stemLength = (group) => {
  const stem = stemLine(group);
  return stem === undefined ? undefined : Math.abs(stem.to - stem.from);
};

/** The horizontal beams: the thick lines, which belong to no single event. */
const beams = (svg) =>
  [...svg.matchAll(/<line ([^>]*)\/>/g)]
    .filter((m) => /stroke-width="0\.5"/.test(m[1]))
    .map((m) => ({
      y1: Number(/y1="([-\d.]+)"/.exec(m[1])?.[1]),
      y2: Number(/y2="([-\d.]+)"/.exec(m[1])?.[1]),
    }));

/**
 * Every staff's bottom line y, top to bottom. A staff is five evenly spaced
 * rules, so the drawn rules sort into staves of five.
 */
const staffBottoms = (svg) => {
  const rules = new Set();
  for (const m of svg.matchAll(/<line ([^>]*)\/>/g)) {
    const attrs = m[1];
    if (!/stroke-width="0\.13"/.test(attrs)) continue;
    const y1 = Number(/y1="([-\d.]+)"/.exec(attrs)?.[1]);
    const y2 = Number(/y2="([-\d.]+)"/.exec(attrs)?.[1]);
    if (y1 === y2) rules.add(y1);
  }
  const ys = [...rules].sort((a, b) => a - b);
  const bottoms = [];
  for (let i = 4; i < ys.length; i += 5) bottoms.push(ys[i]);
  return bottoms;
};

describe('§N.2 cross-staff notation', () => {
  describe('the score model says where the voice lives', () => {
    test('a note drawn on the other staff records the staff its voice is written on', () => {
      const { score } = parse(fixture('cross-staff-grand-staff.musicxml'));
      const voice1 = score.parts[0].measures[0].voices.find((v) => v.id === 1);
      assert.ok(voice1 !== undefined);
      // Measure 1's fourth eighth note is C3 written into the bass staff.
      const borrowed = voice1.events[3];
      assert.equal(borrowed.kind, 'note');
      assert.equal(borrowed.staff, 2);
      assert.equal(borrowed.crossStaffFrom, 1);
    });

    test('the notes that stay on the voice staff record nothing', () => {
      const { score } = parse(fixture('cross-staff-grand-staff.musicxml'));
      const voice1 = score.parts[0].measures[0].voices.find((v) => v.id === 1);
      for (const index of [0, 1, 2, 4, 5]) {
        assert.equal(voice1.events[index].crossStaffFrom, undefined, `event ${index}`);
      }
    });

    test('a score with no cross-staff notation keeps every note exactly as it was', () => {
      const { score } = parse(fixture('piano-grand-staff.musicxml'));
      for (const measure of score.parts[0].measures) {
        for (const voice of measure.voices) {
          for (const event of voice.events) {
            assert.equal(event.crossStaffFrom, undefined);
            if (event.kind === 'chord') {
              for (const note of event.notes) assert.equal(note.crossStaffFrom, undefined);
            }
          }
        }
      }
    });
  });

  describe('the notehead belongs to the staff it names', () => {
    const xml = fixture('cross-staff-grand-staff.musicxml');
    const { svg } = render(xml);

    test('a borrowed notehead lands on the other staff, at the same place as that staff\'s own C3', () => {
      // Voice 2's whole note is a C3 written into the bass staff, so it is
      // the reference for where a bass-staff C3 has to sit.
      const reference = noteheadY(eventGroup(svg, 'P1#m1#v2#e0'));
      const borrowed = noteheadY(eventGroup(svg, 'P1#m1#v1#e3'));
      assert.equal(borrowed, reference);
    });

    test('and it is drawn exactly once, not once per staff', () => {
      const occurrences = svg.split('data-id="P1#m1#v1#e3"').length - 1;
      assert.equal(occurrences, 1);
    });

    test('the two staves keep their own spacing -- a borrowed note does not move them', () => {
      // The same music with the borrowed notes replaced by rests on staff 2:
      // cross-staff notation must not change the grand staff's own geometry.
      const plain = xml
        .replace(
          /<note>\s*<pitch><step>C<\/step><octave>3<\/octave><\/pitch>\s*<duration>1<\/duration><voice>1<\/voice><staff>2<\/staff><type>eighth<\/type>\s*<beam number="1">end<\/beam>\s*<\/note>/,
          '<note><rest/><duration>1</duration><voice>1</voice><staff>2</staff><type>eighth</type></note>',
        )
        .replace(
          /<note>\s*<pitch><step>E<\/step><octave>3<\/octave><\/pitch>\s*<duration>2<\/duration><voice>1<\/voice><staff>2<\/staff><type>quarter<\/type>\s*<\/note>/,
          '<note><rest/><duration>2</duration><voice>1</voice><staff>2</staff><type>quarter</type></note>',
        );
      assert.notEqual(plain, xml, 'the fixture must have been rewritten');
      const withCrossStaff = staffBottoms(svg);
      const withoutCrossStaff = staffBottoms(render(plain).svg);
      assert.equal(withCrossStaff.length, withoutCrossStaff.length);
      assert.deepEqual(withCrossStaff, withoutCrossStaff);
    });
  });

  describe('the beam stays on the home staff, the borrowed stem reaches it', () => {
    const { svg } = render(fixture('cross-staff-grand-staff.musicxml'));

    test('the beam is drawn on the staff most of the group is written on', () => {
      const [bottomOfStaff1] = staffBottoms(svg);
      const [beam] = beams(svg);
      assert.ok(beam !== undefined, 'the group must be beamed');
      // Above the treble staff's bottom line, i.e. in its own band.
      assert.ok(beam.y1 < bottomOfStaff1);
      assert.ok(beam.y2 < bottomOfStaff1);
    });

    test('the borrowed note\'s stem crosses the gap to end on that beam', () => {
      const group = eventGroup(svg, 'P1#m1#v1#e3');
      const stem = stemLine(group);
      assert.ok(stem !== undefined);
      const [beam] = beams(svg);
      const beamLow = Math.max(beam.y1, beam.y2);
      // A stem reaches from the notehead up to the beam's own y at its x --
      // many spaces further than the 3.5 a normal stem covers, because the
      // notehead is a whole staff away.
      assert.ok(Math.abs(stem.to - beamLow) < 1.2, `stem tip ${stem.to} vs beam ${beamLow}`);
      assert.ok(stemLength(group) > 10, `stem length ${stemLength(group)}`);
    });

    test('the notes on the home staff keep their ordinary stems', () => {
      for (const id of ['P1#m1#v1#e0', 'P1#m1#v1#e1', 'P1#m1#v1#e2']) {
        const length = stemLength(eventGroup(svg, id));
        assert.ok(length !== undefined);
        assert.ok(length < 8, `${id} stem is ${length}`);
      }
    });

    test('an unbeamed borrowed note keeps a normal stem -- only a beam reaches back', () => {
      const length = stemLength(eventGroup(svg, 'P1#m2#v1#e1'));
      assert.ok(length !== undefined);
      assert.ok(length > 3 && length < 4.5, `stem length ${length}`);
    });
  });

  describe('which staff a split group belongs to', () => {
    test('an even split goes to the staff the voice is written on', () => {
      // Voice 1 opens on staff 1 (which fixes the voice's staff), then a
      // four-note beam group alternates bass/treble/bass/treble. The group
      // has no majority, so the tie goes to the voice's own staff -- the
      // treble one -- not to the first member's (the bass note).
      const xml =
        '<score-partwise><part-list><score-part id="P1"><part-name>Piano</part-name>' +
        '</score-part></part-list><part id="P1"><measure number="1"><attributes>' +
        '<divisions>2</divisions><staves>2</staves>' +
        '<time><beats>4</beats><beat-type>4</beat-type></time>' +
        '<clef number="1"><sign>G</sign><line>2</line></clef>' +
        '<clef number="2"><sign>F</sign><line>4</line></clef></attributes>' +
        '<note><pitch><step>C</step><octave>5</octave></pitch><duration>2</duration>' +
        '<voice>1</voice><staff>1</staff><type>quarter</type></note>' +
        [
          ['C', 3, 2, 'begin'],
          ['C', 5, 1, 'continue'],
          ['D', 3, 2, 'continue'],
          ['D', 5, 1, 'end'],
        ]
          .map(
            ([step, octave, staff, beam]) =>
              `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch>` +
              '<duration>1</duration><voice>1</voice>' +
              `<staff>${staff}</staff><type>eighth</type>` +
              `<beam number="1">${beam}</beam></note>`,
          )
          .join('') +
        '</measure></part></score-partwise>';

      const { svg } = render(xml);
      const bottoms = staffBottoms(svg);
      const [trebleBottom] = bottoms;
      const [beam] = beams(svg);
      assert.ok(beam !== undefined);
      assert.ok(
        Math.max(beam.y1, beam.y2) < trebleBottom,
        `beam ${JSON.stringify(beam)} should sit above ${trebleBottom}`,
      );
      // Both borrowed notes still carry the voice's staff in the model.
      const { score } = parse(xml);
      const events = score.parts[0].measures[0].voices[0].events;
      assert.deepEqual(
        Array.from(events, (event) => event.crossStaffFrom),
        [undefined, 1, undefined, 1, undefined],
      );
    });
  });

  describe('page mode', () => {
    test('a borrowed notehead stays on its own staff and inside the page', () => {
      const { svg } = render(fixture('cross-staff-grand-staff.musicxml'), {
        layout: { mode: 'page' },
      });
      const group = eventGroup(svg, 'P1#m1#v1#e3');
      const reference = noteheadY(eventGroup(svg, 'P1#m1#v2#e0'));
      assert.equal(noteheadY(group), reference);
      const viewBox = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
      assert.ok(viewBox !== null);
      assert.ok(noteheadY(group) < Number(viewBox[2]), 'the notehead must be on the page');
    });

    test('the beam is still on the home staff when a <print> breaks the score into systems', () => {
      const broken = fixture('cross-staff-grand-staff.musicxml').replace(
        '<measure number="2">',
        '<measure number="2"><print new-system="yes"/>',
      );
      const { svg } = render(broken, { layout: { mode: 'page' } });
      const bottoms = staffBottoms(svg);
      assert.ok(bottoms.length >= 4, `two systems of two staves, got ${bottoms.join(', ')}`);
      const [beam] = beams(svg);
      assert.ok(beam !== undefined);
      // The first system's treble staff is the lowest-numbered bottom.
      const trebleBottom = Math.min(...bottoms);
      assert.ok(Math.max(beam.y1, beam.y2) < trebleBottom);
      // And the borrowed note is still on the bass staff of ITS system.
      const borrowed = noteheadY(eventGroup(svg, 'P1#m1#v1#e3'));
      assert.ok(borrowed > trebleBottom);
    });
  });
});
