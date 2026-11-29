import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const PAGE = {
  pageWidth: 30,
  pageHeight: 42,
  marginTop: 3,
  marginBottom: 3,
  marginLeft: 2.5,
  marginRight: 2.5,
};
// usableWidth = 25, usableHeight = 36

const SPACING = {
  spacingIncrement: 1.2,
  shortestDurationSpace: 2.0,
  minNoteDistance: 0.5,
  justify: true,
};

const m = (measureNumber, width, extra = {}) => ({ measureNumber, width, ...extra });
/** Three full-width systems: each one measure, each starting a new system. */
const threeSystems = () => [
  m(1, 10),
  m(2, 10, { forceNewSystem: true }),
  m(3, 10, { forceNewSystem: true }),
];

const systemY = (layout) =>
  Array.from(layout.pages).flatMap((page) =>
    Array.from(page.systems, (system) => page.top + system.y),
  );

describe('§16.3 <system-distance> and <top-system-distance> in page layout', () => {
  test('with nothing stated, the layout keeps its own pitch', () => {
    // systemHeight 10, marginTop 3: y = 3, 13, 23 -- the pre-existing rule.
    const layout = NE.computePageLayout(threeSystems(), 10, PAGE, SPACING);
    assert.deepEqual(Array.from(systemY(layout)), [3, 13, 23]);
  });

  test('a stated system distance becomes the pitch when it is larger than the system', () => {
    // A page that fits 3 systems at the engine's own pitch fits 2 at 16sp
    // (3 + 2*16 = 35 < 36 usable), so the pitch is measurable in one page.
    const layout = NE.computePageLayout(threeSystems(), 10, PAGE, SPACING, {
      systemDistance: 16,
    });
    assert.deepEqual(Array.from(systemY(layout)), [3, 19, 42 + 3]);
  });

  test('a stated system distance smaller than the system is a floor, not a squeeze', () => {
    // 6 < systemHeight 10: keeping the file's number would overlap the staves.
    const layout = NE.computePageLayout(threeSystems(), 10, PAGE, SPACING, {
      systemDistance: 6,
    });
    assert.deepEqual(Array.from(systemY(layout)), [3, 13, 23]);
  });

  test('a larger pitch means fewer systems fit on one page', () => {
    // usableHeight 36: three systems of 10 fit (3 + 30 = 33), three 20sp
    // pitches do not (3 + 60), so each system starts its own page.
    const roomy = NE.computePageLayout(threeSystems(), 10, PAGE, SPACING);
    assert.equal(roomy.pages.length, 1);
    const tall = NE.computePageLayout(threeSystems(), 10, PAGE, SPACING, { systemDistance: 20 });
    assert.equal(tall.pages.length, 3);
    assert.deepEqual(Array.from(systemY(tall)), [3, 42 + 3, 84 + 3]);
  });

  test('top-system-distance is measured from the page top to the first staff line', () => {
    // marginTop 3, and the box sits 4 below its top staff line: the first
    // system's top line then lands at exactly 20 on the page.
    const layout = NE.computePageLayout(threeSystems(), 10, PAGE, SPACING, {
      topSystemDistance: 20,
      firstStaffInset: 4,
    });
    const ys = systemY(layout);
    assert.equal(ys[0] + 4, 20, 'the first staff line sits 20 below the page top');
    // 13 of inset + 2 systems of 10 = 33 < 36 usable, so the first two
    // systems share the first page; the third opens the next one at the
    // top margin, because `<top-system-distance>` is the FIRST page's own.
    assert.deepEqual(Array.from(ys), [3 + 13, 3 + 23, 42 + 3]);
  });

  test('a top-system-distance the top margin already covers changes nothing', () => {
    const layout = NE.computePageLayout(threeSystems(), 10, PAGE, SPACING, {
      topSystemDistance: 4,
      firstStaffInset: 4,
    });
    assert.deepEqual(Array.from(systemY(layout)), [3, 13, 23]);
  });

  test('a page that has to be grown to hold its systems grows by the stated spacing too', () => {
    // inset 33 + system 10 exceeds the 42-high page, so the first sheet
    // grows to marginTop + inset + system + marginBottom = 49.
    const layout = NE.computePageLayout(threeSystems(), 10, PAGE, SPACING, {
      topSystemDistance: 40,
      firstStaffInset: 7,
    });
    const first = layout.pages[0];
    assert.equal(first.height, 3 + 30 + 10 + 3);
    assert.equal(layout.pages[1].height, 42, 'later sheets keep the configured height');
    assert.equal(
      layout.totalHeight,
      Array.from(layout.pages).reduce((sum, page) => sum + page.height, 0),
    );
  });

  test('vertical justification spreads the stated pitch, it does not replace it', () => {
    const tall = { ...PAGE, pageHeight: 60, verticalJustify: true, fillThreshold: 0 };
    const layout = NE.computePageLayout(threeSystems(), 10, tall, SPACING, { systemDistance: 16 });
    const ys = systemY(layout);
    assert.equal(ys.length, 3);
    assert.ok(ys[1] - ys[0] > 16, 'spread wider than the stated minimum');
    assert.ok(ys[2] - ys[1] > 16, 'evenly, not all slack in one gap');
    assert.ok(Math.abs(ys[1] - ys[0] - (ys[2] - ys[1])) < 1e-9, 'gaps stay equal');
  });
});

