# Single-Model Migration — Notation Editor to Canonical ScoreDocument

**Stage:** 2 — Complete canonical edit API
**Base:** `main` @ `53c95e49`
**Status:** STAGE 2 COMPLETE — waiting for owner approval: `ready stage 3`
**Scope:** Stage 1 audit plus Stage 2 canonical Engine edit API. Editor, Writer, Web host code, and public browser bundle remain unchanged.

## 1. Goal and current truth

The repository now has one active Notation Engine runtime: `Website/Notation/Notation Engine/src/` and its canonical browser bundle `Website/Web/Web/notation-engine-public.js`. The former `Website/Web/Web/notation-engine.js` bundle has already been removed. This stage addresses the remaining **score-model split**, not the Engine-count split.

The current Notation Editor still keeps a Writer-shaped `documentModel` and `WriterHistory` state. For rendering, playback preparation, export, transpose, and the current edit bridge it converts that host model to canonical `ScoreDocument` and sometimes back again. The target is one score model in the Editor:

```text
Editor state = {
  score: ScoreDocument,
  selection: EditorSelection,
  cursor: EditorCursor,
  history: ScoreDocument snapshots or inverse-command records
}

Writer UI / Web host owns interaction, focus, persistence workflow, and history policy.
Canonical Notation Engine owns ScoreDocument, timing, validation, typed commands,
transactions, diagnostics, layout, rendering data, playback data, and notation exports.
```

The Engine remains pure: no DOM, editor state, persistence, selection policy, or history stack.

## 2. Writer-model consumer map

| Symbol / path | File:line | Current purpose | Needed after migration? | Replacement / decision |
|---|---:|---|---|---|
| `documentModel` | `notation-editor.js:31`, used throughout; setup `:338-366`, open `:1322-1330`, restore `:1719-1727` | Writer-shaped mutable host score used by selection, render orchestration, playback, persistence, and history | Yes, but type changes | Replace with `score: ScoreDocument`; keep selection/cursor separately. Local draft stores canonical score directly. |
| `WriterHistory` | `notation-editor.js:18`, construction `:344`, `:1329`, `:1724`; implementation `writer-history.js:1-65` | Host-owned past/present/future snapshots, labels, undo/redo, limit | Yes as host workflow | Retain the class or replace its value type with `ScoreDocument`; it must never apply score semantics itself. Snapshot history is recommended in §6. |
| `toCanonicalScore` | import `notation-editor.js:12`, current bridge `:499`, command bridge `:648`, transpose `:757`, export `:800`; adapter `writer-score-adapter.js:375-417` | Converts Writer document aliases to canonical fields before render/edit/export/transpose | No in the edit path; possibly temporarily for legacy file adapters | Remove from Editor state and command path. Keep only at an explicit file/compatibility boundary if a non-edit consumer still requires it; audit that consumer in Stage 3. |
| `toWriterDocument` | import `notation-editor.js:12`; command result `:669`, `:679`, adapter `:341-373`; `notation-file.js:42` | Converts canonical results back to Writer host shape | No in the edit path | Remove from Editor mutation path. `notation-file.js` currently uses it for the old open adapter and must be migrated to return canonical `ScoreDocument` directly. |
| `transposeWriterDocument` | import `notation-editor.js:12`; `:758-759`; adapter `:419-427` | Canonicalizes, calls Engine transpose, converts back, and restores Writer-only instrument data | No | Replace with a canonical `transpose` command/result applied to `score`; preserve instrument data in canonical model or diagnostics. |
| `canonicalCommandForEditorScore` | `notation-editor.js:642-687` | Clones Writer score, injects/replaces legacy event, canonicalizes candidate, extracts canonical event/measure/voice, and builds an Engine command | No | Delete after direct canonical commands are available. This is the clearest remaining round-trip implementation. |
| `replaceLegacyEvent` | `notation-editor.js:646-654` | Finds and mutates a cloned Writer event to prepare a canonical replacement | No | Delete with `canonicalCommandForEditorScore`; Engine command targets canonical event/tone IDs directly. |
| `applyCanonicalEditorCommand` | `notation-editor.js:689-696` | Converts current Writer score, translates command, calls canonical `applyCommand`, converts result back | No | Replace with direct `notationEngine.applyCommand(score, command)`. |
| `applyCanonicalEditorTransaction` | `notation-editor.js:698-710` | Repeatedly round-trips Writer score to emulate canonical transaction | No | Replace with one direct `applyTransaction(score, commands)` call; preserve atomic result. |
| `writer-score-adapter.js` | Web `:1-427`; Writer mirror `Website/Writer/Writer Engine/score-adapter.js` | Field mapping, canonicalization, transpose round trip | Only as a temporary file/legacy compatibility layer | Remove in Stage 4 after repository-wide search proves no consumers remain. |
| `writer-output.js` | `notation-editor.js:14`, PDF/PNG paths `:840-918` | Builds print/export documents from rendered page SVGs | Yes, but not as a score model | Keep as output/UI adapter. It consumes rendered page data, not Writer score state. |
| `notation-file.js` | `notation-editor.js:15`, open path `:1318-1334`; `notation-file.js:1-48` | Reads canonical file through `readMusicFile`, then currently converts canonical → Writer → canonical | Yes as file boundary | Return `{ score: ScoreDocument, diagnostics }` directly. Preserve filename/source label outside score. |
| `documentModel` in Web/Writer tests | `Writer Engine/test/notation-workspace.test.mjs`; `Web/test-notation-open-browser.mjs` and related tests | Asserts current Writer host shape and history workflow | Tests must change with migration | Add fixed command-script parity before Stage 3; then update assertions to canonical fields. |

