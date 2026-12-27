# Notation Editor — Layout Audit and Plan

**Step:** 1 of N — audit and plan only  
**Status:** NOT STARTED  
**Base:** `main`, latest audited commit `9fce09ea`  
**Scope:** `Website/Web/Web/notation-editor.html`, `notation-editor.js`, `writer-notation-workspace.js`, `writer-notation-workspace.css`, `styles.css`, and Notation Editor documentation/plans.  
**Implementation gate:** Do not implement any step until the owner replies **“ready” for a named step**.

> This document records the current implementation and an owner-empty plan. It does not choose the Side Bar contents, side, open/close policy, collapse policy, or replacement inventory for the existing Header or Bottom Bar.

## 1. Audit boundary and source of truth

The current source files and current Writer parity tests are authoritative for this audit. Older historical entries in `Website/Web/Web Plan/plan.md` and `Website/Web/Web Doc/DOC.md` describe earlier or superseded renderer paths in places; for example, older entries mention `engraveScore`, `renderSvg`, or a removed standalone integration. The current Editor source instead loads `MSharingNotationEngine` from the public browser bundle and calls the APIs listed in §5.

The requested layout change is not authorized in this step. In particular, the notation area must remain exactly as it is now, the shared workspace must not be edited, Writer behavior must not change, `Website/Notation/Notation Engine/src/` must not be edited, and `Website/Web/Web/notation-engine-public.js` must not be rebuilt.

## 2. Current layout

### 2.1 Page construction

| Area | Current construction | File and lines |
|---|---|---|
| Global Web shell | `notation-editor.html` supplies the document language, viewport, global site Header, theme script, public Engine bundle, glyph bundle, Editor module, and one empty workspace root. | `Website/Web/Web/notation-editor.html:1-14`, `16-40` |
| Global Header | The page shell provides the fixed site Header and primary navigation; the Editor workspace is mounted below it. The task does not authorize changes to this Header. | `notation-editor.html:16-38`; global positioning `styles.css:3-18` |
| Workspace root | The page provides `<main class="notation-editor-page" data-writer-workspace></main>`. | `notation-editor.html:39` |
| Workspace markup | `createNotationWorkspaceMarkup()` returns one semantic workspace `<section>`, its Header, score surface, and Bottom Bar. | `writer-notation-workspace.js:48-131` |
| Header | The shared function creates the Back button, 36 toolbar controls in 9 groups, status live region, Settings dialog, and Export dialog. | `writer-notation-workspace.js:65-111`; control definitions `:7-44`; grouping `:46-64` |
| Notation area | The shared function creates the score surface and empty page container; `setNotation()` later replaces page children with Engine-produced SVG articles. | Markup `writer-notation-workspace.js:112-114`; mount API `:287-301` |
| Bottom Bar | The shared function creates the label, Play/Pause/Stop transport group, and sound-status live region. | `writer-notation-workspace.js:115-130` |
| Mount and event wiring | `mountNotationWorkspace()` writes the markup, delegates Header, dialog, transport, score-hit, measure-select, source-select, pitch, octave, and swing events, and exposes `setState()`/`setNotation()`. | `writer-notation-workspace.js:133-217`, `:219-305` |
| Editor host | `notation-editor.js` finds the root and mounts the shared workspace with Editor callbacks for back, controls, export, transport, selections, and score hits. | `notation-editor.js:23-27`, `:94-113` |

### 2.2 Shared versus Editor-only boundary

**Shared workspace boundary.** `writer-notation-workspace.js` and `.css` are Writer Engine-owned source files mirrored byte-for-byte into `Website/Web/Web/`. The Writer parity test explicitly compares those files and the related adapter/history/output files. The shared workspace owns markup, control metadata, delegated DOM events, state reflection, selection highlighting, score-page insertion, and the fixed Header/Bottom Bar layout. It does not own the score document, Engine calls, edit commands, persistence, or export implementation.

**Editor-only boundary.** `notation-editor.js` owns the Editor document model and state (`:23-79`), setup-to-score creation (`:264-366`), selection/insertion behavior (`:115-257`, `:819-944`), rendering orchestration (`:486-559`), local draft persistence (`:561-568`), history execution (`:570-645`), exports (`:668-809`), transport/playback state, and Editor control dispatch (`:1105` onward). The Editor passes behavior into the shared workspace through the callbacks at `:94-113`; the workspace does not import the Editor.

**History boundary.** Edit history is not a Notation Engine UI feature or a standalone Engine-owned Editor history surface. The current Editor creates `WriterHistory` at `notation-editor.js:340-345`, executes commands through `executeHistoryCommand()` and `executeHistoryTransaction()` at `:572-600`, and performs undo/redo in `changeHistory()` at `:602-611`. `writer-history.js:1-60` implements past/present/future state; `writer-history.js:62-71` also provides a Writer-side Engine `transposeScore()` command helper. Editor transpose wraps `transposeWriterDocument()` in local `WriterHistory` at `notation-editor.js:613-645`. The command semantics are applied through imported `applyHistoryCommand`/`applyHistoryTransaction` at `notation-editor.js:1-10` and the Writer adapter.

### 2.3 Current CSS layout

- The global body is at least 320px wide, has the global Header offset, and uses theme variables for surface, page, ink, muted ink, border, and accent colors: `styles.css:3-6`.
- The shared workspace Header is fixed immediately below the global Header (`top: var(--header-height)`), full width, 42px high, flex-based, and horizontally clipped/scrollable through its control strip: `writer-notation-workspace.css:1-15`.
- The score surface begins below that 42px workspace Header with `margin-top: 42px`; it reserves Bottom Bar space through bottom padding including the safe-area inset: `writer-notation-workspace.css:23-25`.
- Score pages use a centered CSS grid, with each page capped at `min(100%, 880px)`: `writer-notation-workspace.css:25-27`.
- Continuous view changes the page width to 100% and permits horizontal SVG overflow while retaining the same score surface: `writer-notation-workspace.css:33-34`.
- The Bottom Bar is fixed to the viewport bottom, 32px plus safe-area inset, with a flex layout: `writer-notation-workspace.css:35-43`.
- The shared workspace has one dedicated narrow breakpoint at 680px. It reduces control group spacing and score-surface horizontal padding but keeps the Header control strip horizontally scrollable; it does not add a Side Bar or choose a mobile drawer: `writer-notation-workspace.css:44-49`.
- Global Web breakpoints are 1100px, 820px, and 640px. They affect the site shell and other Web layouts; none defines a Notation Editor Side Bar: `styles.css:121-123`.

