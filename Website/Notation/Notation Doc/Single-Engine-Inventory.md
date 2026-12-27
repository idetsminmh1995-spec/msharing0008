# Single Notation Engine Inventory

**Date:** 2026-12-27  
**Branch:** `main`  
**Status:** Stage 3 — typed command/timing implementation started; consumer migration and legacy removal remain gated
**Goal:** replace the split Web/Writer editing adapter and canonical TypeScript notation implementation with one canonical Notation Engine under `Website/Notation/Notation Engine`.

## 1. Executive finding

There are currently two executable Engine contracts in the repository:

1. `Website/Web/Web/notation-engine.js` is the legacy Web-side ESM bundle imported by the Notation Editor and one Writer parity test. It exposes an older host-facing score shape and history-command API. It is used for blank-score creation, timing helpers, validation, and edit mutations.
2. `Website/Notation/Notation Engine/src/` is the canonical restarted TypeScript Engine. It owns the typed `ScoreDocument` model, readers, validation, layout, deterministic SMuFL/Bravura rendering, hit testing, cursor/playback mapping, transpose, and MusicXML/MIDI I/O. Its browser IIFE is published as `Website/Web/Web/notation-engine-public.js` and is loaded by the Editor and Video/preview routes.

The public bundle is generated from the canonical package, but is currently stale relative to the checked-out `dist/browser/notation-engine.js`; it must not be rebuilt until the later legacy-removal owner approval. Therefore, the safe migration order is: inventory and design; add typed mutation/timing compatibility and parity tests to the canonical source; switch consumers; obtain approval; then remove the legacy Web module and rebuild the public bundle.

This inventory does **not** delete `notation-engine.js`, change Editor code, change Writer behavior, or rebuild the public bundle.

## 2. Active consumers and exact references

The exact active source import references are:

| Consumer | Reference | Current role | Stage 4 action |
|---|---|---|---|
| Notation Editor | `Website/Web/Web/notation-editor.js:1-10` | imports `addTimingPositions`, `applyHistoryCommand`, `applyHistoryTransaction`, `createScore`, `duration`, `effectiveTimingDuration`, `timingPosition`, and `validateScore` from `./notation-engine.js?v=2026-12-06b` | replace with the canonical Engine public/API surface; exact string must disappear |
| Writer test | `Website/Writer/Writer Engine/test/notation-workspace.test.mjs:7` | imports the legacy module as `legacyEngine` to build a parity fixture and apply an insert command | use the canonical Engine compatibility/mutation API |

A repository-wide exact-name search (excluding `.git`, dependencies, and archive directories) also found documentation/provenance mentions in `AGENTS.md`, Writer plan/docs, Web plan/docs, Sound docs, Notation plan/docs, branch audit tables, and the canonical browser build script. These are not executable imports. They must be classified during Stage 4: current build/provenance references may be updated; historical/archive references must remain historical unless they assert current behavior.

No current HTML route, JSON manifest, service-worker cache list, or cache-precache script was found importing the legacy exact name. `notation-editor.html` and `create-video.html` load `notation-engine-public.js`, not the legacy module. `Website/Notation/Notation Engine/scripts/build-browser.mjs` refers to the generated canonical browser artifact and is not a consumer of the legacy Web module.

The exact legacy file is also mentioned by `Website/Sound/Sound Doc/DOC.md:46` as an old asset-root check; this is documentation, not a runtime import, and must not be mistaken for an active Sound Engine dependency.

## 3. Legacy eight-symbol inventory

The legacy bundle is minified (9 physical lines; approximately 497,826 bytes), so its exported aliases are visible at the final ESM export list rather than as readable declarations. The symbols below are recorded from that export list, the Editor call sites, and the old host model used by those call sites. The canonical package already contains some similarly named low-level behavior, but the contracts are not interchangeable until typed adapters and parity tests are added.

