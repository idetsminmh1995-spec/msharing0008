# Branch audit: `feat/notation-part-w-phase1` and `phase7-partial`

**Audit date:** 2026-12-06  
**Auditor:** OpenHands  
**Scope:** read-only inventory from a separate worktree; no branch was merged, deleted or force-pushed.

## 0. Verified refs and a correction to the brief

| Branch | Tip | Merge-base with current `main` | Commits ahead of merge-base | Commits behind current `main` |
| --- | --- | --- | ---: | ---: |
| `feat/notation-part-w-phase1` | `f00405575aee` | `efccff83ab05` | 1 | 653 |
| `phase7-partial` | `068f0850752d` | `9a8d5ce38a3e` | 2 | 526 |

The brief said the branches were 1038/1166 commits ahead and 234 behind. That was measured while the clone was shallow. After `git fetch --unshallow`, the real shape is:

- `feat/notation-part-w-phase1` is **one commit** on top of `efccff83` (2026-11-30); current `main` has 653 commits after that point.
- `phase7-partial` is **two commits** on top of `9a8d5ce3` (2026-12-03); current `main` has 526 commits after that point.

So the large file counts below are mostly the pre-restart tree that the branches inherited, not branch-specific work. The branch-specific commits are small and are listed in full in section 2.

Current `main` audited: `4b6463739ade479ca7b669ac6536d6de683a689e` (2026-12-06).

## 1. Inventory by top-level folder

`A` = exists only on the branch (relative to current `main`); `M` = exists on both but differs; `D` = exists on current `main` but not on the branch; `R` = rename. `D` rows are main-side restart files, not deletions made by the branch commit.

**Deletions made by the branch commits vs their merge-base: 0 for both branches.** Every `D` row below is a file current `main` has and the old branch tree predates; it is not an intentional branch deletion.

### `feat/notation-part-w-phase1`

| Top-level folder | A (branch-only) | M (differs) | D (main-only) | R (rename) |
| --- | ---: | ---: | ---: | ---: |
| `.github` | 1 | 0 | 0 | 0 |
| `AGENTS.md` | 0 | 1 | 0 | 0 |
| `Website/Doc` | 29 | 1 | 15 | 0 |
| `Website/Drum` | 122 | 0 | 0 | 0 |
| `Website/Guitar` | 23 | 0 | 0 | 0 |
| `Website/Metronome` | 30 | 0 | 0 | 0 |
| `Website/Notation` | 522 | 12 | 295 | 4 |
| `Website/Piano` | 40 | 0 | 0 | 0 |
| `Website/Plan` | 1 | 0 | 0 | 0 |
| `Website/README.md` | 1 | 0 | 0 | 0 |
| `Website/Sound` | 0 | 0 | 29 | 4 |
| `Website/Video` | 30 | 0 | 27 | 4 |
| `Website/Web` | 0 | 0 | 56 | 0 |
| `Website/Website` | 43 | 0 | 0 | 0 |
| `Website/Worker` | 0 | 0 | 1 | 0 |
| `Website/Writer` | 7 | 0 | 16 | 0 |
| `wrangler.jsonc` | 0 | 0 | 1 | 0 |

Total changed paths vs current `main`: **1315**.

### `phase7-partial`

| Top-level folder | A (branch-only) | M (differs) | D (main-only) | R (rename) |
| --- | ---: | ---: | ---: | ---: |
| `AGENTS.md` | 0 | 1 | 0 | 0 |
| `PHASE7-INTEGRATION-REPORT.md` | 1 | 0 | 0 | 0 |
| `Website/Doc` | 0 | 0 | 16 | 0 |
| `Website/Notation` | 43 | 8 | 302 | 0 |
| `Website/Sound` | 0 | 1 | 29 | 0 |
| `Website/Video` | 0 | 0 | 28 | 3 |
| `Website/Web` | 0 | 6 | 46 | 0 |
| `Website/Worker` | 0 | 0 | 1 | 0 |
| `Website/Writer` | 0 | 0 | 13 | 0 |
| `patches` | 2 | 0 | 0 | 0 |

Total changed paths vs current `main`: **500**.

## 2. Branch-specific commits and files

These are the only files the branch commits actually changed relative to their own merge-base. Everything else in section 1 is inherited pre-restart tree.

### `feat/notation-part-w-phase1`

```text
f0040557 feat(notation): complete Part W Phase 1 glyph coverage
```

| Status | Path | Size | Last commit on branch | Class | Purpose / main equivalent |
| --- | --- | ---: | --- | --- | --- |
| M | `Website/Notation/Notation Engine/dist/notation-engine.js` | 2234677 | f0040557 2026-11-30 | DROP | generated Notation bundle; Generated bundle; main has its own build output. |
| M | `Website/Notation/Notation Engine/src/glyphs/original/families.ts` | 26093 | f0040557 2026-11-30 | UNKNOWN | own-geometry glyph definition; No equivalent: main uses `src/smufl/bravura.ts`; no own-geometry layer. |
| M | `Website/Notation/Notation Engine/src/glyphs/original/geometry.ts` | 23466 | f0040557 2026-11-30 | UNKNOWN | own-geometry glyph definition; No equivalent: main uses `src/smufl/bravura.ts`; no own-geometry layer. |
| M | `Website/Notation/Notation Engine/src/glyphs/original/mapping.ts` | 12192 | f0040557 2026-11-30 | UNKNOWN | own-geometry glyph definition; No equivalent: main uses `src/smufl/bravura.ts`; no own-geometry layer. |
| M | `Website/Notation/Notation Engine/test/unit/glyph-source.test.js` | 10589 | f0040557 2026-11-30 | UNKNOWN | legacy Notation test or fixture; No equivalent test; main tests Bravura metrics through its render tests. |
| M | `Website/Notation/Notation Engine/test/unit/glyph-system.test.js` | 24127 | f0040557 2026-11-30 | UNKNOWN | legacy Notation test or fixture; No equivalent test; main tests Bravura metrics through its render tests. |
| M | `Website/Notation/Notation Plan/Documentation/Glyph-Coverage.md` | 2572 | f0040557 2026-11-30 | UNKNOWN | glyph coverage/inventory/specimen reference; No equivalent; main documents glyphs in `PLAN.md` and `API.md`. |
| M | `Website/Notation/Notation Plan/Documentation/Glyph-Inventory.md` | 29965 | f0040557 2026-11-30 | UNKNOWN | glyph coverage/inventory/specimen reference; No equivalent; main documents glyphs in `PLAN.md` and `API.md`. |
| M | `Website/Notation/Notation Plan/Documentation/Glyph-Specimen.svg` | 127968 | f0040557 2026-11-30 | DROP | glyph coverage/inventory/specimen reference; No equivalent; main documents glyphs in `PLAN.md` and `API.md`. |
| M | `Website/Video/Video Engine/source/website/assets/video-engine.js` | 130212 | f0040557 2026-11-30 | DROP | Video engine source/test/asset; Generated bundle; main has its own build output. |
| M | `Website/Website/assets/notation-engine.js` | 2234677 | f0040557 2026-11-30 | DROP | legacy static web app page/asset; Generated bundle; main has its own build output. |
| M | `Website/Website/assets/video-engine.js` | 130212 | f0040557 2026-11-30 | DROP | legacy static web app page/asset; Generated bundle; main has its own build output. |
| M | `Website/Website/notation-editor.html` | 27463 | f0040557 2026-11-30 | DROP | legacy static web app page/asset; Main has its own HTML with different cache keys. |
| M | `Website/Website/studio.html` | 24024 | f0040557 2026-11-30 | DROP | legacy static web app page/asset; Main has its own HTML with different cache keys. |

### `phase7-partial`

```text
068f0850 Integrate verified Phase 7 capability subsets
e2b7fb83 Add Phase 7 partial patch artifacts
```

