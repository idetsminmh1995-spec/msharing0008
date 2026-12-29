# Writer Engine — Implementation Documentation

## 2026-12-04 — Create-triggered Notation Lab entry chooser

**Status:** Implemented as a Writer Engine-owned browser dialog component.

`entry-chooser.js` exposes `window.WriterEngine.openEntryChooser({ trigger, onOpen, onCreate, onScan })`. It creates and styles one native modal dialog containing exactly the Open, Create, and Scan choice boxes. There is no descriptive heading. The dialog supports its close button, Escape, backdrop dismissal, visible keyboard focus, and focus return to the page-level Create trigger.

The Web host calls this API when the page-level Create card is selected and supplies callbacks to the existing workflows. Choosing Open invokes the local file picker; choosing Create opens the existing Web score setup form; choosing Scan reveals its existing coming-soon status. The Writer Engine does not implement the workflows themselves in this slice.

This is a narrowly scoped, user-approved DOM/UI exception for the entry chooser. Notation Engine and its files are unchanged.

### Files

- `Website/Writer/Writer Engine/entry-chooser.js`
- `Website/Writer/Writer Engine/test/entry-chooser.test.js`
- `Website/Writer/Writer Engine Plan/plan.md`
- `Website/Writer/Writer Engine Doc/DOC.md`
- `Website/Web/Web/notation-lab.html`
- `Website/Web/Web/notation-lab.js`
- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`

### Verification

- `node --check` passed for the engine module, its test, and the Web host controller.
- `node "Website/Writer/Writer Engine/test/entry-chooser.test.js"` passed for dialog composition, action callback routing, close behavior, and focus return.
- Chromium integration passed for the page-level Create trigger, exactly three in-dialog choices, Open/Create/Scan callbacks, Escape, backdrop and close-button dismissal, focus restoration, and one-column mobile layout.
- `git diff --check` passed.


## 2026-12-04 — Serve chooser from the deployed Web asset root

The dialog failed to appear on the deployed Web page because Cloudflare Pages publishes `Website/Web/Web/` only; the prior script URL pointed outside that static root. Writer Engine remains the chooser's source and owner. Its browser asset is now shipped as `Website/Web/Web/writer-entry-chooser.js`, and Notation Lab loads that same-root URL. The standalone test compares the deployed asset byte-for-byte with the Writer Engine source to prevent drift.

Verification: the standalone test passed and confirms the deployed asset is byte-identical to Engine source. Chromium with `Website/Web/Web/` as the HTTP document root received HTTP 200 for the chooser bundle, opened the dialog from page-level Create, showed exactly Open/Create/Scan, and reached the existing setup form from the dialog's Create choice. Syntax checks and `git diff --check` passed.


## 2026-12-04 — Create transitions to host setup inside the same dialog

The Writer Engine dialog now keeps itself open when its **Create** choice is selected. It exposes a modal screen-transition context to the Web host: the host changes the accessible dialog state, hides the three chooser cards, and mounts its existing score form inside the modal. Writer Engine owns the box and transition; the Web host still owns Instrument/Sheet and score metadata fields, required-field validation, completion, and editor-entry behavior. Completing the form closes the same modal; Escape and the close control restore the hidden host form to its original location.

The host form now has required Instrument, Sheet, Title, Composer, and BPM fields, with selectable Time signature defaulting to `4/4`; the unrequested Key field is absent. The deployed browser asset remains byte-identical to this source.

Verification: standalone Engine tests and syntax checks passed. Chromium served from the configured Web static root passed the complete modal flow, required-selector validation, details/Time signature selection, completion, and Escape/close restoration at mobile width. `git diff --check` passed.


## 2026-12-04 — Direct Create setup modal (revised behavior)

**Status:** Implemented and verified. This entry supersedes the earlier Open/Create/Scan-in-modal behavior above.

Clicking the Notation Lab page-level **Create** card now opens the Writer Engine modal directly at the host-provided Instrument/Sheet setup form. The modal does not contain Open/Create/Scan choice cards. Open and Scan remain separate page-level actions. Writer Engine owns the modal container and close behavior; Web retains the form, instrument-dependent Sheet options, validation, and route navigation.

The instrument selection populates compatible Sheet options (piano: grand/single staff; guitar and bass: tablature/standard staff; drums: drum staff; other listed pitched instruments: single staff). Title and Composer are optional. BPM and Time signature remain required; the default tempo is 120 and the default meter is 4/4. Done navigates to the new Header-only `notation-editor.html` route.

### Files

- `Website/Writer/Writer Engine/entry-chooser.js`
- `Website/Writer/Writer Engine/test/entry-chooser.test.js`
- `Website/Writer/Writer Engine Plan/plan.md`
- `Website/Web/Web/notation-lab.html`
- `Website/Web/Web/notation-lab.js`
- `Website/Web/Web/writer-entry-chooser.js`
- `Website/Web/Web/notation-editor.html`
- `Website/Web/Web/styles.css`
- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`

### Verification

