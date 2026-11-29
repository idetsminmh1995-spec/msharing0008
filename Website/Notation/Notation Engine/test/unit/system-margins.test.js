import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

/**
 * PLAN §N.1 -- `<print><system-layout><system-margins>`: a file stating
 * where its systems' own left and right edges sit, carried from the parse
 * through the layout to the SVG.
 *
 * The engine's own page margins are 2.5 and the page is 30 wide, so the
 * default system runs from x=2.5 to x=27.5. A stated margin is measured
 * from the PAGE's edge and taken as a floor, never as a replacement.
 */
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const NE = loadEngine();
const domParser = testDomParser();

const whole = (step, octave) =>
  `<note><pitch><step>${step}</step><octave>${octave}</octave></pitch>` +
  '<duration>8</duration><voice>1</voice><type>whole</type></note>';

const ATTRS =
  '<attributes><divisions>2</divisions><key><fifths>0</fifths></key>' +
  '<time><beats>4</beats><beat-type>4</beat-type></time>' +
  '<clef><sign>G</sign><line>2</line></clef></attributes>';

/** `<print><system-layout><system-margins>`, in TENTHS as a file writes it. */
const margins = (leftTenths, rightTenths, breakAttr = '') =>
  `<print${breakAttr}><system-layout><system-margins>` +
  `<left-margin>${leftTenths}</left-margin>` +
  `<right-margin>${rightTenths}</right-margin>` +
  '</system-margins></system-layout></print>';

/** One part of `count` whole-note measures, with optional per-measure extra XML. */
function onePart(count, extraByMeasure = {}) {
  let measures = '';
  for (let i = 1; i <= count; i++) {
    measures +=
      `<measure number="${i}">${extraByMeasure[i] ?? ''}${i === 1 ? ATTRS : ''}` +
      whole('C', 5) +
      '</measure>';
  }
  return (
    '<score-partwise><part-list><score-part id="P1"/></part-list>' +
    `<part id="P1">${measures}</part></score-partwise>`
  );
}

/** A grand staff, so a brace is drawn at the system's left edge. */
const grandStaffXml = (extraByMeasure = {}) => {
  const measures = [1, 2]
    .map(
      (i) =>
        `<measure number="${i}">${extraByMeasure[i] ?? ''}` +
        (i === 1 ? ATTRS.replace('</attributes>', '<staves>2</staves></attributes>') : '') +
        '<note><pitch><step>C</step><octave>5</octave></pitch><duration>8</duration>' +
        '<voice>1</voice><type>whole</type><staff>1</staff></note>' +
        '<backup><duration>8</duration></backup>' +
        '<note><pitch><step>C</step><octave>3</octave></pitch><duration>8</duration>' +
        '<voice>1</voice><type>whole</type><staff>2</staff></note>' +
        '</measure>',
    )
    .join('');
  return (
    '<score-partwise><part-list><score-part id="P1"/></part-list>' +
    `<part id="P1">${measures}</part></score-partwise>`
  );
};

const render = (xml, config) =>
  NE.renderFromMusicXml(xml, { domParser, ...(config ? { config } : {}) });

/** Every staff line: a horizontal line at Bravura's own staff-line thickness. */
function staffLines(svg) {
  const out = [];
  const re = /<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"([^/]*)\/>/g;
  let m;
  while ((m = re.exec(svg)) !== null) {
    if (!m[5].includes('stroke-width="0.13"')) continue;
    const [x1, y1, x2, y2] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
    if (y1 !== y2) continue; // vertical: a barline or a stem
    out.push({ x1, x2, y: y1 });
  }
  return out;
}

/** The system a staff line belongs to, by its own y -- one system is one band. */
const systemsOf = (svg) => {
  const bands = new Map();
  for (const line of staffLines(svg)) {
    const key = Math.round(line.y * 10);
    const band = bands.get(key) ?? { left: Infinity, right: -Infinity };
    bands.set(key, {
      left: Math.min(band.left, line.x1),
      right: Math.max(band.right, line.x2),
    });
  }
  const bands2 = [...bands.values()];
  const merged = [];
  for (const band of bands2.sort((a, b) => a.left - b.left)) merged.push(band);
  return merged;
};

/** The leftmost staff-line start and the rightmost staff-line end, over the whole score. */
const extent = (svg) => {
  const lines = staffLines(svg);
  return {
    left: Math.min(...lines.map((l) => l.x1)),
    right: Math.max(...lines.map((l) => l.x2)),
  };
};

/** The first system's own extent -- the five lines of the topmost staff band. */
function firstSystemExtent(svg) {
  const lines = staffLines(svg);
  const topY = Math.min(...lines.map((l) => l.y));
  const top = lines.filter((l) => Math.abs(l.y - topY) < 1e-9);
  return {
    left: Math.min(...top.map((l) => l.x1)),
    right: Math.max(...top.map((l) => l.x2)),
  };
}

const page = { layout: { mode: 'page' } };

