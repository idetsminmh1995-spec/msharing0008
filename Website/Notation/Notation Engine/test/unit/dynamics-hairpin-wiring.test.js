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

/** Every `<line>` as {x1,y1,x2,y2} -- what a hairpin is actually made of. */
function lines(svg) {
  const out = [];
  const re = /<line([^>]*)\/>/g;
  let m;
  while ((m = re.exec(svg)) !== null) {
    const num = (name) => Number(new RegExp(`${name}="([^"]+)"`).exec(m[1])?.[1]);
    out.push({ x1: num('x1'), y1: num('y1'), x2: num('x2'), y2: num('y2') });
  }
  return out;
}

/**
 * A hairpin is exactly two lines sharing one endpoint (its narrow end)
 * and spreading symmetrically to the other. Finding that shape proves a
 * hairpin was drawn far more specifically than counting stroke widths,
 * which Bravura gives barlines and brackets too.
 */
function hairpins(svg) {
  const all = lines(svg);
  const found = [];
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const a = all[i];
      const b = all[j];
      if (a.x1 !== b.x1 || a.y1 !== b.y1) continue;
      if (a.x2 !== b.x2) continue;
      const spreadA = a.y2 - a.y1;
      const spreadB = b.y2 - b.y1;
      if (spreadA === 0 || spreadA !== -spreadB) continue;
      found.push({ narrowX: a.x1, wideX: a.x2, y: a.y1 });
    }
  }
  return found;
}