## 3. Header inventory

The existing Header is shared workspace markup. The owner has not supplied a replacement/augmentation inventory, so the owner column is intentionally empty. No item below is a decision to change it.

| Current item | Current behavior / handler / Engine relationship | Owner items |
|---|---|---|
| Back to Notation Lab | Delegated by `mountNotationWorkspace()` to `handlers.onBack`; Editor assigns `notation-lab.html`. No Engine API. `writer-notation-workspace.js:68-71`, `:166-171`; `notation-editor.js:94-96`. | **EMPTY — owner to fill** |
| Note entry mode | Delegated as `mode-note-entry`; Editor selects note-entry mode. Editor then uses hit testing, staff-pitch helpers, and history commands for edits. `writer-notation-workspace.js:8`, `:178-182`; `notation-editor.js:1105-1115`, `:204-227`. | **EMPTY — owner to fill** |
| Select mode | Delegated as `mode-select`; Editor changes selection mode. It uses `hitTest()` when score clicks reach the Engine path. `writer-notation-workspace.js:9`; `notation-editor.js:234-257`, `:1117+`. | **EMPTY — owner to fill** |
| Chord mode | Toggles same-position note entry; Editor uses local `chordMode` and history-backed insertion. No standalone Engine chord-mode UI API. `writer-notation-workspace.js:10`; `notation-editor.js:217-227`, `:1117-1123`. | **EMPTY — owner to fill** |
| Add bar | Delegated action; Editor creates `add-measure` commands and applies them through local Writer history plus Engine command adapters. `writer-notation-workspace.js:11`; `notation-editor.js:1000-1041`. | **EMPTY — owner to fill** |
| 64th, 32nd, 16th, eighth, quarter, half, whole, dotted-quarter durations | Selects duration and note-entry mode; subsequent insertion is Editor-side and history-backed. Definitions: `writer-notation-workspace.js:12-19`; duration dispatch `notation-editor.js:1105-1115`; insertion `:854-944`. | **EMPTY — owner to fill** |
| Rest | Delegated action; Editor creates a rest event and applies it through history/command adapters. `writer-notation-workspace.js:20`; `notation-editor.js:899-915`. | **EMPTY — owner to fill** |
| Double-flat, flat, natural, sharp, double-sharp | Sets pending alteration; Editor applies pitch alteration to selected/new events through history-backed commands. Definitions: `writer-notation-workspace.js:21-25`; Editor control dispatch begins `notation-editor.js:1105+`. | **EMPTY — owner to fill** |
| Tie | Delegated action; Editor finds adjacent matching notes and writes tie flags through history-backed replace-event commands. `writer-notation-workspace.js:26`; `notation-editor.js:1085-1102`. | **EMPTY — owner to fill** |
| Beam | Delegated action; Editor writes beam markers through history-backed replace-event commands. `writer-notation-workspace.js:27`; `notation-editor.js:1066-1083`. | **EMPTY — owner to fill** |
| Marcato, accent, tenuto, staccato | Delegated articulation actions; Editor writes articulation arrays through history-backed replace-event commands. `writer-notation-workspace.js:28-31`; `notation-editor.js:1053-1065`. | **EMPTY — owner to fill** |
| 3:2 tuplet | Delegated action; Editor writes `{ actual: 3, normal: 2 }` through history-backed replace-event commands. `writer-notation-workspace.js:32`; `notation-editor.js:1066-1083`. | **EMPTY — owner to fill** |
| Slur | Delegated action; Editor writes start/stop flags through history-backed replace-event commands. `writer-notation-workspace.js:33`; `notation-editor.js:1066-1079`. | **EMPTY — owner to fill** |
| Voice 1 / Voice 2 | Updates selected voice; Voice 2 can add a secondary voice through Editor-side history commands. `writer-notation-workspace.js:34-35`; `notation-editor.js:985-998`, control dispatch `:1105+`. | **EMPTY — owner to fill** |
| Settings | Opens the shared Settings dialog; pitch/octave/swing changes call Editor callbacks. The dialog has no direct Engine call. `writer-notation-workspace.js:36`, `:76-98`, `:180-182`; Editor callbacks `notation-editor.js:96-106`. | **EMPTY — owner to fill** |
| Transpose down / up | Delegated actions; Editor wraps Writer adapter `transposeWriterDocument()` and Engine `transposeScore()` in local history. `writer-notation-workspace.js:37-38`; `notation-editor.js:613-645`; adapter `writer-score-adapter.js:419-429`. | **EMPTY — owner to fill** |
| Export | Opens the shared Export dialog; selected format is delegated to Editor. MusicXML and MIDI call Engine exports; PDF/PNG use Engine render APIs plus Writer output helpers. `writer-notation-workspace.js:39`, `:99-110`, `:172-182`; `notation-editor.js:668-809`. | **EMPTY — owner to fill** |
| Undo / Redo | Delegated actions; Editor calls `WriterHistory.undo()`/`redo()` and persists/rerenders. No Engine history API is used as the UI history owner. `writer-notation-workspace.js:40-41`; `notation-editor.js:602-611`, `:1150+`; `writer-history.js:1-60`. | **EMPTY — owner to fill** |
| Page view / Continuous view | Updates Editor `view`; Editor calls Engine `renderScore()` with `layoutMode` and `renderPageSvg()` for pages. `writer-notation-workspace.js:42-43`; `notation-editor.js:486-525`. | **EMPTY — owner to fill** |
| Header status live region | Shared status output controlled by `setState()`; Editor supplies the text. `writer-notation-workspace.js:75`, `:281-284`; `notation-editor.js:531-559`. | **EMPTY — owner to fill** |
| Settings dialog fields: default pitch, octave, swing, Done | Pitch/octave/swing changes are delegated through change listeners; Done closes the native dialog. Editor owns resulting state and playback swing selection. `writer-notation-workspace.js:76-98`, `:212-217`; `notation-editor.js:96-106`. | **EMPTY — owner to fill** |
| Export dialog choices: MusicXML, MIDI, PDF, PNG, Close | Format buttons call `onExport`; Editor performs export. Close is native dialog form submission. `writer-notation-workspace.js:99-110`, `:172-176`; `notation-editor.js:793-809`. | **EMPTY — owner to fill** |