- Engine standalone Node test passed; source and deployed browser bundle compare byte-identically.
- `node --check` passed for Engine, test, bundle, and host controller.
- Chromium confirmed direct modal display, absence of inner action cards, guitar-specific Sheet options, optional Title/Composer, 4/4 default, alternative 6/8 selection, Done navigation, and a page containing only the Header Bar.
- Chromium confirmed Escape, close-button, and backdrop dismissal all return focus to the Create trigger.
- HTML parsing, Create/Editor acceptance assertions, and `git diff --check` passed.
- No browser page errors were observed in the completed setup-to-editor flow.

### Remaining scope

The Editor route intentionally contains no editor tools or score content yet. Score construction, notation rendering, persistence, and editing are future work.


## 2026-12-04 — Conditional Key field in host setup

The Web-hosted setup now presents a required Key selector when the selected instrument is pitched. Its default is `C major`; the selector offers conventional major key signatures. When Drum is selected, Key is hidden and disabled, so the Drum details step and validation remain unchanged. Writer Engine continues to own only the modal container; the Web host owns this field and its conditional behavior.

Chromium verified both Drum and Piano paths, including Key visibility/required state, the default value, BPM/Time availability, and successful navigation to the Header-only Editor. The Engine standalone test and `git diff --check` passed.


## 2026-12-06 — Notation Editor workspace component

**Status:** Implemented and verified as a Writer-owned, host-neutral workspace surface for the Notation Editor route.

`notation-workspace.js` owns toolbar, view, measure/voice selection, pitch/duration inputs, undo/redo, local MusicXML file-picker trigger, and SoundFont/Play/Stop controls. It receives handlers and view state from the Web host; it does not import Notation or Sound Engine internals. `notation-workspace.css` scopes styles to the workspace. Cloudflare Pages serves byte-identical mirrors at `Website/Web/Web/writer-notation-workspace.js` and `.css`; the parity and host contract checks are in `test/notation-workspace.test.mjs`.

### Verification

- Writer workspace tests pass 5/5, including the supported MusicXML picker contract.
- Source and published JS/CSS assets compare byte-for-byte.
- Chromium confirmed rendered score state, Note/Rest, Undo/Redo, Page/Continuous layouts, and local setup/import/draft behavior before the final flat-bundle path adaptation. The browser was not rerun after that path update; post-rebase validation used the current build/runtime tests, syntax checks, and mirror parity checks.
- The Sound Model UI discloses the 215,614,036-byte MuseScore General SF2 size and begins no load automatically.

### Boundary

The Writer component renders controls, not notation. Score parsing, semantics, history, diagnostics, geometry, layout, and SVG belong to Notation Engine; model loading, timing map, synthesis backend and playback diagnostics belong to Sound Engine; local route setup/file/draft integration belongs to the Web host.


### 2026-12-06 verification addendum

The Writer workspace suite is now **5/5 passing**. Its added assertions cover the supported MusicXML picker and Notation Lab's local IndexedDB `File` write, Editor-side one-time read/delete, and no-upload boundary. Chromium exercised the cross-route flow and `.mxl` rejection before the final flat-bundle path adaptation; that browser flow was not repeated afterward. The existing chooser test remains passing.


## 2026-12-06 — Screenshot-led Writer Editor Header (visual-only first slice)

**Status:** Implemented as the first Header drawing slice; icon meanings and actions remain unassigned.

The Writer workspace now places a distinct, 42-pixel Editor Header immediately before its existing workspace topbar. The supplied toolbar reference is reproduced as a left-to-right sequence after Back, using neutral numbered control identifiers and accessible labels that explicitly leave meaning and action unconfirmed. The visible group separators and the highlighted second pictogram are represented. All pictogram controls and Back remain disabled; no new action routing was added. The site Main Header (`notation-editor.html`) was not changed. Existing score/workspace controls remain below the new Header for this slice.

The Header uses a full-bleed graphite bar with a responsive horizontal scroll region. Source JS/CSS are mirrored byte-for-byte to `Website/Web/Web/writer-notation-workspace.js` and `.css`.

### Verification

- `node --check notation-workspace.js` passed.
- `node --test test/notation-workspace.test.mjs` passed **6/6**, including sequence IDs, Back-first placement, disabled action-neutral controls, host integration contracts, and mirror parity.
- Chromium visual checks at 1339×820 and 390×844 confirmed the Header below the unchanged site Main Header and horizontal overflow at mobile width.
- `git diff --check` passed.

### Remaining scope

The screenshot contains no labels, so control names, semantic meanings, Back destination, and all actions remain pending user confirmation. The user also noted that further controls will be specified later. Do not enable or wire these placeholders until those details are provided. Sidebar/Bottom Bar work and the broader Editor UI/UX redesign remain separate slices.


## 2026-12-06 — Header-only Editor and functional notation controls

**Status:** Implemented in source and Web runtime mirrors; automated checks passed. This update supersedes the previous screenshot-only/disabled Header slice and the earlier workspace/canvas plan where it conflicts with the user's latest direction.