| Status | Path | Size | Last commit on branch | Class | Purpose / main equivalent |
| --- | --- | ---: | --- | --- | --- |
| A | `PHASE7-INTEGRATION-REPORT.md` | 7265 | 068f0850 2026-12-03 | UNKNOWN | Phase 7 integration evidence report; No direct equivalent found. |
| M | `Website/Notation/Notation Engine/src/document/model.ts` | 30936 | 068f0850 2026-12-03 | PORT | legacy Notation engine source; Main has a restarted equivalent API; the capability is not identical. |
| M | `Website/Notation/Notation Engine/src/export/musicxml.ts` | 20435 | 068f0850 2026-12-03 | PORT | legacy Notation engine source; Main has a restarted equivalent API; the capability is not identical. |
| M | `Website/Notation/Notation Engine/src/geometry/engraver.ts` | 32921 | 068f0850 2026-12-03 | PORT | legacy Notation engine source; Main has a restarted equivalent API; the capability is not identical. |
| M | `Website/Notation/Notation Engine/src/geometry/primitives.ts` | 7951 | 068f0850 2026-12-03 | PORT | legacy Notation engine source; Main has a restarted equivalent API; the capability is not identical. |
| M | `Website/Notation/Notation Engine/src/import/musicxml.ts` | 64818 | 068f0850 2026-12-03 | PORT | legacy Notation engine source; Main has a restarted equivalent API; the capability is not identical. |
| M | `Website/Notation/Notation Engine/src/index.ts` | 5172 | 068f0850 2026-12-03 | PORT | legacy Notation engine source; Main has a restarted equivalent API; the capability is not identical. |
| M | `Website/Notation/Notation Engine/src/music/transposition.ts` | 9737 | 068f0850 2026-12-03 | PORT | legacy Notation engine source; Main has a restarted equivalent API; the capability is not identical. |
| M | `Website/Notation/Notation Engine/src/render/glyphs.ts` | 6446 | 068f0850 2026-12-03 | PORT | legacy Notation engine source; Main has a restarted equivalent API; the capability is not identical. |
| M | `Website/Notation/Notation Engine/src/render/svg.ts` | 26633 | 068f0850 2026-12-03 | PORT | legacy Notation engine source; Main has a restarted equivalent API; the capability is not identical. |
| A | `Website/Notation/Notation Engine/test/fixtures/phase-7-instrument-range.json` | 1499 | 068f0850 2026-12-03 | PORT | legacy Notation test or fixture; Main has a restarted equivalent API; the capability is not identical. |
| A | `Website/Notation/Notation Engine/test/fixtures/phase-7-multiple-voices.musicxml` | 1965 | 068f0850 2026-12-03 | PORT | legacy Notation test or fixture; Main has a restarted equivalent API; the capability is not identical. |
| A | `Website/Notation/Notation Engine/test/fixtures/phase-7-percussion.musicxml` | 1874 | 068f0850 2026-12-03 | PORT | legacy Notation test or fixture; Main has a restarted equivalent API; the capability is not identical. |
| A | `Website/Notation/Notation Engine/test/fixtures/phase-7-piano-crossstaff.musicxml` | 1629 | 068f0850 2026-12-03 | PORT | legacy Notation test or fixture; Main has a restarted equivalent API; the capability is not identical. |
| M | `Website/Notation/Notation Engine/test/musicxml.test.mjs` | 51553 | 068f0850 2026-12-03 | PORT | legacy Notation test or fixture; Main has a restarted equivalent API; the capability is not identical. |
| A | `Website/Notation/Notation Engine/test/percussion.test.mjs` | 8590 | 068f0850 2026-12-03 | PORT | legacy Notation test or fixture; Main has a restarted equivalent API; the capability is not identical. |
| A | `Website/Notation/Notation Engine/test/phase-7-piano-crossstaff.test.mjs` | 4115 | 068f0850 2026-12-03 | PORT | legacy Notation test or fixture; Main has a restarted equivalent API; the capability is not identical. |
| M | `Website/Notation/Notation Engine/test/svg.test.mjs` | 10020 | 068f0850 2026-12-03 | PORT | legacy Notation test or fixture; Main has a restarted equivalent API; the capability is not identical. |
| M | `Website/Notation/Notation Engine/test/transposition.test.mjs` | 10845 | 068f0850 2026-12-03 | PORT | legacy Notation test or fixture; Main has a restarted equivalent API; the capability is not identical. |
| A | `patches/phase7-partial-report.md` | 7265 | e2b7fb83 2026-12-03 | DROP | patch artifact; No direct equivalent found. |
| A | `patches/phase7-partial.patch` | 107909 | e2b7fb83 2026-12-03 | DROP | patch artifact; No direct equivalent found. |

## 3. Files that exist on both but differ

The "newer" column compares the last commit date that touched the path on each side.

### `feat/notation-part-w-phase1`

| Path | Branch last commit | Main last commit | Newer side | Class | Note |
| --- | --- | --- | --- | --- | --- |
| `AGENTS.md` | 2026-11-30 | 2026-12-12 | main | DROP | repository agent memory (contains historical token references) |
| `Website/Doc/README.md` | 2026-11-28 | 2026-12-18 | main | DROP | legacy work record or image |
| `Website/Notation/Notation Doc/DOC.md` | 2026-11-29 | 2026-12-25 | main | DROP | legacy Notation work record |
| `Website/Notation/Notation Engine/.gitignore` | 2026-11-18 | 2026-12-07 | main | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/package-lock.json` | 2026-11-13 | 2026-12-22 | main | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/package.json` | 2026-11-30 | 2026-12-22 | main | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/src/index.ts` | 2026-11-30 | 2026-12-14 | main | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/layout/index.ts` | 2026-11-28 | 2026-12-20 | main | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/mapping/index.ts` | 2026-11-18 | 2026-12-13 | main | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/playback/dynamics.ts` | 2026-11-21 | 2026-12-08 | main | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/playback/index.ts` | 2026-11-21 | 2026-12-07 | main | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/cursor.ts` | 2026-11-29 | 2026-12-09 | main | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/index.ts` | 2026-11-29 | 2026-12-14 | main | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/tsconfig.json` | 2026-11-13 | 2026-12-07 | main | DROP | legacy Notation tree |

### `phase7-partial`

