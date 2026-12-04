# Writer Engine — Entry Chooser Plan

## Purpose

Writer Engine owns score-document behavior and, for the user-approved Notation Lab entry flow, the compact Create-triggered action chooser.

## Phase 1 — Create-triggered entry chooser

### Approved behavior

- The Web host's page-level Create action asks Writer Engine to open a modal chooser.
- The Writer Engine-owned dialog contains exactly three choice boxes: Open, Create, and Scan. It has no descriptive heading.
- Open, Create, and Scan invoke callbacks provided by the Web host. Writer Engine does not own file parsing, score setup fields, scanning, OCR, or persistence in this slice.
- Close button, Escape, and backdrop click dismiss the dialog; focus returns to the page-level Create trigger.

### Implementation boundary

`entry-chooser.js` owns the dialog element, markup, isolated styles, basic accessibility, and action dispatch. This is a narrowly scoped exception to the DOM-free Writer Engine core, explicitly approved for this UI surface. The host retains ownership of each action's existing workflow. Notation Engine remains untouched.

### Verification

Run the standalone Node test with:

```sh
node "Website/Writer/Writer Engine/test/entry-chooser.test.js"
```

Also run `node --check` on the engine and host scripts and verify the Notation Lab page in a browser.

### Not in scope

- Score document model or editing commands.
- MusicXML/MIDI parsing, persistence, camera input, or notation recognition.
- Replacing the Web host's existing Open/Create/Scan workflow handlers.
