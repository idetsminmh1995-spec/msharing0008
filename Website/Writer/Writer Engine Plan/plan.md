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

- Implementing the canonical score document model or pure editing-command
  semantics. Writer calls those Notation Engine APIs; it owns the UI intent,
  selection, interaction, and history workflow.
- MusicXML/MIDI parsing, persistence, camera input, or notation recognition.
- Editor canvas or tools; the initial Editor route intentionally remains Header-only.


## Phase 2 — Notation Editor workspace and Engine consumer wiring

**Approved by user:** 2026-12-05. The `/notation-editor` page now proceeds beyond its prior Header-only scaffold. The existing Header Bar markup and appearance are fixed and must not be changed; all new content starts beneath it.

### Ownership and behavior

- Writer Engine owns the editor workspace UI and interaction surface: compact workspace toolbar, notation-stage shell, note/rest entry controls, score location controls, undo/redo, view selection, and transport controls. Its component remains independent of Notation/Sound internals and accepts host-supplied actions/state.
- The Web page is a temporary host adapter for routing, local file/persistence
  handoff, and runtime calls. Writer Engine owns the authoring logic currently
  located in `Website/Web/Web/notation-editor.js`; it calls the public Notation
  Engine score/edit API and the public Sound Engine API for SoundFont
  loading/play/stop. The Notation Lab Open → Editor display path now uses the standalone browser API.
- The user may create a blank score using the existing Notation Lab setup or open `.xml`, `.musicxml`, or `.mxl` MusicXML through the current Engine reader. The declared `score-partwise` subset remains the notation limit; MIDI is a performance-event format, not notation input, and unsupported XML roots must be reported rather than silently accepted.
- The workspace provides basic pitch/duration note entry and rest insertion.
  Planned migration: Writer constructs edit intent and calls the canonical
  Notation Engine commands/transactions; WriterHistory remains the owner of
  Undo/Redo rather than an Engine history stack. It offers actual Engine-rendered Page and Horizontal/continuous layouts.
- SoundFont loading is user-initiated, uses the Sound Engine's configured R2 loader and browser backend, and exposes loading/error state. No large SoundFont is fetched automatically on page entry.

### First-slice exclusions

No Header Bar redesign, scan/OCR, MIDI editor/import, account or cloud persistence, collaboration, PDF/video export, advanced notation tools, or transport-to-notation cursor synchronization is included. Unsupported or unavailable Sound Engine/browser asset behavior must be stated in the UI rather than faked.


## Phase 2 status — Notation Editor workspace (2026-12-06)

**Implemented and verified for the first slice.** Writer workspace source is `notation-workspace.js` and `notation-workspace.css`, published as byte-identical Web-root mirrors. The workspace suite passes 5/5 plus the existing Entry Chooser test. Chromium verified workspace mounting, score rendering, basic note/rest/history controls, actual Page/Continuous Engine layout calls, local score restore/import host state, and Sound UI's no-auto-load disclosure before the final flat-bundle path adaptation. The final paths passed post-rebase Node tests and parity checks but were not re-smoked in Chromium. Detailed evidence and explicit limits are in `Website/Writer/Writer Engine Doc/DOC.md` and `Website/Web/Web Doc/DOC.md`.

Writer owns UI/actions/state presentation and authoring intent. The Web host is a thin adapter for routing, file/metadata handoff, local browser persistence, and runtime calls; Notation Engine owns the canonical document and pure commands/transactions/rendering; WriterHistory owns undo/redo; Sound Engine owns sample loading, playback scheduling and audio backend. Multi-staff setup templates, advanced editing and cloud persistence remain out of scope.


### Phase 2 final verification addendum — 2026-12-06

The updated workspace suite passes **5/5**, including static contract checks for the local IndexedDB file handoff and the no-upload condition. Chromium confirmed that Lab stores the selected File, Editor consumes/deletes it and renders it locally; compressed `.mxl` was rejected with an explicit diagnostic before the flat-bundle path adaptation. See the Writer and Web implementation records for details.


## Phase 3 — Writer Engine UI/UX direction (2026-12-06)

