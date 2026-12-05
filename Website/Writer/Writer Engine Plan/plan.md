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