The Editor route now renders only the 42-pixel fixed Editor Header beneath the unchanged site Main Header. The score canvas, previous workspace toolbar, inspector, Sound controls, diagnostics display, and all other prior below-Header content are removed from visible markup. The Header's controls remain in the existing 28-icon order, with responsive horizontal scrolling for the icon groups. Header and settings colors use the shared light/dark theme variables; state/status feedback is within the Header.

The Web host maps duration buttons to immediate note insertion at the current voice cursor, rest to the chosen duration, accidentals to the next note, tie to the last two adjacent matching notes, beam/slur to the latest eligible pair, articulations to the latest note/chord, and the 3:2 tuplet to the latest three eligible events. Voice 2 is created through Engine commands across measures when needed; Add Measure creates aligned empty measures; settings control the default pitch/octave; Back returns to Notation Lab. `applyHistoryCommand` / `applyHistoryTransaction` perform the score edits, and successful edits persist through the existing local draft flow. Select mode is a state toggle only because the requested Header-only page has no score surface to select. No score rendering/layout is performed on the Editor route.

### Verification

- Writer Header suite: **7/7 passing**; the Writer entry-chooser regression suite also passed.
- Notation Engine full package suite: **218/218 passing** (`npm test` on the fast-forwarded live-main base).
- `node --check`, `git diff --check`, and JS/CSS source-to-runtime parity checks passed.
- Browser confirmed all 28 controls render with only the Header below the Main Header; note/rest insertion, measure and voice creation, tuplets, ties, slurs, beam markers, articulations, and settings were exercised against the persisted local Engine document.
- Browser confirmed Editor Header placement at the Main Header height and matching light/dark theme changes; the site Main Header files were not modified.
- Reconciled four concurrent, non-overlapping commits from live `main`, then pushed this slice to `main` as `7701824`.


## 2026-12-07 — Standalone Notation Engine integration audit

**Status:** Superseded for the Notation Lab Open → Editor Canvas display path by the follow-up below; broader Editor migration remains pending.

At the time of the initial audit, the Editor still rendered through the host-side `Website/Web/Web/notation-engine.js` bundle, while the standalone Engine's Phase 6/7 geometry, layout, and SVG API was not connected to the Open route. The requested Open-file display path now uses the standalone reader, validator, renderer, and consistency API. The earlier full-migration scope is not being claimed complete: blank-score creation and Editor command/history operations still use the host-side adapter, and retiring that legacy bundle remains a separate migration gate.

## 2026-12-07 — Existing Notation Editor local-file connection

**Status:** Implemented as a narrow Writer UI connection.

The existing workspace added a local-file control and callback boundary; at that time the Web host still used its legacy `openLocalFile()` / `parseMusicXml()` / engraving path. That historical state is superseded for Notation Lab's Open route by the standalone Engine connection documented below.

No upload transport was introduced. The standalone reader now also supports compressed MusicXML (`.mxl`); MIDI remains a performance-event format and is rejected as notation input. The Open-display integration is complete, while the broader Editor migration described above remains open.

### Verification

- `npm run verify`: 62/62 Notation Engine tests passed.
- `node --check` passed for the changed workspace and Editor modules.

## 2026-12-07 — Editor canvas ownership correction

After tracing `notation-lab.js` into `notation-editor.html`, the extra Editor-local **Open local music file** control was removed. Notation Lab already owns the existing local-file picker and IndexedDB handoff; Writer Editor should not duplicate that entry action.

The workspace body now reserves the red-marked lower region for the Notation Engine score canvas. The prior score title/empty-placeholder block was removed from the visible workspace surface. Writer still owns only the UI shell; the Web host and Notation Engine continue to own import and notation rendering.


## 2026-12-07 — Compact fixed Notation Editor Bottom Bar

**Status:** Implemented in the Writer Engine source and synchronized Web-root runtime mirror.

The `/notation-editor` workspace now includes a compact Bottom Bar fixed to the viewport's lower edge. Its 32-pixel base height remains stationary while the page or score content scrolls; safe-area padding is included for mobile devices, and the score surface keeps additional bottom clearance. The bar uses shared theme tokens and currently shows only a small “Notation Editor” label. No controls or actions were inferred because their contents were not specified.

### Verification

- Writer workspace suite passed **8/8**, including fixed-position, compact-height, markup placement, and no-unspecified-controls assertions.
- `node --check` passed for the Writer workspace and Editor host scripts; `git diff --check` passed.
- Writer JS/CSS sources match their deployed Web-root mirrors byte-for-byte.
- Chromium smoke checks at **1280×800** and **390×844** confirmed the Bottom Bar appears at the viewport bottom and remains compact; the existing Main Header and Editor Header were unchanged.


## 2026-12-07 — Notation Lab Open → standalone Engine → Editor Canvas

**Status:** Implemented and locally browser-verified for the requested Open/display path. No upload or second file handoff was added.