### Current active decision — Header-only route (2026-12-06, supersedes the initial Phase 3 page structure and planning gate below)

The user's latest direction explicitly removes **all existing content below the Editor Header, including the score canvas**. Do not retain or restore the score canvas, old workspace toolbar, inspector, Sound controls, diagnostics panel, or other below-Header UI unless separately requested. Keep the site Main Header unchanged. The Writer Editor Header remains fixed at `top: var(--header-height)`, uses the Main Header's theme variables, and its controls remain enabled.

The 28 toolbar icons use the conventional Notation Engine-backed mapping selected after the user asked to proceed without further clarification: note durations immediately insert notes at the active voice cursor; rest inserts the selected duration; an accidental is held for the next inserted note; tie joins the last two adjacent matching notes; beam/slur use the latest two eligible note/chord events; articulation marks the latest note/chord; 3:2 tuplet modifies the latest three eligible events; voice 1/2 selects the voice (creating voice 2 across measures if necessary); plus adds aligned measures; gear opens default pitch/octave settings; Back returns to Notation Lab. The score itself is intentionally not drawn or selectable on this route. Header status and pressed states provide feedback. Model-edit migration to the canonical typed Engine command/transaction API is
planned; WriterHistory remains host-owned and browser-local draft persistence
remains Writer/Web workflow.


**အသုံးပြုသူ၏ UI/UX ဦးတည်ချက်။** Main Header ကို လုံးဝမပြောင်းရ။ ယခင် full-page screenshot သည် အသုံးပြုသူမလိုချင်သော လက်ရှိပုံစံကိုသာ ပြထားသည်။ နောက်ဆုံးပေးထားသော အလျားလိုက် toolbar screenshot သည် Editor Header အတွက် ပထမ reference ဖြစ်သည်။ အသုံးပြုသူက screenshot ထဲရှိ လက်ရှိ icon အစဉ်ကို Back နောက်တွင် ထားရန် အတည်ပြုထားပြီး၊ နောက်ထပ် controls များကို နောက်ပိုင်း ထပ်ထည့်မည်ဟု ပြောထားသောကြောင့် ဒီစာရင်းသည် မပြီးဆုံးသေးပါ။

### Page structure requested

- Keep the existing site **Main Header** unchanged.
- Place a distinct **Editor Header** immediately below the Main Header.
- Provide the score-editing workspace below the Editor Header.
- Provide an **Editor Sidebar** with an arrow control that hides/shows the sidebar.
- Place a compact **Editor Bottom Bar** at the viewport bottom using fixed positioning so it does not move when the page or score content scrolls. Its controls and operational content remain unspecified until the user provides them.

### Editor Header direction so far

- **Back** ခလုတ်ကို Editor Header ရဲ့ အရှေ့ဆုံး/ဘယ်ဘက်အစမှာထားရန်။
- Back ပြီးချင်း screenshot ထဲက လက်ရှိ icon အားလုံးကို ပုံထဲရှိ ဘယ်မှညာ အစီအစဉ်အတိုင်း ထားရန်။ Screenshot reference ထဲတွင် Back မပါပါ။
- Screenshot ကို pictogram များ၏ မြင်ရသောပုံသဏ္ဌာန်၊ ဘယ်မှညာအစီအစဉ်၊ အုပ်စုခြားမျဉ်းများနှင့် ဒုတိယ pictogram ပေါ်ရှိ highlight ကိုသာ ပြန်ဆွဲရန် အသုံးပြုပါ။
- Screenshot တွင် text label များမပါသည့်အတွက် သင်္ကေတတစ်ခုချင်း၏ အမည်၊ အဓိပ္ပါယ်နှင့် action ကို မခန့်မှန်းရ။ အမြင်အားဖြင့် မသေချာသော icons များကို ပုံသဏ္ဌာန်/အုပ်စုအဖြစ်သာ provisional မှတ်ထားပြီး user confirmation ကိုစောင့်ရန်။
- အသုံးပြုသူက Editor Header controls ထပ်ထည့်ရန်ရှိကြောင်း ပြောထားသည်။ ထို့ကြောင့် လက်ရှိ screenshot သည် toolbar အပြည့်အစုံမဟုတ်သေးဘဲ final UI specification မဟုတ်ပါ။

