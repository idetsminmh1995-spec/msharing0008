# Release hardening

**Status:** Phase 9 release check. Applies to `@m-sharing/notation-engine` 0.1.0.

## Verification commands

Run from `Website/Notation/Notation Engine/`:

```sh
npm run verify
npm run release:check
```

`verify` runs typecheck, build, browser bundle generation and the full unit
suite; it writes the host-owned browser asset. `release:check` is the
Notation-only gate: it runs typecheck, build, `api:surface`, and the Notation
suite, and checks that the release docs and Bravura provenance files exist. It
does not run `build:browser`.

Sound, Writer and Video contracts are optional. They are skipped with a clear
reason unless `NOTATION_RELEASE_HOST_CHECKS=1` is set; a missing host package
therefore cannot block a Notation release.

## Measured performance budgets

Budgets are assertions in `test/performance.test.mjs`; the measured values
below are from the 2026-12-07 local run.

| Operation | Budget | Measured |
|---|---:|---:|
| `layoutScore`, 200 measures / 800 notes | 1500 ms | 7.3 ms |
| `renderScore`, 100 measures / 400 notes | 2500 ms | 22.2 ms |
| `buildPlaybackTimeline`, 200 measures / 800 notes | 1000 ms | 2.7 ms |
| `readMusicFile`, simple MusicXML fixture | 500 ms | 3.6 ms |

Budget keys: `layout200MeasuresMs`, `render100MeasuresMs`, `playback200MeasuresMs`, `readMusicXmlMs`.

Budgets are deliberately generous so they catch a regression in order of
magnitude without making CI timing-sensitive. They are not a claim of
real-time performance on every host.

## Release checks

- Golden hashes: `test/hardening.test.mjs` pins one layout hash and one SVG hash.
- Property checks: seeded fraction and serialization round trips.
- Fuzz: 80 deterministic mutations of a MusicXML fixture must return
  diagnostics rather than throw.
- Resource limits: XML characters/elements/depth, file bytes, playback
  measures, and Video raster pixel count.
- Accessibility: rendered SVG roots carry `role="img"`,
  `aria-roledescription="music score"`, `aria-label`, and `focusable="false"`;
  the title is emitted as `<title>`, and every event group carries a semantic
  label, `aria-posinset`/`aria-setsize`, and `data-reading-order`.
- Format matrix: `FORMAT_SUPPORT.md`.

## Fresh setup

Run these once before `release:check`; the Writer and Video suites resolve the
Sound package, so installing only the Engine dependencies is not enough.

```sh
cd "Website/Notation/Notation Engine" && npm ci
cd "../../Sound/Sound Engine" && npm ci
```

The Engine's `package-lock.json` is committed, so `npm ci` is the reproducible
install for a fresh checkout. The Sound package has its own lockfile.

## Dependency provenance

- `fflate` 0.8.3 (MIT) — ZIP containers for MXL/MSCZ.
- `opentype.js` 2.0.0 (MIT) — reads the bundled Bravura OTF.
- Bravura 1.482 — SIL Open Font License 1.1; `third_party/bravura/OFL.txt`,
  `NOTICE.txt`, `FONTLOG.txt`, and `SOURCE.json` are retained.
- No MuseScore source, test, template, or score fixture is copied. The
  `src/` provenance check rejects a MuseScore source path.

## Known limits

- The legacy Writer editing-command bundle remains; its renderer is not used
  by the Editor display.
- Video rasterization covers lines, rects, and Bravura paths; text marks are
  reported as `TEXT_NOT_RASTERIZED`.
- The Web Create Video preview/export uses the Notation Engine browser bundle
  directly (`readMusicFile`, `layoutScore`, `renderPageSvg`) rather than the
  Video adapter. The adapter is tested and available, but wiring it into the
  Web path is a separate integration decision; Phase 8's adapter gate is
  complete.