function glyphPlacements(svg, glyphName) {
  const ch = NE.getGlyph(glyphName).char;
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

const renderFixture = (name) =>
  NE.renderFromMusicXml(fs.readFileSync(path.join(FIXTURES_DIR, name), 'utf8'), { domParser });

function render(measureBody) {
  const xml =
    '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
    '<measure number="1"><attributes><divisions>2</divisions>' +
    '<time><beats>4</beats><beat-type>4</beat-type></time>' +
    '<clef><sign>G</sign><line>2</line></clef></attributes>' +
    measureBody +
    '</measure></part></score-partwise>';
  return NE.renderFromMusicXml(xml, { domParser });
}

const half = (step) =>
  `<note><pitch><step>${step}</step><octave>5</octave></pitch><duration>4</duration><voice>1</voice><type>half</type></note>`;

describe('dynamics + hairpin wiring (Integration J, §9.21)', () => {
  test('the fixture renders with no diagnostics, drawing both dynamics and one hairpin', () => {
    const { svg, diagnostics } = renderFixture('dynamics-hairpin.musicxml');
    assert.deepEqual([...diagnostics], []);
    assert.equal(glyphPlacements(svg, 'dynamicMF').length, 1);
    assert.equal(glyphPlacements(svg, 'dynamicFF').length, 1);
    assert.equal(hairpins(svg).length, 1);
  });

  test('a wedge that OPENS in one measure and CLOSES in the next spans both', () => {
    const { svg } = renderFixture('dynamics-hairpin.musicxml');
    const [hairpin] = hairpins(svg);
    const ff = glyphPlacements(svg, 'dynamicFF')[0];
    const mf = glyphPlacements(svg, 'dynamicMF')[0];
    // The span starts around the measure-1 dynamic and ends around the
    // measure-2 one, i.e. it genuinely crosses the barline.
    assert.ok(hairpin.narrowX >= mf.x);
    assert.ok(hairpin.wideX > mf.x);
    assert.ok(hairpin.wideX < ff.x + 1e-9, 'the wide end stops before the ff it runs into');
  });

  test('a wedge endpoint clears the ink of the dynamic printed beside it (R8)', () => {
    const { svg } = renderFixture('dynamics-hairpin.musicxml');
    const [hairpin] = hairpins(svg);
    for (const [glyphName, edge] of [
      ['dynamicMF', 'narrow'],
      ['dynamicFF', 'wide'],
    ]) {
      const [mark] = glyphPlacements(svg, glyphName);
      const bounds = NE.getGlyph(glyphName).bBox;
      const inkLeft = mark.x + bounds.bBoxSW[0];
      const inkRight = mark.x + bounds.bBoxNE[0];
      const x = edge === 'narrow' ? hairpin.narrowX : hairpin.wideX;
      assert.ok(
        x > inkRight || x < inkLeft,
        `the wedge's ${edge} end (x=${x}) must not sit inside ${glyphName}'s ink (${inkLeft}..${inkRight})`,
      );
    }
  });

  test('a dynamic sits BELOW the staff by default (§9.21)', () => {
    const { svg } = render(
      '<direction><direction-type><dynamics><f/></dynamics></direction-type></direction>' +
        half('C') +
        half('D'),
    );
    const [dynamic] = glyphPlacements(svg, 'dynamicForte');
    const lowestStaffLine = Math.max(...lines(svg).map((l) => l.y1));
    assert.ok(dynamic.y > lowestStaffLine, 'a default dynamic belongs below the staff');
  });

  test('an explicit placement="above" is honoured rather than silently overridden', () => {
    const { svg } = render(
      '<direction placement="above"><direction-type><dynamics><f/></dynamics></direction-type></direction>' +
        half('C') +
        half('D'),
    );
    const [dynamic] = glyphPlacements(svg, 'dynamicForte');
    const highestStaffLine = Math.min(...lines(svg).map((l) => l.y1));
    assert.ok(dynamic.y < highestStaffLine, 'an explicit above placement belongs above the staff');
  });

  test('a crescendo is narrow at its START; a decrescendo is narrow at its END (mirror images)', () => {
    const body = (type) =>
      `<direction><direction-type><wedge type="${type}" number="1"/></direction-type></direction>` +
      half('C') +
      '<direction><direction-type><wedge type="stop" number="1"/></direction-type></direction>' +
      half('D');
    const cres = hairpins(render(body('crescendo')).svg)[0];
    const dim = hairpins(render(body('diminuendo')).svg)[0];
    assert.ok(cres.narrowX < cres.wideX, 'a crescendo opens left to right');
    assert.ok(dim.narrowX > dim.wideX, 'a decrescendo closes left to right');
  });

  test('several <dynamics> children in one element lay out left to right, not on one spot', () => {
    const { svg } = render(
      '<direction><direction-type><dynamics><sfz/><p/></dynamics></direction-type></direction>' +
        half('C') +
        half('D'),
    );
    const [sfz] = glyphPlacements(svg, 'dynamicSforzato');
    const [p] = glyphPlacements(svg, 'dynamicPiano');
    assert.ok(sfz !== undefined && p !== undefined);
    assert.ok(p.x > sfz.x, 'the second glyph must advance past the first');
    assert.equal(p.y, sfz.y);
  });

  test('extended MusicXML levels render with their exact Bravura glyphs in a compound mark', () => {
    const { svg, diagnostics } = render(
      '<direction><direction-type><dynamics><ffff/><fp/></dynamics></direction-type></direction>' +
        half('C') +
        half('D'),
    );
    const [ffff] = glyphPlacements(svg, 'dynamicFFFF');
    const [fp] = glyphPlacements(svg, 'dynamicFortePiano');
    assert.deepEqual([...diagnostics], []);
    assert.ok(ffff !== undefined && fp !== undefined);
    assert.ok(fp.x > ffff.x, 'the forte-piano glyph must advance past the ffff glyph');
    assert.equal(fp.y, ffff.y);
  });

  test('a wedge that never stops reports UNMATCHED_WEDGE and draws nothing', () => {
    const { svg, diagnostics } = render(
      '<direction><direction-type><wedge type="crescendo"/></direction-type></direction>' +
        half('C') +
        half('D'),
    );
    assert.equal(hairpins(svg).length, 0);
    assert.ok([...diagnostics].some((d) => d.code === 'UNMATCHED_WEDGE'));
  });

  test('a wedge stop with no start reports UNMATCHED_WEDGE rather than throwing', () => {
    let result;
    assert.doesNotThrow(() => {
      result = render(
        '<direction><direction-type><wedge type="stop"/></direction-type></direction>' +
          half('C') +
          half('D'),
      );
    });
    assert.equal(hairpins(result.svg).length, 0);
    assert.ok([...result.diagnostics].some((d) => d.code === 'UNMATCHED_WEDGE'));
  });
});

/**
 * A dynamic marking is drawn as a letter but heard as a velocity.
 *
 * Without this the page shows `pp` under a bar and every note still
 * sounds at one fixed loudness -- the mark would be decoration.
 */
describe('dynamics reach the sound engine as velocity (§17.1)', () => {
  const XML = `<?xml version="1.0"?><score-partwise version="4.0">
    <part-list><score-part id="P1"><part-name>M</part-name></score-part></part-list>
    <part id="P1">
      <measure number="1">
        <attributes><divisions>4</divisions><key><fifths>0</fifths></key>
          <time><beats>4</beats><beat-type>4</beat-type></time>
          <clef><sign>G</sign><line>2</line></clef></attributes>
        <note><pitch><step>C</step><octave>4</octave></pitch><duration>16</duration>
          <voice>1</voice><type>whole</type></note>
      </measure>
      <measure number="2">
        <direction placement="below"><direction-type><dynamics><p/></dynamics></direction-type></direction>
        <note><pitch><step>D</step><octave>4</octave></pitch><duration>16</duration>
          <voice>1</voice><type>whole</type></note>
      </measure>
    </part></score-partwise>`;

  test('a note before any marking keeps the default, one after it takes the level', () => {
    const { playback } = NE.renderFromMusicXml(XML, { domParser });
    const [before, after] = NE.getEventStream(playback);
    assert.equal(before.velocity, NE.DEFAULT_VELOCITY, 'no marking yet means the default');
    assert.equal(after.velocity, NE.velocityForDynamic('p'));
    assert.ok(after.velocity < before.velocity, 'p must sound softer than the default');
  });

  test('the velocity table rises with the marking', () => {
    const order = ['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'];
    const velocities = order.map((level) => NE.velocityForDynamic(level));
    assert.equal(
      velocities.join(','),
      [...velocities].sort((a, b) => a - b).join(','),
      'louder markings must map to higher velocities',
    );
  });
});

/**
 * A hairpin is drawn as a shape, but it has to be HEARD as a shape too.
 *
 * The wedge's two `<direction>` elements say only where it opens and where
 * it closes; the notes under it are the only places a velocity can be
 * applied, because MIDI has no "gradually get louder" message. A page that
 * draws a crescendo while the notes all sound at one level is telling the
 * reader something the player does not do.
 */
describe('a hairpin ramps the notes under it (§17.1)', () => {
  const ATTRIBUTES =
    '<attributes><divisions>4</divisions><key><fifths>0</fifths></key>' +
    '<time><beats>4</beats><beat-type>4</beat-type></time>' +
    '<clef><sign>G</sign><line>2</line></clef></attributes>';
  const quarter = (step) =>
    `<note><pitch><step>${step}</step><octave>4</octave></pitch><duration>4</duration>` +
    '<voice>1</voice><type>quarter</type></note>';
  const dynamic = (level) =>
    `<direction><direction-type><dynamics><${level}/></dynamics></direction-type></direction>`;
  const wedge = (type, number = 1) =>
    `<direction><direction-type><wedge type="${type}" number="${number}"/></direction-type></direction>`;

  const score = (...body) =>
    '<?xml version="1.0"?><score-partwise version="4.0"><part-list>' +
    '<score-part id="P1"><part-name>M</part-name></score-part></part-list>' +
    `<part id="P1"><measure number="1">${ATTRIBUTES}${body.join('')}</measure></part></score-partwise>`;

  // The events come from another realm, so a strict deepEqual on the array
  // would compare prototypes rather than velocities.
  const velocities = (xml) => {
    const { playback } = NE.renderFromMusicXml(xml, { domParser });
    return NE.getEventStream(playback).map((event) => event.velocity);
  };

  test('a crescendo rises note by note from the level it opens on to the one it closes on', () => {
    const heard = velocities(
      score(
        dynamic('p'),
        wedge('crescendo'),
        quarter('C'),
        quarter('D'),
        quarter('E'),
        wedge('stop'),
        dynamic('f'),
        quarter('F'),
      ),
    );
    const soft = NE.velocityForDynamic('p');
    const loud = NE.velocityForDynamic('f');
    assert.equal(heard[0], soft, 'the first note under the hairpin is still at p');
    assert.equal(heard[3], loud, 'the note after the stop is at f');
    assert.ok(heard[1] > heard[0], 'the second note is already louder');
    assert.ok(heard[2] > heard[1], 'and the third louder again');
    assert.ok(heard[2] < heard[3], 'the ramp arrives at f rather than overshooting it');
  });

  test('a decrescendo falls the same way, so a diminuendo is not a crescendo', () => {
    const heard = velocities(
      score(
        dynamic('f'),
        wedge('diminuendo'),
        quarter('C'),
        quarter('D'),
        quarter('E'),
        wedge('stop'),
        dynamic('p'),
        quarter('F'),
      ),
    );
    assert.ok(
      heard[0] > heard[1] && heard[1] > heard[2],
      'each note is softer than the one before',
    );
    assert.equal(heard[0], NE.velocityForDynamic('f'));
    assert.equal(heard[3], NE.velocityForDynamic('p'));
  });

  test('a hairpin with no stop ramps nothing, because the writer never said where it ends', () => {
    const heard = velocities(score(dynamic('p'), wedge('crescendo'), quarter('C'), quarter('D')));
    assert.equal(
      heard.join(','),
      [NE.velocityForDynamic('p'), NE.velocityForDynamic('p')].join(','),
    );
  });

  test('a stop with no opening hairpin ramps nothing', () => {
    const heard = velocities(score(dynamic('mp'), wedge('stop'), quarter('C'), quarter('D')));
    assert.equal(
      heard.join(','),
      [NE.velocityForDynamic('mp'), NE.velocityForDynamic('mp')].join(','),
    );
  });

  test('two overlapping hairpins keep to their own numbers', () => {
    const heard = velocities(
      score(
        dynamic('mp'),
        wedge('crescendo', 1),
        wedge('crescendo', 2),
        quarter('C'),
        quarter('D'),
        wedge('stop', 1),
        quarter('E'),
        quarter('F'),
      ),
    );
    // Only wedge 1 closes, so only it ramps: the notes under both are
    // governed by the ramp that is still open, and the last two fall back
    // to the plain mp the bar stated.
    const plain = NE.velocityForDynamic('mp');
    assert.ok(heard[0] >= plain, 'the open hairpin is at least as loud as mp');
    assert.equal(heard[2], plain, 'after the stop the bar is back to its stated level');
    assert.equal(heard[3], plain);
  });

  test('a hairpin spanning a bar line ramps across it', () => {
    const xml =
      '<?xml version="1.0"?><score-partwise version="4.0"><part-list>' +
      '<score-part id="P1"><part-name>M</part-name></score-part></part-list>' +
      `<part id="P1"><measure number="1">${ATTRIBUTES}${dynamic('p')}${wedge('crescendo')}` +
      `${quarter('C')}${quarter('D')}</measure>` +
      `<measure number="2">${quarter('E')}${quarter('F')}${wedge('stop')}${dynamic('f')}</measure>` +
      '</part></score-partwise>';
    const heard = velocities(xml);
    assert.ok(
      heard[2] > heard[0] && heard[3] > heard[2],
      'the ramp must not restart at the bar line',
    );
    assert.equal(heard[0], NE.velocityForDynamic('p'));
  });
});