## 3. Field-by-field comparison and real-score observations

The canonical model already expresses substantially more notation than the current Writer host aliases. The real blocker is not a lack of general score capacity; it is that the Editor and adapter still use different field names and event representations, while several requested editing operations are not yet typed Engine commands.

| Concept | Current Writer/Editor representation | Canonical `ScoreDocument` representation | Blocker / required resolution |
|---|---|---|---|
| Score metadata | `id`, `title`, optional `composer`, `subtitle`, `copyright`, plus host setup fields | Same metadata, with typed `instruments`, `parts`, `layout`, performance data | Mostly compatible; move `score` into Editor state and keep setup/UI metadata outside the score. |
| Part/instrument | `part.instrument` host-only `{ name, family, clef }` may coexist with `instrumentId` | `Instrument[]` plus `Part.instrumentId`, typed MIDI/percussion/string setup fields | Canonicalize instrument identity before Stage 3; do not restore host-only `instrument` after every edit. |
| Staff | Host `id`, numeric `number`, `lines`, measures | Same core fields, plus canonical display/string setup support | Compatible after validation; ensure display and TAB/string setup are not dropped. |
| Measure identity | `id`, number, `length`, aliases such as `clef`, `keySignature`, `tempo`, `navigationControls`, `barlines`, `chordSymbols` | `id`, string number, length, `attributes { clef, clefChanges, key, time, tempo }`, typed directions/barlines/chord symbols/navigation | Adapter currently normalizes aliases. Stage 3 must use canonical attributes directly and preserve every typed measure collection. |
| Voice | `id`, `number` or Writer-only `label`, events | `id`, numeric `number`, events | Drop `label` as authority; use canonical voice number and stable ID. |
| Event position | `onsetPosition` | `position` | Direct rename required; no dual position authorities. |
| Event duration | `duration` plus optional event-level `tuplet` | `duration` plus required `writtenDuration` with tuplet information | Engine command payloads must use canonical written duration; duration changes must validate measure timing. |
| Note pitch | `pitch`, optional `soundingPitch` | `pitch` and required `soundingPitch` | Canonical constructor/default must be used; set-pitch must update written/sounding policy explicitly. |
| Chord | Parallel `pitches`, `pitchSounding`, `pitchStrings`, `pitchFrets`, `pitchTies`, `pitchAccidentals` arrays | `ChordEvent.tones[]`, each tone has stable `id`, pitch, sounding pitch and notation/TAB fields | This is a major edit-path blocker. Commands must target `eventId` or stable `toneId`; no parallel arrays in Editor state. |
| Rest | `kind: "rest"` with host duration/onset fields | Canonical `RestEvent` with position/duration/written duration and optional display pitch | Delete-to-rest can be a typed command preserving the selected event’s duration and position. |
| Tie/slur | Booleans such as `tieStart`, `tieStop`, `slurStart`, `slurStop`; optional host objects | Typed `tie` / `slur` objects with number and placement | Stage 2 commands normalize booleans into typed fields and reject malformed combinations. |
| Beam | `beamMarkers: [{ number, value }]` or string `beam` | Canonical `beam?: string` | Define deterministic beam-group payload and diagnostic for unsupported marker detail. |
| Tuplet | Event-level `{ actual, normal }` | `writtenDuration.tuplet` and optional bracket information | Define set/remove command that updates written duration and revalidates bar duration. |
| Articulation/ornament | Arrays and host placement aliases | Typed arrays plus placement maps | Canonical command should accept typed kind and placement; preserve unsupported marks through diagnostics, not silent drop. |
| Dynamics | `dynamicMarks` or `dynamics` host aliases | `dynamics: DynamicMark[]` | Direct canonical field after Stage 3; Stage 2 needs `set-dynamic`. |
| Lyrics | `lyricSyllables` / `lyrics` aliases | typed `Lyric[]` | Adapter currently maps these. Direct score state can use canonical lyrics. |
| Guitar/TAB | Parallel string/fret arrays, host guitar technique arrays, host clef aliases | `string`, `fret`, `guitarTechniques`, `StringSetup`, TAB display and canonical chord-frame data | Preserve null muted frets and technique diagnostics. Real guitar fixture coverage exists in `test/fixtures/guitar-review-scores.mjs`, `guitar-technique-score.mjs`, and TAB corpus tests; Stage 3 must compare canonical fixture scores, not host arrays. |
| Percussion | Host instrument/family and display aliases | Canonical percussion instrument mapping, notehead, sounding pitch, staff display | `test/fixtures/drum-44-30.musicxml` reads as 1 part, 1 staff, 24 measures, 156 events, including note/chord and notehead/stem fields. Stage 3 must not lose percussion notehead/stem semantics. |
| Directions/navigation | Host `navigationControls`, directions and barline aliases | Typed directions, repeats/navigation, barlines, endings, tempo and performance structures | Existing canonical model can represent these; direct Editor score state removes alias normalization. |
| Diagnostics | Editor status plus adapter/Engine diagnostic arrays | Canonical `Diagnostic[]` with code/severity/message/path | Canonical diagnostics must be the only score mutation/read/write diagnostic contract. |
| History | WriterHistory snapshots of Writer documents | Engine deliberately has no history stack | Keep history host-owned, but snapshots must be canonical `ScoreDocument` in Stage 3. |