Notation Lab continues to store the selected browser `File` under IndexedDB key `pending-file`; the Editor consumes and deletes it as before. The Editor now loads the standalone `MSharingNotationEngine` IIFE from the Web asset root, reads `File.arrayBuffer()` as `Uint8Array`, calls `readMusicFile` and `validateScore`, renders with `renderSvg`, and records `checkDisplaySoundConsistency` diagnostics. The resulting Engine SVG is handed to the Writer-owned score canvas with an accessible label derived from the imported source filename. The current Engine reader supports its declared MusicXML (`.xml`, `.musicxml`, `.mxl`), MuseScore (`.mscx`, `.mscz`), ABC (`.abc`), and MEI (`.mei`) subsets; MIDI is explicitly rejected as performance data, not notation.

Imported files are display-only in this bounded slice. Blank-score creation and Writer edit/history operations continue through the existing Web-side adapter; the broader migration and retirement of the legacy Web notation bundle are not claimed complete.

### Verification

- Notation Engine `npm run verify`: **105 passed / 0 failed**, including Phase 9 quality/accessibility checks, Phase 8 readers, standalone browser bundle API, rendered note source IDs, display/sound consistency on a valid fixture, and byte parity with the Web-root bundle.
- Writer Engine regression suite: **10 passed / 0 failed**.
- `node --input-type=module --check` for `notation-editor.js` and `git diff --check` passed.
- Headless Chromium selected MusicXML, ABC, MEI, MuseScore `.mscx`, and archived `.mscz` fixtures via Notation Lab Open, followed and consumed the IndexedDB handoff, loaded Engine API 1.0.0, and displayed source-addressed notes with accessible filename labels. The status confirmed local-only handling; no upload request, page exception, or non-favicon HTTP failure occurred.


## 2026-12-07 — Standalone Engine Open integration removed

**Status:** The standalone Notation Engine Open/display integration was removed at the owner's direction. The Writer workspace UI and callback boundary remain, while the Web host returned to its legacy notation-rendering adapter. Earlier standalone-integration results in this document are historical and do not describe the current runtime.

## 2026-12-07 — Phase 7 Writer integration: Bravura toolbar, renderScore display, source map

**Status:** Implemented for the Writer Editor route. The Web host now renders the score through the standalone Notation Engine's `renderScore()` and receives its `sourceMap`.

- Writer toolbar notation controls name Bravura glyphs through `data-glyph`; durations, rests, accidentals, tie, beam, articulations, tuplet, slur, and voices no longer use hand-drawn notation paths.
- `tools/build-toolbar-glyphs.mjs` generates the published `writer-notation-glyphs.js` from the same Bravura font and glyph library used by the score renderer.
- `score-adapter.js` converts the existing Writer document shape into the canonical `ScoreDocument`; `notation-editor.js` converts, calls `renderScore()`, and passes the returned SVG and `sourceMap` into the Writer score surface.
- The score surface reports `data-source-id` selection through `onSourceSelect`, and retains the source map on `[data-editor-score-pages]`.
- `notation-engine-public.js` and `Bravura.otf` are published to the Web asset root by the Notation Engine browser build.

Verification: Notation Engine `npm run verify` passes 31/31 including the browser build; Writer workspace tests pass 14/14, including the legacy-to-canonical adapter, Bravura toolbar names, source-map selection, and published mirror parity. `node --check` and `git diff --check` pass.

Historical note: the legacy `notation-engine.js` bundle was the former Writer editing-command adapter. As of the 2026-12-29 Stage 4 migration it has been removed; Editor edits now call canonical Engine `applyCommand` / `applyTransaction` through the Writer document adapter, while `WriterHistory` remains host-owned undo/redo workflow.


## 2026-12-08 — Editor header Undo/Redo and full-width score

**Status:** Implemented in the Writer Engine source and synchronized Web-root
runtime mirror.

The Editor Header now renders **Undo** and **Redo** after the settings control.
The host routes them through the Notation Engine history object, sets
`aria-disabled` from `canUndo` / `canRedo`, and binds `Ctrl/Cmd+Z` and
`Ctrl/Cmd+Shift+Z`. The settings button remains an icon-only menu trigger.

The score surface no longer caps a page at 880 px. `.writer-editor-score-page`
and its SVG fill the available width, and the surface keeps its safe-area
padding, so the note bar spans the page from left to right.

### Verification

- Writer workspace suite passed **17/17**, including the 30-control header
  order, undo/redo host contracts, and the no-880-px-cap CSS contract.
- Chromium at 1920×1080 inserted a quarter note, undid it (Undo became
  disabled and Redo enabled), then redid it.
- Writer JS/CSS sources match their deployed Web-root mirrors byte-for-byte.


## 2026-12-08 — P0 score-adapter round-trip

**Status:** Implemented in the Writer Engine source and synchronized Web-root
mirror.

`score-adapter.js` now keeps the full canonical score through the editable
Writer document: score subtitle/lyricist/copyright, part groups, instruments
and `instrumentId`, hairpin directions, barline endings, complete chord-symbol
values, segno/coda navigation marks, sounding pitches, cue/grace flags,
reduced note sizes, wavy lines, and TAB string/fret values. The engine's
`makeChord()` also keeps chord-level `noteSize`, `string` and `fret`.

### Verification

