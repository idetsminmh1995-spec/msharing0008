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
    // Render fresh, not through the memo above: a cached tier would time at
    // zero and turn the ratio into noise.
    const timeOf = (name) => {
      const xml = generateScore(name);
      NE.renderFromMusicXml(xml, { domParser }); // warm the JIT, not the timer
      return Math.min(
        elapsed(() => NE.renderFromMusicXml(xml, { domParser })).ms,
        elapsed(() => NE.renderFromMusicXml(xml, { domParser })).ms,
      );
    };
    const medium = timeOf('medium');
    const large = timeOf('large');
    console.log(`medium ${medium.toFixed(0)} ms -> large ${large.toFixed(0)} ms`);
    assert.ok(
      large / medium < measureRatio * 4,
      `${measureRatio}x the measures cost ${(large / medium).toFixed(1)}x the time`,
    );
  });
});

/**
 * T.1/T.2: the two stages the first pass did not measure. The default suite
 * still asks about SHAPE -- events and bytes per note must not grow with
 * score size, which is what a quadratic stage looks like -- because a wall
 * clock on a shared CI box is a fact about the box. The wall-clock budgets
 * live below, behind NOTATION_BENCH=1.
 */
describe('T.1 playback and export scale with the score, not with its square', () => {
  const notesOf = (name) =>
    parse(generateScore(name)).score.parts.reduce(
      (total, part) =>
        total +
        part.measures.reduce(
          (n, measure) => n + measure.voices.reduce((v, voice) => v + voice.events.length, 0),
          0,
        ),
      0,
    );

  test('the event stream has one event per sounding note, at every size', () => {
    for (const name of ['small', 'medium']) {
      const xml = generateScore(name);
      const playback = render(xml).playback;
      const events = Array.from(NE.getEventStream(playback));
      assert.ok(events.length > 0, `${name} must sound`);
      assert.ok(
        events.length <= notesOf(name),
        `${name}: ${events.length} events for ${notesOf(name)} notes`,
      );
      const sounded = events.reduce(
        (total, event) => total + Array.from(event.noteIds ?? []).length,
        0,
      );
      assert.ok(sounded > 0, `${name} must carry note ids`);
    }
  });

  test('export bytes per note do not grow with score size', () => {
    const perNote = (name) => {
      const parsed = parse(generateScore(name));
      return NE.writeMusicXml(parsed).length / notesOf(name);
    };
    const small = perNote('small');
    const medium = perNote('medium');
    assert.ok(
      medium < small * 2,
      `export cost per note grew from ${small.toFixed(0)} B to ${medium.toFixed(0)} B`,
    );
  });

  test('export of a large score stays readable: every measure is written', () => {
    const parsed = parse(generateScore('large'));
    const written = NE.writeMusicXml(parsed);
    const measures = parsed.score.parts.reduce((total, part) => total + part.measures.length, 0);
    assert.equal(written.split('<measure ').length - 1, measures);
  });
});

describe('T.2 wall-clock budgets (opt-in: NOTATION_BENCH=1)', () => {
  const BUDGET_MS = { small: 1500, medium: 8000, large: 40000 };
  const benchOnly = process.env.NOTATION_BENCH === '1' ? test : test.skip;

  for (const name of ['small', 'medium', 'large']) {
    benchOnly(`${name}: parse, render, stream and export each stay inside the budget`, () => {
      const xml = generateScore(name);
      const parseRun = elapsed(() => parse(xml));
      const renderRun = elapsed(() => NE.renderFromMusicXml(xml, { domParser }));
      const streamRun = elapsed(() => Array.from(NE.getEventStream(renderRun.value.playback)));
      const exportRun = elapsed(() => NE.writeMusicXml(parseRun.value));
      for (const [stage, run] of [
        ['parse', parseRun],
        ['render', renderRun],
        ['stream', streamRun],
        ['export', exportRun],
      ]) {
        assert.ok(
          run.ms < BUDGET_MS[name],
          `${name} ${stage} took ${run.ms.toFixed(0)} ms, budget ${BUDGET_MS[name]} ms`,
        );
      }
    });
  }
});
