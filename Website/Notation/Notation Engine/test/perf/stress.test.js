import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';
import { generateScore } from '../helpers/score-generator.js';

const NE = loadEngine();
const domParser = testDomParser();

const render = (xml) => NE.renderFromMusicXml(xml, { domParser });
const ids = (svg) => Array.from(NE.collectEventIds(svg).refs, (ref) => ref.id);

/**
 * PLAN.md T.2's stress half: a single render is not the interesting case.
 * What a host does is render the same score again and again -- after every
 * edit, on every zoom -- and the failure mode that hides there is growth:
 * a cache that never evicts, a list that is appended to on each pass, a
 * string that accumulates. None of that shows up in a one-shot timing.
 */
describe('T.2 repeated rendering does not accumulate', () => {
  test('ten renders of the same score draw exactly the same events every time', () => {
    const xml = generateScore('medium');
    const first = ids(render(xml).svg);
    assert.ok(first.length > 0);
    for (let pass = 0; pass < 10; pass += 1) {
      assert.equal(ids(render(xml).svg).join(','), first.join(','), `pass ${pass} drifted`);
    }
  });

  /**
   * A leak test that measures the wrong thing is worse than none. Without
   * forcing a collection, `heapUsed` after ten renders is mostly garbage
   * V8 has not bothered to collect yet -- this suite saw it climb 123 MB
   * and then fall 18 MB below its starting point once pressure was applied.
   * So: allocate hard, drop it, and read the retained set.
   */
  test('ten renders retain no score-sized garbage', () => {
    const xml = generateScore('medium');
    const pressure = () => {
      let hog = [];
      for (let round = 0; round < 20; round += 1) {
        hog.push(new Array(100000).fill(0).map((_, key) => ({ key })));
      }
      hog = null;
    };
    render(xml);
    pressure();
    const before = process.memoryUsage().heapUsed;
    for (let pass = 0; pass < 10; pass += 1) render(xml);
    pressure();
    const retainedMb = (process.memoryUsage().heapUsed - before) / 1024 / 1024;
    // One retained SVG per pass would be about 3.4 MB x 10; a retained
    // parse result would be more. Twenty megabytes leaves room for noise.
    assert.ok(retainedMb < 20, `retained ${retainedMb.toFixed(1)} MB over ten renders`);
  });

  test('a parse result can be rendered twice without changing the second output', () => {
    const parsed = NE.parseMusicXml(generateScore('small'), { domParser });
    const first = NE.renderParsedMusicXml(parsed).svg;
    const second = NE.renderParsedMusicXml(parsed).svg;
    assert.equal(second, first, 'rendering must not mutate the parsed score');
  });
});

describe('T.3 a resize that changes no content is a pure scale, not a reflow', () => {
  test('the scale-only path rewrites the pixel size and nothing else', () => {
    const svg = render(generateScore('small')).svg;
    const resized = NE.resizePureScale(svg, 900, 300);
    assert.notEqual(resized.svg, svg, 'the size did change');
    assert.equal(ids(resized.svg).join(','), ids(svg).join(','), 'the music did not');
    const strip = (text) => text.replace(/width="[\d.]+" height="[\d.]+"/, '');
    assert.equal(strip(resized.svg), strip(svg), 'only width/height may differ');
  });

  test('scroll mode never needs a reflow; page mode does when the usable width changes', () => {
    assert.equal(NE.needsReflow('scroll', 100, 400), false);
    assert.equal(NE.needsReflow('page', 100, 100), false);
    assert.equal(NE.needsReflow('page', 100, 400), true);
  });

  test('scaling fifty times in a row lands on the same drawing as scaling once', () => {
    const svg = render(generateScore('small')).svg;
    let stepped = svg;
    for (let pass = 0; pass < 50; pass += 1) stepped = NE.resizePureScale(stepped, 700, 250).svg;
    const once = NE.resizePureScale(svg, 700, 250).svg;
    const strip = (text) => text.replace(/width="[\d.]+" height="[\d.]+"/, '');
    assert.equal(strip(stepped), strip(once));
  });
});

describe('T.3 a score too large to lay out is refused, not truncated', () => {
  const note = (step = 'C') =>
    `<note><pitch><step>${step}</step><octave>4</octave></pitch><duration>4</duration>` +
    '<voice>1</voice><type>quarter</type></note>';
  const measure = (number) => `<measure number="${number}">${note()}</measure>`;
  const score = (measures) =>
    '<score-partwise version="4.0"><part-list><score-part id="P1"/></part-list>' +
    `<part id="P1">${measures}</part></score-partwise>`;

  test('too many measures is SCORE_TOO_LARGE, and the score comes back empty', () => {
    const xml = score(Array.from({ length: 12 }, (_, index) => measure(index + 1)).join(''));
    const parsed = NE.parseMusicXml(xml, { domParser, maxMeasures: 10 });
    const codes = Array.from(parsed.diagnostics, (d) => d.code);
    assert.ok(codes.includes('SCORE_TOO_LARGE'), codes.join(','));
    assert.equal(parsed.score.parts.length, 0, 'refused, not silently cut to ten measures');
  });

  test('too many notes is refused the same way', () => {
    const parsed = NE.parseMusicXml(score(measure(1)), { domParser, maxNotes: 0 });
    assert.ok(Array.from(parsed.diagnostics, (d) => d.code).includes('SCORE_TOO_LARGE'));
  });

  test('the same oversized file is refused identically every time', () => {
    const xml = score(Array.from({ length: 12 }, (_, index) => measure(index + 1)).join(''));
    const first = NE.parseMusicXml(xml, { domParser, maxMeasures: 10 });
    const second = NE.parseMusicXml(xml, { domParser, maxMeasures: 10 });
    assert.equal(
      Array.from(first.diagnostics, (d) => `${d.severity}/${d.code}`).join(','),
      Array.from(second.diagnostics, (d) => `${d.severity}/${d.code}`).join(','),
    );
  });

  test('a score inside the limits is untouched by the guard', () => {
    const parsed = NE.parseMusicXml(score(measure(1) + measure(2)), { domParser });
    assert.equal(parsed.score.parts[0].measures.length, 2);
    assert.ok(!Array.from(parsed.diagnostics, (d) => d.code).includes('SCORE_TOO_LARGE'));
  });
});