| Path | Branch last commit | Main last commit | Newer side | Class | Note |
| --- | --- | --- | --- | --- | --- |
| `AGENTS.md` | 2026-12-01 | 2026-12-12 | main | DROP | repository agent memory (contains historical token references) |
| `Website/Notation/Notation Doc/DOC.md` | 2026-12-03 | 2026-12-25 | main | DROP | legacy Notation work record |
| `Website/Notation/Notation Engine/package-lock.json` | 2026-12-01 | 2026-12-22 | main | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/package.json` | 2026-12-02 | 2026-12-22 | main | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/src/index.ts` | 2026-12-03 | 2026-12-14 | main | PORT | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/layout/layout.ts` | 2026-12-02 | 2026-12-25 | main | UNKNOWN | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/svg.ts` | 2026-12-03 | 2026-12-20 | main | PORT | legacy Notation engine source |
| `Website/Notation/Notation Engine/test/layout.test.mjs` | 2026-12-02 | 2026-12-20 | main | UNKNOWN | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/tsconfig.json` | 2026-12-01 | 2026-12-07 | main | DROP | legacy Notation tree |
| `Website/Sound/Sound Plan/PLAN.md` | 2026-12-03 | 2026-12-08 | main | DROP | Sound engine source/plan |
| `Website/Web/Web Doc/DOC.md` | 2026-12-03 | 2026-12-18 | main | DROP | legacy web host asset |
| `Website/Web/Web Plan/plan.md` | 2026-12-03 | 2026-12-10 | main | DROP | legacy web host asset |
| `Website/Web/Web/create-video.html` | 2026-12-03 | 2026-12-18 | main | DROP | legacy web host asset |
| `Website/Web/Web/drum-studio.js` | 2026-12-03 | 2026-12-18 | main | DROP | legacy web host asset |
| `Website/Web/Web/index.html` | 2026-12-03 | 2026-12-09 | main | DROP | legacy web host asset |
| `Website/Web/Web/styles.css` | 2026-12-03 | 2026-12-14 | main | DROP | legacy web host asset |

## 4. Classification counts

Every changed path in section 1 is counted once. `KEEP-AS-IS` is zero because nothing was approved for copying in Step 1.

| Branch | KEEP-AS-IS | PORT | DROP | UNKNOWN | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| `feat/notation-part-w-phase1` | 0 | 0 | 1039 | 276 | 1315 |
| `phase7-partial` | 0 | 18 | 479 | 3 | 500 |

Branch-specific items only (the commits in section 2):

| Branch | KEEP-AS-IS | PORT | DROP | UNKNOWN | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| `feat/notation-part-w-phase1` | 0 | 0 | 7 | 7 | 14 |
| `phase7-partial` | 0 | 18 | 2 | 1 | 21 |

## 5. Generated, binary and patch artifacts (do not keep)

| Branch | Path | Why dropped |
| --- | --- | --- |
| `feat/notation-part-w-phase1` | `Website/Doc/Images/drum-video-reference.png` | legacy work record or image |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/dist/fonts/Bravura.woff2` | generated Notation bundle |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/dist/notation-engine.js` | generated Notation bundle |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/dist/sound-engine.js` | generated Notation bundle |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/coverage-sheets/coverage-choir-organ-drums.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/coverage-sheets/coverage-orchestra.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/accidentals.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/arpeggio-pedal.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/articulations.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/beams.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/chord-symbols.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/clefs.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/dynamics.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/fermatas-breaths.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/flags.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/guitar-techniques.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/hairpins.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/key-signatures.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/lyrics.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/noteheads.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/ornaments.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/ottava-lines.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/percussion.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/repeats-navigation.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/rests.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/stems-and-dots.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/tab-techniques.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/ties-and-slurs.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/time-signatures.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/tuplets.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/test/fixtures/percussion-gm-35-81-and-groove.svg` | legacy Notation test or fixture |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Engine/third_party/bravura/Bravura.otf` | legacy Notation tree |
| `feat/notation-part-w-phase1` | `Website/Notation/Notation Plan/Documentation/Glyph-Specimen.svg` | glyph coverage/inventory/specimen reference |
| `feat/notation-part-w-phase1` | `Website/Sound/Sound Engine/dist/backend.d.ts` | Sound engine source/plan |
| `feat/notation-part-w-phase1` | `Website/Sound/Sound Engine/dist/backend.js` | Sound engine source/plan |
| `feat/notation-part-w-phase1` | `Website/Sound/Sound Engine/dist/index.d.ts` | Sound engine source/plan |
| `feat/notation-part-w-phase1` | `Website/Sound/Sound Engine/dist/index.js` | Sound engine source/plan |
| `feat/notation-part-w-phase1` | `Website/Video/Video Engine/source/website/assets/video-engine.js` | Video engine source/test/asset |
| `feat/notation-part-w-phase1` | `Website/Web/Web/Bravura.otf` | legacy web host asset |
| `feat/notation-part-w-phase1` | `Website/Website/assets/bass/jazz-drawn.svg` | legacy static web app page/asset |
| `feat/notation-part-w-phase1` | `Website/Website/assets/bass/precision-drawn.svg` | legacy static web app page/asset |
| `feat/notation-part-w-phase1` | `Website/Website/assets/fonts/Bravura.woff2` | legacy static web app page/asset |
| `feat/notation-part-w-phase1` | `Website/Website/assets/guitar/acoustic-drawn.svg` | legacy static web app page/asset |
| `feat/notation-part-w-phase1` | `Website/Website/assets/guitar/classical-drawn.svg` | legacy static web app page/asset |
| `feat/notation-part-w-phase1` | `Website/Website/assets/guitar/electric-drawn.svg` | legacy static web app page/asset |
| `feat/notation-part-w-phase1` | `Website/Website/assets/guitar/strat-drawn.svg` | legacy static web app page/asset |
| `feat/notation-part-w-phase1` | `Website/Website/assets/logo/m-sharing-drum-logo.svg` | legacy static web app page/asset |
| `feat/notation-part-w-phase1` | `Website/Website/assets/logo/m-sharing-mark.svg` | legacy static web app page/asset |
| `feat/notation-part-w-phase1` | `Website/Website/assets/notation-engine.js` | legacy static web app page/asset |
| `feat/notation-part-w-phase1` | `Website/Website/assets/video-engine.js` | legacy static web app page/asset |
| `feat/notation-part-w-phase1` | `Website/Website/assets/violin/violin.svg` | legacy static web app page/asset |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/coverage-sheets/coverage-choir-organ-drums.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/coverage-sheets/coverage-orchestra.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/accidentals.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/arpeggio-pedal.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/articulations.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/beams.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/chord-symbols.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/clefs.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/dynamics.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/fermatas-breaths.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/flags.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/guitar-techniques.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/hairpins.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/key-signatures.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/lyrics.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/noteheads.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/ornaments.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/ottava-lines.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/percussion.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/repeats-navigation.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/rests.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/stems-and-dots.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/tab-techniques.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/ties-and-slurs.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/time-signatures.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/glyph-sheets/tuplets.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/test/fixtures/percussion-gm-35-81-and-groove.svg` | legacy Notation test or fixture |
| `phase7-partial` | `Website/Notation/Notation Engine/third_party/bravura/Bravura.otf` | legacy Notation tree |
| `phase7-partial` | `Website/Sound/Sound Engine/dist/backend.d.ts` | Sound engine source/plan |
| `phase7-partial` | `Website/Sound/Sound Engine/dist/backend.js` | Sound engine source/plan |
| `phase7-partial` | `Website/Sound/Sound Engine/dist/index.d.ts` | Sound engine source/plan |
| `phase7-partial` | `Website/Sound/Sound Engine/dist/index.js` | Sound engine source/plan |
| `phase7-partial` | `Website/Web/Web/Bravura.otf` | legacy web host asset |
| `phase7-partial` | `patches/phase7-partial.patch` | patch artifact |

## 6. Credential check

No full token, private key or password value was found in either branch tree. Both branches contain `AGENTS.md` with historical credential-helper instructions and a **truncated** token prefix (`github_pat_11BWCKOXY...`). It is not usable, but it is credential-adjacent. `AGENTS.md` is classified `DROP` and must not be copied into any salvage branch. The owner-pasted token from the chat is not present in either tree.

## 7. What was not touched

- `main` was not modified, merged into, or force-pushed.
- Neither old branch was deleted, rebased or force-pushed.
- No PR was opened.
- No file was copied into a salvage branch yet.
- Other engines (`Drum`, `Piano`, `Guitar`, `Metronome`, `Video`, `Web`, `Writer`, `Sound`) were inventoried only; no file in them was edited.

## Appendix A - every branch-only path (`feat/notation-part-w-phase1`)

| Path | Size | Last commit | Class | Purpose |
| --- | ---: | --- | --- | --- |
| `.github/workflows/notation-engine.yml` | 2267 | 2026-11-18 | DROP | repository file |
| `Website/Doc/Archive/Notation-Lab-UI-UX-Plan-2026-11-15.md` | 4867 | 2026-11-23 | DROP | legacy work record or image |
| `Website/Doc/Cloudflare-Deployment.md` | 6314 | 2026-11-13 | DROP | legacy work record or image |
| `Website/Doc/Count-Display-And-Count-Voice-2026-11-18.md` | 8357 | 2026-11-26 | DROP | legacy work record or image |
| `Website/Doc/Create-Video-Page.md` | 15888 | 2026-11-14 | DROP | legacy work record or image |
| `Website/Doc/Development-Workflow.md` | 5993 | 2026-11-13 | DROP | legacy work record or image |
| `Website/Doc/Guitar-Notation-Band-2026-11-18.md` | 7205 | 2026-11-26 | DROP | legacy work record or image |
| `Website/Doc/Header-Bar-Implementation.md` | 4079 | 2026-11-18 | DROP | legacy work record or image |
| `Website/Doc/Images/drum-video-reference.png` | 318734 | 2026-11-24 | DROP | legacy work record or image |
| `Website/Doc/MusicXml-Preview-Notation-2026-11-18.md` | 5945 | 2026-11-27 | DROP | legacy work record or image |
| `Website/Doc/Notation-Engine-Plan-Work-Log-2026-11-14.md` | 28516 | 2026-11-13 | DROP | legacy work record or image |
| `Website/Doc/Notation-Lab-Composer-Work-Log-2026-11-15.md` | 626 | 2026-11-23 | DROP | legacy work record or image |
| `Website/Doc/Notation-Lab-Editor-Architecture-2026-11-15.md` | 10472 | 2026-11-15 | DROP | legacy work record or image |
| `Website/Doc/Notation-Lab-Editor-Sidebar-Dock-2026-11-18.md` | 20802 | 2026-11-22 | DROP | legacy work record or image |
| `Website/Doc/Notation-Lab-Editor-Toolbar-2026-11-18.md` | 8463 | 2026-11-22 | DROP | legacy work record or image |
| `Website/Doc/Notation-Lab-Page.md` | 1963 | 2026-11-23 | DROP | legacy work record or image |
| `Website/Doc/Notation-Rendering-Audit-2026-11-18.md` | 19762 | 2026-11-28 | DROP | legacy work record or image |
| `Website/Doc/Shared-Header-2026-11-18.md` | 5888 | 2026-11-18 | DROP | legacy work record or image |
| `Website/Doc/SoundFont-R2-Upload-2026-11-13.md` | 7619 | 2026-11-22 | DROP | legacy work record or image |
| `Website/Doc/UI-UX-Implementation.md` | 6595 | 2026-11-18 | DROP | legacy work record or image |
| `Website/Doc/Video-Delivery-Size-2026-11-18.md` | 6465 | 2026-11-24 | DROP | legacy work record or image |
| `Website/Doc/Video-Export-Speed-Audit-2026-11-18.md` | 10032 | 2026-11-27 | DROP | legacy work record or image |
| `Website/Doc/Video-Overlay-Removal-2026-11-18.md` | 4239 | 2026-11-26 | DROP | legacy work record or image |
| `Website/Doc/Video-Single-Look-Notation-Band-2026-11-18.md` | 8560 | 2026-11-25 | DROP | legacy work record or image |
| `Website/Doc/WebM-Colour-Range-2026-11-18.md` | 9747 | 2026-11-28 | DROP | legacy work record or image |
| `Website/Doc/Writer-Engine-W2-Key-Map-2026-11-18.md` | 6904 | 2026-11-27 | DROP | legacy work record or image |
| `Website/Doc/Writer-Engine-W3-Tuplet-2026-11-18.md` | 8923 | 2026-11-27 | DROP | legacy work record or image |
| `Website/Doc/Writer-Engine-W4-Move-Respell-Interval-2026-11-18.md` | 12973 | 2026-11-27 | DROP | legacy work record or image |
| `Website/Doc/Writer-Engine-W5-Module-2026-11-18.md` | 6824 | 2026-11-27 | DROP | legacy work record or image |
| `Website/Doc/Writer-Engine-W6-Hear-While-Writing-2026-11-18.md` | 7158 | 2026-11-27 | DROP | legacy work record or image |
| `Website/Drum/Drum Human Stick Engine Doc/.gitkeep` | 1 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine Plan/.gitkeep` | 1 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/.gitkeep` | 1 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/README.md` | 4692 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/.prettierrc.json` | 133 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/PORT.md` | 8253 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/dist/sticking-engine.js` | 82487 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/eslint.config.js` | 1031 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/package-lock.json` | 61732 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/package.json` | 1068 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/scripts/generate_golden.py` | 9358 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/scripts/sync-sticking-engine.mjs` | 1314 | 2026-11-23 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/core/geometry.ts` | 4784 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/core/ids.ts` | 1048 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/core/mt19937.ts` | 5680 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/core/sha256.ts` | 5244 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/datamodel.ts` | 20993 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/engine.ts` | 10184 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/index.ts` | 1064 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/notation.ts` | 1806 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/repeat-adapter.ts` | 3246 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule01-input.ts` | 2659 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule02-mapping.ts` | 3997 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule03-04-timing-density.ts` | 5446 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule05-pattern.ts` | 9879 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule06-reachability.ts` | 4893 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule07-hand-candidates.ts` | 6953 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule08-11-29-39-solver.ts` | 26118 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule09-technique.ts` | 2092 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule10-recovery.ts` | 1586 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule12-humanization.ts` | 3831 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule13-19-24-motion.ts` | 6980 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule20-31-33-memory.ts` | 2777 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule21-23-32-35-profile.ts` | 6703 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule25-validation.ts` | 4312 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule26-runtime.ts` | 1995 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule30-state-machine.ts` | 1509 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/src/rule34-grammar.ts` | 2899 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/helpers/load-engine.js` | 1070 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/parity/engine-parity.test.js` | 6062 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/parity/golden/crossing-run-funk-11-HIGH.json` | 6196 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/parity/golden/deterministic-core.json` | 5257 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/parity/golden/edges-generic-0-HIGH.json` | 2856 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/parity/golden/empty-generic-1-HIGH.json` | 217 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/parity/golden/index.json` | 197 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/parity/golden/kit-distances.json` | 59403 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/parity/golden/rock-beat-jazz-7-FAST.json` | 7580 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/parity/golden/rock-beat-rock-42-HIGH.json` | 7595 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/parity/golden/simultaneous-latin-5-FAST.json` | 3264 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/parity/golden/sixteenth-run-metal-3-HIGH.json` | 12154 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/unit/deterministic-core.test.js` | 3566 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/unit/geometry.test.js` | 3112 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/unit/repeat-adapter.test.js` | 3464 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine-ts/test/unit/rule09-technique.test.js` | 897 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/AUDIT-PLAN.md` | 9625 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/README.md` | 7260 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/RULE_MAP.md` | 7641 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/demo.py` | 2977 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/00_RULE_TITLES_INDEX.md` | 3085 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_01.md` | 1328 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_02.md` | 1234 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_03.md` | 1238 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_04.md` | 1208 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_05.md` | 1281 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_06.md` | 1257 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_07.md` | 1242 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_08.md` | 1251 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_09.md` | 1252 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_10.md` | 1215 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_11.md` | 1255 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_12.md` | 1318 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_13.md` | 1225 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_14.md` | 1243 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_15.md` | 1254 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_16.md` | 1255 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_17.md` | 1268 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_18.md` | 1284 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_19.md` | 1203 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_20.md` | 1174 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_21.md` | 1198 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_22.md` | 1197 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_23.md` | 1249 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_24.md` | 1274 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_25.md` | 1275 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_26.md` | 1267 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_27.md` | 1261 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_28.md` | 1329 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_29.md` | 1439 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_30.md` | 1420 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_31.md` | 1390 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_32.md` | 1539 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_33.md` | 1515 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_34.md` | 1510 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_35.md` | 1438 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_36.md` | 1495 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_37.md` | 1448 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_38.md` | 1415 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_39.md` | 1460 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/original_rules/Rule_40.md` | 1609 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/__init__.py` | 841 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/datamodel.py` | 17838 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/engine.py` | 11333 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/notation.py` | 2470 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule01_input.py` | 4627 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule02_mapping.py` | 4733 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule03_04_timing_density.py` | 4988 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule05_pattern.py` | 9503 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule06_reachability.py` | 5833 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule07_hand_candidates.py` | 8201 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule08_11_29_39_solver.py` | 25934 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule09_technique.py` | 2516 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule10_recovery.py` | 1929 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule12_humanization.py` | 3566 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule13_19_24_motion.py` | 8140 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule20_31_33_memory.py` | 3829 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule21_23_32_35_profile.py` | 7497 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule25_validation.py` | 4957 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule26_runtime.py` | 2623 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule30_state_machine.py` | 2107 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/sticking_engine/rule34_grammar.py` | 3515 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/test_beat.mid` | 185 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Drum/Drum Human Stick Engine/sticking-engine/tests/test_rule09_technique.py` | 1287 | 2026-11-13 | UNKNOWN | Drum Human Stick engine source/asset |
| `Website/Guitar/Guitar Engine Doc/.gitkeep` | 1 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine Plan/.gitkeep` | 1 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/.gitignore` | 484 | 2026-11-23 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/.prettierrc.json` | 133 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/README.md` | 9678 | 2026-11-23 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/dist/guitar-engine.js` | 53758 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/eslint.config.js` | 1031 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/package-lock.json` | 62716 | 2026-11-23 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/package.json` | 1206 | 2026-11-23 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/src/colors.ts` | 2970 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/src/fretboard.ts` | 22890 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/src/hand.ts` | 10714 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/src/index.ts` | 1800 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/src/paint.ts` | 3352 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/src/photo.ts` | 24280 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/src/stage.ts` | 30947 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/src/svg.ts` | 6913 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/src/types.ts` | 12628 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/test/fretboard.test.js` | 6240 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/test/photo.test.js` | 19228 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/test/stage.test.js` | 18676 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/tools/sync-guitar-engine.mjs` | 1288 | 2026-11-23 | UNKNOWN | Guitar engine source/asset |
| `Website/Guitar/Guitar Engine/tsconfig.json` | 741 | 2026-11-13 | UNKNOWN | Guitar engine source/asset |
| `Website/Metronome/Metronome Engine Doc/DOC.md` | 24704 | 2026-11-24 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine Plan/PLAN.md` | 23332 | 2026-11-24 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/.gitignore` | 485 | 2026-11-23 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/.prettierrc.json` | 133 | 2026-11-13 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/README.md` | 6062 | 2026-11-13 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/dist/metronome-engine.js` | 62514 | 2026-11-23 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/eslint.config.js` | 1031 | 2026-11-13 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/package-lock.json` | 62720 | 2026-11-23 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/package.json` | 1165 | 2026-11-13 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/designs/01-pendulum.ts` | 12960 | 2026-11-14 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/designs/02-beat-dots.ts` | 7636 | 2026-11-14 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/designs/03-pulse-ring.ts` | 3768 | 2026-11-14 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/designs/04-bar-meter.ts` | 4038 | 2026-11-14 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/designs/05-sweep-dial.ts` | 4187 | 2026-11-14 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/designs/06-big-number.ts` | 3889 | 2026-11-14 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/designs/07-segment-ring.ts` | 3503 | 2026-11-14 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/designs/08-travel-line.ts` | 6585 | 2026-11-14 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/designs/09-flash-frame.ts` | 3751 | 2026-11-14 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/designs/10-bounce-ball.ts` | 5711 | 2026-11-14 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/designs/11-stack-blocks.ts` | 5217 | 2026-11-14 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/designs/index.ts` | 1234 | 2026-11-13 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/index.ts` | 5284 | 2026-11-23 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/layout.ts` | 13644 | 2026-11-23 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/logos.ts` | 2117 | 2026-11-13 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/svg.ts` | 4318 | 2026-11-13 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/theme.ts` | 3876 | 2026-11-13 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/src/types.ts` | 4239 | 2026-11-13 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/test/designs.test.js` | 18006 | 2026-11-23 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/tools/sync-metronome-engine.mjs` | 1312 | 2026-11-13 | UNKNOWN | Metronome engine source/asset |
| `Website/Metronome/Metronome Engine/tsconfig.json` | 741 | 2026-11-13 | UNKNOWN | Metronome engine source/asset |
| `Website/Notation/Notation Engine/.prettierrc.json` | 133 | 2026-11-13 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/README.md` | 7622 | 2026-11-18 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/THIRD-PARTY-NOTICES.md` | 3690 | 2026-11-18 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/dist/fonts/Bravura.woff2` | 323416 | 2026-11-13 | DROP | generated Notation bundle |
| `Website/Notation/Notation Engine/dist/notation-engine.js` | 2234677 | 2026-11-30 | DROP | generated Notation bundle |
| `Website/Notation/Notation Engine/dist/sound-engine.js` | 571318 | 2026-11-21 | DROP | generated Notation bundle |
| `Website/Notation/Notation Engine/eslint.config.js` | 1031 | 2026-11-13 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/scripts/bench.mjs` | 4844 | 2026-11-30 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/scripts/generate-api-docs.mjs` | 10472 | 2026-11-30 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/scripts/generate-bravura-font-metrics.py` | 2603 | 2026-11-13 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/scripts/generate-diagnostic-codes.mjs` | 6097 | 2026-11-30 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/scripts/generate-fixture-matrix.mjs` | 9594 | 2026-11-30 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/scripts/generate-glyph-coverage.mjs` | 4788 | 2026-11-30 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/scripts/generate-glyph-inventory.mjs` | 4510 | 2026-11-30 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/scripts/generate-glyph-specimen.mjs` | 4084 | 2026-11-30 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/scripts/sync-website-bundle.mjs` | 7470 | 2026-11-30 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/src/api.ts` | 13098 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/config/README.md` | 826 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/config/config.ts` | 41725 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/config/index.ts` | 57 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/config/style.ts` | 17470 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/README.md` | 879 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/chord.ts` | 3038 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/direction.ts` | 1287 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/duration-math.ts` | 5787 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/duration.ts` | 1402 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/event-position.ts` | 350 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/index.ts` | 358 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/measure-event.ts` | 233 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/measure.ts` | 574 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/note.ts` | 17673 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/part.ts` | 899 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/pitch.ts` | 3926 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/rest.ts` | 2950 | 2026-11-27 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/score.ts` | 2377 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/core/voice.ts` | 599 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/debug/index.ts` | 92 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/debug/log-level.ts` | 1630 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/debug/measure.ts` | 16991 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/debug/skyline.ts` | 4354 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/diagnostics.ts` | 841 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/drums/diagnostic.ts` | 867 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/drums/drum-map.ts` | 6864 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/drums/hi-hat-pulse.ts` | 6497 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/drums/index.ts` | 131 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/drums/stand-ins.ts` | 4855 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/errors.ts` | 672 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/export/README.md` | 351 | 2026-11-22 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/export/index.ts` | 166 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/export/mxl.ts` | 2077 | 2026-11-22 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/export/pdf.ts` | 7135 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/export/png.ts` | 5481 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/export/raster.ts` | 7916 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/export/round-trip.ts` | 4560 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/export/svg.ts` | 5885 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/README.md` | 1548 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/accidental-state.ts` | 3543 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/accidental.ts` | 8435 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/arc.ts` | 1665 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/arpeggio.ts` | 5523 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/articulation.ts` | 6173 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/augmentation-dot.ts` | 4721 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/barline.ts` | 12491 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/beam-shape.ts` | 10267 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/beam.ts` | 11721 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/chord-symbol.ts` | 9201 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/clef.ts` | 8518 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/dynamic.ts` | 2763 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/expression-mark.ts` | 2504 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/fermata.ts` | 500 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/flag.ts` | 2004 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/glyph-metrics.ts` | 1766 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/grace-note.ts` | 1268 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/hairpin.ts` | 1240 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/index.ts` | 1360 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/key-signature.ts` | 9805 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/ledger-line.ts` | 1536 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/lyric.ts` | 7480 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/metronome.ts` | 2903 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/notehead.ts` | 20014 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/octave-shift.ts` | 4763 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/ornament.ts` | 4113 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/pedal.ts` | 2497 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/rest.ts` | 3396 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/slide.ts` | 756 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/slur.ts` | 4087 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/span.ts` | 5083 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/staff-extent.ts` | 2280 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/staff.ts` | 2298 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/stem.ts` | 5991 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/system.ts` | 4358 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/tab.ts` | 2705 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/text-metrics.ts` | 3537 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/tie.ts` | 2293 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/time-signature.ts` | 4583 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/tremolo.ts` | 2229 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/tuplet.ts` | 2781 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/voice.ts` | 3431 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/volta.ts` | 2558 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/wavy-line.ts` | 3300 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/glyphs/README.md` | 419 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/glyphs/data/SOURCES.md` | 2074 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/glyphs/data/bravura_font_metrics.json` | 70946 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/glyphs/glyph-table.ts` | 10494 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/glyphs/index.ts` | 34 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/glyphs/original/design.ts` | 7742 | 2026-11-30 | DROP | own-geometry glyph definition |
| `Website/Notation/Notation Engine/src/glyphs/original/families.ts` | 26093 | 2026-11-30 | UNKNOWN | own-geometry glyph definition |
| `Website/Notation/Notation Engine/src/glyphs/original/geometry.ts` | 23466 | 2026-11-30 | UNKNOWN | own-geometry glyph definition |
| `Website/Notation/Notation Engine/src/glyphs/original/index.ts` | 9611 | 2026-11-30 | DROP | own-geometry glyph definition |
| `Website/Notation/Notation Engine/src/glyphs/original/mapping.ts` | 12192 | 2026-11-30 | UNKNOWN | own-geometry glyph definition |
| `Website/Notation/Notation Engine/src/glyphs/original/numerals.ts` | 3951 | 2026-11-30 | DROP | own-geometry glyph definition |
| `Website/Notation/Notation Engine/src/glyphs/original/symbols.ts` | 18081 | 2026-11-30 | DROP | own-geometry glyph definition |
| `Website/Notation/Notation Engine/src/glyphs/original/types.ts` | 1625 | 2026-11-30 | DROP | own-geometry glyph definition |
| `Website/Notation/Notation Engine/src/layout/README.md` | 673 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/layout/header.ts` | 7645 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/layout/naive.ts` | 1013 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/layout/page.ts` | 18969 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/layout/resize.ts` | 7615 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/layout/scroll.ts` | 2110 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/layout/skyline-placement.ts` | 3847 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/layout/skyline.ts` | 5010 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/layout/spacing-diagnostic.ts` | 855 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/layout/spacing.ts` | 14005 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/layout/system.ts` | 3469 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/mapping/diagnostic.ts` | 758 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/mapping/generic.ts` | 4121 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/mapping/percussion.ts` | 6986 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/mapping/profile.ts` | 7221 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/mapping/registry.ts` | 5416 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/mapping/types.ts` | 5954 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/notation-defaults/README.md` | 5103 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/notation-defaults/adapters.ts` | 1513 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/notation-defaults/clefs.ts` | 12286 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/notation-defaults/drum-kit.ts` | 12305 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/notation-defaults/engraving-style.ts` | 27543 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/notation-defaults/index.ts` | 2386 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/notation-defaults/noteheads.ts` | 8257 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/notation-defaults/sources.ts` | 4626 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/notation-defaults/spacing-law.ts` | 7744 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/notation-defaults/staff-position.ts` | 5576 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/notation-defaults/strings.ts` | 13584 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/omr/contract.ts` | 16481 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/omr/index.ts` | 31 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/README.md` | 380 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/index.ts` | 70 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/midi/byte-reader.ts` | 2876 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/midi/diagnostic.ts` | 1024 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/midi/index.ts` | 166 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/midi/midi-file.ts` | 2400 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/midi/parse.ts` | 13065 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/midi/vlq.ts` | 1227 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/attributes.ts` | 8326 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/defaults.ts` | 14020 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/diagnostic.ts` | 875 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/direction.ts` | 9903 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/dom-helpers.ts` | 2946 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/harmony.ts` | 3013 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/index.ts` | 692 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/instrument.ts` | 6234 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/mxl.ts` | 3654 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/notations.ts` | 22225 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/note.ts` | 25536 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/other-notation.ts` | 4812 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/parse.ts` | 68368 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/timewise.ts` | 2740 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/parser/musicxml/write.ts` | 43803 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/playback/compute.ts` | 9574 | 2026-11-21 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/playback/cursor.ts` | 4775 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/playback/event-stream.ts` | 20129 | 2026-11-21 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/playback/position.ts` | 19554 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/playback/repeats.ts` | 19461 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/playback/routing.ts` | 2529 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/plugins/README.md` | 509 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render-from-musicxml.ts` | 377650 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/README.md` | 365 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/accidental.ts` | 388 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/arpeggio.ts` | 1368 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/augmentation-dot.ts` | 2282 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/barline.ts` | 3721 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/beam.ts` | 5129 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/bracket.ts` | 3072 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/chord-symbol.ts` | 1939 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/clef.ts` | 1486 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/debug-overlay.ts` | 4258 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/expression-mark.ts` | 2393 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/flag.ts` | 909 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/glyph.ts` | 5357 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/hairpin.ts` | 977 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/ink.ts` | 2860 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/key-signature.ts` | 1869 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/ledger-line.ts` | 2058 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/lyric.ts` | 4619 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/mark.ts` | 481 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/metronome.ts` | 5690 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/notehead.ts` | 760 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/octave-shift.ts` | 1801 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/pedal.ts` | 760 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/rest.ts` | 370 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/slide.ts` | 2214 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/slur.ts` | 523 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/staff.ts` | 1013 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/stem.ts` | 3493 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/stroke.ts` | 4756 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/svg-primitives.ts` | 7863 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/system.ts` | 2758 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/tab.ts` | 4840 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/tapered-lens.ts` | 2961 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/text.ts` | 2453 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/tie.ts` | 517 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/time-signature.ts` | 3762 | 2026-11-30 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/tremolo.ts` | 1060 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/tuplet.ts` | 1687 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/volta.ts` | 2480 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/wavy-line.ts` | 1244 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/semantics/index.ts` | 4412 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/soundfont/browser.ts` | 15659 | 2026-11-21 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/soundfont/index.ts` | 30 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/theme/README.md` | 560 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/timing/alignment/diagnostic.ts` | 801 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/timing/alignment/flatten.ts` | 4399 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/timing/alignment/index.ts` | 91 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/timing/alignment/match.ts` | 8085 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/timing/diagnostic.ts` | 981 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/timing/index.ts` | 177 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/timing/measure-position.ts` | 6318 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/timing/tempo-map.ts` | 4874 | 2026-11-18 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/timing/tick-seconds.ts` | 2622 | 2026-11-13 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/xml.ts` | 859 | 2026-11-29 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/test/fixtures/README.md` | 845 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/cross-software/attributes-mid-measure.musicxml` | 896 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/cross-software/divisions-changed-mid-piece.musicxml` | 1074 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/cross-software/divisions-per-part.musicxml` | 1283 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/cross-software/explicit-beam-hints.musicxml` | 2069 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/cross-software/exporter-daw-shape.musicxml` | 2596 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/cross-software/exporter-dorico-shape.musicxml` | 2987 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/cross-software/exporter-finale-shape.musicxml` | 2384 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/cross-software/exporter-lilypond-shape.musicxml` | 2002 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/cross-software/exporter-sibelius-shape.musicxml` | 2363 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/cross-software/percussion-no-display-step.musicxml` | 804 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/cross-software/print-breaks.musicxml` | 1066 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/cross-software/tie-and-tied.musicxml` | 1102 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/cross-software/tie-only.musicxml` | 986 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/cross-software/tied-only.musicxml` | 1211 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/44130-drum-eighths.musicxml` | 378433 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/44130-drum-source.musicxml` | 312044 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/accidental-columns.musicxml` | 799 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/articulations-full.musicxml` | 5386 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/articulations-ornaments.musicxml` | 2127 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/beamed-eighths.musicxml` | 1426 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/chord.musicxml` | 1175 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/cross-staff-grand-staff.musicxml` | 2765 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/dotted-eighth-sixteenth.musicxml` | 2711 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/drum-forward-gap.musicxml` | 5096 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/drum-lesson-5.musicxml` | 179336 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/drum-quarter-run-covered-by-other-voice.musicxml` | 2879 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/dynamics-hairpin.musicxml` | 1737 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/empty-part.musicxml` | 210 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/forward.musicxml` | 782 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/glyph-families.musicxml` | 2357 | 2026-11-30 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/gm-drum-correctness.musicxml` | 1461 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/gm-drum-mapping.musicxml` | 1397 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/gm-drum-two-staff-extent.musicxml` | 811 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/guitar-tab-frets.musicxml` | 1458 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/guitar-two-part-tab.musicxml` | 1547 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/invalid-chord.musicxml` | 698 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/malformed-notes.musicxml` | 1015 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/measure-overrun.musicxml` | 1009 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/missing-divisions.musicxml` | 400 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/mixed-duration-beam.musicxml` | 891 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/multi-part.musicxml` | 998 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/musescore-drum-lesson.musicxml` | 26653 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/musescore-drum-notes.musicxml` | 18642 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/musescore-grand-staff.musicxml` | 13487 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/musescore-two-voice-drum-groove.musicxml` | 3802 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/note-marks.musicxml` | 4341 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/ornament-surface.musicxml` | 3354 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/ornaments-full.musicxml` | 3735 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/piano-crossing-hands.musicxml` | 907 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/piano-grand-staff.musicxml` | 1438 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/pickup-measure.musicxml` | 1738 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/repeat-voltas.musicxml` | 2075 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/simple-single-voice-timewise.musicxml` | 1498 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/simple-single-voice.musicxml` | 1471 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/single-voice-drum-chords.musicxml` | 10612 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/slur-tuplet.musicxml` | 3454 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/style-probe.musicxml` | 5832 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/tempo-mark.musicxml` | 991 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/text-layer.musicxml` | 4842 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/tie-across-measure.musicxml` | 817 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/tie-dot-staff.musicxml` | 1138 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/tied-note.musicxml` | 928 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/transposing-bb-clarinet.musicxml` | 1813 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/two-voice-backup.musicxml` | 1228 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/two-voice-drum-groove.musicxml` | 2192 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/two-voice-thirds.musicxml` | 791 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/unknown-duration-type.musicxml` | 475 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/unknown-element.musicxml` | 827 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/v2-elements.musicxml` | 2265 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/musicxml/wide-key-signature.musicxml` | 2231 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/mxl/simple-single-voice.mxl` | 721 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/provenance.json` | 1666 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/helpers/browser.js` | 6072 | 2026-11-30 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/helpers/dom.js` | 260 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/helpers/generate-score.js` | 2685 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/helpers/load-engine.js` | 1317 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/helpers/midi-builder.js` | 3386 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/helpers/score-generator.js` | 3209 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/helpers/snapshot.js` | 1204 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/helpers/style-reads.js` | 5079 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/helpers/svg-geometry.js` | 2301 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/perf/budget.test.js` | 13345 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/perf/stress.test.js` | 6173 | 2026-11-30 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/accidental-column-clearance.test.js` | 2280 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/accidental.test.js` | 6232 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/alignment-e2e.test.js` | 2636 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/alignment.test.js` | 7595 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/any-notation.test.js` | 12236 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/api-doc-provenance.test.js` | 1845 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/arc-shape.test.js` | 2452 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/arc.test.js` | 2026 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/articulation-ornament-wiring.test.js` | 10153 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/articulation-ornament.test.js` | 3071 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/augmentation-dot-size.test.js` | 2148 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/augmentation-dot.test.js` | 6085 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/barline-location.test.js` | 4203 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/barline-styles.test.js` | 10460 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/barline.test.js` | 4364 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/beam-chord-tempo-clearance.test.js` | 17709 | 2026-11-21 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/beam-shape.test.js` | 10145 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/beam.test.js` | 15201 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/brace-band.test.js` | 3498 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/bracket-shape.test.js` | 4253 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/bugfixes-phase47-review.test.js` | 5907 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/chord-stem-direction.test.js` | 2912 | 2026-11-21 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/chord-symbol.test.js` | 1958 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/clef.test.js` | 3850 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/config.test.js` | 4241 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/core.test.js` | 4723 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/corpus-robustness.test.js` | 9453 | 2026-11-30 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/cross-software-corpus.test.js` | 6982 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/cross-staff.test.js` | 12050 | 2026-11-30 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/cue-octave-shift.test.js` | 3303 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/cursor.test.js` | 6988 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/debug.test.js` | 16982 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/diagnostic-codes.test.js` | 4597 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/diagnostics-hardening.test.js` | 7496 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/direction-vocabulary.test.js` | 4035 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/drum-grace-note.test.js` | 2939 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/drum-mapping.test.js` | 6733 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/drum-shared-beam-regression.test.js` | 4009 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/drum-stand-ins.test.js` | 6305 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/duration-math.test.js` | 3605 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/dynamics-hairpin-wiring.test.js` | 15466 | 2026-11-28 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/editor-integration.test.js` | 220838 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/engraving-parity.test.js` | 7833 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/engraving-style-single-source.test.js` | 3219 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/event-start-tick.test.js` | 6795 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/export.test.js` | 19456 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/exporter-shape.test.js` | 6608 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/expression-marks.test.js` | 3678 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/fermata.test.js` | 5769 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/fit-system-height.test.js` | 6248 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/fixture-corpus.test.js` | 3947 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/fixture-provenance.test.js` | 4348 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/flag.test.js` | 1834 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/font-metrics-provider.test.js` | 4398 | 2026-11-30 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/glyph-required.test.js` | 4099 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/glyph-source.test.js` | 10589 | 2026-11-30 | UNKNOWN | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/glyph-system.test.js` | 24127 | 2026-11-30 | UNKNOWN | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/glyphs.test.js` | 4065 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/gm-drum-wiring.test.js` | 9656 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/grace-note-size.test.js` | 4634 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/grace-note.test.js` | 3643 | 2026-11-28 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/grand-staff.test.js` | 8850 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/header-width.test.js` | 9583 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/hi-hat-pulse.test.js` | 5076 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/ink-clearance.test.js` | 20474 | 2026-11-28 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/ink-options.test.js` | 4033 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/instrument-mapping.test.js` | 12241 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/instrument-routing.test.js` | 10549 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/international-accidentals.test.js` | 5293 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/key-signature.test.js` | 9945 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/ledger-line.test.js` | 7808 | 2026-11-21 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/line-ink-options.test.js` | 3100 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/lyric.test.js` | 1732 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/mid-system-change.test.js` | 2550 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/midi-note-number.test.js` | 3205 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/midi-parser.test.js` | 14352 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/min-stroke-width.test.js` | 3492 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/mixed-ink-options.test.js` | 2366 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/multi-part.test.js` | 4790 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/musicxml-fractional-offsets.test.js` | 5101 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/musicxml-parser-v2-tier23.test.js` | 20790 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/musicxml-parser-v2.test.js` | 12863 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/musicxml-parser.test.js` | 18908 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/musicxml-round-trip.test.js` | 7336 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/musicxml-writer.test.js` | 42442 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/mxl-timewise.test.js` | 5743 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/newscore-wizard.test.js` | 31189 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/notation-data.test.js` | 30502 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/notation-defaults.test.js` | 9901 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/notation-marks-full.test.js` | 9640 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/notation-write-fidelity.test.js` | 5400 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/note-marks.test.js` | 11129 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/notehead-single-table.test.js` | 3203 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/notehead.test.js` | 7530 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/omr-contract.test.js` | 10299 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/ornament-accidental.test.js` | 7532 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/ornament-surface.test.js` | 6619 | 2026-11-30 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/ornaments-full.test.js` | 7270 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/other-mark-policy.test.js` | 7945 | 2026-11-30 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/other-notation-policy.test.js` | 5882 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/own-provenance.test.js` | 2752 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/page-layout-wiring.test.js` | 25958 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/page-layout.test.js` | 15414 | 2026-11-20 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/page-vertical-spacing.test.js` | 8444 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/parser-numbers.test.js` | 3458 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/parser-recovery.test.js` | 8847 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/part-group.test.js` | 15917 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/playback.test.js` | 7570 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/playhead.test.js` | 11659 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/public-api-surface.test.js` | 6442 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/render-from-musicxml.test.js` | 15793 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/repeats.test.js` | 16320 | 2026-11-21 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/resize.test.js` | 8761 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/rest.test.js` | 2819 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/scalability.test.js` | 9456 | 2026-11-30 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/score-defaults.test.js` | 6679 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/scroll-layout.test.js` | 4334 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/semantic-ids.test.js` | 7045 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/skyline-wiring.test.js` | 3514 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/skyline.test.js` | 9806 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/slide-glissando.test.js` | 3308 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/slur-tuplet-wiring.test.js` | 15409 | 2026-11-28 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/slur.test.js` | 4427 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/sound-attributes.test.js` | 5118 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/soundfont-routing.test.js` | 2238 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/spacing-wiring.test.js` | 6045 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/spacing.test.js` | 11480 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/span.test.js` | 4954 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/staff-extent.test.js` | 3141 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/staff-geometry.test.js` | 1516 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/staff-line-count.test.js` | 7891 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/staff-render.test.js` | 1746 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/stem.test.js` | 6887 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/style-coverage.test.js` | 5242 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/style-override-reach.test.js` | 7387 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/style-probe.test.js` | 4329 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/style.test.js` | 23724 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/svg-primitives.test.js` | 3740 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/system-margins.test.js` | 9792 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/system.test.js` | 3682 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/tab-rendering.test.js` | 7291 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/tapered-lens.test.js` | 2949 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/tempo-mark.test.js` | 11160 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/tempo-position.test.js` | 2418 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/text-layer.test.js` | 13765 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/theming.test.js` | 14263 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/tie.test.js` | 12841 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/time-signature.test.js` | 3135 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/timing.test.js` | 8303 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/transposition.test.js` | 4476 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/tuplet.test.js` | 3577 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/unknown-element-preservation.test.js` | 6030 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/voice-collision-wiring.test.js` | 4316 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/voice-multi.test.js` | 2992 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/wavy-line.test.js` | 8585 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/website-bundle.test.js` | 7312 | 2026-11-27 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/wide-beams.test.js` | 2767 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/unit/xml-escape.test.js` | 918 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/README.md` | 272 | 2026-11-18 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/accidental-variants.snap` | 1285 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/barline-all-types.snap` | 2521 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/basic-staff-clef-notehead.snap` | 784 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/clef-engine-all-clefs.snap` | 2281 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/flag-variants.snap` | 1283 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/key-signature-d-major.snap` | 1410 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/ledger-line-middle-c.snap` | 1422 | 2026-11-28 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/notehead-selection-variants.snap` | 862 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-articulations-ornaments.snap` | 2200 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-beamed.snap` | 2968 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-dynamics-hairpin.snap` | 2624 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-gm-drum-mapping.snap` | 1780 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-guitar-tab-frets.snap` | 1789 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-guitar-two-part-tab.snap` | 2431 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-note-marks.snap` | 6609 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-page-mode.snap` | 2894 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-piano-crossing-hands.snap` | 3395 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-piano-grand-staff.snap` | 2884 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-simple.snap` | 2734 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-slur-tuplet.snap` | 4426 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-tempo-mark.snap` | 1726 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-text-layer.snap` | 8874 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-tied-note.snap` | 1683 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-two-voice-drum.snap` | 3499 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/render-from-musicxml-v2-elements.snap` | 2723 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/rest-variants.snap` | 1017 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/staff-line-count-variants.snap` | 1090 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/stem-direction-variants.snap` | 1284 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/__snapshots__/time-signature-variants.snap` | 2313 | 2026-11-13 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/browser.test.js` | 4601 | 2026-11-30 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/original-glyphs.test.js` | 6164 | 2026-11-30 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/visual/rendering.test.js` | 29182 | 2026-11-29 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Plan/Documentation/API.md` | 126976 | 2026-11-30 | DROP | legacy Notation plan/documentation |
| `Website/Notation/Notation Plan/Documentation/Diagnostic-Codes.md` | 6792 | 2026-11-30 | DROP | legacy Notation plan/documentation |
| `Website/Notation/Notation Plan/Documentation/Glyph-Coverage.md` | 2572 | 2026-11-30 | UNKNOWN | glyph coverage/inventory/specimen reference |
| `Website/Notation/Notation Plan/Documentation/Glyph-Inventory.md` | 29965 | 2026-11-30 | UNKNOWN | glyph coverage/inventory/specimen reference |
| `Website/Notation/Notation Plan/Documentation/Glyph-Specimen.svg` | 127968 | 2026-11-30 | DROP | glyph coverage/inventory/specimen reference |
| `Website/Notation/Notation Plan/Documentation/Glyph-System.md` | 7296 | 2026-11-30 | DROP | glyph coverage/inventory/specimen reference |
| `Website/Notation/Notation Plan/Documentation/MusicXML-Fixture-Matrix.md` | 22472 | 2026-11-30 | DROP | legacy Notation plan/documentation |
| `Website/Notation/Notation Plan/Documentation/MusicXML-Support.md` | 14175 | 2026-11-30 | DROP | legacy Notation plan/documentation |
| `Website/Notation/Notation Plan/Documentation/Part-W-Execution-Prompts.md` | 19765 | 2026-11-30 | DROP | legacy Notation plan/documentation |
| `Website/Notation/Notation Plan/Documentation/Performance.md` | 4703 | 2026-11-30 | DROP | legacy Notation plan/documentation |
| `Website/Notation/Notation Plan/ENGRAVING-AUDIT.md` | 8781 | 2026-11-29 | DROP | legacy Notation plan/documentation |
| `Website/Notation/Notation Plan/PHASE-1-AUDIT.md` | 14506 | 2026-11-29 | DROP | legacy Notation plan/documentation |
| `Website/Notation/Notation Plan/PLAN.md` | 275112 | 2026-11-30 | DROP | legacy Notation plan/documentation |
| `Website/Notation/Sound Doc/MS-Basic-License-Record.md` | 2468 | 2026-11-18 | DROP | legacy Notation tree |
| `Website/Notation/Sound Doc/MuseScore-General-R2-Asset.md` | 7026 | 2026-11-18 | DROP | legacy Notation tree |
| `Website/Notation/Sound Doc/PartJ-R2-Rename.md` | 3261 | 2026-11-18 | DROP | legacy Notation tree |
| `Website/Notation/Sound Doc/SoundFont-Collection-R2.md` | 10221 | 2026-11-18 | DROP | legacy Notation tree |
| `Website/Notation/Sound Doc/manifest.json` | 5684 | 2026-11-18 | DROP | legacy Notation tree |
| `Website/Notation/Sound Plan/README.md` | 7646 | 2026-11-18 | DROP | legacy Notation tree |
| `Website/Piano/Piano 3D Hand Engine/.gitkeep` | 1 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine Doc/.gitkeep` | 1 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine Plan/.gitkeep` | 1 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/.gitignore` | 470 | 2026-11-23 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/.gitkeep` | 1 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/.prettierrc.json` | 133 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/README.md` | 12325 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/dist/piano-hand-engine.js` | 55228 | 2026-11-23 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/eslint.config.js` | 1031 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/package-lock.json` | 61738 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/package.json` | 1422 | 2026-11-23 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/calibration/glbCalibration.ts` | 4308 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/calibration/singleFingerContact.ts` | 3049 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/core/motionPlan.ts` | 4506 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/core/performancePlan.ts` | 3517 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/core/solver.ts` | 7192 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/core/timeline.ts` | 5836 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/core/types.ts` | 9255 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/fingering/fingeringCost.ts` | 12041 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/fingering/fingeringSolver.ts` | 8545 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/fingering/handSpan.ts` | 5482 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/fingering/handSplit.ts` | 13597 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/index.ts` | 1190 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/keyboard/keyPosition.ts` | 9158 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/keyboard/pianoGeometry.ts` | 7810 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/kinematics/handPose.ts` | 14168 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/src/kinematics/inverseKinematics.ts` | 8008 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/test/fingering.test.js` | 9970 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/test/handPose.test.js` | 6690 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/test/handSplit.test.js` | 5696 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/test/helper.js` | 752 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/test/inverseKinematics.test.js` | 4796 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/test/keyPosition.test.js` | 5883 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/test/motionPlan.test.js` | 2931 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/test/performancePlan.test.js` | 2113 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/test/pianoGeometry.test.js` | 3096 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/test/singleFingerContact.test.js` | 3142 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/test/timeline.test.js` | 2849 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/tools/sync-piano-engine.mjs` | 1334 | 2026-11-23 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Piano/Piano Hand Human Engine/tsconfig.json` | 741 | 2026-11-13 | UNKNOWN | Piano Hand Human engine source/asset |
| `Website/Plan/README.md` | 227806 | 2026-11-27 | DROP | legacy main plan |
| `Website/README.md` | 2019 | 2026-11-26 | DROP | repository file |
| `Website/Video/Video Engine Doc/.gitkeep` | 1 | 2026-11-13 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine Doc/README.md` | 102767 | 2026-11-28 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine Plan/.gitkeep` | 1 | 2026-11-13 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine Plan/PLAN.md` | 67024 | 2026-11-26 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/.gitkeep` | 1 | 2026-11-13 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/README.md` | 1950 | 2026-11-24 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/audio-contract-fixture.html` | 3402 | 2026-11-28 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/browser-video-engine-fixture.html` | 1330 | 2026-11-13 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/sync-video-engine.mjs` | 1310 | 2026-11-13 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-audio-contract-browser.mjs` | 11382 | 2026-11-28 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-bass-studio-browser.mjs` | 33597 | 2026-11-26 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-drum-reference-browser.mjs` | 29411 | 2026-11-25 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-guitar-studio-browser.mjs` | 28165 | 2026-11-26 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-metronome-studio-browser.mjs` | 36624 | 2026-11-24 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-mxl-score-browser.mjs` | 9885 | 2026-11-25 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-notation-clip-browser.mjs` | 9831 | 2026-11-25 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-notation-view-browser.mjs` | 14342 | 2026-11-25 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-piano-studio-browser.mjs` | 32070 | 2026-11-25 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-studio-dispatch-browser.mjs` | 9309 | 2026-11-23 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-studio-video-browser.mjs` | 93856 | 2026-11-28 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-title-info-browser.mjs` | 11835 | 2026-11-24 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-video-engine-browser.mjs` | 6747 | 2026-11-13 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-video-engine.mjs` | 23052 | 2026-11-28 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-violin-studio-browser.mjs` | 29182 | 2026-11-25 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/tools/test-voice-studio-browser.mjs` | 29137 | 2026-11-25 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/website/assets/video-engine.js` | 130212 | 2026-11-30 | DROP | Video engine source/test/asset |
| `Website/Video/Video Engine/source/website/tests/video-engine-cleanup.test.mjs` | 5940 | 2026-11-13 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/website/tests/video-engine-layout.test.mjs` | 7627 | 2026-11-24 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/website/tests/video-engine-thankyou.test.mjs` | 4288 | 2026-11-27 | UNKNOWN | Video engine source/test/asset |
| `Website/Video/Video Engine/source/website/tests/video-engine-timeline.test.mjs` | 4222 | 2026-11-24 | UNKNOWN | Video engine source/test/asset |
| `Website/Website/_headers` | 434 | 2026-11-13 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/assets/.gitignore` | 214 | 2026-11-18 | DROP | legacy static web app page/asset |
| `Website/Website/assets/bass/README.md` | 8493 | 2026-11-23 | DROP | legacy static web app page/asset |
| `Website/Website/assets/bass/jazz-drawn.svg` | 36913 | 2026-11-23 | DROP | legacy static web app page/asset |
| `Website/Website/assets/bass/precision-drawn.svg` | 19703 | 2026-11-23 | DROP | legacy static web app page/asset |
| `Website/Website/assets/fonts/Bravura.woff2` | 323416 | 2026-11-13 | DROP | legacy static web app page/asset |
| `Website/Website/assets/fonts/LICENSE.md` | 5259 | 2026-11-18 | DROP | legacy static web app page/asset |
| `Website/Website/assets/guitar-engine.js` | 53758 | 2026-11-23 | DROP | legacy static web app page/asset |
| `Website/Website/assets/guitar/acoustic-drawn.svg` | 44058 | 2026-11-23 | DROP | legacy static web app page/asset |
| `Website/Website/assets/guitar/classical-drawn.svg` | 5263 | 2026-11-23 | DROP | legacy static web app page/asset |
| `Website/Website/assets/guitar/electric-drawn.svg` | 256782 | 2026-11-23 | DROP | legacy static web app page/asset |
| `Website/Website/assets/guitar/strat-drawn.svg` | 56523 | 2026-11-23 | DROP | legacy static web app page/asset |
| `Website/Website/assets/logo/m-sharing-drum-logo.svg` | 864 | 2026-11-13 | DROP | legacy static web app page/asset |
| `Website/Website/assets/logo/m-sharing-mark.svg` | 310 | 2026-11-19 | DROP | legacy static web app page/asset |
| `Website/Website/assets/metronome-engine.js` | 62514 | 2026-11-23 | DROP | legacy static web app page/asset |
| `Website/Website/assets/notation-engine.js` | 2234677 | 2026-11-30 | DROP | legacy static web app page/asset |
| `Website/Website/assets/piano-hand-engine.js` | 55228 | 2026-11-23 | DROP | legacy static web app page/asset |
| `Website/Website/assets/sound-engine.js` | 571318 | 2026-11-21 | DROP | legacy static web app page/asset |
| `Website/Website/assets/spessasynth_processor.min.js` | 815753 | 2026-11-13 | DROP | legacy static web app page/asset |
| `Website/Website/assets/sticking-engine.js` | 82487 | 2026-11-23 | DROP | legacy static web app page/asset |
| `Website/Website/assets/video-engine.js` | 130212 | 2026-11-30 | DROP | legacy static web app page/asset |
| `Website/Website/assets/violin/README.md` | 3519 | 2026-11-23 | DROP | legacy static web app page/asset |
| `Website/Website/assets/violin/violin.svg` | 62224 | 2026-11-23 | DROP | legacy static web app page/asset |
| `Website/Website/assets/writer-engine.js` | 71311 | 2026-11-27 | DROP | legacy static web app page/asset |
| `Website/Website/drum-kit.js` | 15237 | 2026-11-25 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/index.html` | 8375 | 2026-11-27 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/notation-editor.html` | 27463 | 2026-11-30 | DROP | legacy static web app page/asset |
| `Website/Website/notation-editor.js` | 252521 | 2026-11-27 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/notation-entry.js` | 13190 | 2026-11-22 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/notation-newscore.js` | 19303 | 2026-11-21 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/notation.html` | 11388 | 2026-11-27 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/script.js` | 9995 | 2026-11-24 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/soundfonts-config.js` | 801 | 2026-11-18 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/studio-bass.js` | 18218 | 2026-11-26 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/studio-guitar.js` | 19194 | 2026-11-26 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/studio-metronome.js` | 18022 | 2026-11-24 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/studio-piano.js` | 20318 | 2026-11-26 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/studio-video.js` | 49072 | 2026-11-27 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/studio-violin.js` | 9558 | 2026-11-26 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/studio-voice.js` | 14305 | 2026-11-25 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/studio.html` | 24024 | 2026-11-30 | DROP | legacy static web app page/asset |
| `Website/Website/styles.css` | 79615 | 2026-11-26 | UNKNOWN | legacy static web app page/asset |
| `Website/Website/wrangler.jsonc` | 210 | 2026-11-13 | UNKNOWN | legacy static web app page/asset |
| `Website/Writer/Writer Engine Plan/PLAN.md` | 23225 | 2026-11-27 | UNKNOWN | Writer engine source/test/plan |
| `Website/Writer/Writer Engine/README.md` | 1576 | 2026-11-27 | UNKNOWN | Writer engine source/test/plan |
| `Website/Writer/Writer Engine/package.json` | 470 | 2026-11-27 | UNKNOWN | Writer engine source/test/plan |
| `Website/Writer/Writer Engine/src/index.js` | 71311 | 2026-11-27 | UNKNOWN | Writer engine source/test/plan |
| `Website/Writer/Writer Engine/test/helpers/writer.js` | 2301 | 2026-11-27 | UNKNOWN | Writer engine source/test/plan |
| `Website/Writer/Writer Engine/test/writer-commands.test.js` | 9181 | 2026-11-27 | UNKNOWN | Writer engine source/test/plan |
| `Website/Writer/Writer Engine/tools/sync-writer-engine.mjs` | 1514 | 2026-11-27 | UNKNOWN | Writer engine source/test/plan |

## Appendix B - every branch-only path (`phase7-partial`)

| Path | Size | Last commit | Class | Purpose |
| --- | ---: | --- | --- | --- |
| `PHASE7-INTEGRATION-REPORT.md` | 7265 | 2026-12-03 | UNKNOWN | Phase 7 integration evidence report |
| `Website/Notation/Notation Engine/ARCHITECTURE.md` | 974 | 2026-12-01 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/README.md` | 2641 | 2026-12-02 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/src/commands/commands.ts` | 33889 | 2026-12-02 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/commands/history.ts` | 2190 | 2026-12-02 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/commands/transaction.ts` | 2025 | 2026-12-02 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/diagnostics.ts` | 181 | 2026-12-01 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/document/model.ts` | 30936 | 2026-12-03 | PORT | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/export/musicxml.ts` | 20435 | 2026-12-03 | PORT | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/engraver.ts` | 32921 | 2026-12-03 | PORT | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/marks.ts` | 8713 | 2026-12-03 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/geometry/primitives.ts` | 7951 | 2026-12-03 | PORT | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/import/musicxml.ts` | 64818 | 2026-12-03 | PORT | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/music/primitives.ts` | 3634 | 2026-12-01 | DROP | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/music/transposition.ts` | 9737 | 2026-12-03 | PORT | legacy Notation engine source |
| `Website/Notation/Notation Engine/src/render/glyphs.ts` | 6446 | 2026-12-03 | PORT | legacy Notation engine source |
| `Website/Notation/Notation Engine/test/commands.test.mjs` | 17248 | 2026-12-02 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/phase-1-basic-score.json` | 1631 | 2026-12-01 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/phase-1-multistaff.musicxml` | 976 | 2026-12-01 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/phase-1-subset.musicxml` | 1500 | 2026-12-01 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/phase-3-multipart.musicxml` | 1409 | 2026-12-02 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/phase-4-geometry.json` | 1550 | 2026-12-02 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/phase-7-chord-symbols.musicxml` | 690 | 2026-12-03 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/phase-7-grace.musicxml` | 746 | 2026-12-02 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/phase-7-instrument-range.json` | 1499 | 2026-12-03 | PORT | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/phase-7-lyrics.musicxml` | 873 | 2026-12-02 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/phase-7-multiple-voices.musicxml` | 1965 | 2026-12-03 | PORT | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/phase-7-percussion.musicxml` | 1874 | 2026-12-03 | PORT | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/phase-7-piano-crossstaff.musicxml` | 1629 | 2026-12-03 | PORT | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/fixtures/phase-7-repeats.musicxml` | 595 | 2026-12-02 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/geometry.test.mjs` | 18600 | 2026-12-02 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/history.test.mjs` | 4128 | 2026-12-02 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/model.test.mjs` | 9602 | 2026-12-02 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/musicxml.test.mjs` | 51553 | 2026-12-03 | PORT | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/percussion.test.mjs` | 8590 | 2026-12-03 | PORT | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/phase-7-piano-crossstaff.test.mjs` | 4115 | 2026-12-03 | PORT | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/phase-8-quality.test.mjs` | 6699 | 2026-12-02 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/svg.test.mjs` | 10020 | 2026-12-03 | PORT | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/transaction.test.mjs` | 3359 | 2026-12-02 | DROP | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/test/transposition.test.mjs` | 10845 | 2026-12-03 | PORT | legacy Notation test or fixture |
| `Website/Notation/Notation Engine/tools/benchmark.mjs` | 4909 | 2026-12-02 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/tools/format-check.mjs` | 1445 | 2026-12-02 | DROP | legacy Notation tree |
| `Website/Notation/Notation Engine/tools/release-check.mjs` | 2487 | 2026-12-02 | DROP | legacy Notation tree |
| `Website/Notation/Notation Plan/PLAN.md` | 36929 | 2026-12-03 | DROP | legacy Notation plan/documentation |
| `patches/phase7-partial-report.md` | 7265 | 2026-12-03 | DROP | patch artifact |
| `patches/phase7-partial.patch` | 107909 | 2026-12-03 | DROP | patch artifact |