- Writer workspace suite passed **18/18**.
- Notation Engine `npm run verify` passed **143/143**.
- `npm run release:check` passed for Engine, Writer and Video.

## 2026-12-08 — P1 engine engraving pass

No Writer adapter change was needed. The P1 work is inside the Notation
Engine layout/renderer: voice separation, articulation side, duration-weighted
spacing, per-system span segments and multi-page page numbers. The Writer
workspace suite was re-run after the engine rebuild and remains **18/18**.

## 2026-12-08 — Editor score size restored

`notation-workspace.css` restores the original score page size: the surface
uses `22px 18px` padding, the page uses `12px` padding, and the score SVG is
capped at `880px`. The add-measure action is unchanged; it appends a bar
without stretching the score to the full viewport width.

Verification: Writer workspace suite passes **18/18**.

## 2026-12-08 — P2 layout fields round-trip

The Writer adapter keeps the Notation Engine's new layout fields: a measure's
`layoutBreak` (`system`/`page`) and `multiMeasureRest`, plus a direction's or
chord symbol's `placement` (`above`/`below`). `toWriterDocument()` writes them
and `toCanonicalScore()` restores them, so an imported score keeps its page
breaks, rest count and placement in the Editor.

The published adapter is `writer-score-adapter.js?v=8043df691949`.

Verification: Writer workspace suite passes **18/18**; Notation Engine
`npm run verify` passes **151/151**.

## 2026-12-08 — P3 note-attached notation round-trip

The Writer adapter now keeps `arpeggio`, `tremolo` and `glissando` on note and
chord events. `toWriterDocument()` writes them and `toCanonicalScore()`
restores them, so a score imported with these marks keeps them in the Editor.

The published adapter is `writer-score-adapter.js?v=0278aa18af40`.

Verification: Writer workspace suite passes **18/18**; Notation Engine
`npm run verify` passes **155/155**.

## 2026-12-08 — P4 direction spanners round-trip

The Writer adapter now keeps `nonArpeggiate` on note/chord events and
`octaveShift`/`pedal` on directions. The published adapter is
`writer-score-adapter.js?v=07e06e030222`.

Verification: Writer workspace **18/18**, Notation Engine `npm run verify`
**157/157**.


## 2026-12-06 — Transport stays usable while the bank loads

The bottom bar no longer disables Play while the SoundFont is loading. It keeps Play enabled and sets `aria-busy="true"`, so a click during the preload waits for the shared load promise and then starts playback instead of being ignored.

The Sound Engine backend now connects the synthesizer to the audio destination; without that call the cursor moved in silence. An isolated Chromium probe measured a time-domain peak of **0.01685** for one scheduled C4.

The score surface now shows two cursors from the renderer source map: a red line that follows playback note-on events, and a blue line on the selected `[data-source-id]` event while playback is stopped. Both select the source entry's `pageIndex` before drawing, so a multi-page score uses the right page.

Each Engine page is now its own A4 sheet. The host renders with an 80 x 113.1429 page (210:297) and calls `renderPageSvg()` for every `layout.pages` entry; a 40-measure Chromium run produced 2 sheets, each 880 x 1244 px (ratio 1.4133) with viewBox `0 0 80 113.1429`.

Published as `writer-notation-workspace.js?v=ac6cb6bf307b` and `writer-notation-workspace.css?v=a202cffbb9b4`; the Web host is `notation-editor.js?v=4f2d8ca08bb3` and the Sound bundle is `sound-engine.js?v=af88e12a21ef`.

Verification: Writer workspace **19/19**; Notation Engine `npm run verify` **169/169**.

## 2026-12-06 — Web host asset keys

The Writer workspace is unchanged. The host that embeds it now loads `notation-editor.js?v=4f2d8ca08bb3`, `sound-engine.js?v=af88e12a21ef`, and `notation-engine-public.js?v=7893653197f2`.

## 2026-12-06 — Pitch bend and modulation

The Writer workspace is unchanged. The editor host now forwards MIDI pitch bend and modulation from the Notation playback timeline. Cache keys: `notation-editor.js?v=4f2d8ca08bb3`, `sound-engine.js?v=af88e12a21ef`, and `notation-engine-public.js?v=7893653197f2`.

## 2026-12-06 — Mute and solo

The Writer workspace is unchanged. The editor host can mute or solo a part through the Sound Engine. Cache keys: `notation-editor.js?v=4f2d8ca08bb3`, `sound-engine.js?v=af88e12a21ef`, and `notation-engine-public.js?v=7893653197f2`.

## 2026-12-06 — Dynamics and lyric changes reach the Writer host

The Writer workspace is unchanged. The editor host now loads the Notation Engine with per-position dynamic velocity, lyric `syllabic`/`extend` drawing, and MusicXML `<offset>` placement, and the Sound bundle with per-position dynamics and arpeggio playback.

Cache keys: `notation-editor.js?v=4f2d8ca08bb3`, `sound-engine.js?v=af88e12a21ef`, and `notation-engine-public.js?v=7893653197f2`.

Verification: Writer workspace **20/20**, Notation Engine **179/179**, Sound Engine **45/45**.