### Ownership and boundary

This requested UI/UX is Writer Engine workspace work. Writer Engine owns the Editor Header, collapsible sidebar, Editor Bottom Bar, and their UI interactions. The Web page remains a thin host for routing, file open/persistence, and runtime calls to Notation and Sound; authoring logic is planned to move from `notation-editor.js` into Writer Engine. The Main Header, its markup, and shared styling are explicitly outside scope.

### Planning gate / acceptance notes

အသုံးပြုသူက screenshot toolbar ကို အရင်ဆုံး ဆွဲရန် အတည်ပြုထားသည်။ ပထမ slice တွင် Main Header ကို byte-for-byte မပြောင်းဘဲ၊ Back ပြီးနောက် screenshot icon အစဉ်ကို visual-only, disabled placeholder များအဖြစ် ပြရန်; icon တစ်ခုချင်း၏ အမည်/action သို့မဟုတ် ထပ်မံထည့်မည့် controls များကို မခန့်မှန်းရန်။ နောက်ထပ် controls နှင့် function များကို အသုံးပြုသူပေးသည့်အခါ Plan ထဲသို့ ထည့်ပြီးမှ wire လုပ်ရန်။ Sidebar/Bottom Bar နှင့် ကျန် Workspace redesign ကို သီးခြားအဆင့်များအဖြစ် ဆက်လုပ်ရန်။


## Phase 2 follow-up — Notation Lab Open → standalone Engine → Editor Canvas (2026-12-07)

**Status:** Implemented for local file display. The existing Notation Lab IndexedDB handoff remains unchanged and still stores the selected `File` locally without uploading it. The Editor now reads the handed-off bytes with `MSharingNotationEngine.readMusicFile`, validates the `ScoreDocument`, renders SVG through `renderSvg`, checks display/sound source-ID consistency, and passes the SVG to the Writer-owned score canvas with an accessible imported-score label.

The standalone Engine browser bundle is generated and copied into the Cloudflare asset root by `npm run web:sync`; the published `Website/Web/Web/notation-engine-public.js` is currently stale relative to the canonical browser build (see `Website/Notation/Notation Doc/STALE_PUBLIC_BUNDLE.md`) and must not be rebuilt before owner approval. The current reader supports its declared MusicXML (`.xml`, `.musicxml`, `.mxl`), MuseScore (`.mscx`, `.mscz`), ABC (`.abc`), and MEI (`.mei`) subsets. MIDI files are identified and rejected as performance data rather than notation.

This section records the earlier Open/display-only integration state. That migration gate is now closed by the 2026-12-29 Stage 4 work: blank-score creation, timing, validation, and Writer edit commands call the canonical Engine through the adapter, and the legacy Web notation bundle has been removed. WriterHistory remains the host-owned undo/redo workflow rather than a second notation Engine.

Verification: Engine `npm run verify` passed **105/105**; Writer Engine tests passed **10/10**. Chromium completed local Open → IndexedDB handoff → Editor Canvas for MusicXML, ABC, MEI, MuseScore `.mscx`, and archived `.mscz`; all rendered source-addressed notes with accessible imported-file labels, consumed the pending handoff, and made no upload requests. There were no page exceptions or non-favicon HTTP failures.


## Phase 4 — Writer-owned authoring orchestration and canonical edit API (planned, 2026-12-27)

Writer Engine will take ownership of the authoring logic currently in
`Website/Web/Web/notation-editor.js`: intent construction, selection/cursor
coordination, toolbar/Header/Side Bar/Bottom Bar actions, and calls to the
canonical Notation Engine `applyCommand`/`applyTransaction` APIs. WriterHistory
continues to own past/present/future snapshots and undo/redo labels. Web becomes
a thin host for routing, file open, local persistence, and Worker/R2 calls.

The published browser bundle is stale today; parity and bundle refresh are
release gates, not evidence that this phase is complete.
