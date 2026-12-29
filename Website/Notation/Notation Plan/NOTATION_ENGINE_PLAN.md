# M Sharing Notation Engine — Plan

**Plan date:** 2026-12-27
**Status:** Canonical Engine is the sole active notation runtime on `main`.
Legacy consumer migration and legacy Web-bundle removal are complete; the
published canonical browser-bundle freshness gate remains tracked independently.
Current clean verification is **965/965 passed, 0 failures**; the documentation
consistency gate is green. The canonical Engine verification remains the release
gate for the notation runtime.
The release-test contract retains **959/959** as a historical baseline only; it is
not the current verification result.

## 1. Decisions

- The canonical Notation Engine is `Website/Notation/Notation Engine/`. It owns
  the canonical `ScoreDocument`, exact timing, readers, validation, pure score
  edit operations, layout/engraving, SVG/layout data, playback data, and shipped
  MusicXML/MIDI export data services.
- Pure edit operations mean score construction, validation, typed commands and
  atomic transactions. They must not contain DOM, editor state, persistence,
  selection policy, or a history stack.
- Writer Engine owns UI, selection, cursor/note-entry interaction, authoring
  orchestration, local draft workflow, and `WriterHistory` undo/redo. It calls the
  Notation Engine public API and must not create a competing score authority.
- Web is a thin host for routing, file open, local persistence handoff, and
  Worker/R2 calls. Web must not own a parallel parser, score model, timing policy,
  renderer, or edit semantics.
- Sound consumes the canonical score/timeline; Video consumes canonical layout or
  SVG. Neither creates a second notation engine.
- SMuFL/Bravura remains the only notation glyph source. Unsupported or lossy
  paths emit diagnostics; output must be deterministic.

## 1.1 Product architecture: Web app and installable app

The product will be used in two forms: as a browser-based Web app and later as
an installable application. Both forms must use the same Notation Engine
contract. The app shell, browser host and other engines may have different
platform adapters, but they must not fork score semantics, timing rules,
validation, layout rules or file-format behavior.

The intended runtime relationship is:

```text
                         Web app host / App shell
                         routing, windows, files,
                         permissions, persistence
                                  │
                 ┌────────────────┴────────────────┐
                 │                                 │
          Writer Engine                         Other engines
     authoring UI and intent              Sound, Video, analysis,
     selection and cursor                 collaboration, export UI
                 │                                 │
                 └───────────────┬─────────────────┘
                                 ▼
                         Canonical Notation Engine
                 ScoreDocument, timing, validation,
                 commands, layout, SVG, readers,
                 playback data and notation exports
```

Notation Engine is the semantic service behind writing notes. When a user enters
a note, Writer Engine owns the interaction intent—tool, selection, cursor,
voice, duration and authoring mode—but sends a typed command to Notation Engine.
Notation Engine validates the command, applies it immutably, preserves stable
IDs, returns diagnostics and produces the canonical score used by rendering,
playback and export. Writer then updates its UI and host-owned history from that
result. Writer must not silently edit a second score object behind the Engine.

The same protocol applies to the installable app. The app shell may provide
native file dialogs, local storage, background workers, notifications or OS
integration, but those are adapters around the Engine and are not permission to
create an app-only score model. A future native bridge must expose the same
versioned command/result/diagnostic contract as the Web bundle.

### 1.3 Confirmed engine responsibilities and execution model

The following product behavior is confirmed and is part of the Plan:

- Video is an output pipeline, not a second live notation editor. While a
  final-video render is running, the source score is not editable. A render job
  must use a fixed score revision and produce a final video from that revision.
- Video output includes the full notation-video scope: rendered notation,
  scrolling or page presentation, cursor/highlight behavior, notation timing,
  audio synchronization, optional camera/background composition and final video
  export. Video Engine owns composition and video encoding; it calls Notation
  Engine for canonical score/layout/timing data rather than re-engraving the
  score.
- Sound Engine supports the complete audio scope: MIDI playback, virtual
  instrument sound, realistic audio rendering and final audio-file export.
  Sound Engine owns synthesis/rendering and audio encoding; it calls Notation
  Engine for the canonical score and performance timeline.
- Tempo changes, rubato, swing, fermata, repeat, loop and count-in are notation
  performance semantics known to Notation Engine. Sound and Video must consume
  the resulting timing/performance contract instead of independently deriving
  conflicting musical timing from UI state.
