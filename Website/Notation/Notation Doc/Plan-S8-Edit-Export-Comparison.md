# Plan §8 — edit/export boundary comparison (no decision)

This is a comparison only. It does **not** change Plan §8, §10 or §11 and does
not remove or add any export. The owner decision is still open.

## Option A — remove edit and export from Notation

Notation would become strictly a notation interpreter: read/validate/layout/
render, with no score-writing or transpose API.

Files removed or reduced:

| File | Exports affected |
| --- | --- |
| `Notation Engine/src/edit/transpose.ts` | `transposeScore`, `TransposeOptions`, `TransposeResult`, `TransposeSpelling` |
| `Notation Engine/src/write/index.ts` | `exportScore`, `ScoreExportFormat`, `ScoreExportResult` |
| `Notation Engine/src/write/musicxml.ts` | `exportMusicXml`, `MusicXmlExportOptions`, `MusicXmlExportResult` |
| `Notation Engine/src/write/midi.ts` | `exportMidi`, `MidiExportOptions`, `MidiExportResult` |
| `Notation Engine/src/index.ts` | the `export * from "./edit/transpose.js"` and `export * from "./write/index.js"` lines |

Tests and docs that would change:

- `test/editing-api.test.mjs` (transpose cases), `test/export.test.mjs`, and the
  export/transpose assertions in `test/owner-decisions.test.mjs` and
  `test/public-contract.test.mjs`.
- `Notation Doc/API.md`, `Notation Doc/PUBLIC_SURFACE.md`, `Notation Doc/DOC.md`,
  `Notation Plan/NOTATION_ENGINE_PLAN.md` §8/§10/§11, and
  `Notation Engine/examples/public-api.mjs` (its `exportMusicXml` call).
- `serializeScore` / `deserializeScore` stay: they are the JSON score-data
  round trip, not the export dispatcher.

## Option B — keep edit/export and amend the Plan

The current API stays: `exportScore()` is a data dispatcher for
`musicxml`/`midi`/`json`, `transposeScore()` is a pure transform, and there is
no `ScoreHistory` or editor undo stack. The Plan would record that the owner
chose this boundary instead of leaving it as a pending decision.

Files changed are documentation and the decision guard only:

| File | Change |
| --- | --- |
| `Notation Plan/NOTATION_ENGINE_PLAN.md` §8 | replace "owner confirmation still requested" with the recorded decision |
| `Notation Plan/NOTATION_ENGINE_PLAN.md` §10/§11 | remove the pending owner-decision item, or restate it as closed |
| `Notation Doc/DOC.md` §E1 | mark the boundary as owner-confirmed |
| `Notation Doc/API.md` | no API change; state that the dispatcher/transform boundary is final |
| `test/owner-decisions.test.mjs` | assert the recorded decision instead of "still pending" |

No source file, public export or generated surface changes under Option B.

## What is affected either way

- `Notation Doc/PUBLIC_SURFACE.md` is generated; Option A removes the ten
  export/transpose names listed above from it, Option B leaves it unchanged.
- `Notation Doc/GENERATED_ARTIFACTS.md` is not affected: it tracks generated
  sheets, snapshots and review documents, not these API names.
- The browser bundle is host-owned and is not rebuilt in this comparison.

**Status:** comparison only; no option is selected here.