## 4. Bottom Bar inventory

The Bottom Bar already exists and is shared workspace markup. No owner-provided new inventory is assumed.

| Current item | Current behavior / handler / Engine relationship | Owner items |
|---|---|---|
| “Notation Editor” label | Static label; no handler or Engine API. `writer-notation-workspace.js:115-117`. | **EMPTY — owner to fill** |
| Play | Delegated transport action to Editor `handleTransport("play")`; Editor uses Sound Engine playback prepared from Engine timing/timeline data. `writer-notation-workspace.js:117-120`, `:184-188`; Editor transport code and timeline preparation, including `buildPlaybackTimeline()`, `notation-editor.js:502-505` and transport handlers after `:1120`. | **EMPTY — owner to fill** |
| Pause | Delegated transport action to Editor; button is disabled until playing. Sound Engine owns audio lifecycle, not the workspace markup. `writer-notation-workspace.js:121-123`, `:267-277`. | **EMPTY — owner to fill** |
| Stop | Delegated transport action to Editor; disabled unless playing or paused. `writer-notation-workspace.js:124-126`, `:267-277`. | **EMPTY — owner to fill** |
| Sound status live region | Editor supplies loading/playback/error text through `setState()`; no direct Engine call in the workspace. `writer-notation-workspace.js:128`, `:278-280`; Editor state `notation-editor.js:38-43`, `:531-559`. | **EMPTY — owner to fill** |

## 5. Existing Engine APIs and integration boundary

### 5.1 APIs already used or available to a future Side Bar

The current Editor uses these public Engine bundle APIs directly or through the adapter:

| API | Current use / Side Bar relevance | Evidence |
|---|---|---|
| `readMusicFile` | Reads local notation bytes through `readNotationFile`; the adapter canonicalizes the result. | `notation-file.js:16-47`, especially `:26`; Editor local-open path. |
| `renderScore` | Produces layout, pages, and source map from a canonical score. A Side Bar may consume selection/layout state but must not create a second renderer. | `notation-editor.js:492-500`, `:706-711`. |
| `renderPageSvg` | Produces the SVG for a selected page/continuous system. | `notation-editor.js:512-516`, `:712-717`. |
| `hitTest` | Maps score coordinates to measures, events, and chord symbols. | `notation-editor.js:234-257`. |
| `buildPlaybackTimeline` | Builds playback timing data from canonical score and swing options. | `notation-editor.js:502-505`. |
| `buildCursorMap` | Builds staff cursor mappings for playback/edit cursor display. | `notation-editor.js:502-506`. |
| `pitchAtStaffY` | Converts a staff Y position to a pitch during note insertion. | `notation-editor.js:410-417`. |
| `drumDisplayForPitch`, `drumKeyForPitch`, `midiToPitch` | Resolves percussion display and sounding pitch during Editor insertion. | `notation-editor.js:419-425`, `:894-907`. |
| `exportMusicXml`, `exportMidi` | Produces MusicXML text and MIDI bytes. | `notation-editor.js:673-700`. |
| `transposeScore` | Engine transformation called indirectly by `transposeWriterDocument()`; there is no standalone Editor `transpose` API call in current code. | `writer-score-adapter.js:419-429`; `notation-editor.js:625`. |
| score construction/validation helpers | `createScore`, `validateScore`, timing helpers are imported or used by Editor-side setup and edit paths; canonical conversion uses `make*` constructors in the Writer adapter. | `notation-editor.js:1-10`, `:283-337`; `writer-score-adapter.js:375-416`. |

### 5.2 What a Side Bar must not assume

- The Engine does not own the Side Bar, its open/close state, focus management, or responsive layout.
- Edit history is not a ready-made Engine UI API in the current Editor boundary. History is local `WriterHistory` plus Editor command application and persistence, as documented in §2.2.
- A Side Bar must not invent a second score model, parser, renderer, or history stack. It should receive explicit Editor state/callbacks or call only approved public APIs through the existing host boundary.
- `exportScore` is an Editor function, not an Engine API. Engine export functions are `exportMusicXml` and `exportMidi`; PDF/PNG are Editor output flows around Engine-rendered SVG and Writer output helpers.

## 6. Safe Side Bar attachment and Writer regression surface

### 6.1 Safe attachment options

The safest attachment point is Editor-only composition around the existing workspace root or an Editor-only wrapper/region in `notation-editor.html`, provided that the existing score surface DOM, workspace mount contract, fixed Header geometry, Bottom Bar geometry, and shared workspace file parity remain unchanged. A future implementation should attach the Side Bar using Editor-only markup/CSS selectors or an explicitly approved Editor-only shell, not by silently adding Writer-specific assumptions to `writer-notation-workspace.js` or `.css`.

The plan must preserve the current score surface as the notation area. A Side Bar must not resize, replace, reparent, or overlay the Engine score pages without an owner-approved layout decision and a visual regression check. Any fixed or overlay panel must account for the existing global Header, workspace Header, score surface top margin, Bottom Bar safe-area padding, keyboard focus, and horizontal overflow.

### 6.2 What shared changes could break

Changing shared workspace markup can break the exact 36-control order, dialogs, transport selectors, live-region selectors, delegated event selectors, state reflection, score-page insertion, and Editor host callbacks. Changing shared CSS can break fixed positioning, 42px Header geometry, 32px Bottom Bar geometry, A4 page sizing, continuous view overflow, selection overlays, and narrow-screen horizontal access.

Changing the shared Writer source without updating its Web mirror fails byte-level parity. Changing only the Web mirror also fails parity and can create a production/source mismatch. Adding an Editor-only Side Bar inside the shared source without an approved Writer contract would change Writer behavior and violate the requested scope.