- Notation Engine does not directly control Sound Engine or Video Engine.
  Each Engine owns its own implementation and lifecycle. The host or an
  orchestration layer invokes each Engine through its public contract, while
  Notation Engine exposes the canonical score, layout, timing and diagnostics
  required by those calls.
- Both Web and installable App clients use online Engine services. Client
  adapters may differ in transport, authentication, job polling and download,
  but they must preserve the same versioned request/result/diagnostic contract.

The resulting relationship is deliberately cooperative rather than a hierarchy
in which Notation Engine commands every other Engine:

```text
Client / Web app / App shell
          │ invokes versioned contracts
          ├──────────────► Writer Engine ──commands──► Notation Engine
          ├──────────────► Sound Engine  ◄─score/timeline─┘
          └──────────────► Video Engine  ◄─layout/timing/score revision─┘
```

Sound and Video are therefore active engines with their own responsibilities,
not passive Notation Engine submodules. Their shared dependency is the
canonical Notation Engine output, while the host owns orchestration, job
lifecycle, revision locking, online transport and final delivery.

The Web and App adapters must therefore be tested against the same fixtures and
command scripts. A feature is not complete when it works only in the browser;
it is complete when the shared Engine contract works through both host adapters.

### 1.2 Writer-to-Notation interaction contract

Writer-to-Notation communication is command-based rather than field-based. The
minimum request/result shape is:

```text
Writer intent → ScoreCommand + stable target IDs
             → Notation Engine applyCommand/applyTransaction
             → { score, applied, diagnostics }
             → WriterHistory and UI state
```

Writer may keep selection, cursor, undo labels and draft metadata. It must pass
the selected source IDs and authoring context explicitly. Notation Engine must
not read DOM nodes, browser events, React/native view state, localStorage or
WriterHistory. Rejected edits must return the original score and diagnostics;
accepted edits must be the only source for the next Writer document state.

This contract is also the integration boundary for future app clients. A Web
client and a native client may render different controls, but the same command
against the same `ScoreDocument` must produce equivalent score structure,
diagnostics, stable IDs, layout inputs and playback timing.

### Owner decision on export/transpose boundary

The current boundary remains Option A: `exportScore` is an Engine data dispatcher,
while PDF/PNG generation, printing, export workflow and `ScoreHistory` remain
host-owned. There is no `ScoreHistory` in the Notation Engine public contract.

## 2. Boundary and current truth

```text
Web/App host ── routing/files/online jobs/revision lock ──┐
Writer ── UI/selection/authoring/WriterHistory ───────────┼─> Notation Engine
Sound ── MIDI/instruments/audio render/export ────────────┤   canonical score,
Video ── composition/animation/video export ──────────────┘   timing and layout
```

There is one intended canonical implementation, but the repository is not yet
single-engine-clean: `Website/Web/Web/notation-engine.js` remains an active
legacy migration module for Editor blank-score/edit compatibility. The published
`notation-engine-public.js` has now been rebuilt from canonical TypeScript, but
legacy consumer removal and the no-reference retirement gate are still open.

## 3. Curated public API

The generated surface currently contains 361 exports. The evidence table and
full export classification are in `Engine-Code-Inventory.md`; `PUBLIC_SURFACE.md`
is generated from `dist/**/*.d.ts` and must stay synchronized.

| Area | Curated public names/status |
|---|---|
| Score/model | `ScoreDocument`, builders, `Fraction`, `WrittenDuration`, `validateScore`, serialization, diagnostics |
| Read/import | `readMusicFile`/`readScore` and the documented format readers |
| Create/edit | `createScore`, `ScoreCommand`, `EditResult`, `applyCommand`, `applyTransaction` implemented; host consumer migration remains open |
| Timing | `duration`, `timingPosition`, `addTimingPositions`, `effectiveTimingDuration` implemented in Stage 3 |
| Layout/render | `layoutScore`, `renderScore`, page/system SVG, cursor map and hit-test APIs |
| Playback/export | `buildPlaybackTimeline`, `exportMusicXml`, `exportMidi`, `exportScore` |
| Glyphs | `createGlyphLibrary` and documented glyph accessors |

The current `src/index.ts` still uses 18 `export *` declarations. A future
named-export curation must be driven by the inventory and public signatures; it
is not authorized in this docs-only task.

## 4. Phases and honest gates

### Phase 0 — canonical foundation (complete with open retirement gate)

Canonical TypeScript source, model, readers, layout, rendering, playback,
export, diagnostics, tests and Bravura assets exist. The old Phase 0 statement
that no legacy implementation exists is false and has been removed.

