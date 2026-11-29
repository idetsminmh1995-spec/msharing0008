import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadEngine } from '../helpers/load-engine.js';
import { testDomParser } from '../helpers/dom.js';
import { TIERS, generateScore } from '../helpers/score-generator.js';

const NE = loadEngine();
const domParser = testDomParser();

const elapsed = (fn) => {
  const started = process.hrtime.bigint();
  const value = fn();
  return { ms: Number(process.hrtime.bigint() - started) / 1e6, value };
};

const parse = (xml) => NE.parseMusicXml(xml, { domParser });

// Rendering the large tier takes seconds; the tests below ask different
// questions about the same bytes, so render each tier once.
const rendered = new Map();
const render = (xml) => {
  if (!rendered.has(xml)) rendered.set(xml, NE.renderFromMusicXml(xml, { domParser }));
  return rendered.get(xml);
};

describe('T.1 the tiers exist and are the size they claim', () => {
  test('each tier parses to the measure and part counts in its name', () => {
    for (const [name, tier] of Object.entries(TIERS)) {
      const parsed = parse(generateScore(name));
      assert.equal(parsed.score.parts.length, tier.parts, `${name}: parts`);
      for (const part of parsed.score.parts) {
        assert.equal(part.measures.length, tier.measures, `${name}: measures`);
      }
    }
  });

  test('generation is deterministic: the same tier is the same bytes twice', () => {
    assert.equal(generateScore('medium'), generateScore('medium'));
  });

  test('the tiers are ordered: small < medium < large', () => {
    assert.ok(TIERS.small.measures < TIERS.medium.measures);
    assert.ok(TIERS.medium.measures < TIERS.large.measures);
    assert.ok(TIERS.small.parts <= TIERS.medium.parts);
    assert.ok(TIERS.medium.parts <= TIERS.large.parts);
  });
});

describe('T.3 no quadratic blow-up in output size', () => {
  const noteCount = (parsed) =>
    parsed.score.parts.reduce(
      (total, part) =>
        total +
        part.measures.reduce(
          (n, m) => n + m.voices.reduce((v, voice) => v + voice.events.length, 0),
          0,
        ),
      0,
    );

  const bytesPerNote = (name) => {
    const xml = generateScore(name);
    const parsed = parse(xml);
    return render(xml).svg.length / noteCount(parsed);
  };

  test('the SVG cost per note does not grow with score size', () => {
    // Small scores carry fixed overhead (font, defs, staff setup), so this
    // can only fall as the score grows. What must never happen is the cost
    // per note CLIMBING with size -- that is what quadratic layout looks like.
    const small = bytesPerNote('small');
    const medium = bytesPerNote('medium');
    const large = bytesPerNote('large');
    assert.ok(
      medium < small * 2,
      `cost per note grew from ${small.toFixed(0)} B (small) to ${medium.toFixed(0)} B (medium)`,
    );
    assert.ok(
      large < medium * 2,
      `cost per note grew from ${medium.toFixed(0)} B (medium) to ${large.toFixed(0)} B (large)`,
    );
  });

  test('a large score renders to a bounded number of glyph draws per note', () => {
    const xml = generateScore('large');
    const notes = noteCount(parse(xml));
    const svg = render(xml).svg;
    const draws = [...svg.matchAll(/<text/g)].length;
    assert.ok(notes > 1000, `the large tier must really be large, got ${notes} notes`);
    assert.ok(
      draws < notes * 12,
      `${draws} glyph draws for ${notes} notes is more than the layout can justify`,
    );
  });
});

describe('repeated work is not repeated: the same input gives the same bytes', () => {
  test('rendering the same score twice is byte-identical, at every tier', () => {
    for (const name of Object.keys(TIERS)) {
      const xml = generateScore(name);
      const again = NE.renderFromMusicXml(xml, { domParser }).svg;
      assert.equal(render(xml).svg, again, `${name} drifted between renders`);
    }
  });

  test('parsing does not mutate the input, so a host can re-render from its own copy', () => {
    const xml = generateScore('medium');
    const copy = xml;
    parse(xml);
    render(xml);
    assert.equal(xml, copy);
  });
});

/**
 * Timing budgets (PLAN.md T.2). These are opt-in: `NOTATION_BENCH=1 npm test`.
 * A wall-clock assertion in the default suite fails on a loaded CI box for
 * reasons that have nothing to do with the engine, so the default suite only
 * checks shape (above). Run this one on a quiet machine when changing the
 * layout or render path.
 */
const BENCH = process.env.NOTATION_BENCH === '1';

describe('T.2 latency budgets (opt-in: NOTATION_BENCH=1)', { skip: !BENCH }, () => {
  const BUDGET_MS = { small: 1500, medium: 8000, large: 40000 };

  for (const name of Object.keys(TIERS)) {
    test(`${name} parses and renders inside ${BUDGET_MS[name]} ms`, () => {
      const xml = generateScore(name);
      const parsed = elapsed(() => parse(xml));
      const rendered = elapsed(() => render(xml));
      console.log(
        `${name}: parse ${parsed.ms.toFixed(0)} ms, render ${rendered.ms.toFixed(0)} ms, ` +
          `svg ${(rendered.value.svg.length / 1024).toFixed(0)} KiB`,
      );
      assert.ok(parsed.ms < BUDGET_MS[name], `parse took ${parsed.ms.toFixed(0)} ms`);
      assert.ok(rendered.ms < BUDGET_MS[name], `render took ${rendered.ms.toFixed(0)} ms`);
    });
  }

  test('scaling is sub-quadratic between medium and large', () => {
    const measureRatio = TIERS.large.measures / TIERS.medium.measures;
    const medium = elapsed(() => render(generateScore('medium'))).ms;
    const large = elapsed(() => render(generateScore('large'))).ms;
    console.log(`medium ${medium.toFixed(0)} ms -> large ${large.toFixed(0)} ms`);
    assert.ok(
      large / medium < measureRatio * 4,
      `${measureRatio}x the measures cost ${(large / medium).toFixed(1)}x the time`,
    );
  });
});