| Symbol | Legacy input shape | Legacy output/effect | Editor call sites | Canonical migration target |
|---|---|---|---|---|
| `createScore` | object containing `id`, `title`, `partName`, `meter { beats, beatUnit }`, `clef`, and `keySignature` | creates an old host score with `parts[].staves[].measures[].voices[]`; Editor then replaces staff/measure/voice fields for piano, TAB, and drum setup | `notation-editor.js:300-337` | **Not yet implemented as a compatibility function.** Use typed `makeScore`/`makePart`/`makeStaff`/`makeMeasure`/`makeVoice`; a blank-score compatibility builder remains incomplete and is planned for the consumer-migration stage. |
| `duration` | positive integer numerator and denominator | normalized rational duration object `{ numerator, denominator }` | `:403-404`, `:864-865` | **Implemented:** `src/timing.ts:duration()` over exact `fraction()`, with positive-integer validation. |
| `effectiveTimingDuration` | duration fraction plus optional legacy `tuplet { actual, normal }` | duration adjusted for tuplet timing | `:169`, `:456`, `:869`, `:879` | **Implemented:** `src/timing.ts:effectiveTimingDuration()` with exact ratio arithmetic and malformed-ratio rejection. |
| `timingPosition` | integer numerator and denominator | normalized non-negative onset fraction | `:168`, `:439`, `:455`, `:876`, `:892` | **Implemented:** `src/timing.ts:timingPosition()` with non-negative validation. |
| `addTimingPositions` | two rational timing positions/durations | normalized rational sum | `:169`, `:453`, `:928` and related insertion calculations | **Implemented:** `src/timing.ts:addTimingPositions()` over exact fraction addition. |
| `validateScore` | legacy host score object | diagnostic array; Editor checks for any `severity === "error"` when loading a draft | `:1584-1585` | **Already canonical:** `src/validate.ts:validateScore(unknown)`. It validates canonical `ScoreDocument`; Writer-host conversion remains a later consumer migration concern. |
| `applyHistoryCommand` | history-shaped object `{ past, present, future }` plus one command | `{ applied, history, diagnostics }`; applies one mutation immutably or rejects with diagnostics | `:579-584`, command construction at `:908-915`, `:1064-1099`, `:1144` | **Canonical replacement implemented:** `src/edit/commands.ts:applyCommand(score, command) -> EditResult`. `WriterHistory` remains host-owned; legacy history alias is not added. |
| `applyHistoryTransaction` | history-shaped object plus an array of commands | atomically applies all commands or leaves the score unchanged, returning diagnostics | `:594-599`, used by multi-staff add-measure and toolbar batches | **Canonical replacement implemented:** `src/edit/commands.ts:applyTransaction(score, commands) -> EditResult`; atomic rollback and diagnostic tests pass. Multi-staff host orchestration remains to be migrated. |

### 3.1 Legacy dependencies and compatibility notes

The legacy functions operate on the old Editor/Writer score shape, where events have `onsetPosition`, `duration`, optional `tuplet`, and chord events use parallel `pitches`, `pitchSounding`, `pitchStrings`, `pitchFrets`, `pitchTies`, and `pitchAccidentals` arrays. They are coupled to Editor selection logic and to the host history stack, not to the canonical `ScoreDocument` interfaces in `src/model.ts`.

The Editor also imports `WriterHistory` from `writer-history.js`. That class owns `past`, `present`, `future`, undo/redo labels, history limits, draft persistence, and the workflow around a mutation. The single-engine goal does not require a second Engine-owned undo stack: mutation semantics move into canonical Engine `src/edit/`, while UI workflow and `WriterHistory` remain host-owned unless a later owner decision explicitly changes that boundary.

## 4. Legacy command inventory

The active Editor constructs four command kinds. The old bundle's command dispatcher is not readable as source because the Web file is minified; therefore this table distinguishes commands proven by active call sites from commands not yet proven by an active consumer. Stage 3 must add unit tests for each proven kind and a rejection test for unknown/malformed kinds.

| Command kind | Payload proven in Editor | Expected effect | Diagnostics/rejection cases to preserve |
|---|---|---|---|
| `insert-event` | `{ type, partId, staffId, measureId, voiceId, event }`; event is a rest or note in the old host shape with stable `id`, `onsetPosition`, `duration`, and pitch/notation fields | locate the exact part/staff/measure/voice and append/insert the event without mutating the input score | missing location, duplicate event ID, malformed onset/duration/event, measure overflow, invalid pitch or unsupported event shape |
| `replace-event` | `{ type, eventId, event }`; used for articulations, beam markers, tuplets, slur flags, ties, and accidental edits | replace one event identified by stable `eventId`; preserve unrelated fields | source event not found, replacement ID mismatch, malformed event, invalid tie/slur/tuplet/beam data |
| `add-measure` | `{ type, staffId, index, measure }`; Editor clones the last measure, gives it a new stable ID, clears directions/navigation/barlines/chord symbols, and creates empty voice IDs | insert a measure at a staff index; transaction form adds corresponding measures to every staff in a part | missing staff, out-of-range index, duplicate measure/voice IDs, inconsistent staff measure counts, invalid measure |
| `add-voice` | `{ type, measureId, index, voice: { id, label: "Voice 2", events: [] } }` | insert a secondary voice at the requested measure index; Editor batches this across the score | missing measure, duplicate voice ID, invalid voice number/index, malformed events |