### Real-score samples used for this audit

The canonical reader was run against `test/fixtures/simple.musicxml`, `test/fixtures/drum-44-30.musicxml`, `test/corpus/musicxml/wolf-das-staendchen.mxl`, and `test/fixtures/simple.mscx`. The simple MusicXML contained 1 part, 1 staff, 2 measures, and note/chord/rest events with ties, slurs, articulations, lyrics, and written durations. The drum fixture contained 1 part, 1 staff, 24 measures, 156 events, and percussion notehead/stem data. The Wolf MXL contained 2 parts, 3 staves, 201 measures, and 923 events with beams, ties, slurs, articulations, articulation placement, arpeggio, lyrics, and sounding pitches. These examples show that the canonical model is already the stronger representation; the migration must remove conversion loss and not reduce it to the current Writer aliases.

## 4. Current Editor operations and command coverage

| Operation | Current Editor implementation | Current Engine command/API | Stage 2 requirement |
|---|---|---|---|
| Create blank score | `setupToScore()` / `setScoreFromSetup()`, `notation-editor.js:283-366`, currently canonical constructor plus host additions | `createScore` | Keep canonical constructor; make output fully canonical and remove host-only additions from score authority. |
| Insert note | `insertEvent()`, `notation-editor.js:989-1080` | `insert-event` exists | Update payload to canonical event/position/writtenDuration; preserve stable IDs and bar-duration invariant. |
| Insert rest | `handleEditorControl("rest")` → `insertEvent("rest")` | `insert-event` exists | Same canonical payload rule. |
| Insert chord tone / chord | `chordMode` and `insertEvent()` same-position logic | `insert-event` exists | Canonical `ChordEvent.tones[]` command or a documented tone-insert command is needed; do not rebuild parallel arrays. |
| Change accidental | `handleEditorControl()` around `:1269-1280` creates `replace-event` with modified host pitch/tones | `replace-event` exists | Add `set-accidental` / `set-pitch` typed commands targeting note or chord tone. |
| Tie | `editLatestEvents("tie")`, `:1221-1236`, writes `tieStart`/`tieStop` | `replace-event` only | Add `set-tie` with note/tone target and start/stop payload. |
| Slur | `editLatestEvents("slur")`, writes `slurStart`/`slurStop` | `replace-event` only | Add `set-slur` with number/placement and atomic start/stop semantics. |
| Beam | `editLatestEvents("beam")`, writes `beamMarkers` | `replace-event` only | Add `set-beam-group`; canonicalize group identity and direction. |
| Tuplet | `editLatestEvents("tuplet")`, writes event `{ actual, normal }` | `replace-event` only | Add `set-tuplet` create/remove; move ratio into canonical written duration. |
| Articulation | `editLatestEvents()` writes `articulations` array | `replace-event` only | Add `set-articulation` with typed kind, placement, and add/remove operation. |
| Dynamics | Header/action inventory exists, but current `editLatestEvents()` has no dedicated dynamic mutation path | No matching command | Add `set-dynamic`. |
| Duration/dots | Header selects duration for insertion; no completed selected-event duration mutation path | No matching command | Add `set-duration` with written duration/dots/tuplet and exact bar validation. |
| Voice | `addSecondaryVoice()` / `addScoreMeasure()`, `:1120-1175`; voice selection in `handleEditorControl()` | `add-voice` exists | Add `set-voice` for event movement/assignment; retain `add-voice` for creation. |
| Add measure | `addScoreMeasure()`, `:1137-1175` | `add-measure` exists | Direct canonical command; validate staff/part measure consistency. |
| Remove measure | No completed Editor command found | Missing | Add `remove-measure` with index/ID invariants and structural validation. |
| Remove voice | No completed Editor command found | Missing | Add `remove-voice`, rejecting removal of the final voice and preserving event diagnostics. |
| Delete note | No completed Editor command found; selection/editing docs require delete-to-rest behavior | Missing | Add `delete-event`; default policy should replace a note/chord event with an equal-duration rest, with chord-tone deletion separately specified. |
| Transpose | `transposeScore()`, `notation-editor.js:748-775`, currently uses `transposeWriterDocument()` | `transposeScore` exists, not a typed command | Add a composable `transpose` command or transaction operation returning canonical score and diagnostics. |
| Undo/redo | `changeHistory()`, `:737-746`; WriterHistory owns snapshots | No Engine history by design | Stage 3 changes snapshot type to canonical `ScoreDocument`; no Engine history stack. |
| Open/import | `openLocalFile()`, `notation-file.js:16-48`; current canonical → Writer → canonical round trip | `readMusicFile` exists | Return canonical score directly; keep filename/source label outside score. |
| Render/playback/export | `render()`, `renderNotation()`, `playScore()`, `exportScore()` | Canonical render, timeline, and export APIs exist | Consume `score` directly; no conversion before each operation. |