## 2026-12-06 — Single tremolo reaches the Writer host

The Writer workspace is unchanged. The editor host now loads the Sound bundle that repeats single-tremolo notes and chords at their stroke speed.

Cache keys: `notation-editor.js?v=4f2d8ca08bb3`, `sound-engine.js?v=af88e12a21ef`, and `notation-engine-public.js?v=7893653197f2`.

Verification: Writer workspace **20/20**, Sound Engine **56/56**, Notation Engine **179/179**.

## 2026-12-06 — Double tremolo reaches the Writer host

The Writer workspace is unchanged. The editor host now loads the Sound bundle that alternates paired double tremolos.

Cache keys: `notation-editor.js?v=4f2d8ca08bb3`, `sound-engine.js?v=af88e12a21ef`, and `notation-engine-public.js?v=7893653197f2`.

Verification: Writer workspace **20/20**, Sound Engine **56/56**, Notation Engine **179/179**.

## 2026-12-06 — Glissando pitch travel reaches the Writer host

The Writer workspace is unchanged. The editor host now loads the Sound bundle that glides a single-note glissando to its stop pitch and restores the channel's bend range afterwards.

Cache keys: `notation-editor.js?v=4f2d8ca08bb3`, `sound-engine.js?v=af88e12a21ef`, and `notation-engine-public.js?v=7893653197f2`.

Verification: Writer workspace **20/20**, Sound Engine **56/56**, Notation Engine **179/179**.

## 2026-12-06 — Navigation and nested repeats reach the Writer host

The Writer workspace is unchanged. The editor host now loads the Notation and Sound bundles that play nested repeats and the common D.S./D.C. al Fine/al Coda returns.

Cache keys: `notation-editor.js?v=4f2d8ca08bb3`, `sound-engine.js?v=af88e12a21ef`, and `notation-engine-public.js?v=7893653197f2`.

Verification: Writer workspace **20/20**, Notation Engine **179/179**, Sound Engine **56/56**.

## 2026-12-06 — Browser Sound evidence for the Writer host

The Writer workspace is unchanged. The production host path was measured in HeadlessChrome 156: MS Basic loaded in 1,939.2 ms, the first audible sample came 178 ms after `play()`, cancellation returned to `idle` at 25 ms, and a 120 BPM whole note ended at 2,006 ms with status `ended`.

Cache keys: `notation-editor.js?v=4f2d8ca08bb3`, `sound-engine.js?v=af88e12a21ef`, and `notation-engine-public.js?v=7893653197f2`.

Verification: Writer workspace **20/20**, Sound Engine **56/56**, Notation Engine **179/179**.

## 2026-12-06 — Complete preset catalog reaches the Writer host

The Writer workspace is unchanged. `SoundEngine.presets` now exposes the complete loaded-bank catalog, so a future Writer instrument chooser can list every preset rather than the three model names. MS Basic measured **311 presets**, **39 drum presets** and **16 banks** in HeadlessChrome 156.

Cache keys: `notation-editor.js?v=4f2d8ca08bb3`, `sound-engine.js?v=af88e12a21ef`, and `notation-engine-public.js?v=7893653197f2`.

Verification: Writer workspace **20/20**, Sound Engine **56/56**, Notation Engine **179/179**.

## 2026-12-06 — Multiple D.S. marks reach the Writer host

The Writer host is unchanged. Its playback path now inherits the Notation timeline rule that each dal-segno/da-capo mark on a different measure is followed once, so a score with two segno sections no longer stops after the first return.