### Phase 1 — score, readers, notation output (implemented; coverage remains open)

The declared MusicXML/MXL, MuseScore, ABC, MEI and bounded MIDI paths, semantic
model, deterministic layout/SVG, playback timeline, diagnostics and export data
services are implemented. Accuracy gaps remain listed in §5.

### Phase 2 — design (complete, 2026-12-27)

The single-engine ownership boundary, stable IDs, diagnostics, Writer-owned
history, parity strategy and adapter cleanup are approved.

### Phase 3 — typed edit/timing migration (implementation present; gate open)

`applyCommand`, `applyTransaction`, timing helpers, immutable results, stable IDs
and rollback tests are present. Remaining work is `createScore` compatibility,
legacy/new mutation/SVG/timeline parity, and switching all active consumers and
Writer tests. The current verification gate is red only because a Plan/DOC count
assertion still expects stale numbers.

### Phase 4 — consumer migration (planned, owner review required)

Move authoring intent/selection orchestration from `notation-editor.js` into
Writer Engine. Keep WriterHistory host-owned. Switch Editor and Writer tests to
canonical APIs. Do not rebuild the public bundle in this phase.



### 4.1 Current implementation contract

The canonical score contract is immutable at the API boundary: an edit receives a
`ScoreDocument` and returns `{ score, diagnostics, applied }`. A rejected command
returns the original score by identity and an error diagnostic. A transaction is
all-or-nothing; it must not leave a partially edited bar or silently discard an
unsupported field. Bar duration must remain equal to the measure time signature,
or the operation is rejected with a diagnostic.

Stable IDs are part of the host contract. An unchanged event keeps its `sourceId`
through an edit; a newly created event receives a deterministic ID derived from
its command context; deleted IDs do not reappear accidentally. Writer selection
may use those IDs, but selection state is not stored in the Engine document.

The current Stage 3 typed API is narrower than the final owner-requested command
set. The following operations remain a migration checklist: insert/replace/delete
note, rest and chord; accidental; tie; slur; beam; tuplet; articulation; add
measure; add voice; and transpose. Each needs a direct unit test, an immutable
result test, an invalid-input diagnostic test, and a bar-duration invariant test.

### 4.2 Reader and output contract

`readMusicFile`/`readScore` must identify the declared format, return a canonical
document or a null document with diagnostics, and enforce input/archive limits.
Format-specific readers remain bounded subsets; a supported subset is not a claim
of full-format fidelity. `layoutScore` and `renderScore` consume the canonical
document, preserve stable source IDs, and return deterministic geometry/SVG.
`buildPlaybackTimeline` consumes the same semantic timing and must not reparse the
source file. `exportMusicXml` and `exportMidi` are Engine data services; print,
download, rasterization and UI workflows remain host-owned.

### 4.3 Verification matrix

| Gate | Evidence required | Current state |
|---|---|---|
| Type/build | `npm run typecheck`, `npm run build` | existing Engine gate; rerun after docs gate is green |
| Unit/fixture suite | clean `npm run verify` from empty `dist/` | 965/965 passed; 0 failures |
| Public surface | generated `PUBLIC_SURFACE.md` matches `dist/**/*.d.ts` | 361 exports measured; curation is planned |
| Edit API | command/transaction, immutable result, rollback, diagnostic, stable-ID tests | Stage 3 implementation present; consumer parity open |
| Format readers | declared fixtures, loss diagnostics, bounded input tests | implemented bounded subsets |
| SVG/playback parity | same input/options and same command script compared with legacy before removal | planned; required before Phase 5 |
| Browser artifact | approved build and byte parity with canonical browser output | stale; rebuild forbidden until owner approval |

### 4.4 Non-goals for this Plan

This Plan does not authorize changes to Writer UI behavior, Web routing, Sound
synthesis, Video composition, public-bundle generation, source deletion, branch
cleanup, or Plan-S8 policy. It also does not treat deterministic SVG as proof of
musical correctness; reference-score review and oracle evidence remain separate.

### Phase 5 — legacy removal and release (owner approval required)

After parity and consumer migration pass: delete the legacy Web module, remove
exact filename/cache-busting references, rebuild the approved public bundle, run
clean Engine/Writer/Web suites, and add the no-reference/file-existence guard.
Until then, legacy files remain protected.

## 5. Open work — ထပ်လုပ်သင့်တဲ့အရာများ

- Keep the Plan/DOC test-count consistency gate green after future changes.
- Integrate the implemented canonical `createScore` into the Create setup and
  add consumer parity coverage with the current host workflow.
