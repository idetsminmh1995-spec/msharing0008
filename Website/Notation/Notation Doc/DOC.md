# M Sharing Notation Engine — Work Record

## Phase 0 — Folders and baseline (2026-12-07)

**Status:** Complete.

### Technology

- Runtime: Node.js 24.22.3 (non-UI).
- Language: TypeScript 5.7.2, `strict`, `NodeNext`.
- Dev dependencies: `typescript` 5.7.2 and `@types/node` 22.10.2 (development only).
- Build: `tsc` to `dist/`.
- Test runner: Node's built-in `node --test`.
- Verification: `npm run verify` = typecheck + build + test.

### Folders

- `Website/Notation/Notation Engine/` — code, tests, fixtures, and `third_party/` (added in Phase 6).
- `Website/Notation/Notation Doc/` — this record and future evidence.
- `Website/Notation/Notation Plan/` — `NOTATION_ENGINE_PLAN.md`.

### Baseline

- The earlier Notation Engine files are removed from the working tree. They remain in git history (`4569873` and earlier) as reference only.
- The public entry point is `src/index.ts` and is intentionally empty; the public API is added in Phase 3.
- `npm install` was run once; `npm run verify` passes from a clean install.

### Evidence

```text
npm run verify
  typecheck -> pass
  build -> pass
  test -> 2 passed, 0 failed
```

### Next step

Phase 1 (music model, timing, validation) starts only after the owner says it is ready, per Section 11 of the plan.

## Phase 1 — Music model, timing, and validation (2026-12-07)

**Status:** Complete.

### Files

- `src/fraction.ts` — exact reduced fractions and arithmetic.
- `src/pitch.ts` — written/sounding pitch and deterministic transposition.
- `src/duration.ts` — written duration, dots, tuplets, and whole-note conversion.
- `src/model.ts` — `ScoreDocument`, parts, instruments, staves, measures, voices, events, marks, and diagnostics.
- `src/build.ts` — hand-authored fixture builders that compute durations and sounding pitches.
- `src/validate.ts` — stable diagnostics, exact timing checks, tie/ending/repeat/navigation checks.
- `src/serialize.ts` — deterministic, versioned JSON serialization and parsing.
- `src/index.ts` — the Phase 1 public surface (the formal public API contract is Phase 3).
- `test/fraction.test.mjs`, `test/timing.test.mjs`, `test/transposition.test.mjs`, `test/validation.test.mjs`, `test/serialization.test.mjs`, `test/helpers/fixture.mjs`.

### Implemented subset

- Score, parts, instruments, staves, measures, voices.
- Notes, rests, chords, and unpitched percussion events with stable IDs.
- Written pitch, sounding pitch, and transposing instruments.
- Exact whole-note fractions; dots; tuplets; written and effective duration.
- Ties, grace notes, dynamics, articulations, lyrics, chord symbols.
- Clefs, key signatures, time signatures, tempo.
- Repeats, endings, segno/coda, D.C./D.S./Fine.
- Validation for duplicate/missing IDs, broken instrument and navigation references, bad or mismatched durations, measure overflow, voice overlap, invalid pitch/time/key/clef/tempo/tuplet/transposition/grace, unmatched ties, and ending/repeat relationships.
- Versioned JSON (`schemaVersion: 1`) with deterministic key order and a round-trip test.

### Evidence

```text
npm run verify
  typecheck -> pass
  build -> pass
  test -> 29 passed, 0 failed
```

The valid fixture covers a piano grand staff, a Bb clarinet (written C4 -> sounding Bb3), a percussion part, a tie, a quarter-note triplet, a chord, dynamics, lyrics, a chord symbol, a forward/backward repeat, and a D.S. navigation target. Validation returns no diagnostics for it. The same score serializes deterministically and round-trips.

### Limitations recorded for this phase

- File readers, the playback timeline, and rendering are not part of Phase 1.
- Grace notes are validated but excluded from measure overflow; their playback duration policy belongs to Phase 4.
- Ties are matched per staff and voice number across measures; chord-tone ties are matched by pitch.
- Time signatures are inherited per staff; a missing time signature uses 4/4 with a `MISSING_TIME_SIGNATURE` warning.
- Ending and repeat validation is structural; traversal order is Phase 4.
- `deserializeScore` catches top-level shape errors; typed semantic errors are reported by `validateScore`.

### Next step

Phase 2 (file-reading framework and MusicXML) starts only after the owner says it is ready, per Section 11 of the plan.