### 6.3 Pages/tests to re-check before any future implementation

- `Website/Writer/Writer Engine/test/notation-workspace.test.mjs:13-26` — Writer source/Web mirror byte identity for workspace JS/CSS, adapter, history, and output files.
- Same test `:29-53` — exact Header control order/count and dialogs.
- Same test `:55-89` — score surface, Engine render contract, A4 page sizing, and Page/Continuous behavior.
- Same test `:91-124` — Bottom Bar structure, fixed geometry, Header pinning, theme tokens, and horizontal scrolling.
- Same test `:126-169` — Editor host callback, history, insertion, transpose, and export contracts.
- Same test `:171-198` — Notation Lab local-file handoff and public Engine render integration.
- Same test `:439-452` — Editor transport preload/cursor contracts.
- `Website/Web/test-notation-open-browser.mjs` — Chromium flow covering local format opening, Page/Continuous view, setup-created scores, measure editing, modes, drum mapping, keyboard entry, transpose history, and MusicXML/MIDI/PNG export.
- `Website/Web/Web/notation-lab.js:55`, `:141` — Writer-style Notation Lab handoff/navigation into `notation-editor.html`.
- `Website/Web/Web/notation-editor.html:8-13`, `:16-40` — route asset loading, global Header, and workspace root.
- `Website/Web/Web/notation-editor.js:94-113` — Editor mount callback contract.
- `Website/Web/Web/writer-notation-workspace.js:133-305` — all shared delegated events and state/render APIs.
- The current Notation Lab, Notation Editor, and any route that loads the mirrored workspace assets should receive a visual/static smoke check. The repository search found the active workspace mount in the Editor and the Writer source/mirror parity test; it did not find a second current Web page mounting this workspace.

## 7. Side Bar owner-empty requirements and open decisions

The owner has not specified the Side Bar contents. The following are requirements/questions to resolve, not implementation decisions.

| Decision area | Current plan state |
|---|---|
| Contents and control groups | **EMPTY — owner to fill; do not invent.** |
| Attachment location | **EMPTY — owner to approve an Editor-only wrapper or another exact attachment point.** |
| Side | **EMPTY — left/right not selected.** |
| Open/close trigger | **EMPTY — owner to define trigger, default state, Escape behavior, outside-click behavior, and whether state persists.** |
| Collapsible behavior | **EMPTY — owner to define whether it is fixed, collapsible, resizable, or permanently visible.** |
| Desktop behavior | **EMPTY — owner to define width, overlay versus reflow, score obstruction policy, and breakpoint.** |
| Phone behavior | **EMPTY — owner to define drawer/bottom sheet/overlay/reflow behavior, gesture policy, and narrow breakpoint.** |
| Keyboard and focus | Must define keyboard trigger, tab order, focus destination on open, focus return on close, Escape handling, and behavior when a control becomes unavailable. **Owner decision required.** |
| ARIA and landmarks | Must define the Side Bar label, landmark/region semantics, expanded state, controlled-by relationship, dialog/drawer semantics if modal, and live-status behavior. **Owner decision required.** |
| RTL | Must define whether placement, chevrons, ordering, and resize affordances mirror under `dir="rtl"`. Use logical CSS properties; do not assume left means visual start. **Owner decision required.** |
| Burmese | Must define translated labels, font/line-height constraints, wrapping/truncation policy, and whether `lang="my"`/mixed-language labels are needed. **Owner decision required.** |
| Existing Header/Bottom Bar inventory | **EMPTY — owner to specify whether current items remain, move, or are supplemented.** |
| State/history integration | **EMPTY — owner to identify which controls read selection/document state and which create history entries.** |

## 8. Risks

1. **Writer sharing/parity risk.** The workspace JS/CSS is mirrored byte-for-byte. A seemingly Editor-only change to shared files can break Writer parity and alter Writer behavior.
2. **Layout regression risk.** The score surface depends on fixed offsets and reserved Bottom Bar padding. A Side Bar that changes the root display model or page width can alter A4 rendering, continuous view, hit coordinates, or scroll behavior.
3. **Control contract risk.** The current delegated selectors and exact control IDs are exercised by tests and by `notation-editor.js`; changing markup can silently disconnect callbacks or accessibility state.
4. **Engine boundary risk.** A Side Bar must not add a Web parser, duplicate renderer, or independent score model. Existing Engine APIs should be consumed through the current Editor host boundary.
5. **History risk.** A Side Bar action that mutates document state must use the existing Editor/Writer history path. A second local stack would make Undo/Redo and draft persistence inconsistent.
6. **Focus/accessibility risk.** Fixed bars, dialogs, a future drawer, and the scrollable Header must have a deliberate tab/focus model. Native dialog behavior must not be accidentally replaced by an inaccessible overlay.
7. **RTL/Burmese risk.** Hard-coded physical left/right placement and English-sized controls may fail when labels or direction change. These are unresolved owner requirements, not choices made by this plan.
8. **Documentation drift risk.** Historical plan/doc sections contain superseded renderer claims. Future implementation evidence must cite current source and current tests, not copy obsolete API names.
9. **Test-environment risk.** The browser test requires Chromium and Node WebSocket/CDP support; Engine verification rebuilds `dist` by design. Test results must distinguish source changes from generated verification artifacts and must be followed by a clean status/diff audit.

## 9. Owner questions required before Step 2