Cache keys: `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Writer workspace **20/20**, Notation Engine **179/179**, Sound Engine **56/56**.


## 2026-12-10 — Page / Continuous and swing controls

The Editor Header now ends with `Page` and `Continuous` controls. They set the
host `view` state, pass `layoutMode` to the Notation Engine, and mark the
active button with `aria-pressed`. Continuous view renders one wide sheet and
the score surface scrolls sideways; Page view keeps the A4 sheets.

The Settings dialog adds a Playback swing selector: Straight, eighth 2:1 and
hard 3:1. The host passes the selection to `SoundEngine.play()` as
`{ swing: { ratio, unit: 8 } }`; Straight passes no option, so playback is
unchanged by default.

The Writer adapter also round-trips `fingering`, `guitarTechniques`, a harmony
`frame`, `accidentalDisplay` on a note and `toneAccidentalDisplays` on a chord,
so an imported score keeps those marks through an Editor edit.

Verification: Writer workspace **19/19**; `test-notation-open-browser` checks
the two view buttons, one continuous sheet, the active state and the Page
return. Cache keys: `writer-notation-workspace.js?v=7095da3109ef`,
`writer-score-adapter.js?v=d109f796f206`, `notation-editor.js?v=fff1a3938cc2`,
`sound-engine.js?v=f958fa00e86a`, and
`notation-engine-public.js?v=7f1205ed6441`.

## 2026-12-06 — Writer Editor writes and selects whole bars

`notation-workspace.js` now reports a measure click as
`onMeasureSelect({ measureId, partId, staffNumber, ratio })`, and
`setNotation()` re-applies the host's selected measure/event after every
redraw. The published workspace highlights the selected bar and event through
`data-selected`; the CSS lives in `notation-workspace.css`.

The Writer host uses that selection for note entry and every notation tool:
duration buttons write at the selected onset, a full bar appends an aligned
measure, articulations/slurs/beams/tuplets/ties use the selected event or the
whole selected bar, and accidentals alter the selected note instead of only
setting a pending alteration. The toolbar's `tuplet-3-2` id is normalized to
the tuplet command.

Verification: Writer workspace **19/19**; the Web Editor browser flow covers
writing, whole-bar selection, every notation tool, Add Measure, Undo/Redo,
Voice 2 and Rest. Cache keys:
`writer-notation-workspace.js?v=3fd9d75a8017`,
`writer-notation-workspace.css?v=adf7a2d4a8bb`,
`notation-editor.js?v=c033f55c49b0`.

## 2026-12-06 — Measure selection carries the staff position

`onMeasureSelect` now also reports `verticalRatio`, measured against the
staff rather than the expanded hit rectangle. The workspace reads
`data-staff-ratio-top` and `data-staff-ratio-height` from the hit target and
converts the pointer position before calling the host. This lets the host
write the pitch or drum voice under the click, including notes above or below
the staff, while keeping the existing horizontal `ratio` unchanged.

Verification: Writer workspace **19/19**; the Web Editor browser flow checks
real clicks on a percussion staff. Cache keys:
`writer-notation-workspace.js?v=35c2794ccdca`,
`writer-notation-workspace.css?v=adf7a2d4a8bb`,
`notation-editor.js?v=32ee7fff623f`.

## 2026-12-06 — Note entry writes on click; Select highlights one bar

`notation-workspace.js` now distinguishes the two pointer actions by the
host's mode. In Note-entry mode a staff click writes one note at the click's
pitch and nearest free onset; in Select mode the same click selects the whole
bar. A selected event suppresses the bar highlight, so writing a note does not
leave a bar-sized overlay behind.

The renderer emits a staff-height `data-measure-highlight` rectangle separately
from the expanded transparent `data-measure-hit` target. The workspace styles
only the highlight, keeping the pointer target large without making the
selection look large.

Verification: Writer workspace **19/19**; the Web Editor browser flow covers
both modes and the drum mapping. Cache keys:
`writer-notation-workspace.js?v=35c2794ccdca`,
`writer-notation-workspace.css?v=adf7a2d4a8bb`,
`notation-editor.js?v=32ee7fff623f`.

## 2026-12-06 — Chord mode, and Note Entry / Select are exclusive

`notation-workspace.js` now exposes `mode-chord` as a toggle held with Note
Entry. The workspace reports only one primary mode as pressed: Select clears
Note Entry, Note Entry clears Select, and duration controls are active only
while Note Entry is active. `chordMode` is passed through `setState` so the
host can keep the next note at the current onset instead of advancing. The
host also treats a note click in Note Entry as "write after this note", not
as a selection.

Verification: Writer workspace **19/19**; the Web Editor browser flow covers
exclusive modes, onset advance and chord stacking. Cache keys:
`writer-notation-workspace.js?v=35c2794ccdca`,
`writer-notation-workspace.css?v=adf7a2d4a8bb`,
`notation-editor.js?v=32ee7fff623f`.

## 2026-12-06 — Add bar label and the shared empty-measure rest

The workspace's `add-measure` control is now labelled **Add bar** and moved
into the first toolbar group, so a narrow viewport cannot hide it behind the
toolbar's horizontal scroll. The Editor
host selects the appended bar, resets the insertion cursor to its start and
scrolls the new bar into view, so repeated Add bar calls always have a visible
result. The Notation Engine renders one centred `restWhole` for an empty
measure, which the Editor surface now shows.

Verification: Writer workspace **19/19**; Notation Engine **220/220**; the Web
Editor browser flow covers repeated Add bar and keyboard entry. Cache keys:
`writer-notation-workspace.js?v=35c2794ccdca`,
`writer-notation-workspace.css?v=adf7a2d4a8bb`,
`notation-editor.js?v=32ee7fff623f`,
`notation-engine-public.js?v=7432eefb95c3`.

## 2026-12-06 — Writer owns command history and output plans

The Writer/Notation boundary was applied to the four output/editing items.

- **History moved to Writer.** `history.js` now owns `WriterHistory` and
  `transposeCommand(engine, options, label?)`. The Engine supplies only
  `transposeScore()`; it no longer exports `ScoreHistory` or a transpose
  command.
- **Output plans moved to Writer.** `output.js` provides
  `createExportPlan()`, `exportFileName()` and `buildPrintDocument()`. The Web
  host supplies the rendered page SVG from `renderPageSvg()`, then prints the
  plan for PDF or rasterizes the same pages for PNG. The Engine does not
  contain a PDF/PNG writer.
- **Chord diagrams stay Notation-owned.** `chordFrameFromFrets()` and the
  chord-symbol layout/SVG remain in the Engine; Writer is responsible for the
  chord-symbol entry surface.
- **Hit-testing stays Notation-owned.** `hitTest()` now includes chord
  symbols and their diagrams; Writer consumes the result for selection.

Verification: Writer history/output tests **5/5**; Notation Engine
**410/410**. No Web UI button was added in this pass: the ownership contract
and host-ready plan are implemented, and the browser export button remains a
separate Web workflow.

## 2026-12-06 — Editor hit-testing and cursor map

The Editor score surface now sends a pointer in layout space, not just the
DOM hit rectangle. `notation-workspace.js` converts the click through the
page SVG's `getScreenCTM()` (falling back to the viewBox) and calls
`onScoreHit({ pageIndex, x, y })`. The Web host asks the Notation Engine's
`hitTest()` for the event, chord symbol or measure under that point.

- An event hit selects the real event. A chord-tone id such as
  `chord-id-2` is resolved to its parent chord, so the edit cursor and the
  selection highlight use the event's own source id.
- An empty measure's synthetic `measure-rest-*` hit is treated as a measure
  click, so Note Entry still writes at the clicked pitch and onset.
- A chord-symbol hit selects the symbol and its measure.
- Playback now uses `buildCursorMap()` and `cursorAtTime()`. One map is built
  per part and staff; the current note-on chooses the map, and the cursor is
  drawn from the map's page, x, staff top/bottom and measure number. The old
  source-map lookup remains the edit cursor and the fallback when a cursor
  map is unavailable.

Verification: Writer workspace **26/26**; the Web Editor browser flow passes
file opening, page/continuous view, Note Entry, Select, chord stacking, drum
mapping, toolbar edits, keyboard entry and Add bar. Cache keys:
`writer-notation-workspace.js?v=0dacb287bd12`,
`notation-editor.js?v=7b1125a8ea13`.

## 2026-12-06 — Editor transpose and Writer-owned undo/redo

The Editor now uses `WriterHistory` for every model edit. The previous
Engine-created history object and the host's `createHistory` / `undo` / `redo`
imports are gone; the host still applies each edit with the Notation Engine's
public command transform, but the past/present/future stacks, labels and
limits belong to Writer.

- Header controls **Transpose down one semitone** and **Transpose up one
  semitone** sit after Settings. They call `transposeWriterDocument()`, which
  converts the Writer document to canonical, runs the Engine's
  `transposeScore()`, converts back with `toWriterDocument()` and restores
  Writer-only `part.instrument` metadata.
- Undo/Redo buttons show the edit they will reverse, for example
  `Undo transpose up 1 semitone`, and the status line names the edit.
  `Ctrl/Cmd+Z` and `Ctrl/Cmd+Shift+Z` use the same Writer history.
- `history.js` is published byte-identically as
  `Website/Web/Web/writer-history.js`; the mirror is part of the Writer
  parity test.

Verification: Writer suite **28/28**. The Editor browser flow inserted two
keyboard notes (C4, D4), transposed up to C#4 and Eb4, undid back to C4/D4,
redid to C#4/Eb4, and read the Undo/Redo titles as
`Undo transpose up 1 semitone` / `Redo transpose up 1 semitone`.

Cache keys: `notation-editor.js?v=f655caf2e44b`,
`writer-notation-workspace.js?v=b87fd9e1f8cd`,
`writer-score-adapter.js?v=f0a662080e88`,
`writer-history.js?v=4d81ca8c29d3`.

## 2026-12-06 — Editor export menu: MusicXML, MIDI, PDF and PNG

The Editor Header now has an **Export** control after Transpose. It opens a
dialog with four actions:

- **MusicXML** downloads `exportMusicXml()` text as
  `application/vnd.recordare.musicxml+xml`.
- **MIDI** downloads `exportMidi()` bytes as `audio/midi`.
- **PDF** builds an A4 export plan from the Engine-rendered page SVGs and
  sends `buildPrintDocument()` to a hidden print iframe, where the browser's
  print dialog writes the PDF.
- **PNG** builds the same plan and rasterizes each page SVG onto a 2x canvas,
  then downloads the PNG pages.

`output.js` is published byte-identically as
`Website/Web/Web/writer-output.js`; the Writer mirror test now covers it. The
host converts the current Writer document to canonical before every export,
so export follows the same model the editor draws. Errors and diagnostics are
shown in the Header status instead of failing silently.

Verification: Writer suite **29/29**. The Editor browser flow downloaded a
MusicXML document beginning `<score-partwise`, a MIDI file beginning `MThd`,
and a PNG beginning `89504e470d0a1a0a`; the PNG status read
`Downloaded 1 PNG page.` The PDF path is covered by the A4 print-document
test and the host contract.

Cache keys: `notation-editor.js?v=22c2ed87673f`,
`writer-notation-workspace.js?v=c1b3761a9753`,
`writer-notation-workspace.css?v=db59e2c29ef1`,
`writer-score-adapter.js?v=f0a662080e88`,
`writer-history.js?v=4d81ca8c29d3`,
`writer-output.js?v=a15a52ed52e3`.