The Editor uses transactions for multiple staff measures, adding Voice 2 across the score, and multi-event toolbar operations. Toolbar operations are expressed as multiple `replace-event` commands: articulations (`marcato`, `accent`, `tenuto`, `staccato`), slurs (`slurStart`/`slurStop`), 3:2 tuplets (`tuplet: { actual: 3, normal: 2 }`), beams (`beamMarkers`), ties (`tieStart`/`tieStop`), and accidentals. Stage 3 must normalize these host spellings into canonical fields (`position`, `writtenDuration`, `tie`, `slur`, `beam`, `articulations`, tone arrays, etc.) without losing source IDs.

The old API returns command diagnostics and an `applied` flag. The Editor displays the diagnostics when `applied` is false and only updates `documentModel` when the returned history present differs. This no-silent-loss behavior is a required parity contract.

## 5. Canonical `ScoreDocument` versus legacy/Writer score models

### 5.1 Field-by-field mapping

| Concept | Legacy/Writer host model | Canonical `src/model.ts` | Resolution |
|---|---|---|---|
| document version | `schemaVersion: 1` in Writer documents | `schemaVersion: 1` literal `SCHEMA_VERSION` | same value; canonical type is authoritative |
| document ID | `id` | `id` | preserve exactly |
| title/composer metadata | `title`, `subtitle`, `composer`, `lyricist`, `copyright` | same fields plus optional `layout` | preserve; canonical layout metadata is canonical-only |
| instruments | Writer may carry `instrument` host-only object with `family`/`clef`; legacy score carries old instrument fields | typed `Instrument[]` with MIDI/percussion fields | keep Writer-only UI metadata outside canonical score; map supported instrument fields explicitly |
| parts/staves | arrays with host-only `name`, `number`, `lines`, and measure data | `Part { id, name, instrumentId?, stringSetup?, staves }`; `Staff { id, number, lines?, display?, measures }` | adapter currently maps most fields; canonical `display`, `stringSetup`, and `instrumentId` must not be dropped |
| measure ID/number | `id`, numeric or string `number` | `id`, string `number` | canonicalize number to string; preserve ID |
| measure length | `length` fraction | optional `length: Fraction` | preserve normalized fraction |
| measure attributes | host aliases `meter`, `clef`, `keySignature`, `tempo` | `attributes { clef, clefChanges, key, time, tempo }` | canonicalize aliases; retain mid-measure `clefChanges` |
| voices | `id`, `number` or host `label`, `events` | `id`, numeric `number`, `events` | `label` is Writer-only unless a typed canonical field is approved; preserve number and IDs |
| event onset | `onsetPosition` | `position` | required rename at canonical boundary |
| event duration | fraction `duration`, optional legacy `tuplet` | `duration` derived from `writtenDuration`; `writtenDuration` is required | convert once; do not maintain two competing duration authorities |
| note pitch | `pitch { step, alter, octave }` | same typed `Pitch` | preserve |
| sounding pitch | optional `soundingPitch` | required on `NoteEvent`, defaulting to written pitch in constructor | explicit default; retain instrument-transposed value when supplied |
| chord pitches | parallel `pitches` arrays and tone arrays | `ChordEvent.tones[]` with generated stable IDs | adapter currently converts; mutation API must address tones without losing `eventId-toneIndex` source IDs |
| rest display pitch | `displayPitch` | `RestEvent.displayPitch?` | preserve |
| ties/slurs | booleans (`tieStart`, `tieStop`, `slurStart`, `slurStop`) or partial objects | typed `Tie`, `Slur`, including number/placement | normalize booleans into typed objects |
| beams | `beam`, `beamMarkers` | `beam?: string` | convert markers deterministically; preserve unsupported marker detail through diagnostics if not representable |
| tuplets | event-level `{ actual, normal }` | `WrittenDuration.tuplet` with optional bracket | move into written duration; preserve ratio and bracket where available |
| articulations/ornaments | arrays plus host placement aliases | arrays plus typed placement maps | preserve arrays and canonicalize placement |
| lyrics/dynamics | string arrays plus richer host aliases | typed `Lyric[]` and `DynamicMark[]` | adapter currently maps both; mutation path must keep rich form |
| guitar techniques | host array | typed `GuitarTechnique[]` | preserve supported kinds; diagnostic for unsupported data |
| TAB | `string`, `fret`, pitch parallel arrays | same fields on note/tone, plus `StringSetup` and staff display | preserve string/fret and setup; null muted chord-frame frets are canonical |
| directions/barlines/chord symbols/navigation | Writer aliases such as `navigationControls`, `onsetPosition` | typed position-bearing canonical records | normalize names and fractions |
| diagnostics | mutable host arrays or Editor status strings | typed `Diagnostic { code, severity, message, path? }` | canonical diagnostics are the only mutation/read/write diagnostic contract |
| history | `WriterHistory` with `past/present/future` snapshots | no canonical history stack currently | keep host-owned undo/redo; canonical Engine returns immutable score result + diagnostics |

