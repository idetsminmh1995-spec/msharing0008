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
