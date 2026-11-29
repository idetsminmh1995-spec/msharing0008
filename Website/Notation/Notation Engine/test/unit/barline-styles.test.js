import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';

const NE = loadEngine();
const domParser = testDomParser();

const STYLE = {
  thin: 0.16,
  thick: 0.5,
  separation: 0.4,
  dot: 0.5,
  dashLength: 0.5,
  gapLength: 0.75,
  tickLength: 1,
};
const METRICS = NE.barlineEngravingMetrics({
  fontDefault: () => undefined,
  style: STYLE,
  minStrokeWidth: 0.1,
});

/** One part, one whole note, and the `<bar-style>` asked for on its right edge. */
const scoreWithBarStyle = (style, options = {}) => {
  const staves = options.staves ?? 1;
  const barline =
    style === undefined
      ? ''
      : `<barline location="right"><bar-style>${style}</bar-style></barline>`;
  const secondStaff =
    staves === 2
      ? '<clef number="2"><sign>F</sign><line>4</line></clef>' +
        '<backup><duration>8</duration></backup>' +
        '<note><pitch><step>C</step><octave>3</octave></pitch><duration>8</duration>' +
        '<voice>5</voice><staff>2</staff><type>whole</type></note>'
      : '';
  return (
    '<score-partwise><part-list><score-part id="P1"/></part-list>' +
    '<part id="P1"><measure number="1"><attributes><divisions>2</divisions>' +
    (staves === 2 ? '<staves>2</staves>' : '') +
    '<time><beats>4</beats><beat-type>4</beat-type></time>' +
    '<clef><sign>G</sign><line>2</line></clef>' +
    (staves === 2 ? '<clef number="2"><sign>F</sign><line>4</line></clef>' : '') +
    '</attributes>' +
    '<note><pitch><step>C</step><octave>5</octave></pitch><duration>8</duration>' +
    '<voice>1</voice><type>whole</type></note>' +
    secondStaff +
    barline +
    '</measure></part></score-partwise>'
  );
};

const render = (style, config) =>
  NE.renderFromMusicXml(scoreWithBarStyle(style, config), {
    domParser,
    ...(config?.style !== undefined ? { config: { style: config.style } } : {}),
  });

/** Vertical `<line>` strokes wider than a staff line: the barline's own. */
const barlineStrokes = (svg) =>
  [...svg.matchAll(/<line ([^>]*)\/>/g)]
    .map((m) => m[1])
    .filter((attrs) => {
      const thickness = Number(/stroke-width="([^"]+)"/.exec(attrs)?.[1]);
      const x1 = Number(/x1="([^"]+)"/.exec(attrs)?.[1]);
      const x2 = Number(/x2="([^"]+)"/.exec(attrs)?.[1]);
      return x1 === x2 && thickness >= 0.15;
    })
    .map((attrs) => ({
      x: Number(/x1="([^"]+)"/.exec(attrs)?.[1]),
      y1: Number(/y1="([^"]+)"/.exec(attrs)?.[1]),
      y2: Number(/y2="([^"]+)"/.exec(attrs)?.[1]),
      thickness: Number(/stroke-width="([^"]+)"/.exec(attrs)?.[1]),
      dash: /stroke-dasharray="([^"]+)"/.exec(attrs)?.[1],
    }));

const dashedStrokes = (svg) =>
  [...svg.matchAll(/<line ([^>]*)\/>/g)]
    .map((m) => m[1])
    .filter((attrs) => /stroke-dasharray/.test(attrs))
    .map((attrs) => ({
      x: Number(/x1="([^"]+)"/.exec(attrs)?.[1]),
      dash: /stroke-dasharray="([^"]+)"/.exec(attrs)?.[1],
      thickness: Number(/stroke-width="([^"]+)"/.exec(attrs)?.[1]),
    }));