1. What exact items belong in the Header after this layout work: keep all current controls, remove any, move any to the Side Bar, or add new controls?
2. What exact items belong in the Bottom Bar: keep the current label, Play/Pause/Stop, and sound status, or change any of them?
3. What exact items belong in the new Side Bar, in order and grouped how? Please provide labels, icons if required, and action/state expectations.
4. Should the Side Bar attach inside the Editor page shell, around the existing shared workspace, or at another exact Editor-only location?
5. Is the Side Bar on the left or right in LTR? Should it mirror in RTL?
6. Is it always visible, collapsible, resizable, or an overlay? What is its initial state?
7. What opens and closes it? Should Escape close it? Should outside click close it? Where does focus go on open and where does it return on close?
8. Should open/closed state persist across reloads or sessions?
9. On desktop, should the Side Bar reflow the score area or overlay it? What width/minimum width is approved?
10. On phone, should it be a drawer, bottom sheet, overlay, or reflowed region? At what breakpoint? Must the score remain fully usable while it is open?
11. Which Side Bar actions are view-only, which change selection, and which mutate the document?
12. For mutating actions, what exact history label and Undo/Redo behavior is expected? Should changes be one command or a transaction?
13. Should Side Bar state be included in the local draft, or only document state remains persisted?
14. Which existing Engine APIs should be exposed in the Side Bar, if any? Are any missing APIs explicitly out of scope for this step?
15. What are the required keyboard shortcuts and tab order across the global Header, workspace Header, Side Bar, score, dialogs, and Bottom Bar?
16. What Side Bar landmark name and ARIA contract is approved (`aside`, labeled region, modal dialog/drawer, `aria-expanded`, `aria-controls`, and live status)?
17. What English labels and Burmese translations should be used? Should Burmese be supported as a page language, mixed labels, or only future-ready styling?
18. What RTL acceptance check is required for placement, order, icons, keyboard navigation, and resize affordances?
19. Which viewport sizes and browsers must be used for visual verification?
20. Is implementation allowed to add an Editor-only stylesheet/file, or must all layout changes stay inside the currently scoped files?
21. Does the owner want a separate named implementation step for shell attachment, Side Bar structure, controls, responsive behavior, accessibility, and regression verification?

## 10. Independently verifiable implementation steps

The owner authorized the simple Editor-only Side Bar shell. The shell is
implemented and verified; its contents remain owner-empty. Any later content or
behavior change still requires the owner’s exact **“ready”** reply for its named
step before implementation begins.

1. **NOT STARTED — Owner contract capture.** Record approved Header, Bottom Bar, Side Bar inventory, attachment, responsive, accessibility, RTL, and Burmese decisions. Verify every owner question in §9 has an answer.
2. **IMPLEMENTED — Editor-only shell attachment.** Added the empty shell only to `notation-editor.html`, with Editor-only `notation-editor-sidebar.js` and `notation-editor-sidebar.css`. It is not mounted on `notation-lab`, does not change the shared workspace source/mirror, and does not resize or reparent the score surface. Verified with `test-notation-sidebar-browser.mjs` and the Writer byte-parity test.
3. **NOT STARTED — Side Bar structure and owner-approved controls.** Implement only the supplied inventory and labels. Verify control IDs, accessible names, focus order, open/close state, and no invented controls with a dedicated static/browser assertion.
4. **IMPLEMENTED — Empty-shell desktop/phone geometry.** The shell is a fixed overlay below the workspace Header and above the Bottom Bar; desktop uses an expanded panel/collapsed rail, phone uses a drawer/backdrop, and the score page geometry remains unchanged. Owner-approved contents and final layout policy remain open.
5. **IMPLEMENTED — Empty-shell keyboard/focus/ARIA.** The shell has an `aside` landmark, title, `aria-controls`, `aria-expanded`, Escape handling, focus return, and backdrop close. This is only the shell contract; future controls still need owner requirements.
6. **IMPLEMENTED — Empty-shell RTL baseline.** The shell mirrors to the right in `dir="rtl"`. Burmese labels, translations and final localization policy remain owner-empty.
7. **NOT STARTED — Side Bar structure and owner-approved controls.** Implement only the supplied inventory and labels. Verify control IDs, accessible names, focus order, open/close state, and no invented controls with a dedicated static/browser assertion.
8. **NOT STARTED — State/history/API integration.** Connect only approved controls through existing Editor state, Engine APIs, Writer adapter, and WriterHistory boundaries. Verify document mutations, diagnostics, persistence, and Undo/Redo semantics against named controls.
9. **NOT STARTED — Regression verification.** Run the relevant Web browser tests, Writer workspace parity/contract tests, Notation Engine verification after an empty `dist`, static syntax checks, and desktop/phone/RTL/Burmese visual checks. Confirm only approved files changed.
10. **NOT STARTED — Documentation and release audit.** Update the approved documentation with changed files, evidence, remaining limits, and the owner-approved scope. Verify `git diff --check`, `git status --short`, and no Engine source/public bundle/Writer behavior changes.

## 11. Audit and implementation report

### Files read

- `Website/Web/Web/writer-notation-workspace.js`
- `Website/Web/Web/writer-notation-workspace.css`
- `Website/Web/Web/styles.css`
- `Website/Web/Web/notation-editor.html`
- `Website/Web/Web/notation-editor.js`
- `Website/Web/Web/writer-history.js`
- `Website/Web/Web/writer-entry-chooser.js`
- `Website/Web/Web/writer-score-adapter.js`
- `Website/Web/Web/notation-file.js`
- `Website/Web/Web/notation-lab.js` (references inspected)
- `Website/Web/test-notation-open-browser.mjs`
- `Website/Writer/Writer Engine/notation-workspace.js` (parity reference)
- `Website/Writer/Writer Engine/notation-workspace.css` (parity reference)
- `Website/Writer/Writer Engine/test/notation-workspace.test.mjs`
- `Website/Notation/Notation Engine/package.json`
- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`

### Files created or changed

- `Website/Web/Web Plan/Notation-Editor-Layout-Plan.md` — audit, implementation plan and shell evidence.
- `Website/Web/Web/notation-editor-sidebar.js` — Editor-only empty-shell behavior.
- `Website/Web/Web/notation-editor-sidebar.css` — Editor-only shell geometry and responsive styles.
- `Website/Web/Web/notation-editor.html` — Editor-only Side Bar markup and asset references.
- `Website/Web/test-notation-sidebar-browser.mjs` — failing-before-fix browser contract and regression coverage.

### Scope boundary

This step changes only the Editor page, its Editor-only shell assets, the new
browser contract test and this Plan. It does not change `notation-lab`, the
shared Writer workspace source/mirror, Writer behavior, Notation Engine source,
or the public Engine bundle.

## 12. Verification record

The checks were run after creating this plan and did not modify implementation source, Writer source/mirrors, Engine source, or the public Engine bundle.

- **Web test sweep:** 9 unique existing `Website/Web/test-*` files were run. 8 completed successfully; `test-notation-open-browser.mjs` failed at line 209 because its existing assertion expects the setup-created piano grand staff to contain `['G', 'F']`, while the current Editor result is `['G']`. The failure is an existing Editor behavior/test-contract mismatch surfaced by the audit; no test or implementation was changed.
- **Focused Writer regression:** `node --test test/notation-workspace.test.mjs` passed **23/23**, including JS/CSS byte parity, the 36-control Header contract, fixed Bottom Bar contract, Engine render contract, local handoff, history, transpose, and transport checks.
- **Notation Engine:** after `rm -rf Website/Notation/Notation Engine/dist`, `npm run verify` passed **961/961**, 0 failed. The verification script itself performs clean/typecheck/build/dist checks/test execution as defined in `Website/Notation/Notation Engine/package.json:20-27`.
- **Before/after change count:** implementation/test files changed by this step: **0 before, 0 after**; test definitions and test totals were unchanged. The only new path is this plan document.
- **Final status at audit time:** the earlier audit-only status is retained as historical evidence; the current shell implementation status is recorded in §13.9.

## 13. Study update — Notation Lab → Notation Editor live flow (2026-12-27)

**Requested by the owner:** study the flow from
`https://msharing0008.idetsminmh1995.workers.dev/notation-lab` (Writer Engine
entry) to
`https://msharing0008.idetsminmh1995.workers.dev/notation-editor` before adding
the Side Bar. The study is complete and the simple empty shell is now
implemented; the contents remain owner-empty.

