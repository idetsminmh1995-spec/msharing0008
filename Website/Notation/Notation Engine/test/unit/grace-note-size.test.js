import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

/**
 * Reduced-size notes -- `<grace>` and `<cue>` -- draw smaller than full size,
 * the way MuseScore engraves them, and that one size comes from a single
 * place: the file's own `<note-size>` first, then `config.style.note.*Mag`.
 */
function scoreXml(body, { defaults = '', time = '' } = {}) {
  return (
    '<score-partwise>' +
    `<defaults>${defaults}</defaults>` +
    '<part-list><score-part id="P1"/></part-list><part id="P1">' +
    '<measure number="1"><attributes><divisions>4</divisions>' +
    time +
    '<clef><sign>G</sign><line>2</line></clef></attributes>' +
    body +
    '</measure></part></score-partwise>'
  );
}

function render(xml, config) {
  return NE.renderFromMusicXml(xml, { domParser, ...(config === undefined ? {} : { config }) }).svg;
}

const quarter = (step, octave, extra = '') =>
  `<note${extra}><pitch><step>${step}</step><octave>${octave}</octave></pitch>` +
  '<duration>4</duration><type>quarter</type></note>';
const grace = (step, octave) =>
  `<note><grace/><pitch><step>${step}</step><octave>${octave}</octave></pitch><type>eighth</type></note>`;

/** Every `scale(...)` in the drawing, as numbers, in document order. */
function scales(svg) {
  return [...svg.matchAll(/scale\(([\d.]+)\)/g)].map((m) => Number(m[1]));
}

/** Where each scaled group sits, as `[x, y, scale]`. */
function scaledGroups(svg) {
  return [...svg.matchAll(/translate\((-?[\d.]+) (-?[\d.]+)\) scale\(([\d.]+)\)/g)].map((m) => ({
    x: Number(m[1]),
    y: Number(m[2]),
    scale: Number(m[3]),
  }));
}

describe('reduced-size notes draw at the style table’s own scale', () => {
  test('a grace note draws at graceNoteMag, a plain note at full size', () => {
    const svg = render(scoreXml(grace('A', 4) + quarter('D', 5)));
    assert.deepEqual(scales(svg), [0.7]);
  });

  test('config.style.note.graceNoteMag reaches the grace note’s ink', () => {
    const svg = render(scoreXml(grace('A', 4) + quarter('D', 5)), {
      style: { note: { graceNoteMag: 0.5 } },
    });
    assert.deepEqual(scales(svg), [0.5]);
  });

  test('the file’s own <note-size type="grace"> wins over the style table', () => {
    const xml = scoreXml(grace('A', 4) + quarter('D', 5), {
      defaults: '<appearance><note-size type="grace">40</note-size></appearance>',
    });
    assert.deepEqual(scales(render(xml)), [0.4]);
    assert.deepEqual(scales(render(xml, { style: { note: { graceNoteMag: 0.9 } } })), [0.4]);
  });

  test('a grace run’s reserved spacing shrinks with the glyph', () => {
    const body = grace('A', 4) + grace('B', 4) + quarter('D', 5);
    const step = (svg) => {
      const [first, second] = scaledGroups(svg);
      return second.x - first.x;
    };
    const wide = step(render(scoreXml(body)));
    const narrow = step(render(scoreXml(body), { style: { note: { graceNoteMag: 0.4 } } }));
    assert.ok(narrow < wide, `a smaller grace must need less room: ${narrow} vs ${wide}`);
  });

  test('scaling is anchored on the notehead, so the grace stays on its own line', () => {
    const body = grace('A', 4) + quarter('D', 5);
    const [plain] = scaledGroups(render(scoreXml(body)));
    const [small] = scaledGroups(
      render(scoreXml(body), { style: { note: { graceNoteMag: 0.4 } } }),
    );
    assert.equal(small.y, plain.y);
    assert.equal(small.x, plain.x);
  });

  test('a cue note follows cueNoteMag, not a module-load copy of it', () => {
    const body =
      '<note><cue/><pitch><step>A</step><octave>4</octave></pitch>' +
      '<duration>4</duration><type>quarter</type></note>' +
      quarter('D', 5);
    assert.deepEqual(scales(render(scoreXml(body))), [0.75]);
    assert.deepEqual(
      scales(render(scoreXml(body), { style: { note: { cueNoteMag: 0.5 } } })),
      [0.5],
    );
  });

  test('the file’s own <note-size type="cue"> wins for cue notes too', () => {
    const body =
      '<note><cue/><pitch><step>A</step><octave>4</octave></pitch>' +
      '<duration>4</duration><type>quarter</type></note>' +
      quarter('D', 5);
    const xml = scoreXml(body, {
      defaults: '<appearance><note-size type="cue">60</note-size></appearance>',
    });
    assert.deepEqual(scales(render(xml)), [0.6]);
  });

  test('a score with neither grace nor cue notes draws nothing scaled', () => {
    assert.deepEqual(scales(render(scoreXml(quarter('C', 5) + quarter('D', 5)))), []);
  });
});
