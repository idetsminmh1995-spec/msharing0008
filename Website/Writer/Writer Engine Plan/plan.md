# Writer Engine — Notation Lab Create Dialog Plan

## Architecture contract — Writer Engine consumes Notation Engine — approved 2026-12-06

Writer Engine owns the Notation Lab writing experience: editor workflow, note-entry UI, selection/cursor interaction, menus/toolbars, and authoring orchestration. It calls the Notation Engine public API to create, validate, transform, serialize, and render the semantic score. Writer Engine must not create a parallel MusicXML/score model or move notation semantics into its UI package.

The dependency direction is:

```text
Writer Engine UI/workflow → Notation Engine public API → score/timing/notation output
```

Sound and Video remain separate downstream consumers of Notation Engine. Writer Engine does not own Sound Engine playback buttons or Video Engine composition.

## Purpose

Writer Engine owns the modal container for the approved Notation Lab Create setup. The Web host owns the setup fields, instrument-specific Sheet choices, validation, and route transition. This narrowly scoped UI exception does not move browser UI into Notation Engine.

## Phase 1 — Direct Create setup dialog

### Approved behavior

- Clicking the page-level Create card opens the Writer Engine modal directly at the Instrument and Sheet selection step.
- Do not show Open/Create/Scan choice boxes inside the modal. Open and Scan remain separate page-level Notation Lab choices.
- The Web host mounts its existing setup form into the Engine-owned dialog. Sheet options are enabled and populated according to the selected instrument.
- Title and Composer are optional. BPM and Time signature remain required; Time signature defaults to `4/4`.
- The Web host shows a required Key selector for pitched instruments (default `C major`) and hides/disables it for Drum, preserving Drum's existing details form.
- Done closes the setup dialog and navigates to `notation-editor.html`, whose visible page content is only the existing Header Bar.
- Close button, Escape, and backdrop click dismiss the dialog; focus returns to the page-level Create trigger.

### Implementation boundary

`entry-chooser.js` owns the native dialog, isolated modal styles, close control, backdrop handling, and focus return. The Web host retains ownership of Instrument/Sheet choices, form fields, validation, and routing. Notation Engine remains untouched.

The Cloudflare Pages asset root is `Website/Web/Web/`. Publish the browser-ready dialog there as `writer-entry-chooser.js`, load it from the Notation Lab page using a root-local path, and keep the published file byte-identical to `entry-chooser.js` (enforced by the standalone test). Do not load the source through a path outside the deployed asset root.

## Verification

Run the standalone Node test with:

```sh
node "Website/Writer/Writer Engine/test/entry-chooser.test.js"
```

Also run `node --check` on the Engine and host scripts, compare source and published bundle, and verify the complete flow in a browser.

## Not in scope

- Score document model or editing commands.
- MusicXML/MIDI parsing, persistence, camera input, or notation recognition.
- Editor canvas or tools; the initial Editor route intentionally remains Header-only.


## Phase 2 — Notation Editor workspace and Engine consumer wiring

**Approved by user:** 2026-12-05. The `/notation-editor` page now proceeds beyond its prior Header-only scaffold. The existing Header Bar markup and appearance are fixed and must not be changed; all new content starts beneath it.

### Ownership and behavior

- Writer Engine owns the editor workspace UI and interaction surface: compact workspace toolbar, notation-stage shell, note/rest entry controls, score location controls, undo/redo, view selection, and transport controls. Its component remains independent of Notation/Sound internals and accepts host-supplied actions/state.
- The Web page is the thin host adapter: it restores the score setup, reads a user-selected raw MusicXML file locally, calls the public Notation Engine API to create/parse, engrave, lay out, and render the score, applies Writer edits through public Notation Engine commands/history, and calls the public Sound Engine API for SoundFont loading/play/stop.
- The user may create a blank score using the existing Notation Lab setup or open raw `.xml` / `.musicxml`. The supported import limit is the Notation Engine's declared `score-partwise` subset; `.mxl`, MIDI, and unsupported XML roots must be reported rather than silently accepted.
- The workspace provides basic pitch/duration note entry and rest insertion, with edits applied through Notation Engine commands and Undo/Redo through Engine history. It offers actual Engine-rendered Page and Horizontal/continuous layouts.
- SoundFont loading is user-initiated, uses the Sound Engine's configured R2 loader and browser backend, and exposes loading/error state. No large SoundFont is fetched automatically on page entry.

