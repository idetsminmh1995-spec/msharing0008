# Performance

Every number here is measured, and every number here is provisional: the
target hardware is a shared CI runner, not a reference machine. The
budgets exist to catch a regression of the kind that changes an order of
magnitude, not to certify a millisecond.

## How the numbers are produced

`npm run bench` measures three tiers, separately, at four stages:

| Tier | Measures | Parts | Staves | Voices | Notes |
|---|---|---|---|---|---|
| small | 8 | 1 | 1 | 1 | 32 |
| medium | 40 | 2 | 2 | 2 | 640 |
| large | 200 | 4 | 2 | 2 | 6400 |

| Stage | From | To |
|---|---|---|
| parse | MusicXML text | `ParseResult` |
| render | `ParseResult` | SVG string (layout and drawing, fused) |
| stream | `PlaybackData` | flat event stream (tempo map, unfolding) |
| export | `ParseResult` | MusicXML text |

The rule is **best of five, with a warm-up run that is never timed**. A
budget asks "can it do this"; the fastest run is the least noise-polluted
answer on a shared machine, while the mean is largely a fact about what
else the box was doing. The benchmark loads the built bundle through the
same `vm` sandbox the tests use, so it measures the artifact that ships.

`npm run bench -- --json report.json` writes the same table plus the
environment: Node version, platform, CPU model, core count, total memory,
commit SHA, and the fact that the DOM was jsdom.

## What the DOM costs

These measurements run in Node against jsdom, which is the slow path: it
takes roughly 40 ms to build the tree that Chromium builds in about 4 ms.
The same engine in a browser is roughly four times faster on the same
machine. Passing here is therefore a stronger claim than the budget asks
for -- and a jsdom number must never be quoted as a browser number.

## Baseline, 2026-11-29

Node v24.22.2, linux x64, 4 cores, AMD EPYC 9B14, jsdom.

| Tier | parse | render | stream | export | SVG | events |
|---|---|---|---|---|---|---|
| small | 8 ms | 12 ms | <1 ms | <1 ms | 12 KB | 32 |
| medium | 128 ms | 195 ms | <1 ms | 2 ms | 340 KB | 640 |
| large | 1325 ms | 1902 ms | <1 ms | 23 ms | 3461 KB | 6400 |

Read the last column against the fourth: the cost per measure is flat
across a 25x range (1.6 ms and 2.4 ms per measure at medium and large),
which is what "linear in the score" looks like. A quadratic layout would
show up as a rising per-measure cost, and that is what the default suite
checks -- as a *shape*, without a clock, so a busy CI box cannot fail it.

## Budgets and the policy around them

| Tier | Budget per stage |
|---|---|
| small | 1.5 s |
| medium | 8 s |
| large | 40 s |

The budgets are set roughly an order of magnitude above the baseline.
That is deliberate: a timing assertion tight enough to catch 20% is also
tight enough to fail on a noisy runner, and a test that cries wolf gets
deleted, taking its real warnings with it.

- Wall-clock assertions live in `test/perf/budget.test.js`,
  `test/perf/stress.test.js` and the `NOTATION_BENCH=1` block of
  `test/unit/scalability.test.js`. The first two run always; the third is
  opt-in.
- The default unit suite asserts **shape**: bytes per note, events per
  note, glyphs per note, and identical output on re-render. These are
  deterministic and cannot flake.
- A regression is answered by re-measuring on a quiet machine and
  recording the new baseline here with its date and commit -- not by
  quietly raising a threshold in a pull request.

## Memory

The engine keeps no per-render cache that outlives the render. Ten
renders of the medium tier retain under 20 MB beyond the warm baseline,
measured after forcing a collection; without forcing one, `heapUsed` will
climb by more than 100 MB of garbage that V8 simply has not collected,
which is why the test forces the issue rather than reading the raw
number.

## Limits

Three limits protect the process, and crossing any of them is a
diagnostic, never a truncated score:

| Limit | Default | Code |
|---|---|---|
| input size | 16 MB | `INPUT_TOO_LARGE` |
| element nesting | 512 | `INPUT_TOO_DEEP` |
| parts / measures / notes | 256 / 20000 / 500000 | `SCORE_TOO_LARGE` |

All three are options on `parseMusicXml`, so a host with a different
budget can set its own.

## Do we need a worker?

Not yet, and this is the evidence: the largest tier is 800 measures of
real notation, and it renders in 1.9 s under jsdom -- around half a
second in a browser. A score that large is a full orchestral movement. A
worker becomes worth its complexity when a single render exceeds about
one second in the target browser; if that happens, the benchmark above is
what will show it, and the design decision belongs in a review with that
number in hand rather than in an assumption.