### 5.2 Three-model relationship

There are three active representations at the current boundary:

1. **Writer document model:** host-shaped JSON used by `notation-editor.js`, local draft persistence, workspace selection, and `WriterHistory`. It uses aliases such as `onsetPosition`, `pitches`, `pitchSounding`, and `navigationControls`.
2. **Legacy Web Engine model:** the shape accepted by `Website/Web/Web/notation-engine.js` history commands and old constructors. It overlaps the Writer document but is not the typed canonical model; this is why the Editor needs legacy imports and the adapter.
3. **Restarted canonical `ScoreDocument`:** typed immutable-style records in `src/model.ts`, with `position`, `writtenDuration`, `NoteEvent`/`ChordEvent`/`RestEvent`, `tones`, typed attributes, diagnostics, layout, and format contracts. `writer-score-adapter.js` converts Writer -> canonical before rendering/export and canonical -> Writer after transpose.

The desired end state is one Engine model and one Engine mutation contract. Writer may continue to use a host view model for UI/history compatibility during migration, but no Web-side Engine implementation may remain. The long-term cleanup can remove unnecessary round-tripping once the Editor can keep canonical `ScoreDocument` as its document state.

## 6. Public bundle and freshness status

`Website/Notation/Notation Engine/scripts/build-browser.mjs` writes `dist/browser/notation-engine.js` and copies it to `Website/Web/Web/notation-engine-public.js`. The measured audit in `STALE_PUBLIC_BUNDLE.md` records:

- public bundle: 1,963,961 bytes, SHA-256 `77093010567e18bf046ae30ead93c145600be45a10e6c88bbe905b3c6f2705af`;
- canonical dist browser bundle: 2,024,113 bytes, SHA-256 `1f8f46f6cc553fea10a11a28dbe859665a49bcbe6c00706caff0832a48317bd9`;
- `cmp -l` reported 1,260,524 differences, so this is a stale semantic build, not formatting-only drift.

The public bundle was intentionally not rebuilt in Stage 1. A Stage 3 source migration can be tested against `dist` and Node modules. the later legacy-removal stage must rebuild the public bundle only after explicit owner approval and then run Web + Writer + Engine suites.

## 7. Required design and migration gates

### Stage 2 — design note, before code

The design note must propose:

- `src/edit/` typed command and transaction operations over canonical `ScoreDocument`;
- a stable `sourceId`/event-ID policy, including chord tone IDs `${eventId}-${index + 1}`;
- named public functions and TypeScript input/result types;
- diagnostics for rejection, unsupported fields, and any lossy conversion;
- an alternative in which the Editor owns command construction but calls canonical Engine primitives;
- exact updates to the Notation Engine Plan's current statement that editing is not an Engine feature and the implications for §8;
- parity tests for score mutation results, rendered SVG, and playback timelines.

The design note must stop before changing Editor code or deleting the legacy module.

### Stage 3 — migration

Port the eight required contracts (or their explicitly named canonical replacements) into TypeScript with unit tests that fail against the pre-migration behavior. Add parity scripts for legacy/new mutations, `renderScore` SVG, and `buildPlaybackTimeline`; explain intentional differences. Then switch the Editor to canonical APIs, remove unnecessary legacy conversion, and update Writer tests.

### Stage 4 — removal and release

Only after explicit approval:

1. delete `Website/Web/Web/notation-engine.js`;
2. remove the exact import and cache-busting query string and update active tests/docs;
3. rebuild `Website/Web/Web/notation-engine-public.js` using the approved canonical build;
4. run clean Engine verification (`rm -rf dist` first), all Engine tests, Writer tests, and Web sweep;
5. add a guard that no repository file references the exact legacy filename in active content and that the file does not exist.

No commit or push is authorized by this inventory alone.

## 8. Stage 1 completion record

Files inspected include the legacy Web bundle, canonical `src/model.ts`, `src/index.ts`, `src/build.ts`, `src/fraction.ts`, `src/duration.ts`, `src/edit/transpose.ts`, `notation-editor.js`, `writer-history.js`, `writer-score-adapter.js`, Writer workspace tests, `STALE_PUBLIC_BUNDLE.md`, `NOTATION_ENGINE_PLAN.md`, and the Editor layout plan. The working tree was clean before this document was created. No implementation file, legacy bundle, or public bundle was changed.