describe('§16.3 wiring: a page-mode score honours its own <print><system-layout>', () => {
  // A page tall enough to hold every system of this test, so a change in
  // pitch is a change of pitch and not a change of page.
  const pageConfig = { layout: { mode: 'page' }, page: { ...PAGE, pageHeight: 300 } };

  /** A score of `count` one-whole-note measures, each after the first on a new system. */
  const scoreXml = (systemLayoutXml, count = 3) =>
    '<score-partwise><part-list><score-part id="P1"/></part-list><part id="P1">' +
    `<measure number="1"><print><system-layout>${systemLayoutXml}</system-layout></print>` +
    '<attributes><divisions>1</divisions><time><beats>4</beats><beat-type>4</beat-type></time>' +
    '<clef><sign>G</sign><line>2</line></clef></attributes>' +
    '<note><pitch><step>C</step><octave>5</octave></pitch><duration>4</duration>' +
    '<voice>1</voice><type>whole</type></note></measure>' +
    Array.from(
      { length: count - 1 },
      (_, i) =>
        `<measure number="${i + 2}"><print new-system="yes"/>` +
        '<note><pitch><step>D</step><octave>5</octave></pitch><duration>4</duration>' +
        '<voice>1</voice><type>whole</type></note></measure>',
    ).join('') +
    '</part></score-partwise>';

  /** The y of every horizontal staff line, top to bottom. */
  const staffLineYs = (svg) =>
    [...svg.matchAll(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"/g)]
      .filter(([, x1, y1, x2, y2]) => Number(x1) < Number(x2) && y1 === y2)
      .map(([, , y1]) => Number(y1));

  /**
   * The TOP staff line of each system, in order. A staff's five lines are
   * emitted from its bottom line upward, so the last line of each group of
   * five is that staff's top line.
   */
  const systemTops = (svg) => {
    const ys = staffLineYs(svg);
    const tops = [];
    for (let i = 4; i < ys.length; i += 5) tops.push(ys[i]);
    return tops;
  };

  test('nothing stated: the file renders at the engine own pitch', () => {
    const svg = NE.renderFromMusicXml(scoreXml(''), { domParser, config: pageConfig }).svg;
    const tops = systemTops(svg);
    assert.equal(tops.length, 3);
    assert.equal(tops[1] - tops[0], tops[2] - tops[1], 'a single pitch throughout');
  });

  test('top-system-distance places the first staff line at that distance from the page top', () => {
    for (const tenths of [200, 250]) {
      const svg = NE.renderFromMusicXml(
        scoreXml(`<top-system-distance>${tenths}</top-system-distance>`),
        { domParser, config: pageConfig },
      ).svg;
      const tops = systemTops(svg);
      // Measured from the page's TOP EDGE, exactly as MusicXML defines it,
      // so the host's own top margin does not shift it.
      assert.equal(tops[0], tenths / 10, `topSystemDistance ${tenths}`);
    }
  });

  test('system-distance sets the top-to-top pitch when it exceeds the engine own', () => {
    const plain = systemTops(
      NE.renderFromMusicXml(scoreXml(''), { domParser, config: pageConfig }).svg,
    );
    const stated = systemTops(
      NE.renderFromMusicXml(scoreXml('<system-distance>200</system-distance>'), {
        domParser,
        config: pageConfig,
      }).svg,
    );
    const ownPitch = plain[1] - plain[0];
    assert.ok(ownPitch < 20, 'the engine pitch is smaller than the stated 20sp');
    assert.equal(stated[1] - stated[0], 20);
    assert.equal(stated[2] - stated[1], 20);
  });
});
