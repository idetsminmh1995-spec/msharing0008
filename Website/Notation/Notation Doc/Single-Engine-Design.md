# Single Notation Engine — Stage 2 Design Note

**Date:** 2026-12-27  
**Status:** Design only — migration code is not authorized by this note  
**Depends on:** `Single-Engine-Inventory.md`  
**Canonical source:** `Website/Notation/Notation Engine/src/`

## 1. Design decision

Keep one canonical score model: `ScoreDocument` from `src/model.ts`. Move the
semantics of the eight legacy Web functions into typed TypeScript modules under
`src/edit/` and `src/timing/` (or the smallest equivalent canonical modules).
The Web file is not copied into TypeScript as an opaque compatibility bundle.
Instead, its observable behavior is reimplemented over canonical records, with
explicit conversion only at the Writer host boundary.

The Editor remains an orchestration host: it chooses a target from selection,
constructs a typed command, displays diagnostics, persists drafts, and wraps a
successful result in `WriterHistory`. The Engine owns the deterministic result
of the command and transaction. This gives the repository one Engine without
forcing UI, DOM, storage, audio, or undo-stack implementation into the library.

## 2. Proposed public API

All functions are pure: they never mutate the input score or input arrays.
Results use the existing `Diagnostic` type from `src/model.ts`.

```ts
export interface EditResult {
  readonly applied: boolean;
  readonly score: ScoreDocument;
  readonly diagnostics: readonly Diagnostic[];
}

export interface EditContext {
  readonly sourceId?: string;
}

export type ScoreCommand =
  | InsertEventCommand
  | ReplaceEventCommand
  | AddMeasureCommand
  | AddVoiceCommand;

export interface InsertEventCommand {
  readonly type: "insert-event";
  readonly partId: string;
  readonly staffId: string;
  readonly measureId: string;
  readonly voiceId: string;
  readonly event: ScoreEvent;
}

export interface ReplaceEventCommand {
  readonly type: "replace-event";
  readonly eventId: string;
  readonly event: ScoreEvent;
}

export interface AddMeasureCommand {
  readonly type: "add-measure";
  readonly staffId: string;
  readonly index: number;
  readonly measure: Measure;
}

export interface AddVoiceCommand {
  readonly type: "add-voice";
  readonly measureId: string;
  readonly index: number;
  readonly voice: Voice;
}

export function applyCommand(
  score: ScoreDocument,
  command: ScoreCommand,
  context?: EditContext,
): EditResult;

export function applyTransaction(
  score: ScoreDocument,
  commands: readonly ScoreCommand[],
  context?: EditContext,
): EditResult;
```

The existing canonical package already exports `applyCommand`/`applyTransaction`
from its current implementation surface; Stage 3 must reconcile their current
signatures and behavior with this typed contract rather than add a second
function family. Compatibility names `applyHistoryCommand` and
`applyHistoryTransaction` may be temporary aliases during migration, but they
must accept canonical `ScoreDocument` and must not accept the legacy history
object as their primary contract.

The timing surface should be canonical and small:

```ts
export function duration(numerator: number, denominator?: number): Fraction;
export function timingPosition(numerator: number, denominator?: number): Fraction;
export function addTimingPositions(left: Fraction, right: Fraction): Fraction;
export function effectiveTimingDuration(
  duration: Fraction,
  tuplet?: TupletRatio,
): Fraction;
```

These are semantic wrappers over exact fraction arithmetic. They must normalize
fractions, reject zero denominators and invalid ratios, and never silently turn
an invalid duration into a default quarter note.

`createScore` should not remain a second model constructor. The canonical name is
`makeScore`; Editor setup should call a canonical typed blank-score builder (or
compose `makeScore`/`makePart`/`makeStaff`/`makeMeasure`/`makeVoice`) with an
explicit `BlankScoreOptions` type. If a compatibility `createScore` is needed
for one release, it must return canonical `ScoreDocument` and emit diagnostics
for any ignored option.

## 3. Stable identity and source IDs

- `ScoreDocument.id`, part/staff/measure/voice IDs, event IDs, and chord tone IDs
  are stable opaque strings supplied by the caller or generated once at the host
  boundary.
- A command must never regenerate the ID of an existing record.
- Canonical chord tones use `${eventId}-${index + 1}`, matching the current
  `makeChord()` contract and the rendered `sourceMap` selection behavior.
- `sourceId` is a rendering/selection identity. For ordinary events it equals
  the event ID; for chord tones it equals the tone ID; for synthetic measure
  rests it remains an explicit generated ID with a diagnostic only if a caller
  attempts to collide with it.
- Replacing an event must preserve its ID. A replacement with a different ID is
  rejected unless the API explicitly adds a separate `replace-event-id` command.