describe('system margins (§N.1)', () => {
  test('page mode: a stated left margin moves the system off the page margin', () => {
    const plain = render(onePart(2), page);
    assert.equal(firstSystemExtent(plain.svg).left, 2.5, "the engine's own page margin");
    const { svg, diagnostics } = render(onePart(2, { 1: margins(80, 25) }), page);
    assert.deepEqual([...diagnostics], []);
    // 80 tenths = 8 staff spaces from the PAGE's left edge.
    assert.equal(firstSystemExtent(svg).left, 8);
  });

  test('page mode: a stated right margin pulls the system in from the right edge', () => {
    const { svg, diagnostics } = render(onePart(2, { 1: margins(25, 60) }), page);
    assert.deepEqual([...diagnostics], []);
    // The page is 30 wide and the file asks for 6 staff spaces of right margin.
    assert.equal(firstSystemExtent(svg).right, 24);
  });

  test('a margin narrower than the page’s own is a floor, not a replacement', () => {
    const plain = render(onePart(2), page).svg;
    const tiny = render(onePart(2, { 1: margins(1, 1) }), page).svg;
    assert.equal(tiny, plain, 'a 0.1 margin cannot move the system inside the page margin');
  });

  test('a `<print>` stating exactly the page’s own margins changes nothing at all', () => {
    const plain = render(onePart(2), page).svg;
    const noop = render(onePart(2, { 1: margins(25, 25) }), page).svg;
    assert.equal(noop, plain, 'the new code path must be a no-op at the default margins');
  });

  test('a later `<print new-system>` owns the margin of the system it starts', () => {
    // Ten measures so the system the `<print>` starts is NOT the last of
    // the piece -- the last one is ragged-right by §14.3 and would not
    // reach its stated right margin.
    const { svg, diagnostics } = render(
      onePart(10, { 5: margins(50, 30, ' new-system="yes"') }),
      page,
    );
    assert.deepEqual([...diagnostics], []);
    const systems = systemsOf(svg);
    assert.ok(systems.length >= 2, `expected several systems, got ${systems.length}`);
    // The first system keeps the page's own margins; the stated one belongs
    // to the system its `<print>` starts.
    assert.equal(systems[0].left, 2.5);
    const stated = systems.find((s) => Math.abs(s.left - 5) < 1e-9);
    assert.ok(stated, `no system starts at 5; lefts: ${systems.map((s) => s.left).join(', ')}`);
    assert.equal(stated.right, 27, '30 wide page, 3 staff spaces of right margin');
  });

  test('scroll mode: the left margin shifts the timeline and the right margin pads the canvas', () => {
    const plain = render(onePart(2));
    assert.equal(extent(plain.svg).left, 0, 'scroll mode starts at x=0 by default');

    const { svg, diagnostics } = render(onePart(2, { 1: margins(80, 60) }));
    assert.deepEqual([...diagnostics], []);
    assert.equal(extent(svg).left, 8, '80 tenths of left margin');

    // Holding the left margin fixed, the canvas is exactly the right
    // margin wider than the same score without one.
    const viewBoxOf = (s) => /viewBox="([^"]+)"/.exec(s)[1].split(' ').map(Number)[2];
    const withoutRight = render(onePart(2, { 1: margins(80, 0) })).svg;
    // The canvas width is rounded to a ten-thousandth in the markup.
    assert.ok(
      Math.abs(viewBoxOf(svg) - viewBoxOf(withoutRight) - 6) < 1e-3,
      `expected 6 staff spaces of padding, got ${viewBoxOf(svg) - viewBoxOf(withoutRight)}`,
    );
  });

  test('a margin too small for the brace cannot run the staves through it', () => {
    const { svg, diagnostics } = render(grandStaffXml({ 1: margins(1, 1) }), page);
    assert.deepEqual([...diagnostics], []);
    const brace = NE.getGlyph('brace');
    assert.ok(svg.includes(brace.char), 'the grand staff still draws its brace');
    const staffLeft = firstSystemExtent(svg).left;
    assert.ok(
      staffLeft >= (brace.advanceWidth ?? 0),
      `staff starts at ${staffLeft}, inside the ${brace.advanceWidth} wide brace band`,
    );
  });

  test('a stated margin is honoured on a grand staff, brace band included', () => {
    const { svg } = render(grandStaffXml({ 1: margins(80, 25) }), page);
    const brace = NE.getGlyph('brace');
    const band = brace.advanceWidth ?? 0;
    // The staff edge is the margin itself; the brace sits a band to its left.
    assert.equal(firstSystemExtent(svg).left, 8);
    assert.ok(8 - band >= 0, 'the brace has room to the left of the stated margin');
  });

  test('the parser keeps both margins, and the writer round-trips them', () => {
    const parsed = NE.parseMusicXml(grandStaffXml({ 1: margins(80, 60) }), { domParser });
    const printed = parsed.prints.find((p) => p.measureNumber === 1);
    assert.equal(printed?.layout?.systemLeftMargin, 8);
    assert.equal(printed?.layout?.systemRightMargin, 6);
    const written = NE.writeMusicXml(parsed);
    assert.match(
      written,
      /<system-margins><left-margin>80<\/left-margin><right-margin>60<\/right-margin><\/system-margins>/,
    );
  });
});