describe('§9.7 <bar-style> -- every shape MusicXML names', () => {
  test('heavy, heavy-heavy and heavy-light weigh their strokes from the style table', () => {
    // Compared field by field: the engine is loaded in its own realm, so a
    // strict deep-equal would compare prototypes rather than values.
    const heavy = NE.computeBarlineGeometry('heavy', METRICS);
    assert.equal(heavy.strokes.length, 1);
    assert.equal(heavy.strokes[0].kind, 'line');
    assert.equal(heavy.strokes[0].x, 0);
    assert.equal(heavy.strokes[0].thickness, STYLE.thick);
    assert.equal(heavy.width, STYLE.thick);

    const heavyHeavy = NE.computeBarlineGeometry('heavyHeavy', METRICS);
    assert.equal(heavyHeavy.strokes.length, 2);
    assert.ok(heavyHeavy.strokes.every((s) => s.kind === 'line' && s.thickness === STYLE.thick));
    assert.equal(heavyHeavy.width, 2 * STYLE.thick + STYLE.separation);

    const heavyLight = NE.computeBarlineGeometry('heavyLight', METRICS);
    assert.deepEqual(
      Array.from(heavyLight.strokes, (s) => (s.kind === 'line' ? s.thickness : undefined)),
      [STYLE.thick, STYLE.thin],
      'heavy-light is final mirrored: the thick stroke on the left',
    );
  });

  test('dotted is dashed with a dot, not a second idea of a dash', () => {
    const dotted = NE.computeBarlineGeometry('dotted', METRICS);
    const [stroke] = dotted.strokes;
    assert.equal(stroke.kind, 'dashedLine');
    assert.equal(stroke.dashLength, STYLE.thin, 'the dash is exactly one stroke wide');
    assert.equal(stroke.gapLength, STYLE.gapLength, 'and the gap is the same gap a dash uses');

    const dashed = NE.computeBarlineGeometry('dashed', METRICS);
    assert.equal(dashed.strokes[0].dashLength, STYLE.dashLength);
  });

  test('tick carries its own length; none carries no strokes and no width', () => {
    const tick = NE.computeBarlineGeometry('tick', METRICS);
    assert.equal(tick.strokes.length, 1);
    assert.deepEqual(
      { ...tick.strokes[0] },
      { kind: 'tick', x: 0, thickness: STYLE.thin, length: STYLE.tickLength },
    );
    assert.equal(tick.width, STYLE.thin);

    const none = NE.computeBarlineGeometry('none', METRICS);
    assert.equal(none.strokes.length, 0);
    assert.equal(none.width, 0, 'nothing reserved at the header either');
  });

  test("the file's own line widths still outrank the style table for a heavy barline", () => {
    const stated = NE.barlineEngravingMetrics({
      statedThick: 0.7,
      fontDefault: () => undefined,
      style: STYLE,
      minStrokeWidth: 0.1,
    });
    assert.equal(NE.computeBarlineGeometry('heavy', stated).width, 0.7);
  });

  test('each style draws its own strokes on the page', () => {
    const thin = (svg) => barlineStrokes(svg).filter((s) => s.dash === undefined);
    const single = thin(render('regular').svg);
    assert.equal(single.length, 1, 'one thin stroke');

    const heavy = thin(render('heavy').svg);
    assert.equal(heavy.length, 1);
    assert.ok(Math.abs(heavy[0].thickness - STYLE.thick) < 0.01, 'and it is the thick one');

    const heavyHeavy = thin(render('heavy-heavy').svg);
    assert.equal(heavyHeavy.length, 2);
    assert.ok(heavyHeavy.every((s) => Math.abs(s.thickness - STYLE.thick) < 0.01));

    const heavyLight = thin(render('heavy-light').svg);
    assert.equal(heavyLight.length, 2);
    assert.ok(heavyLight[0].thickness > heavyLight[1].thickness, 'thick on the left');
  });

  test('dashed and dotted reach the page as dash patterns, dotted with square dots', () => {
    const dashed = dashedStrokes(render('dashed').svg);
    assert.equal(dashed.length, 1);
    const dotted = dashedStrokes(render('dotted').svg);
    assert.equal(dotted.length, 1);
    const dashOf = (s) => Number(s.dash.split(',')[0]);
    assert.ok(dashOf(dotted[0]) < dashOf(dashed[0]), 'a dot is shorter than a dash');
    assert.ok(
      Math.abs(dashOf(dotted[0]) - dotted[0].thickness) < 0.01,
      'and as wide as the stroke',
    );
  });

  test('a tick hangs from the staff top line, one space long unless the style says otherwise', () => {
    const [tick] = barlineStrokes(render('tick').svg);
    const top = Math.min(tick.y1, tick.y2);
    assert.equal(Math.max(tick.y1, tick.y2) - top, 1, 'default length is one staff space');
    assert.equal(top, 4, 'and it starts at the staff top line, not the bottom');

    const [longer] = barlineStrokes(
      render('tick', { style: { barline: { tickLength: 1.8 } } }).svg,
    );
    const length = Math.max(longer.y1, longer.y2) - Math.min(longer.y1, longer.y2);
    assert.ok(
      Math.abs(length - 1.8) < 1e-9,
      `the style's own 1.8, not the default (got ${length})`,
    );
  });

  test('none draws nothing, and no room is reserved for it', () => {
    const clef = NE.getGlyph('gClef').char;
    const clefX = (svg) =>
      Number([...svg.slice(0, svg.indexOf(clef)).matchAll(/<text x="([^"]+)"/g)].pop()?.[1]);
    const none = render('none');
    assert.equal(
      barlineStrokes(none.svg).length,
      0,
      'the boundary barline is absent, not defaulted to a plain line',
    );
    assert.equal(
      clefX(none.svg),
      clefX(render('regular').svg),
      'and the clef sits where a plain one put it',
    );
  });

  test('short reaches the top staff of a two-staff part; an ordinary barline spans both', () => {
    const span = (style) => {
      const strokes = barlineStrokes(render(style, { staves: 2 }).svg);
      const y = strokes.flatMap((s) => [s.y1, s.y2]);
      return Math.max(...y) - Math.min(...y);
    };
    assert.ok(span('regular') > 12, 'both staves, right through the gap between them');
    assert.equal(span('short'), 4, 'the top staff only');
  });

  test('an unsupported bar-style is reported, and a plain line is drawn instead', () => {
    const { svg, diagnostics } = render('banjo');
    assert.ok(diagnostics.some((d) => d.code === 'UNSUPPORTED_BAR_STYLE'));
    assert.equal(barlineStrokes(svg).length, 1);
  });

  test('the raw style survives a round trip, even the ones that draw nothing', () => {
    for (const style of [
      'heavy',
      'heavy-heavy',
      'heavy-light',
      'dotted',
      'tick',
      'short',
      'none',
    ]) {
      const parsed = NE.parseMusicXml(scoreWithBarStyle(style), { domParser });
      const out = NE.writeMusicXml(parsed);
      assert.ok(out.includes(`<bar-style>${style}</bar-style>`), `${style} round-tripped`);
      const again = NE.parseMusicXml(out, { domParser });
      assert.equal(again.attributes[0]?.barlineStyle, style);
    }
  });

  test('a heavier left barline reserves more room, so the clef clears it', () => {
    const clef = NE.getGlyph('gClef').char;
    const clefX = (style) => {
      const svg = NE.renderFromMusicXml(
        scoreWithBarStyle(undefined).replace(
          '</measure>',
          `<barline location="left"><bar-style>${style}</bar-style></barline></measure>`,
        ),
        { domParser },
      ).svg;
      return Number([...svg.slice(0, svg.indexOf(clef)).matchAll(/<text x="([^"]+)"/g)].pop()?.[1]);
    };
    const regular = clefX('regular');
    const double = clefX('light-light');
    const heavyHeavy = clefX('heavy-heavy');
    assert.ok(double > regular, 'a double barline needs more than a single');
    assert.ok(heavyHeavy > double, 'and two thick strokes need more than two thin ones');
  });
});