### 13.1 Deployment and route resolution

- `wrangler.jsonc` serves static assets from `./Website/Web/Web` with Cloudflare
  assets. Both `/notation-lab` and `/notation-lab.html` return the same document
  (and likewise for `/notation-editor`); the Worker only handles `/api/*`
  (`Website/Worker/worker.js:362-405`). The Editor itself navigates to the
  `.html` paths (`notation-lab.js:55`, `:141`; `notation-editor.js:95`), so the
  deployment must keep serving the `.html` aliases.
- Deployed bytes were compared with `main` @ `8dc00498`: every loaded asset
  (`notation-editor.js`, `notation-engine.js`, `notation-engine-public.js`,
  `writer-notation-workspace.js/.css`, `writer-score-adapter.js`,
  `writer-history.js`, `notation-file.js`, `writer-output.js`,
  `writer-entry-chooser.js`, `styles.css`) is byte-identical. The two HTML pages
  differ only by a trailing newline. The live site therefore reflects the current
  repository; no deployment drift was found.

### 13.2 End-to-end flow (current source)

```text
/notation-lab  (Writer Engine entry)
  ├─ Open   → hidden file input → file saved to IndexedDB "handoff"
  │           → location.assign("notation-editor.html")
  ├─ Create → window.WriterEngine.openCreateDialog() (writer-entry-chooser.js)
  │           → shared #create-score-panel moved into the <dialog>
  │           → step 1 instrument + sheet (sheet list depends on instrument)
  │           → step 2 title/composer/key/BPM/time signature
  │           → Done → sessionStorage "msharing.notationEditor.pendingSetup.v1"
  │           → location.assign("notation-editor.html")
  └─ Scan   → "coming soon" status only

/notation-editor
  ├─ <header class="site-header">  global site navigation (56px desktop / 52px phone)
  ├─ notation-engine-public.js (canonical browser bundle) + writer-notation-glyphs.js
  ├─ module notation-editor.js
  │    ├─ mounts shared workspace into <main data-writer-workspace>
  │    │    (fixed 42px workspace Header with 36 controls, score surface,
  │    │     fixed 32px Bottom Bar with Play/Pause/Stop + sound status)
  │    ├─ loads Bravura.otf → createGlyphLibrary
  │    └─ boot precedence:
  │         1. IndexedDB handoff file   (consumePendingFile, :1556)
  │         2. sessionStorage setup     (setScoreFromSetup, :1666-1671)
  │         3. localStorage draft       (restoreDraft + validateScore, :1579)
  │         4. default piano single staff (setScoreFromSetup({}), :1675)
  └─ every edit → WriterHistory → persistDraft → render()
        render → toCanonicalScore → Engine renderScore/renderPageSvg,
                 buildPlaybackTimeline + buildCursorMap
```

Observed live (headless Chromium, Create → Piano / Grand staff → Done): the
Editor opened with status "Created a 2-staff Piano score (grand staff (treble +
bass clef)).", 36 Header controls, G+F clefs rendered, and **no console errors**.
The saved draft contains staves `[[1,5,"G"],[2,5,"F"]]`.

### 13.3 Measured geometry baseline (before the Side Bar)

| Viewport | Site header | Workspace header | Score surface | Bottom bar | A4 page |
|---|---|---|---|---|---|
| 1440×900 | 0–56px | y=56, h=42 | y=98, w=1425 | y=868, h=32 | x=273, w=880, h=1244 (centred) |
| 390×844 | 0–52px | y=52, h=42 | w=390 | y=812, h=32 | x=10, w=370 |

On phone the Header control strip scrolls horizontally (Back, then the first
~10 controls visible); the Bottom Bar stays fixed and the sound text is
truncated ("SoundFont not load…"). The score page stays centred.

### 13.4 Integration notes for the Side Bar

- **Attachment point.** `notation-editor.html:39` exposes one empty
  `<main class="notation-editor-page">` root that `mountNotationWorkspace()`
  fills. The Side Bar should be an Editor-only sibling inside that root (or an
  Editor-only wrapper), rendered by `notation-editor.js` / a new Editor-only
  module + stylesheet, so that `writer-notation-workspace.js/.css` and its
  Writer mirror stay byte-identical (parity test 23/23 today).
- **Geometry.** The workspace Header is `position: fixed` at
  `top: var(--header-height)`; the Bottom Bar is fixed at the bottom; the score
  surface relies on `margin-top: 42px` and bottom padding. A Side Bar must
  offset itself by the same variables (`--header-height` + 42px top, 32px +
  safe-area bottom) and must not change the root display model of the shared
  workspace markup.