- Reordering events never changes IDs. Event ordering is deterministic by
  position, then stable input order/ID when positions compare equal.

## 4. Canonical conversion boundary

Stage 3 should reduce `writer-score-adapter.js` in two steps:

1. Keep a tested Writer -> canonical conversion for existing local drafts and
   host UI state. It must map `onsetPosition` -> `position`, legacy parallel
   chord arrays -> `ChordEvent.tones`, event-level tuplets ->
   `WrittenDuration.tuplet`, and host booleans -> typed ties/slurs.
2. After Editor mutation is canonical, convert canonical -> Writer only where
   the shared workspace still requires the Writer view. No edit command should
   run against the legacy shape. A later cleanup may make canonical
   `ScoreDocument` the Editor's stored document model, but that is not required
   for the first safe migration.

Every adapter omission must create a diagnostic or be proven to be a Writer-only
field. Existing fields such as staff display, string setup, clef changes,
chord-tone ties, sounding pitches, and source IDs must not be dropped.

## 5. Error and diagnostic contract

A command returns `applied: false` and the original score when any required
location or field is invalid. Transactions are atomic: no command in the batch
is committed if any command fails. Diagnostic codes should be stable and
machine-readable, for example:

- `EDIT_COMMAND_UNKNOWN`
- `EDIT_TARGET_NOT_FOUND`
- `EDIT_EVENT_ID_MISMATCH`
- `EDIT_DUPLICATE_ID`
- `EDIT_INVALID_EVENT`
- `EDIT_INVALID_INDEX`
- `EDIT_MEASURE_OVERFLOW`
- `EDIT_TRANSACTION_ABORTED`
- `EDIT_UNSUPPORTED_FIELD`

No lossy conversion may be hidden in a successful result. If an old Writer field
cannot be represented canonically, return a warning diagnostic with the field
path and preserve the original score when the field is required for fidelity.

## 6. Editor-owned alternative and decision

Alternative: keep all command construction and mutation logic in
`notation-editor.js` or a Web adapter, while the canonical Engine exposes only
constructors and pure traversal helpers. This would reduce immediate TypeScript
work but would leave the repository with a second score-mutation semantics and
would keep the legacy engine dependency under a different name. It is rejected
for the single-engine goal.

Approved direction for migration: Editor-owned **intent** and selection, Engine-
own **typed mutation semantics**, Writer-owned history workflow. This preserves
UI flexibility while ensuring that every host (Editor, Writer tests, future
Video tools) sees one canonical score mutation result.

## 7. Parity and test strategy

Every new behavior test must fail before the implementation change. Stage 3
must add:

1. **Timing parity tests:** normalized fractions, addition, tuplet effective
   duration, invalid input diagnostics, and insertion boundary decisions.
2. **Command parity tests:** for each of the four active command kinds, compare
   old result vs new canonical result after an explicit Writer/canonical
   normalization. Cover insert, replace, add measure, add voice, multi-command
   toolbar batches, and atomic failure.
3. **ID/diagnostic tests:** stable event/tone IDs, duplicate/missing target
   rejection, no mutation on failure, and no silent field loss.
4. **Render parity script:** apply the same fixture mutation through old/new
   paths, canonicalize the result, call `renderScore`/`renderPageSvg`, compare
   SVG and `sourceMap`; every difference is classified as a bug or documented
   intentional canonical-model correction.
5. **Playback parity script:** compare `buildPlaybackTimeline` event IDs,
   ticks/seconds, ordering, pitches, and percussion identity after the same
   fixture mutation. No tolerance widening is allowed; expected quantization
   differences must be named and diagnosed.
6. **Host contract tests:** switch Writer tests from `legacyEngine` to canonical
   Engine imports and assert the Editor contains no import of the exact legacy
   path before Stage 4 deletion.

Verification must run `rm -rf Website/Notation/Notation Engine/dist` before
`npm run verify`. The public browser bundle remains untouched until Stage 4
approval, so browser-bundle parity is a release gate, not a Stage 2/early Stage
3 shortcut.

## 8. Exact Plan implications

The Plan's §8 accuracy roadmap remains an engraving-accuracy roadmap. It must
not claim that migration parity proves musical correctness. The old statement
that editing is entirely outside the Engine is replaced by the boundary in
Plan §12: Engine owns pure typed mutation semantics; Writer owns UI, selection,
persistence, and history workflow. The old statement that `ScoreHistory` is not
an Engine feature remains true for the current migration because `WriterHistory`
continues to own undo/redo.

## 9. Stop condition

This is a design note only. Do not edit `notation-editor.js`, delete
`Website/Web/Web/notation-engine.js`, update the public bundle, or add migration
code until the owner confirms this design (or supplies amendments) and names the
Stage 3 migration step to begin.