## 5. Target architecture and history recommendation

The Editor should own a single `score: ScoreDocument` reference. Selection, cursor, view, playback UI, draft metadata, and status remain host/UI state. Every mutation follows:

```text
Editor intent
  → typed ScoreCommand / ScoreTransaction
  → canonical applyCommand / applyTransaction
  → { score, diagnostics, applied }
  → WriterHistory snapshot of canonical score
  → render / playback / export from the same score
```

**Recommended history design: canonical `ScoreDocument` snapshots.** The existing `WriterHistory` already stores immutable-style `past/present/future` values and labels. Changing its value type from Writer document to `ScoreDocument` is smaller and safer than designing inverse commands while the command set is still growing. It guarantees exact undo/redo, preserves failed-command no-op behavior, and makes parity easy to assert. The tradeoff is memory cost; the current limit is 100 snapshots and can be measured in Stage 3. Inverse commands can be considered later only after every command has a complete, tested inverse and stable-ID policy.

The Engine must not know `WriterHistory`. It returns a new canonical score on success, the original score on failure, and diagnostics in both cases. A transaction must return the original score if any command fails.

## 6. Proposed exact Stage 2 command surface

The existing commands remain:

- `insert-event { type, partId, staffId, measureId, voiceId, event }`
- `replace-event { type, eventId, event }` for low-level canonical replacement where a specialized command is not appropriate.
- `add-measure { type, staffId, index, measure }`
- `add-voice { type, measureId, index, voice }`

The following typed commands are required before Stage 3. Payload names are proposed for owner review and must be finalized with TypeScript types and failing-before-fix tests in Stage 2:

| Command | Proposed payload | Required invariants |
|---|---|---|
| `delete-event` | `{ type, eventId, mode: "to-rest" | "remove-tone" }` | Stable target exists; default note deletion creates an equal-position/equal-duration rest; chord-tone removal cannot create an empty chord; bar duration unchanged. |
| `set-pitch` | `{ type, eventId, toneId?, pitch, soundingPitch? }` | Target is note or chord tone; IDs unchanged; pitch valid; sounding pitch policy explicit. |
| `set-accidental` | `{ type, eventId, toneId?, alter, display? }` | Target is note or chord tone; accidental display valid; no unrelated tone loss. |
| `set-tie` | `{ type, eventId, toneId?, start?, stop? }` | Target is note/tone; typed tie replaces legacy booleans; malformed empty tie rejected or removed deterministically. |
| `set-slur` | `{ type, eventId, start?, stop?, number?, placement? }` | Typed slur fields; stable event ID; valid placement/number. |
| `set-beam-group` | `{ type, eventIds, beam }` | All targets exist in compatible voice/timing context; deterministic beam values; no silent omission. |
| `set-tuplet` | `{ type, eventIds, tuplet?: { actual, normal, bracket? } }` | Positive ratio; written duration/timing recalculated; bar total remains valid. |
| `set-articulation` | `{ type, eventId, toneId?, kind, enabled, placement? }` | Only supported typed articulation is changed; placement preserved; no duplicate entries. |
| `set-dynamic` | `{ type, measureId, position, value, placement?, id? }` | Valid position and dynamic value; stable direction ID; no duplicate accidental overwrite. |
| `set-duration` | `{ type, eventId, writtenDuration }` | Dots/tuplet valid; resulting event stays within measure; bar total equals time signature or command is rejected unchanged. |
| `set-voice` | `{ type, eventId, voiceId }` | Target voice exists; timing/order valid; event IDs preserved; destination voice receives canonical event. |
| `remove-measure` | `{ type, staffId, measureId }` | Cannot leave invalid empty score/staff; measure structure remains consistent; IDs outside target preserved. |
| `remove-voice` | `{ type, measureId, voiceId }` | Cannot remove final voice; events are not silently lost; policy for non-empty voice must be explicit and diagnosed. |
| `transpose` | `{ type, semitones, scope?: ... }` | Composes with transactions; preserves IDs, duration, notation marks and diagnostics. |

Stage 2 must also document/test the stable-ID rule: an event and its chord tones keep their IDs when another event is edited; a failed command returns the original score byte/structure-equivalent and diagnostics; `applyTransaction` is atomic.

## 7. Migration order and gates

### Stage 1 — Audit and plan: COMPLETE

This document records the model map, real-score field observations, current operation inventory, target architecture, command surface, and test gates. Stage 1 was read-only and is complete; Stage 2 implementation is recorded below.

### Stage 2 — Complete canonical edit API: COMPLETE

Implemented the typed canonical edit surface in `Website/Notation/Notation Engine/src/edit/commands.ts` without touching the Editor, Writer, or browser bundle. Added `delete-event`, `set-pitch`, `set-accidental`, `set-tie`, `set-slur`, `set-beam-group`, `set-tuplet`, `set-articulation`, `set-dynamic`, `set-duration`, `set-voice`, `remove-measure`, `remove-voice`, and composable `transpose` commands. The commands preserve stable IDs, return the original score on failure, diagnose unsupported/lossy operations, reject measure overflow and event overlap, and keep transactions atomic. Added six red-before-fix Stage 2 tests in `test/editing-stage2.test.mjs`; focused Stage 2 tests pass `6/6`, existing editing API tests pass `14/14`, and clean verification after `rm -rf dist` passes `971/971`. Regenerated `Website/Notation/Notation Doc/PUBLIC_SURFACE.md` from the canonical build. No Editor migration was started. Owner gate: `ready stage 3`.

### Stage 3 — Move Editor state to ScoreDocument: IN PROGRESS (Editor migration implemented; final browser gate pending)

Added the fixed direct-vs-round-trip parity test in `Website/Writer/Writer Engine/test/notation-workspace.test.mjs`. It compares canonical score structure, Bravura `renderSvg` output, and `buildPlaybackTimeline`; the Writer workspace suite passes **26/26**.