- **State the Side Bar can read today (Editor-side):** mode/duration/alter/voice/
  view/swing/status/sound status, selection (`selectedMeasureId`,
  `selectedVoiceId`, `selectedSourceId`), undo/redo availability and labels
  (`updateWorkspace()`, `notation-editor.js:531-559`). Any mutating control must
  go through `applyToolbarCommands()` → `WriterHistory` so Undo/Redo and the
  draft stay consistent.
- **Legacy dependency still open.** `notation-editor.js:1-10` still imports
  `./notation-engine.js` (legacy Web runtime) for `createScore`,
  `applyHistoryCommand`, `applyHistoryTransaction` and timing helpers, while
  rendering already uses the canonical `MSharingNotationEngine` bundle. The
  canonical `createScore`/`applyCommand` now exist, so this import is the
  remaining single-engine migration item. The Side Bar work should not add new
  legacy imports; migrating the Editor import first keeps the Side Bar step
  small and avoids touching the same file twice.

### 13.5 Sound-while-writing gap (product requirement check)

The owner's target is MuseScore-like authoring where notes sound while they are
written. Current behavior: `insertEvent()` (`notation-editor.js:854-944`) never
calls the Sound Engine. Sound loads lazily ~1.2 s after a render only if the
score already has notes (`scheduleSoundPreload`, `:1280-1288`), and
`soundEngine.play(documentModel, ...)` is only called from the Play transport
(`playScore`, `:1294-1335`). There is no single-note/chord preview on insertion
or selection. This is a missing feature, not a bug, and should become its own
step after the Side Bar shell exists.

### 13.6 Test evidence gathered during this study

- Writer workspace parity/contract test: **23/23 pass**.
- `Website/Web/test-notation-open-browser.mjs`: **fails at :209** ("piano grand
  staff must pair treble and bass clefs", actual `['G']`, expected
  `['G','F']`). This is a **test race, not a product regression**: the helper
  polls the `localStorage` draft and breaks on the draft left by the previously
  opened file before the new setup is persisted. The live probe above shows the
  same setup producing `[[1,5,"G"],[2,5,"F"]]`.

### 13.7 Added steps (all NOT STARTED)

1. **NOT STARTED — 2a: de-race `test-notation-open-browser.mjs` createScore
   helper.** Wait until the draft title matches the new score; the test fails
   before the change (currently `['G']`) and passes after. No product code.
2. **NOT STARTED — 2b: migrate the Editor import to the canonical Engine**
   (`createScore` → `MSharingNotationEngine.createScore`, history commands →
   `applyCommand`/`applyTransaction`, timing helpers → canonical names), with
   adapter parity tests, then remove the `./notation-engine.js` import.
3. **NOT STARTED — 3: Side Bar shell** (owner-approved contents, Editor-only
   markup/CSS) with the layout, keyboard, phone and RTL/Burmese steps of §10.
4. **NOT STARTED — 4: sound-while-writing** preview through the Sound Engine,
   driven by the canonical timeline, after the shell exists.

### 13.8 Owner questions for the Side Bar (still empty)

1. What items go in the Side Bar, in what order and groups? (Example candidates
   only, not decisions: instrument/sound, part/staff, measure/bar, voices,
   dynamics, tempo/repeat, lyrics, properties, diagnostics.)
2. Left or right? Collapsible, always visible, or overlay?
3. Should sound-while-writing start together with the Side Bar (13.7 step 4) or
   before it?

### 13.9 Completed simple shell evidence

The first implementation is intentionally simple: an empty, Editor-only Side
Bar shell exists only on `notation-editor.html`. It is not added to
`notation-lab.html`, not added to `writer-notation-workspace.js/.css`, and has
no owner-provided tools or document actions yet. The shell currently provides
only its landmark/title, collapse/expand control, desktop rail state, phone
drawer/backdrop state, RTL baseline and placeholder text. The placeholder must
be replaced only after the owner supplies the Side Bar contents.

- Pre-implementation browser contract failed at the missing-shell assertion:
  **“the Editor must render an Editor-only side bar.”**
- Post-implementation `test-notation-sidebar-browser.mjs` passed the
  Editor-only route guard, desktop geometry, collapse persistence, phone
  drawer/backdrop, Escape/focus return, RTL placement, unchanged A4 page
  geometry and no-console-exception checks.
- Writer workspace parity test passed **23/23**.
- `node --check` passed for the new Side Bar module and contract test, plus the
  existing `notation-editor.js`.

## 14. Owner requirement — MuseScore-like notation palettes

The Side Bar contents will follow the provided MuseScore-like palette pattern.
This is a product requirement for the `notation-editor` page only; it is not a
request to add the same panel to `notation-lab` or to the shared Writer
workspace. The palette controls must behave as real notation tools, not as
decorative buttons.

### 14.1 Initial palette groups from the reference image

The Side Bar is expected to provide the following top-level areas and groups,
with the exact labels/icons and final ordering to be confirmed during the
content step:

- top tabs/areas: **Instruments**, **Properties**, **Palettes**;
- palette actions: **Add Palettes** and palette search;
- notation groups: **Clefs**, **Key signatures**, **Time signatures**;
- musical/performance groups: **Tempo**, **Pitch**, **Accidentals**, **Dynamics**;
- expression/authoring groups: **Articulations**, **Text**, **Keyboard**;
- navigation/performance group: **Repeats & jumps**;
- expandable groups and palette tiles, including a **More** affordance where a
  group has additional items.

This list captures the reference image’s information architecture only. It does
not invent the final item inventory inside each group. The owner will provide
the exact contents, symbols, labels, grouping, and behavior before those
controls are implemented.

### 14.2 Required command boundary for every palette item

Every palette item must work through the canonical notation path:

```text
Palette item selection
        ↓
Editor/Writer interaction intent + selected target IDs
        ↓
typed ScoreCommand or atomic transaction
        ↓
Canonical Notation Engine applyCommand/applyTransaction
        ↓
{ applied, score, diagnostics }
        ↓
WriterHistory → draft persistence → canonical render/playback/export
```