- Complete parity tests using the same command script against legacy and canonical
  paths, comparing score, SVG/source IDs and playback timeline.
- Decide the curated named-export surface; no low-level helper is deleted without
  the proof policy in `Engine-Code-Inventory.md`.
- Split large layout/reader hotspots only as behavior-preserving refactors;
  acceptance is byte-identical corpus SVG and unchanged diagnostics/timing.
- Review glyph-sheet freshness, guitar chord barre coverage, Writer drum-score
  reproduction, the Wolf oracle gap, stale public bundle, and branch cleanup.
- Keep `Plan-S8-Edit-Export-Comparison.md` unchanged unless the owner explicitly
  changes that decision. Export data APIs are shipped and remain public.

## 6. Retirement/deletion schedule and proof

Each deletion needs a separate owner-approved step:

1. Prove each legacy consumer and replacement mapping in
   `Single-Engine-Inventory.md`.
2. Add/execute parity tests before changing consumers.
3. Migrate Editor and Writer tests to canonical APIs.
4. Verify no active runtime import or cache-busting reference remains.
5. Delete the legacy module only after owner approval.
6. Rebuild the public bundle only after owner approval and verify byte parity.
7. Run clean Engine/Writer/Web suites and confirm no legacy file/reference.

No current `src/`, test, script or fixture is a deletion candidate from this
Plan. `BRANCH_AUDIT.md` remains until the owner decides on the old branches.

## 7. Evidence and document map

- `Engine-Code-Inventory.md`: measured module/public-surface/duplicate/hotspot
  inventory and delete-proof policy.
- `Hardening-Log-2026-12.md`: dated hardening log moved verbatim from this Plan.
- `PUBLIC_SURFACE.md`: generated 359-export surface.
- `Single-Engine-Inventory.md`: eight legacy API mappings and active consumers.
- `Single-Engine-Design.md`: approved Stage 2 ownership/design boundary.
- `STALE_PUBLIC_BUNDLE.md`: public bundle freshness evidence.
- `API.md`, `INTEGRATION_CONTRACT.md`, `FORMAT_SUPPORT.md`, `RELEASE.md`: living
  contract/support/release references.

The Burmese planning anchor remains: **ထပ်လုပ်သင့်တဲ့အရာများ**. Historical
hardening entries are preserved verbatim in the linked log rather than silently
rewritten.

## 8. Phase exit criteria

### 8.1 Phase 3 exit criteria

Phase 3 may close only when the typed API is usable without a legacy history
wrapper. The required evidence is:

1. A blank canonical score can be created through the approved compatibility
   entry point, or the Plan explicitly records why the entry point is deferred.
2. Insert, replace, delete, transpose, add-measure and add-voice commands have
   immutable-result tests and invalid-input diagnostics.
3. A transaction with one failing command returns the original score and does
   not mutate any object reachable from that score.
4. Stable IDs survive an unchanged event through command, layout, hit-test and
   playback-timeline generation.
5. Timing helpers use exact fractions for tuplets and reject malformed ratios.
6. The public surface document is regenerated from the same clean build used by
   the test run, with no undocumented newly exported compatibility alias.

### 8.2 Phase 4 exit criteria

Consumer migration is complete only after every active runtime import of the
legacy Web module has a canonical replacement. The migration owner must record
each call site, input adapter, output adapter and intentional behavior change.
Editor selection and cursor policy may remain in the host; score mutation and
score validation may not remain split between host and Engine.

The Editor migration sequence is deliberately ordered:

1. Add a canonical adapter for the current Writer/Editor score shape.
2. Replace blank-score creation and timing reads behind one host adapter.
3. Replace validation and mutation calls with typed Engine calls.
4. Compare rendered SVG, source IDs and diagnostics on representative scores.
5. Switch the Editor import and remove only the now-unused adapter branch.
6. Run Editor smoke checks without rebuilding the protected public bundle.

The Writer migration sequence is separate because `WriterHistory` remains host
owned. First switch the parity test to canonical construction, then switch
authoring orchestration, and only then remove any legacy conversion that is no
longer required. Undo/redo behavior must remain a Writer test, not an Engine
history implementation.

### 8.3 Phase 5 exit criteria

Phase 5 requires owner approval in the task conversation. Approval must name the
legacy module and bundle artifacts being removed or rebuilt. Before deletion,
the following evidence must be attached to the change:

- repository-wide static search for the exact legacy filename;
- runtime/dynamic import search and cache-busting search;
- Editor and Writer parity results;
- clean Engine, Writer and Web test results;
- public bundle build input hash and output hash;
- a file-existence guard proving the retired legacy module is absent;
- a rollback note identifying the last known-good canonical build.

No approval is implied by a green Engine-only suite. A green Engine suite proves
the canonical package, not that every host has migrated.

## 9. Parity and evidence matrix

| Contract | Legacy observation | Canonical evidence | Migration owner |
|---|---|---|---|
| Blank score | Web module `createScore` | planned `createScore` or documented adapter | Editor/Writer |
| Timing | legacy fraction/tuplet helpers | exact timing helpers and rejection diagnostics | Engine + Writer |
| Validation | host-shaped diagnostics | `validateScore(ScoreDocument)` | Engine |
| Single command | history-shaped command | `applyCommand` immutable result | Writer |
| Transaction | history wrapper | `applyTransaction` atomic result | Writer |
| Render | legacy/public SVG | canonical SVG with stable source IDs | Engine + Web |
| Hit test | host interaction coordinates | canonical hit-test result | Editor |
| Playback | host-derived timing | canonical playback timeline | Sound |
| MusicXML | host export path | `exportMusicXml` data service | Writer |
| MIDI | host export path | `exportMidi` data service | Sound/Writer |

Parity is not byte equality for every intentionally changed serialization field.
The comparison report must classify each difference as equivalent, deliberate,
lossy-with-diagnostic, or unexplained. Unexplained differences block migration.

## 10. Risk register and mitigations

**R1 — two score shapes remain active.** Mitigation: keep adapters at the host
boundary, mark each field conversion, and forbid a second mutation authority.

**R2 — public export drift.** Mitigation: regenerate `PUBLIC_SURFACE.md` from a
clean build, review named exports, and do not delete an export based only on a
repository search.

**R3 — reader hotspot regression.** Mitigation: split one module at a time and
compare corpus diagnostics, semantic counts, SVG source IDs and output hashes.

**R4 — stale browser artifact.** Mitigation: leave the artifact protected until
the owner approves rebuild; record source/output hashes when the gate opens.

**R5 — history leakage into the Engine.** Mitigation: keep `WriterHistory` in
Writer and test undo/redo at the host boundary.

**R6 — misleading green counts.** Mitigation: clean `dist` before verify, keep
historical counts labeled, and report the exact discovered/pass/fail totals.

## 11. Definition of done

The single-engine goal is done when the repository has one active implementation,
all active consumers use the canonical public API, parity reports have no
unexplained differences, the public bundle is rebuilt from that implementation,
and the legacy module/file-reference guard passes. The goal is not done merely
because `src/` has one intended TypeScript tree.

Until those conditions hold, this Plan must continue to say: one canonical
Engine exists, but the repository still contains a protected legacy runtime
module and a stale generated public bundle. That wording is the authoritative
answer for current status.


## 16. Stage 4 completion — one active Notation Engine (2026-12-29)

The Editor consumer migration is complete for the previously split eight-symbol surface. `notation-editor.js` no longer imports the legacy Web bundle. It resolves `createScore`, exact timing helpers and `validateScore` from the canonical `MSharingNotationEngine` browser API. Editor mutations now pass through a typed compatibility boundary that converts the host view document to `ScoreDocument`, calls canonical `applyCommand` / `applyTransaction`, converts the result back for the host-owned `WriterHistory`, and preserves canonical diagnostics and atomic failure behavior.

The obsolete `Website/Web/Web/notation-engine.js` runtime was removed. `Website/Web/Web/notation-engine-public.js` remains the only browser notation Engine asset and is generated from the canonical TypeScript Engine. `WriterHistory` is not a second notation Engine: it remains the host-owned undo/redo workflow around immutable canonical Engine results.

The gate is supported by clean canonical verification at 965/965, the Writer parity and host contract suite at 24/24, the Editor Bottom Bar and Side Bar browser contracts, and a static test asserting that the legacy bundle path is absent and the canonical public bundle exposes `MSharingNotationEngine`. The existing broad Open browser flow still has the previously known stale-draft race at line 209 (`['G']` versus expected `['G','F']`); this remains separate from the Engine migration and is not claimed fixed here.

The public browser-bundle freshness/rebuild issue remains a separate release task. It does not create a second active Engine runtime: until refreshed, the deployed browser artifact must continue to be treated as the canonical bundle under its existing release policy.