### First-slice exclusions

No Header Bar redesign, scan/OCR, MIDI editor/import, account or cloud persistence, collaboration, PDF/video export, advanced notation tools, or transport-to-notation cursor synchronization is included. Unsupported or unavailable Sound Engine/browser asset behavior must be stated in the UI rather than faked.


## Phase 2 status — Notation Editor workspace (2026-12-06)

**Implemented and verified for the first slice.** Writer workspace source is `notation-workspace.js` and `notation-workspace.css`, published as byte-identical Web-root mirrors. The workspace suite passes 5/5 plus the existing Entry Chooser test. Chromium verified workspace mounting, score rendering, basic note/rest/history controls, actual Page/Continuous Engine layout calls, local score restore/import host state, and Sound UI's no-auto-load disclosure before the final flat-bundle path adaptation. The final paths passed post-rebase Node tests and parity checks but were not re-smoked in Chromium. Detailed evidence and explicit limits are in `Website/Writer/Writer Engine Doc/DOC.md` and `Website/Web/Web Doc/DOC.md`.

Writer ownership remains UI/actions/state presentation only. The Web host owns routing, file/metadata handoff and local browser persistence; Notation Engine owns document/commands/render; Sound Engine owns sample loading, playback scheduling and audio backend. Multi-staff setup templates, advanced editing and cloud persistence remain out of scope.


### Phase 2 final verification addendum — 2026-12-06

The updated workspace suite passes **5/5**, including static contract checks for the local IndexedDB file handoff and the no-upload condition. Chromium confirmed that Lab stores the selected File, Editor consumes/deletes it and renders it locally; compressed `.mxl` was rejected with an explicit diagnostic before the flat-bundle path adaptation. See the Writer and Web implementation records for details.


## Phase 3 — Writer Engine UI/UX direction (2026-12-06)

**User direction; planning only. Do not implement this redesign until the user finishes describing the Editor Header reference.** The existing Main Header must remain exactly as it is. The attached screenshot is current-page context that the user said is not the desired workspace design; it does not approve keeping the screenshot's existing Editor Header controls.

### Page structure requested

- Keep the existing site **Main Header** unchanged.
- Place a distinct **Editor Header** immediately below the Main Header.
- Provide the score-editing workspace below the Editor Header.
- Provide an **Editor Sidebar** with an arrow control that hides/shows the sidebar.
- Place an **Editor Bottom Bar** along the bottom of the Editor workspace. Whether it is fixed, sticky, or in normal flow is not specified yet.

### Editor Header direction so far

- Put a **Back** button at the left.
- Beside it, provide the area/control the user will use to write or enter notes.
- Show the note controls/items after that area.
- The user will provide/clarify a sample for which controls belong in the Editor Header. Exact icons, labels, order beyond the points above, actions, spacing, and responsive behavior remain undecided; do not invent them in implementation.

### Ownership and boundary

This requested UI/UX is Writer Engine workspace work. Writer Engine owns the Editor Header, collapsible sidebar, Editor Bottom Bar, and their UI interactions. The Web page remains the host adapter to Notation Engine and Sound Engine; their APIs and ownership do not change as a consequence of this visual redesign. The Main Header, its markup, and shared styling are explicitly outside scope.

### Planning gate / acceptance notes

Before implementation, incorporate the user's remaining Header reference and any further control details into this Plan. The later implementation must preserve the Main Header byte-for-byte, place the three Editor regions below it in the specified hierarchy, provide an operable sidebar arrow toggle, and implement only the Header controls the user confirms. No Editor UI code or styling changes are authorized by this planning entry alone.