The Side Bar must not directly mutate `ScoreDocument`, write legacy event
fields, calculate independent timing, or create a second notation model. For
example, a Time signature tile must produce a typed Notation Engine command;
an Articulation tile must produce a typed event update; a Clef or Key signature
tile must update the selected structural target through the Engine contract.
Rejected or unsupported palette actions must preserve the previous score and
surface diagnostics rather than silently losing the action.

### 14.3 MuseScore-like interaction expectations

The eventual palette implementation should support the MuseScore-style
interaction model where applicable: open/close or expand/collapse groups,
search/filter palette items, select a palette item, apply it to the selected
score target or insertion cursor, provide a clear unavailable-target state, and
show the resulting notation through the canonical Engine render. Mutating
actions must have explicit WriterHistory labels and predictable Undo/Redo.

The Side Bar itself owns palette navigation and UI state. Writer owns selection,
cursor context and history orchestration. Notation Engine owns the musical
meaning, validation, exact timing, stable IDs, diagnostics and resulting
canonical score. Sound and Video may later consume the updated canonical score;
they are not called by palette UI to perform independent notation edits.

### 14.4 New implementation gates — all NOT STARTED

1. **NOT STARTED — Palette inventory capture.** Owner supplies the exact items,
   labels, icons, grouping, search behavior, target rules and expected result for
   each group. Do not implement from the reference image beyond its structure.
2. **NOT STARTED — Palette command mapping.** For every approved item, document
   the corresponding canonical command/transaction, target IDs, diagnostics and
   WriterHistory label. Add a test that fails before each mapping is implemented.
3. **NOT STARTED — Palette UI behavior.** Implement only approved tabs, groups,
   tiles, search and More behavior inside the existing Editor-only shell.
4. **NOT STARTED — Palette integration and regression.** Verify canonical score
   changes, render output, diagnostics, persistence, Undo/Redo, keyboard/focus,
   phone drawer behavior, RTL/Burmese labels, Writer parity and no Side Bar on
   `notation-lab`.


## 14. Bottom Bar implementation slice (2026-12-28)

The owner-approved Bottom Bar requirements are now recorded as an Editor-only enhancement: keep the shared Play/Pause/Stop transport, add elapsed/total playback time, Save, Export, Mixer, and MuseScore-like selection controls while preserving the existing score geometry. The shared `writer-notation-workspace.js/.css` files were not changed; `notation-editor-bottom-bar.js` injects the Editor-only controls after the shared workspace has mounted.

Implemented controls:

| Control | Behavior and boundary | Evidence |
|---|---|---|
| Play / Pause / Stop | Existing shared transport remains the source of transport events. Editor still calls the Sound Engine through `handleTransport()`, `playScore()`, `stopPlayback()`, and pause/resume paths. | `writer-notation-workspace.js:115-130`; `notation-editor.js:1294-1550` |
| Playback time | Shows `positionSeconds / max(playbackEvents.timeSeconds)` as `m:ss / m:ss`; the cursor animation updates elapsed time on each animation frame. | `notation-editor.js:531-575`, `:1380-1388`; `notation-editor-bottom-bar.js:18-25` |
| Save | Calls the existing `persistDraft()` local-draft path and updates the Editor status; it does not create a second persistence format. | `notation-editor.js:581-595`; `notation-editor-bottom-bar.js:48` |
| Export | Opens the existing shared Export dialog, preserving the existing MusicXML/MIDI/PDF/PNG handlers and Engine export/render paths. | `notation-editor.js:596-598`, `:668-809` |
| Mixer | Opens an Editor-only native dialog. Part mute/solo actions call existing Sound Engine `setMuted()` / `setSoloed()` APIs; no new mixer model or unsupported volume contract was invented. | `sound-engine.js:23706-23763`; `notation-editor.js:600-609`; `notation-editor-bottom-bar.js:27-72` |
| Select / Previous / Next | Select switches to Editor select mode. Previous/Next moves `selectedSourceId` within the selected voice and uses the existing `updateWorkspace()`/cursor rendering path. It is intentionally limited to single-voice adjacent-event navigation until the owner supplies range/Ctrl-click/Shift-click behavior. | `notation-editor.js:611-650`; `notation-editor-bottom-bar.js:13-20` |

### MuseScore study adapted, not copied

The implementation was guided by the official MuseScore Handbook pages:

- https://handbook.musescore.org/basics/editing-notes-and-rests
- https://handbook.musescore.org/basics/entering-notes-and-rests
- https://handbook.musescore.org/basics/selecting-elements.md

The adapted baseline is: explicit Select versus Note Entry mode, adjacent selection navigation, duration/pitch/rest entry already present in the Header, and edits routed through the current Editor command/history boundary. The final palette inventory and advanced selection semantics (range selection, Ctrl-click, Shift-click, multi-voice selection, delete-to-rest, replacement/overwrite, ties and palette-specific transactions) remain owner-approved follow-up work; no final palette item labels were invented.

### Verification added

`Website/Web/test-notation-bottom-bar-browser.mjs` is the failing-before-fix contract for this slice. It asserts Editor-only Select/Previous/Next, Save, Export, Mixer, Play, Stop, and initial time display; it verifies Save writes the existing local draft and Mixer opens a native dialog. The existing Side Bar browser contract and Writer parity suite remain required regression gates.

### Remaining gates

1. **NOT STARTED — palette inventory.** Wait for the owner’s exact item list, labels/icons, grouping, and state expectations for Instruments, Properties, Palettes, Add Palettes/search, Clefs, Key signatures, Time signatures, Tempo, Pitch, Accidentals, Dynamics, Articulations, Text, Keyboard, and Repeats & jumps.
2. **NOT STARTED — full MuseScore selection semantics.** Extend selection only after the owner approves range/multi-select and mutation behavior; each mutation must use typed command/transaction → canonical apply path → diagnostics → WriterHistory → persistence/render/playback/export.
3. **IMPLEMENTED — Bottom Bar foundation.** Keep shared Writer workspace parity unchanged and verify with the dedicated browser contract, Side Bar browser contract, Writer 23/23 parity suite, `node --check`, and `git diff --check`.
