# Generated artifacts

This file lists every committed generated artifact under `Website/Notation/`.
A generated file is only trustworthy when a test rebuilds it and compares the
result. Commands run from `Website/Notation/Notation Engine/`.

`Notation Engine/dist/` and `Notation Engine/node_modules/` are ignored and are
not committed, so they are not listed here.

| Artifact | Generator | Freshness guard |
| --- | --- | --- |
| `test/fixtures/glyph-sheets/*.svg` (26 sheets) | `npm run glyph:sheets` | `test/generated-artifacts-freshness.test.mjs` (byte for byte), `test/glyph-sheet-geometry.test.mjs`, `test/glyph-sheets.test.mjs`, `test/glyph-sheet-captions.test.mjs`, `test/glyph-position-report.test.mjs` |
| `test/fixtures/glyph-sheets/glyph-sheets.json` | `npm run glyph:sheets` | `test/generated-artifacts-freshness.test.mjs` (byte for byte) |
| `test/fixtures/coverage-sheets/*.svg` (2 sheets) | `npm run coverage:sheets` | `test/generated-artifacts-freshness.test.mjs` (byte for byte), `test/corpus-coverage.test.mjs` |
| `test/fixtures/percussion-gm-35-81-and-groove.svg` | `npm run percussion:snapshot` | `test/generated-artifacts-freshness.test.mjs` (byte for byte), `test/percussion-engraving.test.mjs` |
| `test/corpus/expected.json` | `npm run corpus:update` | `test/real-score-corpus.test.mjs`, `test/oracle-corpus.test.mjs`, `test/corpus-coverage.test.mjs` |
| `test/corpus/geometry-baseline.json` | `npm run corpus:geometry` | `test/corpus-geometry-baseline.test.mjs` |
| `../Notation Doc/GLYPH_VISUAL_REVIEW.md` | `npm run glyph:review` | `test/generated-artifacts-freshness.test.mjs` (byte for byte), `test/glyph-visual-review.test.mjs` |
| `../Notation Doc/PERCUSSION_SHEET_REVIEW.md` | `npm run percussion:review` | `test/generated-artifacts-freshness.test.mjs` (byte for byte), `test/percussion-review-table.test.mjs` |
| `../Notation Doc/PUBLIC_SURFACE.md` | `npm run api:surface` | `test/generated-artifacts-freshness.test.mjs` (byte for byte), `test/public-contract.test.mjs` |
| `../Notation Doc/DIAGNOSTICS.md` | `npm run diagnostics:update` | `test/diagnostics-audit.test.mjs` |
| `../Notation Doc/MAPPING.md` | `npm run mapping:update` | `test/mapping-audit.test.mjs` |
| `../Notation Doc/PERCUSSION_MAPPING.md` | `npm run mapping:update` | `test/mapping-audit.test.mjs` |
| `third_party/bravura/Bravura.json` | `npm run bravura:metadata` | `test/glyph-sheets.test.mjs` (advance/bBox/anchors against the bundled font) |
| `third_party/bravura/glyphnames.json` | `npm run bravura:metadata` | `test/glyph-sheets.test.mjs` (internal names resolve through the font metadata) |

## Sheet count

There are **26 SVG sheets** plus the `glyph-sheets.json` index, so the directory
holds **27 committed sheet artifacts**. The earlier "25 sheets" wording counted
24 SVGs plus the JSON index; the two guitar review sheets added on 2026-12-06
bring the SVG count to 26. `test/glyph-sheets.test.mjs` asserts the 26 families,
the 26 `.svg` files and the JSON index, and the byte-for-byte test names any
stale sheet.

## Current artifact hashes (2026-12-06)

Before hashes are `git show HEAD:...` at `3cac26c6`; after hashes are the
current committed files. Only the first 16 hex characters are shown.

| Artifact | Before | After |
| --- | --- | --- |
| `glyph-sheets/percussion.svg` | `beecbc1a77d3d543` | `09375adfb152bd40` |
| `glyph-sheets/time-signatures.svg` | `fc8e300091b63056` | `06cc7c2749bdb220` |
| `glyph-sheets/glyph-sheets.json` | `196de9ec0ca57c53` | `fc6b42a676ea1942` |
| `glyph-sheets/guitar-technique-marks.svg` | — | `512a5e1a6be5e73d` (new) |
| `glyph-sheets/guitar-chord-diagrams.svg` | — | `e4245ad1e5d6e1fc` (new) |
| `coverage-sheets/coverage-orchestra.svg` | `ef299d84c282e9e3` | `e5bd303286dba923` |
| `percussion-gm-35-81-and-groove.svg` | `15112f6d6f6424ed` | `cfc3bf731b8a67df` |

All 26 glyph sheets were regenerated; the rows above are the ones whose content
changed in a way the review cares about. The coverage sheet moved because its
committed copy predated the current renderer.

## Adding an artifact

Add its generator, add an exact comparison to
`test/generated-artifacts-freshness.test.mjs` (or a dedicated test that rebuilds
the file in memory), and add a row to this table. An artifact without a guard is
not a generated artifact; it is an unchecked copy.