Implemented the Editor migration in `Website/Web/Web/notation-editor.js`: state is now canonical `score: ScoreDocument`; render, export, playback, hit-test, cursor maps, and timeline consume that score directly; `WriterHistory` stores canonical snapshots; typed Engine commands/transactions handle Editor edits and transpose; setup/create, file-open, local drafts, voices, measures, positions, written durations, canonical attributes, chord tones, and instrument identity use canonical fields. `Website/Web/Web/notation-file.js` now returns the Engine score directly and no longer performs the file-open canonical → Writer → canonical round trip. Existing adapters and the public browser bundle remain unchanged for Stage 4.

Updated the Writer workspace source-contract tests for the new canonical boundary and typed command names. Added a red-before-fix regression for chord mode so new notes merge into canonical `ChordEvent.tones[]` through `replace-event` rather than creating overlapping notes. Mandatory clean Engine verification after `rm -rf dist` passes **971/971**. Browser-only tests remain unavailable in this sandbox; the available static/workspace gate is green.

### Stage 4 — Remove remaining duplicates: IN PROGRESS

The owner explicitly authorized the Stage 4 browser-bundle rebuild. After `rm -rf dist`, `npm run verify` passed **971/971**, then `npm run build:browser` rebuilt `Website/Web/Web/notation-engine-public.js` from the single canonical `src/index.ts` entrypoint and refreshed the published Bravura asset. Runtime inventory confirms one active browser Notation Engine global, `MSharingNotationEngine`; the removed legacy `notation-engine.js` remains absent.

The Editor no longer imports the score adapter. Remaining `writer-score-adapter.js` / `score-adapter.js` references are compatibility boundaries, not additional Engine runtimes: Writer adapter parity tests, the percussion adapter-conformance test, and the video-browser compatibility test still exercise the old Writer-shaped representation. Do not delete those files until those consumers are either migrated to canonical-only assertions or explicitly retained as a compatibility test boundary. Archived documentation references are historical and do not load code. Next Stage 4 work is to migrate those active compatibility consumers one by one, add red-before-fix coverage, then remove the adapter pair only after a repository-wide consumer scan is empty.

### Stage 5 — Retire the video compatibility round-trip: COMPLETE

Migrated `Website/Web/test-create-video-browser.mjs` to use the canonical `read.score` returned by `MSharingNotationEngine.readMusicFile()` directly. Its geometry/parity check now renders that score directly; its measure-length and written-duration checks use `structuredClone(read.score)` for isolated test mutations; its placement check also reads canonical fields directly. The test no longer imports or executes `writer-score-adapter.js`.

Added a red-before-fix workspace source-contract test asserting that the video compatibility test has no adapter import, uses `read.score`, and isolates mutations with `structuredClone`. The remaining adapter consumers are intentionally narrower: `Website/Notation/Notation Engine/test/percussion-open-hihat.test.mjs` verifies adapter conformance, while `Website/Writer/Writer Engine/test/notation-workspace.test.mjs` verifies the Writer compatibility adapter and byte-identical published mirror. Stage 5 next step is to decide whether those two compatibility contracts can be replaced by canonical-only tests before retiring the adapter pair.

## 8. Stage 1 verification and scope report

Files audited include `notation-editor.js`, `writer-score-adapter.js`, `writer-history.js`, `writer-output.js`, `notation-file.js`, the Writer workspace tests, Web browser tests, canonical `src/model.ts`, canonical `src/edit/commands.ts`, canonical timing and validation exports, and representative corpus/fixture files. Representative real-score reads used `simple.musicxml`, `drum-44-30.musicxml`, `wolf-das-staendchen.mxl`, and `simple.mscx` through the canonical reader.

Stage 1 changed only this plan document. Stage 2 changed only the canonical Engine command source, its Stage 2 unit test, and the generated public-surface documentation. `notation-editor.js`, Writer files, Web files, and `notation-engine-public.js` were not changed. No commit or push was performed.

Stage 2 verification: the new focused command suite passes **6/6**; the existing canonical editing API suite passes **14/14**; mandatory clean Engine verification (`rm -rf dist && npm run verify`) passes **971/971**. The six added tests fail against the pre-Stage-2 command surface because each new command family was unsupported; they pass after the implementation.

## 9. Owner decision required

Stage 4 bundle rebuild is authorized and complete. Stage 5 has removed the video-browser adapter consumer. The repository still needs the two deliberate adapter-conformance consumers migrated or explicitly retained before the adapter pair can be removed safely. Browser-only tests remain unavailable in this sandbox; static/workspace verification is green. Do not remove the adapter pair until its remaining consumers are migrated and the consumer scan is empty.
