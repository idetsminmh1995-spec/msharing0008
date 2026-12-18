# M Sharing Web — Implementation Documentation

## Cross-engine architecture contract — approved 2026-12-06

Notation Engine is the source of truth for MusicXML reading, semantic score meaning, exact notation timing, notation layout, and notation rendering. Web, Writer Engine, Sound Engine, and Video Engine are downstream consumers or orchestrators and must use documented public contracts rather than creating parallel notation interpreters.

For **Create Video → Drum Video**, the intended flow is:

```text
MusicXML → Notation Engine → notation view in the reserved Video Area
                         └→ timing/events → Sound Engine → generated audio
```

The Video Engine owns composition/export, while Web owns controls and workflow orchestration. The Sound Engine has no standalone Play/Pause UI; its API is called by the host using Notation Engine-derived score/timing. In Notation Lab, Writer Engine owns the authoring/editor workflow and calls Notation Engine for score creation, validation, transformation, and rendering.

Create Video now reads MusicXML through Notation Engine, builds playback events from the canonical score, and passes the same score to Sound Engine. The Web host no longer parses MusicXML for metadata or playback. Real-device audio measurements are still external; `device-audio-check.html` is the harness.

## 2026-12-06 — Notation Editor drum notes play the drum lane

A drum note written in Notation Lab used to reach playback as a pitched note,
so its written display pitch became the MIDI key: snare C5 played 72 (Long
Whistle), kick F4 played 65 (High Timbale), and hi-hat G5 played 79 (Open
Cuica). The editor now resolves the GM drum key through
`notationEngine.drumKeyForPitch()` and records it as `soundingPitch` on the
inserted event; the Sound Engine uses the same key, and a percussion note with
no lane is silent instead of pitched.

Verification: `test-notation-open-browser.mjs` reads the saved draft and
asserts snare C5 records D2 (key 38), kick F4 records C2 (key 36), and hi-hat
G5 records F#2 (key 42). Sound Engine **76/76**, Notation Engine **549/549**.

Browser cache keys: `notation-engine-public.js?v=77093010567e`,
`sound-engine.js?v=bfd90942fe43`, `notation-editor.js?v=52a616412967`,
`drum-studio.js?v=36745ddc9abc`, `device-audio-check.js?v=e815d4f271d4`.

## 2026-12-03 — Phase 1 compact Header Bar

**Status:** Implemented for structure, compact styling, responsive layout, and accessibility. Product behavior remains open.  
**Plan:** `Website/Web/Web Plan/plan.md`

### User-approved scope

The Header Bar inventory is:

- M Sharing logo
- Courses
- Store
- Create Video
- Notation Lab
- Chord & Lyrics
- Music Lab
- Search icon
- Dark/Light mode icon
- Language-change icon
- Notification icon
- Favorite icon
- Account icon

The user also requested that the Header Bar become smaller than the existing placeholder.

### Completed work

- Created the Web-wide living plan at `Website/Web/Web Plan/plan.md`.
- Replaced the text-only placeholder navigation with a semantic Header Bar containing a brand link, destination links, and global action buttons.
- Added inline SVG icon treatments so the first slice has no external icon dependency.
- Reduced the header target from 72px to 56px on desktop and 52px on small screens.
- Added compact spacing, responsive overflow handling, hover states, and visible keyboard focus treatment.
- Added accessible names to all icon-only controls and kept decorative SVG paths hidden from assistive technology.
- Kept actions as non-functional placeholders rather than implying that search, theme, language, notification, favorite, or account behavior already exists.

### Changed files

- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`
- `Website/Web/Web/index.html`
- `Website/Web/Web/styles.css`

### Verification

- Confirmed the repository started clean on `main` before this slice.
- Performed static markup/style review for the approved header inventory.
- Confirmed the page uses links for destinations and buttons with `aria-label` for icon actions.
- Confirmed compact header variables are shared by the fixed header and body offset.
- Confirmed narrow-screen rules reduce spacing and preserve access to the full header row without page-level layout changes.

### Not completed / next work

- No route destinations or active navigation state yet.
- No working search, theme switching, language switching, notifications, favorites, or account flow yet.
- No mobile menu interaction yet; the mobile interaction pattern requires a separate decision.
- No Courses, Store, Create Video, Notation Lab, Chord & Lyrics, or Music Lab page content yet.
- No backend, account, database, or persistence integration was added.

### Next approved slice

Decide and implement Header Bar behavior: route model, active state, mobile menu pattern, and the first interactive global action. Record the result here and update the living plan before moving to page content.


## 2026-12-03 — Phase 2A theme control and compact Bottom Bar

**Status:** Implemented for local theme behavior and responsive visual structure. External destinations and payment behavior remain open.
**Plan:** `Website/Web/Web Plan/plan.md`

### Completed work

- Added a functional Dark/Light Mode toggle to the Header Bar.
- Added `theme.js`, which applies the saved theme before interaction, follows the system preference when no saved value exists, and persists the user's choice in `localStorage` under `m-sharing-theme`.
- Added `aria-pressed` and dynamic accessible labels to the theme button.
- Added a compact Bottom Bar with app-download links on the left, centered copyright text, and payment marks on the right.
- Added responsive wrapping so the Bottom Bar remains usable on narrow screens.
- Added light and dark color tokens for the header, page, links, and Bottom Bar.

### Changed files

- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`
- `Website/Web/Web/index.html`
- `Website/Web/Web/styles.css`
- `Website/Web/Web/theme.js`

### Not completed / next work

- App download links currently use placeholder `#` destinations.
- Payment marks are visual indicators only; checkout and payment-provider integration are not implemented.
- No account sync exists for theme preference.
- Footer legal links, final copyright wording, and the approved payment-provider list still need decisions.

### Next approved slice

Decide the official app-store URLs and payment-provider set, then replace the placeholder destinations/marks. After that, continue with the first real Header action or the Web shell page content.

## 2026-12-03 — Phase 2B compact Create Video menu

**Status:** Implemented as an accessible compact choice menu. Instrument workflows remain open.
**Plan:** `Website/Web/Web Plan/plan.md`

### Completed work

- Changed Create Video from a passive destination link into an interactive Header Bar control.
- Added a compact menu that opens below the Header Bar when Create Video is selected.
- Added small cards for Drum, Piano, Guitar, Bass, Violin, Cello, and Metronome.
- Added `aria-expanded`, outside-click close behavior, Escape-to-close behavior, and focus return to the Create Video control.
- Kept card dimensions deliberately small so the menu behaves as a quick chooser rather than a large dashboard.

### Changed files

- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`
- `Website/Web/Web/index.html`
- `Website/Web/Web/styles.css`
- `Website/Web/Web/header.js`

### Not completed / next work

- The cards currently use placeholder destinations and do not launch creation workflows.
- No active card selection, video setup form, instrument configuration, or Metronome settings were added.
- The final instrument list and icon artwork still need confirmation.

### Verification

- Static markup review confirms all seven requested compact choices are present.
- Menu trigger and menu panel expose the expected `aria-expanded` and `aria-hidden` states.
- Escape and outside-click handlers are covered by the implementation logic.
- `node --check` passes for both browser scripts, and `git diff --check` passes before commit.



## 2026-12-03 — Phase 2C direct Create Video page and brand color

**Status:** Implemented as a direct page navigation and compact choice page. Instrument workflows remain open.
**Plan:** `Website/Web/Web Plan/plan.md`

### Completed work

- Replaced the Create Video dropdown interaction with a direct link to `create-video.html`.
- Removed the arrow from the Create Video Header Bar label.
- Created a dedicated Create Video page containing compact boxes for Drum, Piano, Guitar, Bass, Violin, Cello, and Metronome.
- Added `aria-current="page"` and an active navigation style on the Create Video page.
- Set the Web accent token to the approved brand color `#FF0006` / `rgb(255, 0, 6)` for both theme modes.
- Kept the existing Dark/Light Mode and Bottom Bar on the new page.

### Changed files

- `Website/Web/Web/index.html`
- `Website/Web/Web/create-video.html`
- `Website/Web/Web/styles.css`
- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`
- Removed the unused `Website/Web/Web/header.js` dropdown controller.

### Not completed / next work

- The seven choice boxes still use placeholder destinations and do not start real workflows.
- No instrument setup, Metronome controls, video timeline, or rendering flow was added.
- Final icon artwork and the production instrument taxonomy still need confirmation.

### Verification

- Confirmed Create Video is a direct link with no arrow markup.
- Confirmed the dedicated page contains all seven compact choices.
- Confirmed the accent token is `#FF0006` and the RGB contract is documented.
- Confirmed the existing theme and footer controls are present on the new page.
- `node --check` and `git diff --check` pass before commit.


## 2026-12-03 — Phase 2D Drum Studio and Preview Video workspace

**Status:** Implemented as a responsive two-panel scaffold with live local preview binding. Rendering and download services remain open.
**Plan:** `Website/Web/Web Plan/plan.md`

### Completed work

- Drum now links to `create-video.html#drum`.
- Added the left-side Drum Studio controls and right-side Preview Video panel.
- Added MusicXML file input, Logo input, Title 1, Title 2, Drum Brand, Drum Model, Count Voice, Sound Model, Count, Video Ratio, and Video Color controls.
- Added compact Generate Video, Download video, and Cancel controls.
- Added direct preview updates for text, count, ratio, and color changes.
- Added filename feedback for MusicXML selection and local logo preview feedback.
- Added ratio options `16:9 / 1920 × 1080`, `9:16 / 1080 × 1920`, and `1:1 / 1080 × 1080`.
- Added responsive stacking for smaller screens while preserving the left/right split on wider screens.

### Changed files

- `Website/Web/Web/create-video.html`
- `Website/Web/Web/drum-studio.js`
- `Website/Web/Web/styles.css`
- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`

### Not completed / next work

- MusicXML is selected locally but not parsed into the preview.
- Generate Video does not yet invoke a video renderer.
- Download video does not yet produce a file.
- Drum brand/model, Sound Model, Count Voice, and count behavior need the next product detail pass.

### Verification

- HTML parsing passes for the Create Video page.
- `node --check` passes for `theme.js` and `drum-studio.js`.
- Static checks cover the two-panel workspace, all requested controls, live-binding markers, and all three ratio dimensions.
- `git diff --check` will be run before commit.

## 2026-12-03 — Phase 2E full Web View and compact action row

**Status:** Implemented as a tighter full-view Drum workspace. Further visual details remain open.
**Plan:** `Website/Web/Web Plan/plan.md`

### Completed work

- Removed the route-level `Create Video / Drum` and `Drum Studio` heading block from the Drum route.
- Reduced route-level padding so the working split uses the Web View more fully.
- Kept the left Drum Studio panel and right Preview Video panel as the primary workspace.
- Moved Cancel into the same row as Generate Video and Download video.
- Added route-specific full-view styling without changing the compact Header Bar and Bottom Bar contracts.

### Not completed / next work

- No video rendering or download service was added.
- MusicXML and drum behavior remain preview scaffolding.
- Further layout and control details will follow the next specification pass.

### Verification

- Confirmed the route-level extra headings are removed from the Drum Studio markup.
- Confirmed the three action controls share one action row.
- Confirmed the full-view route class and reduced-spacing CSS markers are present.
- `node --check` and `git diff --check` pass before commit.


## 2026-12-03 — Phase 2F simplified Drum Studio controls

**Status:** Implemented as compact form rows with selection controls for brand, model, and count.
**Plan:** `Website/Web/Web Plan/plan.md`

### Completed work

- Removed the individual card-like box treatment from MusicXML, Logo, Title 1, Title 2, and related Drum Studio control rows.
- Changed Drum Brand from free text to a selectable dropdown.
- Changed Drum Model from free text to a selectable dropdown.
- Changed Count from free text to a selectable count-pattern dropdown.
- Preserved live preview updates for the selected values.

### Not completed / next work

- The option lists are initial placeholders until the final product values are confirmed.
- MusicXML parsing, validation, and renderer behavior remain unconnected.

### Verification

- Confirmed Drum Brand, Drum Model, and Count use `select` controls.
- Confirmed control rows no longer use individual bordered cards.
- Confirmed the existing two-panel full Web View and same-row action controls remain intact.
- `node --check` and `git diff --check` pass before commit.

## 2026-12-03 — Phase 2G media row and title styling

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

MusicXML file and Logo now share one desktop form row. Video Color is a select control with only Black and White; the selected value changes the Preview Video background and foreground contrast. Video Ratio now shows only `16:9`, `9:16`, and `1:1` in both the form and preview label.

Title 1 and Title 2 remain editable text inputs. Each title now has its own Font Size number control and Font Color picker, with changes applied live to the Preview Video.

The current implementation still uses local preview behavior; MusicXML parsing, validation, and actual video rendering remain unfinished. Final typography ranges and default values are also pending product confirmation.

Verification completed: HTML parse, title-control presence checks, Black/White and ratio-option checks, `node --check`, and `git diff --check`.

## 2026-12-03 — Phase 2H borderless main controls and compact title style boxes

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

The requested main controls remain borderless compact rows: MusicXML file, Logo, Title 1, Title 2, Drum Brand, Drum Model, Count Voice, Sound Model, Count, Video Ratio, and Video Color. The title styling controls are now grouped into small boxes instead of separate labeled rows.

Each title style box contains a size slider, a numeric size input, and a color swatch on one row. The visible `Title 1 Font Color`, `Title 2 Font Color`, and similar labels were removed. Slider and number changes stay synchronized and continue to update the Preview Video live.

Verification completed: HTML parse, control-presentation checks, title-style row checks, `node --check`, and `git diff --check`.

## 2026-12-03 — Phase 2I labels outside, controls inside boxes

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

The Drum Studio form now places every interactive control inside a compact bordered box. The corresponding control title is outside the box. This applies consistently to MusicXML file, Logo, Title 1, Title 2, Drum Brand, Drum Model, Count Voice, Sound Model, Count, Video Ratio, Video Color, and title styling controls.

Title 1 and Title 2 style controls remain compact: each box contains the size slider, numeric size input, and color swatch on one row. The earlier visible Font Color labels remain removed.

Verification completed: HTML parse, boxed-control and label-placement checks, responsive CSS review, `node --check`, and `git diff --check`.

## 2026-12-03 — Phase 2J polished title control layout

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

Title 1 and Title 2 are now each a vertical group. The small title heading is above its text-entry box. Directly below that box, the font-size slider, numeric size input, and color swatch share one compact row. The earlier visible Font Color labels remain absent.

MusicXML file, Logo, and the remaining form controls use the same small-label-above-box hierarchy. Spacing, borders, label weight, and control heights were tightened to remove the visually oversized and uneven appearance while preserving responsive behavior.

Verification completed: HTML parse, title-group structure checks, live-control presence checks, `node --check`, and `git diff --check`.

## 2026-12-03 — Phase 2K borderless title typography tools

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

The outer box around the Font Size and Font Color tools was removed. Under each title text box, the font-size bar is now slim and long, followed by a compact number input and a small color swatch on the same row.

Dragging the font-size bar changes the number, and changing the number moves the bar back to the same value. The preview font size and color continue to update live.

Verification completed: HTML parse, typography-control structure checks, bidirectional sync-marker checks, `node --check`, and `git diff --check`.

## 2026-12-03 — Phase 2L Count Voice and Sound Model volume controls

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

Count Voice now has selectable `On` and `Off` options, followed by a compact volume slider and number input. Sound Model now has its own volume slider and number input below the control heading.

Both slider/number pairs stay synchronized in either direction. The preview continues to receive the selected Count Voice state, while actual audio-engine volume behavior remains a later integration task.

Verification completed: HTML parse, On/Off option checks, volume-control checks, bidirectional synchronization-marker checks, `node --check`, and `git diff --check`.

## 2026-12-03 — Phase 2M title-like vertical audio control groups

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

Count Voice and Sound Model now follow the Title layout pattern. Each has a small heading, a selection box below it, and a volume slider plus number input on the next row. Count Voice retains the On/Off options, and both volume pairs remain bidirectionally synchronized.

Verification completed: HTML parse, vertical audio-group structure checks, removal of the combined horizontal volume layout, `node --check`, and `git diff --check`.

## 2026-12-03 — Phase 2N Count Voice selection and draggable title size bars

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

Count Voice now first provides `Count Voice 1`, `Count Voice 2`, and `None`. On the volume row below, the On/Off selector appears before the volume bar and number input. The Preview Video reflects the selected voice and enabled state.

Title font-size bars now have explicit draggable styling and remain synchronized with their number inputs in both directions. Dragging the bar changes the number and preview font size; entering a number moves the bar accordingly.

Verification completed: HTML parse, Count Voice option and On/Off placement checks, draggable-slider CSS checks, bidirectional synchronization checks, `node --check`, and `git diff --check`.

## 2026-12-04 — Phase 2O Count patterns and working title sliders

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

Count now provides exactly three choices: `1 2 3 4`, `1& 2& 3& 4&`, and `1e&a 2e&a 3e&a 4e&a`.

The title Font Size range controls were repaired so dragging the bar updates the number and preview instead of being immediately overwritten by the generic listener. Number input continues to update the bar. The custom mouse pointer styling was removed so the normal pointer remains unchanged.

Verification completed: HTML parse, exact Count-option checks, range-listener event-order checks, absence of custom cursor styling, `node --check`, and `git diff --check`.

## 2026-12-04 — Phase 2P borderless full Preview Video controls

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

The Preview Video panel no longer renders as a nested bordered card. Its preview frame expands into the available panel area without the previous outer panel border and padding.

Play/Pause and Full screen controls were added. Play toggles the local preview playing state and updates its accessible label; Full screen uses the browser Fullscreen API on the preview frame. A subtle playing-state animation makes the local scaffold state visible until an actual generated video source is connected.

Verification completed: HTML parse, preview-control presence checks, Play/Pause state checks, Fullscreen API checks, borderless-preview CSS checks, `node --check`, and `git diff --check`.

## 2026-12-04 — Phase 2Q Preview panel box with borderless video stage

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

The Preview Video panel now has the compact outer box treatment again, matching the Drum Studio panel. The inner video preview stage and preview frame do not have a separate border, so the video is not enclosed by an extra video-file frame.

Play/Pause and Full screen controls remain available inside the Preview panel.

Verification completed: panel-box CSS checks, borderless preview-stage checks, `node --check`, and `git diff --check`.

## 2026-12-04 — Phase 2R restore simple Preview Video view

**Status:** Restored for screenshot-based design feedback and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

The Preview Video was returned to the earlier simple version: the Preview Video heading and live preview stage only. The temporary Play/Pause, Full screen, preview-frame wrapper, and playing animation were removed so the user can provide a screenshot and the next exact visual specification.

The existing Drum Studio live bindings and preview content remain intact.

Verification completed: HTML parse, removal checks for preview controls, preview-stage structure checks, `node --check`, and `git diff --check`.

## 2026-12-04 — Phase 2S screenshot-matched Preview Video area and controls

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

Based on the supplied screenshot, the Preview panel remains boxed, while the entire inner area below the Preview Video heading is treated as the video area. No smaller independent video-file frame is used inside it.

A bottom control row now contains Play/Pause, a horizontal progress line, elapsed time, and Full screen. The progress line is draggable and advances while the local preview is playing. The outer Preview panel box and existing live preview bindings remain intact.

Verification completed: HTML parse, full-stage structure checks, playback-control checks, progress-line checks, Fullscreen API checks, `node --check`, and `git diff --check`.

## 2026-12-04 — Phase 2T edge-to-edge Preview stage inside outer panel

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

The Preview panel keeps its outer border, while the inner video stage now reaches the panel's inner edges. Preview content padding was removed, the stage no longer preserves a smaller aspect-ratio box, and the heading-to-stage gap was closed. The bottom playback controls remain inside the stage.

Verification completed: exact Preview panel CSS checks, edge-to-edge stage checks, heading-gap checks, `node --check`, and `git diff --check`.

## 2026-12-04 — Phase 2U restore Preview to earlier simple version

**Status:** Restored and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

The Preview Video was returned to the earlier simple version: Preview Video heading plus the live preview stage only. The screenshot-specific edge-to-edge stage changes, Play/Pause, progress line, Full screen, and playback animation were removed.

All Drum Studio form controls and live preview bindings remain unchanged. Further Preview changes are deferred until the user gives the next explicit specification.

Verification completed: HTML parse, removal checks for playback controls and wrapper markup, preview-stage checks, `node --check`, and `git diff --check`.

## 2026-12-04 — Phase 2V red-marked area as the full Video Area

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

The red-marked rectangle is now the single Video Area. The blue-marked inner boundary remains the content safe area rather than a separate video box. Preview content and the playback controls all belong to the red-marked Video Area.

The Video Area contains Play/Pause, a draggable progress line, elapsed time, and Full screen. No extra preview-frame wrapper was added. Existing Drum Studio-to-Preview live bindings remain intact.

Verification completed: HTML parse, single-stage structure checks, safe-area checks, playback-control checks, Fullscreen API checks, `node --check`, and `git diff --check`.

## 2026-12-04 — Phase 2W red Area as the only Video Area

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

The red-marked Preview Area is now the only visible Video Area. The inner content boundary no longer has border or constrained-box styling, and no separate meaning or label was assigned to it. Preview content and playback controls remain inside the single Video Area.

Verification completed: CSS checks for removal of the inner boundary, HTML preview-stage checks, playback-control checks, `node --check`, and `git diff --check`.

## 2026-12-04 — Phase 2X cleared the current Video Area contents

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

Removed all currently circled preview contents from the Video Area: preview text, count display, logo preview, and Play/Progress/Time/Full screen controls. The Video Area itself remains as an empty stage. The Preview Video heading and ratio label remain outside the cleared area for the next placement instruction.

Verification completed: HTML parse, blank-stage checks, absence of the removed preview controls/content, `node --check`, and `git diff --check`.

## 2026-12-04 — Phase 2Y fixed Video Area and controls below

**Status:** Implemented and pushed.
**Plan:** `Website/Web/Web Plan/plan.md`

The Video Area now keeps a fixed 16:9 display size regardless of the selected Video Ratio, so the surrounding area does not expand or contract. Play/Pause, timeline, elapsed time, and Full screen controls were restored below the Video Area, outside its boundary.

Verification completed: HTML parse, fixed-stage checks, below-stage control placement checks, ratio-binding checks, `node --check`, and `git diff --check`.

## 2026-12-04 — Phase 3A Notation Lab entry page

**Status:** Implemented for the first visual entry slice. Open, Create, and Scan workflows remain intentionally unconnected.
**Plan:** `Website/Web/Web Plan/plan.md`

### User-approved scope

Selecting **Notation Lab** from the Web Header Bar opens a dedicated page with three compact choice boxes, following the visual language of the Create Video choice page: **Open**, **Create**, and **Scan**.

### Completed work

- Added `notation-lab.html` as a dedicated active-navigation page.
- Added three responsive compact choice boxes with labels, short descriptions, original inline SVG icons, hover states, and keyboard focus treatment.
- Wired the existing Home and Create Video Header Bar Notation Lab links to `notation-lab.html`.
- Reused the existing M Sharing accent token, light/dark theme script, compact Header Bar, and Bottom Bar.
- Kept the page renderer- and backend-independent; no account, file system, camera, OCR, or score editor behavior was implied by the visual cards.

### Changed files

- `Website/Web/Web/notation-lab.html`
- `Website/Web/Web/styles.css`
- `Website/Web/Web/index.html`
- `Website/Web/Web/create-video.html`
- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`

### Verification

- Confirmed the Notation Lab page contains exactly the three requested choice cards: Open, Create, and Scan.
- Confirmed the Header Bar links from Home and Create Video resolve to `notation-lab.html`.
- Confirmed the Notation Lab page uses `aria-current="page"` and keeps icon SVGs decorative through `aria-hidden="true"`.
- Confirmed the CSS includes responsive one-column stacking below 640px and visible keyboard focus styling.
- `git diff --check` passed.
- Static HTML parse and local HTTP checks passed for Home, Create Video, and Notation Lab pages.

### Not completed / next work

- Open does not yet select or parse a score file.
- Create does not yet open a score creation form or editor.
- Scan does not yet use a camera, image upload, or notation-recognition pipeline.
- The three cards currently use anchored placeholder destinations until the first workflow is approved.
- Notation Lab content below the entry choices, score editor integration, and persistence remain open.

## 2026-12-04 — Phase 3B Notation Lab Open score-file entry

**Status:** Implemented and verified for local client-side file selection.
**Plan:** `Website/Web/Web Plan/plan.md`

### Completed work

The Notation Lab **Open** choice now launches the user's device file picker instead of navigating to a placeholder anchor. The input accepts MusicXML files (`.musicxml`, `.xml`, `.mxl`) and MIDI files (`.mid`, `.midi`) with matching MIME hints.

After selection, the page validates the extension locally and shows a compact status panel containing the selected filename, detected format, file size, and a readiness message. Unsupported extensions show an inline error state.

The workflow is intentionally local to the browser. It does not upload, persist, parse, or render the score yet; the selected `File` remains ready for the later Notation Engine import contract.

### Changed files

- `Website/Web/Web/notation-lab.html`
- `Website/Web/Web/notation-lab.js`
- `Website/Web/Web/styles.css`
- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`

### Verification

- Confirmed the Open card is a keyboard-accessible button and the file input is associated with supported MusicXML/MIDI extensions.
- Confirmed the controller validates `.musicxml`, `.xml`, `.mxl`, `.mid`, and `.midi` selections and updates the live status region.
- Confirmed unsupported extensions clear the selection and display an inline guidance message.
- Confirmed responsive styling keeps the selected-file status usable on narrow screens.
- `node --check notation-lab.js` passed.
- Existing `node --check theme.js` and `node --check drum-studio.js` passed.
- HTML parse, `git diff --check`, and local HTTP checks passed.

### Still open

The selected file is not yet passed to the Notation Engine parser or displayed in an editor. Import validation, MIDI interpretation, editor routing, and persistence remain open.

## 2026-12-04 — Phase 3C Notation Lab Create score setup

**Status:** Implemented and verified as a Web/Writer-style setup and editor-entry slice.
**Plan:** `Website/Web/Web Plan/plan.md`

### Completed work

The Notation Lab **Create** choice now opens a compact setup box. The first step requires an instrument and sheet selection. Available instruments include piano, guitar, bass, drums, violin, viola, cello, flute, and clarinet. Available sheet choices include single staff, grand staff, tablature, and drum staff.

Selecting **Next** validates the first step and opens the second step. The second step collects Title, Composer, BPM, Key, and Time signature, with `4/4` as the default. Selecting **Done** closes the setup box and opens a Note Editor entry state containing the selected score summary. **Setup** returns to the form for revision.

This is intentionally implemented in the Web layer as the Writer-style host workflow. It does not modify the independent Notation Engine or claim that note-entry/rendering/persistence is already available.

### Changed files

- `Website/Web/Web/notation-lab.html`
- `Website/Web/Web/notation-lab.js`
- `Website/Web/Web/styles.css`
- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`

### Verification

- Confirmed Create is an accessible button with `aria-expanded` and `aria-controls` state.
- Confirmed the two-step form includes required instrument and sheet selection, Next/Back navigation, and required Title/BPM validation.
- Confirmed metadata fields include Composer, BPM, Key, and Time signature with `4/4` default.
- Confirmed Done transitions to the Note Editor entry state and Setup returns to the form.
- Confirmed the existing Open workflow remains wired and unchanged.
- `node --check notation-lab.js` passed.
- Existing theme and Drum Studio JavaScript checks passed.
- HTML parse, `git diff --check`, and local HTTP checks passed.

### Still open

The form does not yet construct a Notation Engine document, persist the score, render editable notation, or connect Writer Engine note-input tools. Instrument-specific panels, cursor/selection behavior, undo/redo integration, and save/export remain open.

## 2026-12-04 — Phase 3D removed unnecessary Preview panel tail space

**Status:** Implemented and verified.
**Plan:** `Website/Web/Web Plan/plan.md`

The red-marked blank area below the Preview Video playback controls was caused by the Drum route forcing the Preview panel to `height: 100%` of the full split workspace. The Preview panel now sizes itself to its content and aligns to the top of the split layout. The fixed Video Area, Play/progress/time/Full screen controls, heading, and Drum Studio full-height behavior remain unchanged.

Verification completed with CSS assertions, HTML checks, `node --check`, `git diff --check`, and local HTTP response checks.


## 2026-12-04 — Phase 2Z Drum preview upper title and metadata strip

**Status:** Implemented as a visual-only upper-strip scaffold. Logo selection and MusicXML metadata behavior remain unconnected.

### Completed work

- Added an upper strip inside the Drum Preview Video area, with a drum-mark logo placeholder beside Title 1 and Title 2 below it.
- Added right-side Time, BPM, and Counts boxes with empty em-dash values.
- Added responsive styling that keeps the title/logo group and metadata boxes together across screen sizes.
- Kept the remainder of the video design and all existing workflow controls unchanged.

### Changed files

- `Website/Web/Web/create-video.html`
- `Website/Web/Web/styles.css`
- `Website/Web/Web Doc/DOC.md`

### Not completed

- The logo is a visual placeholder; no R2 asset URL or user-logo replacement behavior was added.
- Time, BPM, and Counts are placeholders; MusicXML parsing and Counts mapping were not added.

### Verification

- HTML parser check passed for `create-video.html`.
- CSS brace-balance check passed.
- `git diff --check` passed.


## 2026-12-04 — Drum Studio Notation View and output controls layout

**Status:** Implemented as a control-layout update only.

The former Video Ratio position now contains a **Notation View** selector with **Horizontal** and **Page** choices. Video Ratio is positioned on the same row as Video Color. No notation rendering or view-switch behavior was added.

Changed file: `Website/Web/Web/create-video.html`.

Verification: HTML parse and `git diff --check` passed.


## 2026-12-04 — Drum Studio actions moved into Preview Video

**Status:** Implemented as a layout-only change; existing button handlers are preserved.

Moved **Generate Video**, **Download video**, and **Cancel** into Preview Video below its playback controls. Removed the forced split minimum height and Drum Studio `height: 100%` so the Studio panel ends at its content.

Changed files: `Website/Web/Web/create-video.html`, `Website/Web/Web/styles.css`, `Website/Web/Web Plan/plan.md`, and this document.

Verification: HTML parse, JavaScript syntax check, and `git diff --check` passed.


## 2026-12-04 — Frameless Drum preview title strip

Removed the outer border/card background/shadow from the upper title strip. The separate Time, BPM, and Counts boxes remain. No other preview behavior changed.


## 2026-12-04 — Drum Studio logo appears in live preview

Selecting a valid image replaces the drum placeholder in the upper Video Preview strip immediately, preserves its aspect ratio, and updates the upload label to the selected filename. Invalid image data leaves the existing preview unchanged and reports an error. The Download video button remains disabled because this Web module still has no video renderer/export path; the final video cannot yet include the logo.

Verification: JavaScript syntax check, HTML parse, logo-propagation assertions, and `git diff --check` passed.


## 2026-12-04 — Remove duplicate logo mark and sync preview titles

The old drum SVG is now removed after a valid custom logo loads, rather than merely being hidden inside the logo grid. Title 1/Title 2 preview text now follows the Studio fields, including font size and color. Title strip fallback contrast follows the selected Video Color. Time/BPM/Counts remain em-dash placeholders; the reference image also shows placeholders, and MusicXML metadata parsing remains unimplemented.

Verification: JavaScript syntax, HTML parse, live-title/logo assertions, and `git diff --check` passed.


## 2026-12-04 — Logo scale, outline-only metadata, stable title strip

Increased the logo slot to 52 × 52 px and scaled contained logo artwork slightly for visibility. Time/BPM/Counts cards now have a red stroke with transparent fill. The title strip uses a fixed-height grid with separate logo/title and metadata columns; title text changes remain clipped to their reserved area so the logo and metadata anchors do not shift.

Verification: JavaScript syntax, CSS structure assertions, and `git diff --check` passed.


## 2026-12-04 — Drum Studio MusicXML metadata and meter-aware Counts

**Status:** Implemented and verified for local MusicXML parsing and Preview updates. Final video rendering/export remains unavailable because this Web module has no renderer/export path.

The Drum Studio reads `.xml` and `.musicxml` files in the browser. It extracts the first time signature and tempo from namespaced or unnamespaced `score-partwise`/`score-timewise` files, supporting additive meters and common/cut time symbols. Tempo prefers `<sound tempo>` and falls back to `<metronome><per-minute>`. A reading status is shown while the file is parsed; stale asynchronous reads are ignored when a newer file has been selected.

Counts are generated from the meter’s beat count and selected Count mode: quarter, eighth, or sixteenth. The Count options are rebuilt for the loaded meter, and changing the mode updates the Preview immediately. This connects Studio selections to the Preview only; it does not generate or download a final video.

### Changed files

- `Website/Web/Web/create-video.html`
- `Website/Web/Web/drum-studio.js`
- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`

### Verification

- JavaScript syntax check passed with `node --check`.
- HTML parsing passed for `create-video.html`.
- Chromium browser integration passed for unnamespaced `3/4` MusicXML using metronome tempo `96`, with eighth Counts `1& 2& 3&`.
- Chromium browser integration passed for namespaced additive `2+3/8` MusicXML using `<sound tempo="112.5">`, with dynamically updated Count choices and sixteenth Counts `1e&a 2e&a 3e&a 4e&a 5e&a`.
- `git diff --check` passed.

### Still open

- No video renderer/export path exists, so these values and other Drum Studio settings are not yet applied to a downloadable final video.


## 2026-12-04 — MusicXML, Notation Engine, and SoundEngine ownership

**Architecture clarification:** The current Drum Studio browser parser is only a temporary, limited Preview metadata bridge for Time, BPM, and meter-driven Count labels; it is not the full MusicXML import or notation-rendering pipeline. The **Notation Engine** owns reading and interpreting MusicXML and rendering the notation to appear over the video. The **SoundEngine** provides the corresponding synchronized audio. Web should connect to both through their documented public contracts rather than duplicating score interpretation, notation rendering, or audio generation.

No code behavior changed in this clarification. The final video renderer/export path also remains unavailable.


## 2026-12-04 — Count subdivisions displayed separately per beat

Updated the temporary Drum Studio Preview Count formatting so each MusicXML-derived beat is shown as its own unit. Quarter mode keeps one beat number (`1 2 3 4`); eighth mode separates the beat number and `&` (`1 & 2 & 3 & 4 &`); sixteenth mode separates all syllables (`1 e & a 2 e & a ...`). Count selector labels follow the same spacing. The former concatenated forms (`1&`, `1e&a`) are no longer used.

Verification: JavaScript syntax, HTML parse, Chromium checks for quarter/eighth/sixteenth output in a 3-beat meter and sixteenth output in an additive 5-beat meter, and `git diff --check`.


## 2026-12-04 — Compact upper Preview strip spacing

Tightened the blue-marked Preview header area by reducing the strip inset, height, padding, identity gap, and metadata-card spacing. The desktop layout reserves a narrower, fixed share for the logo/title group so the Time/BPM/Counts boxes sit closer while remaining right-aligned. Small-screen layout continues to use the flexible columns. The logo slot remains exactly 52 × 52 px and custom logo scaling is unchanged.

Verification: CSS and HTML structure checks, Chromium layout geometry checks for desktop and narrow viewports (including the unchanged 52 × 52 logo), JavaScript syntax, and `git diff --check`.


## 2026-12-04 — Phase 3E unified Notation Lab entry chooser

**Status:** Implemented as one visible, responsive chooser containing Open, Create, and Scan. Existing Open and Create behavior is retained; Scan reports its current unavailable state.

The three entry actions are now grouped inside a single bordered chooser surface. Open still opens the local MusicXML/MIDI file picker and reports selected-file information. Create still opens the existing two-step score setup and Note Editor entry scaffold. Scan is now a button that announces that camera/image recognition is coming soon; no camera permission, upload, OCR, or recognition behavior is claimed.

This UI remains in the Web host layer in accordance with current Plan §34. Notation Engine stays separate, and this change does not recreate the removed Writer Engine package or assert a nonexistent engine contract.

### Changed files

- `Website/Web/Web/notation-lab.html`
- `Website/Web/Web/notation-lab.js`
- `Website/Web/Web/styles.css`
- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`

### Verification

- `node --check` passed for `notation-lab.js`, `theme.js`, and `drum-studio.js`.
- Python's HTML parser confirmed the page structure, chooser heading, status target, and exactly one each of the Open, Create, and Scan actions.
- Chromium headless successfully loaded the local HTTP page and rendered the unified chooser and all three actions.
- Controller interaction checks passed for opening the local picker, showing valid MusicXML selection feedback, announcing Scan availability, advancing Create setup, and reaching the Note Editor entry state.
- Confirmed the chooser uses a three-column desktop grid and stacks to one column at narrow viewport widths; the existing visible-focus rules and theme tokens remain in use.
- CSS brace-balance check and `git diff --check` passed.


## 2026-12-04 — Remove the extra Notation Lab chooser box

Removed the unrequested “Choose how to begin” heading and its enclosing bordered surface. Open, Create, and Scan remain as the existing three compact choice cards; their file selection, score setup, and Scan-coming-soon behavior are unchanged. Updated Phase 3E in the Web Plan accordingly.

Verification: HTML parsing confirms the heading and wrapper are absent while all three choices remain; JavaScript syntax and `git diff --check` passed.


## 2026-12-04 — Remove the Notation Lab Selected score box

Removed the Selected score status panel and its filename/metadata presentation. The Open button still opens the local MusicXML/MIDI picker, and unsupported extensions are still rejected by clearing the local file input; no upload or persistence was added. Updated Phase 3B in the Web Plan to reflect the current UI.

Verification: HTML parsing confirms no Selected score panel remains; JavaScript syntax, local page response, and `git diff --check` passed.


## 2026-12-04 — Create-triggered Writer Engine entry chooser

Selecting the page-level Create card now opens a Writer Engine-owned native dialog containing exactly the Open, Create, and Scan choice boxes, with no descriptive heading. The Engine module owns the dialog DOM and component styles; the Web host passes callbacks that reuse the existing local Open file picker, Create score setup, and Scan-coming-soon state. Closing by the close control, Escape, or backdrop returns focus to the page-level Create card.

This is a narrowly scoped, explicitly requested DOM/UI exception in Writer Engine. Notation Engine remains untouched; score parsing/editing and camera/OCR behavior remain out of scope.

Changed files: `Website/Writer/Writer Engine/entry-chooser.js`, its standalone test, the Writer Engine Plan/Doc, `Website/Web/Web/notation-lab.html`, `Website/Web/Web/notation-lab.js`, the Web Plan/Doc, and `AGENTS.md`.

Verification: Writer Engine standalone Node tests and syntax checks passed. Chromium confirmed Writer Engine loading, dialog contents and callbacks, close/Escape/backdrop behavior, focus restoration, and responsive single-column choices at mobile width. `git diff --check` passed.


## 2026-12-04 — Fix Create chooser script delivery from Web asset root

The Create dialog was not appearing on the deployed page because `wrangler.jsonc` serves only `Website/Web/Web/`, while the original script URL pointed outside that published root into `Website/Writer/`. Updated Notation Lab to load a root-local `writer-entry-chooser.js` browser asset, copied from the Writer Engine source. The standalone Writer Engine test now asserts the published browser asset is byte-identical to its source. This fixes delivery without moving chooser ownership or workflow logic out of Writer Engine/Web respectively.

Changed files: `Website/Web/Web/notation-lab.html`, `Website/Web/Web/writer-entry-chooser.js`, `Website/Writer/Writer Engine/test/entry-chooser.test.js`, both relevant Plan/Doc files, and `AGENTS.md`.

Verification: Node syntax checks and the Writer Engine unit test passed; its regression guard confirmed the Web bundle is byte-identical to source. With `Website/Web/Web/` as the HTTP document root, Chromium confirmed the bundle returned HTTP 200, page-level Create opened a visible dialog with exactly Open/Create/Scan, and dialog Create opened the existing setup form. `git diff --check` passed.


## 2026-12-04 — Keep score setup inside the Writer Engine dialog

Selecting **Create** inside the Writer Engine chooser now keeps the same dialog open and replaces the Open/Create/Scan cards with the existing Web-hosted two-step score form. Step 1 requires Instrument and Sheet before **Next**. Step 2 requires Title, Composer, and BPM, and offers Time signature choices with `4/4` selected by default. The unrequested Key field was removed. Completing the form closes the modal and opens the existing Note Editor entry state; Escape and the dialog close control dismiss it without exposing the form behind the modal.

Changed files: `Website/Writer/Writer Engine/entry-chooser.js`, the deployed `Website/Web/Web/writer-entry-chooser.js` bundle, `Website/Writer/Writer Engine/test/entry-chooser.test.js`, `Website/Web/Web/notation-lab.html`, `Website/Web/Web/notation-lab.js`, `Website/Web/Web/styles.css`, and the relevant Plans/Docs.

Verification: Node syntax checks, the Writer Engine unit test, and byte-for-byte source/bundle comparison passed. Chromium, served with `Website/Web/Web/` as its document root, passed the full Create → setup → Next → required score details → Done flow; also verified the `4/4` default, alternative meter selection, empty required-select validation, Escape/close dismissal, mobile-width rendering, and no browser page errors. `git diff --check` passed.


## 2026-12-04 — Phase 3F revised: direct Create setup and Header-only Editor route

**Status:** Implemented and verified. This entry supersedes the earlier Phase 3F description that placed Open/Create/Scan choices inside the Writer Engine modal and required Title/Composer.

The page-level **Create** card now opens the Writer Engine-owned modal directly at Instrument and Sheet setup. The modal no longer displays Open/Create/Scan boxes; Open and Scan remain separate page-level choices. Sheet options are derived from the selected instrument: piano offers grand/single staff, guitar and bass offer tablature/standard staff, drums offer drum staff, and the other listed instruments offer single staff.

Title and Composer are optional. Instrument, Sheet, BPM, and Time signature remain required; BPM defaults to 120 and Time signature defaults to `4/4`. Selecting **Done** navigates to `notation-editor.html`. That page contains the existing Header Bar and theme script only; it has no footer, editor canvas, or other visible page content.

### Changed files

- `Website/Writer/Writer Engine/entry-chooser.js`
- `Website/Writer/Writer Engine/test/entry-chooser.test.js`
- `Website/Writer/Writer Engine Plan/plan.md`
- `Website/Writer/Writer Engine Doc/DOC.md`
- `Website/Web/Web/notation-lab.html`
- `Website/Web/Web/notation-lab.js`
- `Website/Web/Web/writer-entry-chooser.js`
- `Website/Web/Web/notation-editor.html`
- `Website/Web/Web/styles.css`
- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`

### Verification

- Writer Engine standalone Node test passed; deployed bundle is byte-identical to Engine source.
- `node --check` passed for Engine source, test, deployed bundle, and Notation Lab controller.
- HTML parser and static acceptance checks passed for optional metadata, BPM/meter requirements, removal of the inline editor scaffold, and Header-only Editor markup.
- Chromium end-to-end passed for Create → instrument-dependent Sheet → details → Done → `notation-editor.html`, leaving Title and Composer blank and selecting `6/8`.
- Chromium confirmed no inner Open/Create/Scan choice boxes, no page errors, and only one direct body child (the Header Bar) on the Editor route.
- Chromium confirmed Escape, close-button, and backdrop dismissal restore focus to the page-level Create action.
- `git diff --check` passed.

### Remaining work

The new Editor page is intentionally a Header-only shell. Creating a score document, rendering notation, and implementing editing controls are not included in this slice.


## 2026-12-04 — Conditional Key selection for pitched instruments

**Status:** Implemented and verified.

Added a Key selector to the Create details step for pitched instruments. It defaults to `C major` and offers the conventional major key signatures. When Drum is selected, the Key field is hidden, disabled, and excluded from validation, leaving the Drum setup details unchanged. Sheet selection remains instrument-dependent; BPM and Time signature remain present for both paths.

The Web Plan now records this instrument-dependent rule. No score-generation or notation-rendering behavior was added.

Verification: `node --check` passed for `notation-lab.js`; the Writer Engine standalone dialog test passed; Chromium confirmed Drum has no active Key field while Piano exposes the required selector with `C major` default, alongside BPM and Time signature; both flows reached the Header-only Editor without browser errors; `git diff --check` passed.

## 2026-12-05 — Right-align Preview Time/BPM/Counts boxes

Restored the Time, BPM, and Counts cards to the far right of the upper Preview strip, with the strip’s compact right inset. The logo slot remains 52 × 52 px; resizing titles does not move the metadata group. Responsive layout keeps the same right-edge alignment.

Verification: HTML/CSS parsing, Chromium geometry checks at desktop and narrow widths (metadata aligned to the right inset; logo remains 52 × 52 px; title resizing leaves both anchors fixed), and `git diff --check`.


## 2026-12-05 — Show one active Count pulse in Preview

**Status:** Implemented and verified.

Changed the Preview Counts box from a static full-bar sequence to one active beat/subdivision token at a time. In quarter mode, the box shows `1` during beat 1, then replaces it with `2` when beat 2 begins; it never displays `1 2 3 4` simultaneously. Eighth and sixteenth modes remain selectable and advance through one token at a time (`1`, `&`, `2`; or `1`, `e`, `&`, `a`, `2`). The temporary Preview bridge uses MusicXML meter and positive BPM to time the active token. Pause holds the current token and timeline seeking recalculates it. When no positive BPM is available, the live Count remains `—` rather than implying unsourced timing.

This changes Preview only. Full MusicXML interpretation, notation overlay and synchronized audio remain owned by Notation Engine and SoundEngine; final video rendering/export is still unavailable until a renderer exists.

Verification: Chromium with a 4/4, 120 BPM MusicXML fixture confirmed the initial `1`, transition to `2` at the next quarter beat, one-token-only output, pause hold, seek repositioning, and eighth/sixteenth subdivision transitions. `node --check` for `drum-studio.js`, HTML/CSS structure checks, and `git diff --check` passed.


## 2026-12-05 — Phase 4A Drum Studio MusicXML notation in Preview

**Status:** Implemented and verified for the Notation Engine's declared raw `score-partwise` MusicXML subset. Final video rendering and download remain unavailable until a video renderer is implemented.

### Completed work

- Connected the local MusicXML source to the public Notation Engine flow through a small Web adapter: parse → engrave → layout → layout-aware SVG render.
- Added the score SVG overlay to the existing Preview Video stage. **Horizontal** requests a single wide continuous layout; **Page** requests page layout and re-renders the score when the selector changes.
- Added browser ESM loading and a build-to-Web synchronization command so the compiled Engine import graph is served beneath `Website/Web/Web/`.
- Added an accessible expandable diagnostics disclosure for Engine errors and warnings. If the Engine rejects a file, stale notation is removed and the reason is shown while metadata already read by the existing metadata bridge remains visible.
- Preserved the existing meter/BPM extraction, meter-derived Count choices, single-active-beat/subdivision display, and custom-logo replacement behavior.

### Changed files

- `Website/Web/Web/create-video.html`
- `Website/Web/Web/drum-studio.js`
- `Website/Web/Web/notation-preview.js`
- `Website/Web/Web/styles.css`
- `Website/Web/Web/notation-engine/` (compiled Engine ESM runtime mirror)
- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`

### Verification

- `node --check` passed for `drum-studio.js` and `notation-preview.js`; HTML structure and CSS brace/layout-selector checks passed.
- Engine `npm run web:sync` completed. `npm run verify` passed, including typecheck, format check, build, 147 passing tests, 0 failures, and release check; 10 existing TODO tests remain TODO. Release check passed with a 37-file private tarball preview.
- The browser-runtime parity test confirmed that every compiled Engine JavaScript module under the Web asset root matches `dist` exactly.
- Chromium rendered an eight-measure `score-partwise` fixture in Horizontal mode as one wide SVG (viewBox width 1577) and in Page mode as an 800-unit page SVG; changing the selector recomputed the layout.
- Chromium confirmed Time `4/4` and BPM `96` remained visible, quarter Counts changed from `1` to `2`, and eighth mode showed one active token at a time (`1`, then `&`). The custom logo still replaced the fallback drum mark.
- A `score-timewise` fixture produced the Engine's `UNSUPPORTED_MUSICXML_ROOT` diagnostic and no stale notation SVG, while the existing metadata bridge still displayed Time `3/4`, BPM `120`, and meter-derived Count choices. No browser runtime exceptions were observed.
- `git diff --check` passed.

### Limits and remaining work

Notation display currently accepts raw `score-partwise` XML only; `score-timewise`, compressed `.mxl`, and unsupported notation constructs do not render and are surfaced through diagnostics. Metadata reading remains broader than Engine notation support. This work does not connect SoundEngine audio or synchronization and does not implement final video encoding/export; Drum Studio settings currently affect the live Preview only.


## 2026-12-05 — Consolidated Notation Engine Web runtime

**Status:** Implemented and verified on GitHub `main`.

The apparent duplicate under `Website/Web/Web/notation-engine/` was a generated ESM mirror of the canonical `Website/Notation/Notation Engine/` build, not a second independently owned engine. It has been removed to make the ownership boundary explicit. The canonical TypeScript package now produces one browser bundle at `Website/Web/Web/notation-engine.js`, and `notation-preview.js` imports that bundle directly.

The Notation Engine build owns the synchronization step and uses pinned `esbuild` tooling. The browser runtime test verifies that the old directory is absent and that the generated bundle includes the canonical public boundary. No Web-side engine source is maintained.

Verification: `npm run verify` passed with 151 passing tests, 0 failures, 10 existing TODO tests, and `release:check` passed.

## 2026-12-06 — Phase 4B Drum Video Preview audio connection

**Status:** Implemented as the first visible-and-audible Drum Video Preview slice. Final encoded video export remains open.

The Drum Studio host now keeps the `ScoreDocument` returned by the Notation Engine preview adapter and passes that same document to Sound Engine. Preview Play/Pause and timeline seeking invoke the host-consumable Sound Engine lifecycle. SoundFont loading is lazy and begins from the user's Play gesture through `R2SoundFontLoader`, `SpessaSynthBrowserBackend`, and the served AudioWorklet processor. Sound Engine remains downstream of Notation Engine and no standalone Sound Engine UI was added.

Supported unpitched percussion events are mapped to General MIDI drum keys in Sound Engine, allowing standard Drum MusicXML to produce channel-10 audio while the Notation Engine SVG remains visible in the existing Preview Video stage. The browser bundle and worklet are served from the static `Website/Web/Web/` asset root.

### Changed files

- `Website/Sound/Sound Engine/src/index.ts`
- `Website/Sound/Sound Engine/dist/index.js`
- `Website/Sound/Sound Engine/dist/index.d.ts`
- `Website/Sound/Sound Engine/test/phase3.test.mjs`
- `Website/Sound/Sound Engine/test/playback.test.mjs`
- `Website/Web/Web/drum-studio.js`
- `Website/Web/Web/sound-engine.js`
- `Website/Web/Web/spessasynth_processor.min.js`
- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`
- `Website/Sound/Sound Plan/PLAN.md`
- `Website/Sound/Sound Doc/DOC.md`

### Verification

- Sound Engine `npm test`: 20 passed, 0 failed.
- Sound Engine browser bundle exports `R2SoundFontLoader`, `SoundEngine`, and `SpessaSynthBrowserBackend`.
- `node --check` passed for the Drum Studio and notation preview modules; `git diff --check` passed.
- Local HTTP checks returned 200 for the Drum Video page, notation assets, Sound Engine bundle, and AudioWorklet processor.
- MS Basic R2 returned HTTP 200 with the expected 51,278,610-byte content length and permissive CORS headers.
- Chromium headless loaded `create-video.html#drum` with the Drum Studio and notation preview slot present.

### Remaining scope

Actual end-of-score stopping/status, target-browser latency and sustained-playback measurements, complete percussion key coverage, final notation-plus-audio video encoding, and Download video output remain open. The Preview connection is not yet a final video renderer.


## 2026-12-06 — Phase 3G Writer workspace and public Engine integration

**Status:** Implemented and verified for the scoped local Editor workspace, public Notation Engine integration, and Sound Engine host wiring. Header Bar files were not edited. SoundFont download/decode and audible browser playback were not exercised because those require explicit user action and may fetch a large public model.

### Completed work

- Added a Writer Engine-owned workspace component and stylesheet, mirrored byte-for-byte into the Web static root and loaded beneath the existing Header Bar on `notation-editor.html`.
- Added a Web host adapter that creates blank scores from the existing Notation Lab values, opens local `.xml`/`.musicxml`, calls public Notation Engine parse/validate, engrave, Page/Continuous layout, SVG render, `applyHistoryCommand`, undo, and redo APIs, and retains valid drafts only in browser `localStorage`.
- The Notation Lab setup now passes its selected values in same-origin `sessionStorage`. Its local file route handoff stores the browser `File` object in same-origin IndexedDB instead of converting large files into session-storage text. Direct Editor file opening reads and parses locally; no file upload was added.
- Connected the Sound Engine public model registry, `R2SoundFontLoader`, `SpessaSynthBrowserBackend`, and `SoundEngine` Play/Stop methods. Loading happens only after the user activates **Load Sound**. The UI identifies MuseScore General SF2 as 215,614,036 bytes (about 215 MB) before any load.
- Unsupported compressed MusicXML, MIDI, and MusicXML outside the supported `score-partwise` subset have explicit diagnostic/status paths. The chosen setup's grand-staff/tablature/drum-staff variations are not modeled as multi-staff layouts by this first single-staff Editor and are identified rather than implied to have been built.

### Changed files

- `Website/Writer/Writer Engine/notation-workspace.js`
- `Website/Writer/Writer Engine/notation-workspace.css`
- `Website/Writer/Writer Engine/test/notation-workspace.test.mjs`
- `Website/Web/Web/writer-notation-workspace.js`
- `Website/Web/Web/writer-notation-workspace.css`
- `Website/Web/Web/notation-editor.html`
- `Website/Web/Web/notation-editor.js`
- `Website/Web/Web/notation-lab.js`
- `Website/Sound/Sound Engine/package.json`, lockfile, `tools/web-sync.mjs`, web-runtime test and generated Web bundle/worklet assets
- `Website/Web/Web Plan/plan.md`, `Website/Writer/Writer Engine Plan/plan.md`, `Website/Writer/Writer Engine Doc/DOC.md`, `Website/Sound/Sound Plan/PLAN.md`, and `Website/Sound/Sound Doc/DOC.md`

### Verification completed

- `npm test` in Notation Engine: build and **213 passed / 0 failed**; the published runtime was verified as a single bundle derived from the canonical Engine build.
- `npm test` in Sound Engine after flat-bundle adaptation: browser sync/build and **22 passed / 0 failed**. The root-level Sound Engine bundle exposes the public host API without unresolved imports; the worklet matches the pinned package bytes and manifest SHA-256.
- Writer workspace tests: **5 passed / 0 failed**, including Writer-to-Web JS/CSS parity, local IndexedDB handoff, and host public API contracts.
- `node --check` passed for route, Lab, Writer workspace, bundle tooling and browser integration test scripts.
- Chromium served the static Web root and rendered a new score. Page layout produced an 840 × 1100 Engine SVG; Continuous produced an 816 × 145.25 SVG for the tested one-measure score. A note and rest were inserted, Undo/Redo statuses changed as expected, and a reload restored the local draft. These UI smoke checks preceded the rebase to the current flat Engine bundles.
- Chromium loaded a small raw score-partwise MusicXML file through the Editor's local `File` path, showed the imported title/source, rendered SVG, and reported that no upload occurred.
- Chromium completed the actual Notation Lab form handoff with title/composer, D major, 96 BPM, and 6/8; the Editor rendered the 6/8 signature. It clearly reported that the selected Grand Staff variation currently creates a single-staff score.
- Sound status remained "SoundFont not loaded" until user action; the model-size disclosure was present. No model download was triggered during page entry.
- After adapting to the flat public bundle paths, Node tests, JS syntax checks, Writer source/mirror parity, and the Sound worklet hash passed. Chromium was not rerun on those final bundle paths; real R2/audio behavior remains unverified.

### Remaining limits

- Notation Lab Open → Editor imports raw or compressed `score-partwise` MusicXML (`.xml`, `.musicxml`, `.mxl`) through the standalone Engine; MIDI and `score-timewise` remain unsupported as notation input. Scan/OCR, cloud persistence, export, broad advanced notation editing, staff templates, synchronized playback cursor, pause/seek, and multi-part workflows beyond existing imported semantics are not claimed.
- The Editor's local audio UI is wired but a real R2 fetch, AudioWorklet initialization, model decode, and audible Play/Stop smoke test remain unverified; they are explicitly user-triggered due model size/device variance.
- No Header Bar code/style changes were made; final byte-level diff audit is recorded with the delivery commit.


### Phase 3G browser follow-up — local file transfer and unsupported extensions

A second Chromium flow selected a local in-memory MusicXML `File` on Notation Lab, awaited its IndexedDB transaction, navigated to the Editor, consumed/deleted the stored File, and rendered the resulting score with the status “No file was uploaded.” The `.mxl` test produced the explicit “Compressed MusicXML (.mxl) is not supported” status and a visible `UNSUPPORTED_LOCAL_FILE` diagnostic. No bytes left the browser. These browser flows were before the flat-bundle path adaptation; final post-rebase verification was by tests/contracts rather than a repeat Chromium run. The Writer regression suite passes 5/5.


The generated Sound Engine bundle/worklet are retained byte-for-byte from the build/pinned dependency for runtime/hash parity. `git diff --check` flags a small number of trailing-space lines inside those generated minified assets only; they were not manually rewritten. Authored source and documentation pass the whitespace check when those generated assets are excluded.

## 2026-12-06 — Phase 3G follow-up: visible Editor notation surface

**Status:** Implemented for the first bounded display slice and verified. The existing Editor Header and editing workflow were preserved.

The Notation Editor now visibly renders its current `ScoreDocument` through the public Notation Engine path: `engraveScore`, `layoutScore`, and `renderScoreLayoutSvg`. The Web host computes the continuous layout and passes the generated SVG pages to the Writer workspace mount API. The workspace displays the score title, render status, accessible page articles, and a compact empty state when no score exists.

The host calls the same render path after setup creation, local MusicXML import, note/rest and other Engine-command edits, and undo/redo updates. No parallel Web notation renderer or score model was added. The Writer Engine source and Web static mirror remain byte-identical.

### Changed files

- `Website/Writer/Writer Engine/notation-workspace.js`
- `Website/Writer/Writer Engine/notation-workspace.css`
- `Website/Writer/Writer Engine/test/notation-workspace.test.mjs`
- `Website/Web/Web/writer-notation-workspace.js`
- `Website/Web/Web/writer-notation-workspace.css`
- `Website/Web/Web/notation-editor.js`
- `Website/Web/Web Plan/plan.md`
- `Website/Web/Web Doc/DOC.md`

### Verification

- Writer workspace regression tests passed, including source/Web JS and CSS parity and score-surface assertions.
- `node --check` passed for the Editor controller and both Writer workspace copies.
- A Node smoke test created a score, ran engraving, continuous layout, and SVG rendering, and confirmed one non-empty SVG page.
- `git diff --check` passed for this authored slice.

### Remaining limits

This subslice does not add a selection overlay or cursor, click-to-select behavior, a new Page/Horizontal selector, broader notation editing, export, or playback changes. It only makes the current Engine-owned notation visibly available inside the existing Editor workflow.


## 2026-12-07 — Notation Lab Open → standalone Notation Engine → Editor Canvas

**Status:** Implemented and verified locally for the requested file-display flow. This supersedes the earlier Phase 3G `.mxl` rejection only for Notation Lab Open → Editor.

The existing Notation Lab flow still places the selected browser `File` in IndexedDB as `pending-file`, then navigates to `notation-editor.html`; the Editor consumes and deletes the handoff. The Editor now loads `MSharingNotationEngine` from the Web-root `notation-engine-public.js` bundle, reads `File.arrayBuffer()` bytes locally, and calls `readMusicFile`, `validateScore`, `renderSvg`, and `checkDisplaySoundConsistency`. The resulting Engine SVG—with stable `data-source-id` note references—is passed to the Writer score canvas. The browser reports that the file stayed local; no upload was introduced. The standalone Engine supports its declared MusicXML (`.xml`, `.musicxml`, `.mxl`), MuseScore (`.mscx`, `.mscz`), ABC (`.abc`), and MEI (`.mei`) subsets. MIDI is recognized but rejected as performance data rather than notation.

The standalone IIFE is generated from the canonical Notation Engine browser build via `npm run web:sync`. The Engine test suite compares the published Web-root bundle byte-for-byte with `dist/browser/notation-engine.js`. The Editor HTML/module URLs were versioned for this change to avoid reusing the previous cached host module.

### Verification

- Notation Engine `npm run verify`: **105 passed / 0 failed**, including Phase 9 quality/accessibility checks, Phase 8 readers, browser API, rendered note source IDs, consistency on a valid fixture, and bundle parity.
- Writer Engine Node regression suite: **10 passed / 0 failed**; Editor/Lab module syntax and `git diff --check` passed.
- Chromium exercised Open → IndexedDB handoff → Editor Canvas with MusicXML, ABC, MEI, MuseScore `.mscx`, and archived `.mscz` fixtures: source-addressed notes rendered with accessible filename labels, Engine API 1.0.0 loaded, and the consumed IndexedDB handoff was absent afterward. No upload request, page exception, or non-favicon HTTP failure occurred.

### Remaining limits and release status

Imported scores are display-only in this slice; blank-score creation and edit/history actions still use the prior Web adapter. Full migration and legacy bundle retirement, broader MusicXML coverage, MIDI notation import, scan/OCR, cloud save, and export are not claimed. The public workers.dev route has not been redeployed or verified after this change; repository push alone is not evidence of live deployment.


## 2026-12-07 — Standalone Engine integration removed

**Status:** The standalone Engine bundle and its Notation Lab Open integration were removed at the owner's direction after the prior integration record. The Editor controller has returned to the legacy Web-side renderer; `notation-engine-public.js` is no longer present. The prior integration and verification entries above are historical. The existing Editor import limits apply again: MIDI is rejected as notation input, and only the legacy-supported raw MusicXML path can render through the host bundle. No Header Bar changes were made.

## 2026-12-07 — Notation Editor display uses standalone Engine renderScore

The Editor host now loads `notation-engine-public.js` and `Bravura.otf` from the Web asset root, converts the Writer document with `writer-score-adapter.js`, and renders the score with `MSharingNotationEngine.renderScore()`. The returned `sourceMap` is passed to the Writer score surface and event groups expose `data-source-id` for selection. The legacy `notation-engine.js` renderer is no longer used for display; it remains only for the existing editing-command adapter.

Verification: Writer workspace tests 14/14; Notation Engine verify 31/31 with browser bundle generation; `node --check` and `git diff --check` pass.

## 2026-12-07 — Create Video preview/export consumes the Notation Engine

**Status:** Implemented and verified in local Chromium.

The Create Video page now loads the canonical `notation-engine-public.js` bundle
and renders MusicXML through `MSharingNotationEngine.readMusicFile()`,
`layoutScore()`, and `renderPageSvg()`. `notation-preview.js` returns the
canonical `score`; the legacy `parseMusicXml()` path is no longer used for
notation, metadata or playback.

The preview stage is a canvas at the export's own size (`1920×1080`,
`1080×1920` or `1080×1080`), drawn by the same `composeVideoFrame()` call that
records the video. The notation, titles, logo and TIME/BPM/COUNTS cards are therefore the same
size and position in the preview and in the exported file; the title size and
color controls feed that composition. The preview canvas is CSS-scaled into
its stage, so the 1920×1080 backing store does not widen the page. The Editor keeps its separate 880px reading
surface.

`Generate Video` rasterizes the canonical Engine SVG, builds playback events
from the canonical score, fits the page timeline to the score duration, draws
the frame with `composeVideoFrame()`, records picture and Sound Engine audio
with `recordCanvasVideo()`, and enables `Download video`. The export is capped
at 60 seconds only when the score is longer, and the UI says so.

### Verification

- `simple.musicxml`, Horizontal: SVG `80×60`, displayed at `428×321` inside a
  `699×393` preview stage (no horizontal overflow); the Editor displays its
  page at up to `880px` wide with a scrolling page height.
- `44 30.musicxml`, Horizontal: SVG `584×60`, displayed at `683×70`.
- `44 30.musicxml`, Page: two Engine pages; the Editor page displays at
  `703×1933` inside a `729px` page card at the narrow test viewport, and grows
  to `880px` wide on a desktop viewport.
- `Generate Video`: status “Video ready. Download video is enabled.”; exported
  WebM metadata reports `1920×1080`.
- `node --check` passes for `drum-studio.js` and `notation-preview.js`.

## 2026-12-07 — Score header, tempo mark, and drum beam attachment

The Engine now draws the file's title and composer on the sheet, plus a
larger metronome mark (`♩ = 30`) above the staff instead of a bare `BPM`
label. MIDI drum tracks use the percussion clef, duplicate hits on one onset
collapse to one notehead, and drum eighths beam in beat groups. The Editor displays
both because it uses the Engine's default header. `notation-preview.js` passes
`includeHeader: false` for Create Video, so the sheet title/composer is not
repeated inside the video; the video's own title band is separate.

Drum parts are laid out as one rhythmic surface: simultaneous kick and hi-hat
events share a stem, and automatic beams group two eighth notes per beat in
4/4. Single-part scores no longer print a redundant part name, and
measure numbers appear only at system starts after measure 1.

### Verification

- `44 30.musicxml` in the Editor: title `Untitled score`, composer
  `Composer / arranger`, tempo `♩ = 30`, and shared kick/hi-hat stems.
- `44 30.musicxml` in Create Video: notation SVG `584×60`, displayed at
  `691×71`; no sheet title/composer text inside the notation.
- Engine `npm run verify`: 56/56 tests pass; release check passes.

## 2026-12-07 — MIDI drum cleanup and larger editor notes

A MIDI drum track named `Drums`, `Drum Kit`, or `Percussion` now gets the
percussion clef even when it is not on channel 10. Duplicate drum hits on one
onset that map to the same display position collapse to one notehead, so
overlapping hi-hat variants do not draw two x's. Percussion eighths beam by
beat, and every beam group on one staff shares one stem direction and one beam
height; before this, a kick stem down plus a hi-hat stem up averaged the beam
to y=21.3 inside the staff, and now the same group puts the beam at y=14 above
the staff. An up-stem attaches to the right edge of its notehead (and a shared
kick/hi-hat onset uses one right-edge stem), matching the reference's blue
link.

The Editor SVG grows to 880px wide on a desktop viewport, and the tempo mark
uses a 1.9-space label one staff space higher, so `♩ = 90` reads as the
metronome mark the reference asks for. Engine verification: 57 tests pass,
release check 5/5, and the production editor loads
`notation-engine-public.js?v=7893653197f2-12-07ab` with
`writer-notation-workspace.css?v=2026-12-07u`.

## 2026-12-07 — Tempo lift, connected beams, and clean MIDI durations

The Editor and Create Video now use the Notation Engine's corrected layout:
the tempo mark sits four staff spaces higher, beams start and end at the outer
stems instead of the notehead centres, and x-notehead eighths beam by beat
even when the staff carries a treble clef. MIDI durations
are rounded to the nearest written value with a dot penalty, so a staccato
eighth no longer draws as a triple-dotted sixteenth.

Verification: Engine `npm test` passes **71/71**; `npm run release:check`
passes engine, Writer, and Video verification. Production pages load
`notation-engine-public.js?v=7893653197f2-12-07ae`.

## 2026-12-07 — Chord accidentals, tuplet brackets, and split spans

The Notation Engine now places one accidental per chord tone in separate
columns, draws a tuplet bracket with its actual number, splits ties and slurs
at system/page breaks, and infers a MusicXML percussion notehead from
`<midi-unpitched>` when `<notehead>` is absent. Engine tests are **76/76**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07af`.

## 2026-12-07 — Percussion heads from display pitch

A MusicXML percussion note without `<midi-unpitched>` now gets its notehead
and stem from its display pitch, so G5 draws a hi-hat x. Playback still needs
the GM key. Engine tests are **77/77**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07ag`.

## 2026-12-07 — Tuplet numbers as Bravura glyphs

Tuplet numbers are now Bravura `tuplet0`-`tuplet9` glyphs, one per digit, with
the bracket unchanged. Engine tests are **77/77**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07ah`.

## 2026-12-07 — Tuplet-aware automatic beams

A tuplet run now stays in one automatic beam even when it crosses a beat
boundary. Ordinary notes keep the existing beat grouping. Engine tests are
**78/78**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07ai`.

## 2026-12-07 — Ornament and dynamic glyphs

Common ornaments and dynamics now use Bravura glyphs instead of text, with
the text fallback kept for unmapped names. Engine tests are **79/79**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07aj`.

## 2026-12-07 — MIDI bank select

The MIDI reader records controller events and attaches the selected bank to a
later program change. GM2/XG/GS extensions remain outside the reader. Engine
tests are **80/80**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07ak`.

## 2026-12-07 — Part-group brackets

MusicXML part groups now become a score-level `partGroups` list and draw one
bracket per system across the group's staves. TAB string/fret mapping remains
outside the renderer. Engine tests are **83/83**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07al`.

## 2026-12-07 — Cue notes

MusicXML cue notes now draw with a reduced notehead. Grace notes are still
skipped. Engine tests are **85/85**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07am`.

## 2026-12-07 — Grace notes

MusicXML grace notes now draw as reduced, zero-duration heads before their
main note and are skipped by playback. Engine tests are **87/87**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07an`.

## 2026-12-07 — TAB string and fret

MusicXML TAB string/fret data now draws fret numbers on the correct string
line instead of normal noteheads and stems. Staff height remains standard.
Engine tests are **90/90**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07ao`.

## 2026-12-07 — Percussion sounding key from display pitch

A MusicXML unpitched note without a GM key now also gets a GM sounding key
from its display pitch. Engine tests are **90/90**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07ap`.

## 2026-12-07 — Staff height follows its line count

A six-line TAB staff is now five spaces tall and its lowest string stays
inside the staff. Five-line staves keep their old height. Engine tests are
**90/90**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07aq`.

## 2026-12-07 — Grace slash

A slashed MusicXML grace note now draws its slash across the reduced head.
Engine tests are **91/91**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07ar`.

## 2026-12-07 — Reduced stems and flags

Cue and grace notes now scale their stems and flags with the reduced head.
Engine tests are **91/91**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07as`.

## 2026-12-07 — Grace playback

Grace notes now sound briefly before their main note instead of being
skipped. Engine tests are **92/92**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07at`.

## 2026-12-07 — MIDI program changes split a part

A MIDI track that changes program now becomes one generated part per program
instead of one part named by its first note. Engine tests are **93/93**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07au`.

## 2026-12-07 — MIDI gaps become rests

Gaps between generated MIDI notes now become rests in the preview. Engine
tests are **94/94**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07av`.

## 2026-12-07 — MIDI ties across barlines

A generated MIDI note that crosses a barline now gets a tie across the break.
Engine tests are **95/95**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07aw`.

## 2026-12-07 — 3/8 automatic beaming

3/8 eighth notes now beam as one group across the bar. Engine tests are
**96/96**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07ax`.

## 2026-12-07 — MIDI time, key and tempo changes

Generated MIDI measures now follow time, key and tempo changes. Engine tests
are **97/97**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07ay`.

## 2026-12-07 — MIDI overlapping voices

Overlapping generated MIDI notes now go into separate voices instead of
cutting each other short. Engine tests are **98/98**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07az`.

## 2026-12-07 — Irregular-meter beam patterns

5/8, 7/8 and 8/8 now use 2+3, 2+2+3 and 3+3+2 automatic beam groups. Engine
tests are **99/99**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07ba`.

## 2026-12-07 — GM2 percussion keys

GM2's added percussion keys 27-34 and 82-87 now have staff positions and
noteheads. Engine tests are **99/99**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07bb`.

## 2026-12-07 — MIDI SysEx is skipped

MIDI SysEx messages are now skipped safely instead of stopping the reader.
Engine tests are **100/100**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07bc`.

## 2026-12-07 — More dynamic glyphs

`sfp`, `sfpp`, `sff` and `fz` now draw with Bravura glyphs. Engine tests are
**101/101**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07bd`.

## 2026-12-07 — Slashed turn ornament

A MusicXML slashed turn now draws with its slashed glyph. Engine tests are
**102/102**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07be`.

## 2026-12-07 — Empty and trailing MIDI rests

Empty generated measures now get a whole-measure rest, and trailing silence is
filled to the bar end. Engine tests are **103/103**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07bf`.

## 2026-12-07 — Long 4/4 eighth runs

Continuous 4/4 eighth runs of four or more notes now beam in fours. Engine
tests are **104/104**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07bg`.

## 2026-12-07 — XG/GS drum modes

XG and GS SysEx resets are detected, and extended percussion keys 13-34 now
use standard lanes. Engine tests are **106/106**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07bh`.

## 2026-12-07 — Delayed and vertical turns

`delayed-inverted-turn` and `vertical-turn` now draw with Bravura glyphs, with
delayed ornaments shifted past the notehead. Engine tests are **107/107**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07bi`.

## 2026-12-07 — Explicit drum notehead disambiguation

A stated `<notehead>` now disambiguates a shared drum display pitch. Engine
tests are **108/108**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07bj`.

## 2026-12-07 — MusicXML note-size

`<note-size>` now scales cue and grace noteheads, stems and flags. Engine tests
are **110/110**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07bk`.

## 2026-12-07 — Remaining gap closure

Common drum positions use a preference table and 2/4 eighth runs beam in
fours. Engine tests are **111/111**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07bl`.

## 2026-12-07 — MEI and MuseScore coverage

MEI beams, tuplets and lyrics are read; MuseScore tuplets and grace notes are
read. Engine tests are **113/113**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07bm`.

## 2026-12-07 — MEI control slurs and MuseScore composer

MEI control-event slurs now attach to their targets, and MuseScore composer
metadata is read. Engine tests are **115/115**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07bn`.

## 2026-12-07 — MEI control ties and score metadata

MEI control-event ties attach to their targets, and subtitle, lyricist and
copyright metadata are read. Engine tests are **117/117**. Production pages load `notation-engine-public.js?v=7893653197f2-12-07bo`.

## 2026-12-08 — Sound Engine timeline connection

Sound Engine consumes the Notation playback timeline for real scores and uses
the declared MIDI program, bank and channel. Engine tests are **118/118** and
Sound Engine tests are **26/26**. Production pages load `notation-engine-public.js?v=7893653197f2-12-08bp`.

## 2026-12-08 — Hairpins and MIDI banks

Hairpin velocity interpolation and MIDI bank selection are connected through
the Notation score and Sound Engine event path. Engine tests are **119/119**
and Sound Engine tests are **28/28**. Production pages load `notation-engine-public.js?v=7893653197f2-12-08bq`.

## 2026-12-08 — Sound Engine end status and GM catalog

Sound Engine exposes an explicit ended state and uses the full General MIDI
name catalog for program fallback. Sound Engine tests are **30/30** and
engine tests are **119/119**. Production pages load `notation-engine-public.js?v=7893653197f2-12-08br`.

## 2026-12-08 — Host end-of-score handling

The Drum Video Preview now resets to Play and clears its timeline when Sound
Engine reports `ended`. Sound Engine tests are **31/31** and engine tests are
**119/119**. Production pages load `notation-engine-public.js?v=7893653197f2-12-08bs`.

## 2026-12-08 — Chord symbol rendering

Notation Engine now lays out and renders MusicXML chord symbols above the
staff, with slash bass and degree text. Engine tests are **122/122**.
Production pages load `notation-engine-public.js?v=7893653197f2-12-08bt`.

## 2026-12-08 — Hairpin rendering

Notation Engine now draws MusicXML crescendo/diminuendo wedges, including
continuation across a system break. Engine tests are **124/124**.
Production pages load `notation-engine-public.js?v=7893653197f2-12-08bu`.

## 2026-12-08 — Repeat endings

Notation Engine now reads and draws MusicXML repeat endings and the playback
timeline skips the ending for the wrong repeat pass. Engine tests are
**128/128**. Production pages load `notation-engine-public.js?v=7893653197f2-12-08bv`.

## 2026-12-08 — Navigation marks

Notation Engine now reads and draws MusicXML segno/coda/D.C./D.S./Fine/To Coda
marks and the playback timeline follows them, including a full D.S. al Coda
traversal. Engine tests are **132/132**.
Production pages load `notation-engine-public.js?v=7893653197f2-12-08bw`.

## 2026-12-08 — Metadata rendering

Notation Engine now renders subtitle, lyricist and copyright metadata, and
reads them from MusicXML credits, creators and rights. Engine tests are
**134/134**. Production pages load `notation-engine-public.js?v=7893653197f2-12-08bx`.

## 2026-12-08 — Wavy-line and trill extension

Notation Engine now parses MusicXML wavy-line records, pairs trill extensions
by number, closes an unmatched line at the measure end, and draws the wave
across system breaks. Engine tests are **137/137**.
Production pages load `notation-engine-public.js?v=7893653197f2-12-08by`.


## 2026-12-08 — Editor undo/redo, full-width note bar, score positioning

The Notation Editor header now has Undo and Redo buttons next to the settings
control. They drive the Notation Engine history object, update their disabled
state after every edit, and accept `Ctrl/Cmd+Z` and `Ctrl/Cmd+Shift+Z`. The
settings menu is unchanged.

The score page lost its 880 px cap: the page and its SVG now use the full
editor width while the score surface keeps its safe-area padding, so the note
bar reaches both page edges. Tempo keeps the documented eight-staff-space
position; direction dynamics now draw at their own tick with Bravura glyphs.

Verification: Writer workspace suite **17/17**; Chromium at 1920×1080 inserted
a quarter note, undid it, and redid it. Production cache keys were refreshed
for `notation-editor.js`, `writer-notation-workspace.js`,
`writer-notation-workspace.css` and `notation-engine-public.js`.


## 2026-12-08 — P0 Editor round-trip closure

The Editor's writer-document round trip now preserves the canonical score
data it used to drop: subtitle/lyricist/copyright, part groups, instrument
metadata, hairpin directions, repeat endings, full chord-symbol text,
segno/coda marks, sounding pitch, cue/grace flags, note size, wavy lines and
TAB string/fret values. Chord-level `noteSize`, `string` and `fret` are also
kept by the engine builder.

Verification: Notation Engine **143/143**, Writer workspace **18/18**, and
`release:check` green for Engine, Writer and Video.

## 2026-12-08 — P1 engraving pass

The deployed Notation Engine bundle now separates voices that share an onset,
places articulations on the notehead side of the stem, uses duration-weighted
horizontal spacing, splits ties/slurs/wavy lines across every intervening
system, and prints page numbers on multi-page scores.

Verification: Notation Engine `npm run verify` **147/147**. Production pages
load `notation-engine-public.js?v=7893653197f2` in both `notation-editor.html`
and `create-video.html`.

## 2026-12-08 — Editor score size restored

The Notation Editor score keeps its original size again: the score surface
has its 18px side padding back and the score SVG is capped at 880px. Adding a
measure appends the bar without stretching the whole score to the viewport.
Production `notation-editor.html` loads
`writer-notation-workspace.css?v=760cddf325d2`.

## 2026-12-08 — P2 layout fields pass through the Editor

The Notation Engine now reads explicit system/page breaks, multi-measure
rests and above/below direction and chord-symbol placement. The Writer
adapter carries those fields through `toWriterDocument()` and
`toCanonicalScore()` instead of dropping them, so opening a score in the
Editor keeps its page breaks, rest count and placement.

The deployed bundle is `notation-engine-public.js?v=7893653197f2`; the
adapter is `writer-score-adapter.js?v=8043df691949`.

Verification: Notation Engine `npm run verify` **151/151**, Writer workspace
**18/18**, and `release:check` green for Engine, Writer and Video.

## 2026-12-08 — P3 note-attached notation

The deployed engine now reads arpeggios, single and double tremolos,
glissandi/slides and breath marks/caesuras. Arpeggios draw the Bravura
`arpeggiatoUp`/`arpeggiatoDown` artwork over the chord; a single tremolo draws
`tremoloN`; a double tremolo draws one beam with crossing strokes; a glissando
draws a solid or wavy span with its text label; breath marks and caesuras
always sit above the staff.

The Writer adapter carries `arpeggio`, `tremolo` and `glissando` through the
Editor round trip. Production pages load
`notation-engine-public.js?v=7893653197f2` and
`writer-score-adapter.js?v=0278aa18af40`.

Verification: Notation Engine `npm run verify` **155/155**, Writer workspace
**18/18**, and `release:check` green for Engine, Writer and Video.

## 2026-12-08 — P4 direction spanners

The deployed engine now reads non-arpeggiate brackets, octave shifts and
pedals. Non-arpeggiate draws a square bracket; octave shifts draw an
`8va`/`8vb`/`15ma`/`15mb` bracket; pedals draw a `Ped.` … `*` line. The
Writer adapter carries the new event and direction fields through the
Editor round trip.

Production pages load `notation-engine-public.js?v=7893653197f2` and
`writer-score-adapter.js?v=07e06e030222`.

Verification: Notation Engine `npm run verify` **157/157**, Writer workspace
**18/18**, `release:check` green.

## 2026-12-08 — P5 playback octave shifts and MuseScore symbols

Ottava directions now change the playback sounding pitch while the written
notation stays put. MuseScore files also read arpeggio and single-tremolo
elements on chords.

Production pages load `notation-engine-public.js?v=7893653197f2` and
`writer-score-adapter.js?v=07e06e030222`.

Verification: Notation Engine `npm run verify` **159/159**, Writer workspace
**18/18**, `release:check` green.

## 2026-12-08 — P6 MuseScore spanners and MEI controls

MuseScore files now read glissando, ottava and pedal spanners, with the
arpeggio and tremolo subtype enums mapped correctly. MEI files read
`<arpeg>`, `<gliss>` and `<trem>` control events.

Production pages load `notation-engine-public.js?v=7893653197f2` and
`writer-score-adapter.js?v=07e06e030222`.

Verification: Notation Engine `npm run verify` **161/161**, Writer workspace
**18/18**, `release:check` green.

## 2026-12-08 — four bars per line

The Notation Editor's default layout now fits four 4/4 bars on one line
inside the same page width; the page is not widened. Three-bar lines keep
their previous spacing because each system still justifies to 72 units.

Production pages load `notation-engine-public.js?v=7893653197f2` and
`writer-score-adapter.js?v=07e06e030222`.

Verification: Notation Engine `npm run verify` **162/162**, Writer workspace
**18/18**, `release:check` green.

## 2026-12-08 — P7 MEI directions and figured bass

MEI `<hairpin>`, `<octave>` and `<pedal>` control events now become
directions on the notes they name. MusicXML `<figured-bass>` is read into
`Measure.figuredBass`, laid out below the staff and rendered as
`class="figured-bass"` text; the Writer adapter round-trips it.

Production pages load `notation-engine-public.js?v=7893653197f2` and
`writer-score-adapter.js?v=671a272c6d87`.

Verification: Notation Engine `npm run verify` **165/165**, Writer workspace
**18/18**, `release:check` green.

## 2026-12-08 — readable bar packing and editor transport

The Editor's score surface now packs as many bars as fit at their
readable natural width, then justifies them to the page. At the default
width that is four 4/4 bars per system (five 2/4 bars), not a fixed
count: a seven-bar 4/4 score wraps as four plus three, and a system with
room for another bar takes it. The page is not widened.

Clefs, key signatures and time signatures now appear only at the score's
start and where they change. A new system does not repeat them, and a
time change draws only the new signature without repeating the clef.

Note groups now draw a primary beam across the group and shorter beam
levels only over the notes that need them, so a 16th run does not carry a
second beam over a following eighth note.

The bottom bar now has Play, Pause and Stop buttons. Play loads the
`ms-basic` SoundFont on the first press, starts the Sound Engine, and
shows a red cursor that follows each `note-on` through the renderer's
source map. Pause holds the cursor in place; Stop stops the engine and
hides the cursor. The SoundFont loader was also fixed to wrap `fetch`
instead of passing it as an unbound method, which had thrown
`Illegal invocation` before any request.

Production pages load `notation-engine-public.js?v=7893653197f2`,
`notation-editor.js?v=4f2d8ca08bb3`,
`writer-notation-workspace.js?v=ffc52df6d164`,
`writer-notation-workspace.css?v=412d032b09c4`, and
`sound-engine.js?v=af88e12a21ef`.

Verification: Notation Engine `npm run verify` **169/169**, Writer
workspace **19/19**, `release:check` green, and a Chromium pass that
measured seven 4/4 bars wrapping as four plus three, a moving red cursor
during Play, a held cursor during Pause, and a hidden cursor after Stop.


## 2026-12-06 — Editor sound preload and visible cursors

The Notation Editor now starts the `ms-basic` SoundFont load 1.2 s after a score with notes is rendered, so Play starts immediately on a warm page. The preload is skipped when `navigator.connection.saveData` is true. `loadSound()` returns one shared promise: a Play pressed while the bank is still downloading waits for that load instead of returning `false`, and Play stays enabled with `aria-busy="true"` while it waits.

`handleTransport("play")` creates and resumes the `AudioContext` inside the click gesture, before awaiting the 51 MB bank.

The browser Sound Engine backend now connects the synthesizer to `context.destination` after the worklet is ready. Without that call the cursor moved in silence; an isolated Chromium probe measured a time-domain peak of **0.01685** for one scheduled C4. `playScore()` no longer awaits `resume()` without a bound; if the context stays suspended, the bottom bar says audio is blocked and asks for a second Play, while the cursor still advances.

The score surface now renders one A4 sheet per Engine page: `renderScore()` runs with an 80 x 113.1429 page (210:297), and each `layout.pages` entry is rendered by `renderPageSvg()`. A 40-measure Chromium run produced **2 pages**, each **880 x 1244 px** (ratio **1.4133**, the 1 px border accounts for the difference from 1.4142) with viewBox `0 0 80 113.1429`; the second sheet begins where the first fills.

Two cursors now use the renderer source map:

- a red playback line follows each `note-on`;
- a blue edit line marks the selected `[data-source-id]` event while playback is stopped.

Both read the source entry's `pageIndex`, so a multi-page score draws the line on the correct page.

Measured in Chromium: `editCursor=true` after clicking a rendered note; `cursor=true` with status "Playing through the Sound Engine." during Play; and the preloaded status "MuseScore MS Basic loaded. Press Play to start playback." before the click.

Production pages load `notation-editor.js?v=4f2d8ca08bb3`, `writer-notation-workspace.js?v=ac6cb6bf307b`, `writer-notation-workspace.css?v=a202cffbb9b4`, and `sound-engine.js?v=af88e12a21ef`. The public Engine bundle is `notation-engine-public.js?v=7893653197f2`; it carries the MIDI program/bank/channel fields and the per-note channel used by the Sound Engine routing tests.

Verification: Notation Engine `npm run verify` **169/169**; Writer workspace **19/19**.

## 2026-12-06 — Playback metadata reaches the Web host

The Web host now imports the Sound Engine bundle that understands explicit note velocity, CC64 pedal events, and part volume/pan. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-editor.js?v=4f2d8ca08bb3`, and `notation-engine-public.js?v=7893653197f2`.

Verified in Chromium: the Notation Editor loads the MuseScore MS Basic model and exposes Play without an unresolved module import.

## 2026-12-06 — Pitch bend and modulation reach the Web host

The Web host now receives MIDI pitch-wheel and modulation events from the Notation timeline through the Sound Engine. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-editor.js?v=4f2d8ca08bb3`, and `notation-engine-public.js?v=7893653197f2`.

## 2026-12-06 — Mute and solo mixer

The Web host can now mute or solo a part through the Sound Engine without rebuilding the score. Cache keys: `sound-engine.js?v=af88e12a21ef`, `notation-editor.js?v=4f2d8ca08bb3`, and `notation-engine-public.js?v=7893653197f2`.

## 2026-12-06 — Dynamics, lyric syllables and offsets reach the Web bundle

The Web host now carries the Notation changes for per-position dynamic velocity, lyric `syllabic`/`extend` drawing, and MusicXML `<offset>` placement. No Web host code changed; the public Engine bundle gained the behavior.

Production pages load `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Notation Engine **179/179**, Sound Engine **45/45**, Writer workspace **20/20**.

## 2026-12-06 — Single tremolo reaches the Web host

The Sound bundle now repeats single-tremolo notes and chords at their stroke speed. The Notation public bundle is unchanged.

Production pages load `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**.

## 2026-12-06 — Double tremolo reaches the Web host

The Sound bundle now alternates a paired double tremolo across its written span. The Notation public bundle is unchanged.

Production pages load `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**.

## 2026-12-06 — Glissando pitch travel reaches the Web host

The Sound bundle now glides a single-note glissando to its stop pitch with a channel pitch-bend range set by RPN, then restores the range. The Notation public bundle is unchanged.

Production pages load `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**.

## 2026-12-06 — Navigation and nested repeats reach the Web host

The Notation public bundle now resolves nested forward/backward repeats and the common D.S./D.C. al Fine/al Coda returns; the Sound bundle follows the same expanded timeline.

Production pages load `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Notation Engine **179/179**, Sound Engine **56/56**, Writer workspace **20/20**.

## 2026-12-06 — Browser Sound evidence and full GM percussion names

The production `sound-engine.js` was exercised in HeadlessChrome 156 against the public MS Basic R2 object: load 1,939.2 ms, first audible sample 178 ms, cancellation to `idle` at 25 ms, and end-of-timeline `ended` at 2,006 ms for a 120 BPM whole note. The measurement tool is `Website/Sound/Sound Engine/tools/browser-smoke.mjs` (`npm run smoke:browser`); it serves this asset root and imports the production bundle rather than a mock.

Unpitched aliases now cover General MIDI percussion notes 35-81. Pages load `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**.

## 2026-12-06 — Complete preset catalog reaches the Web host

After a bank loads, `SoundEngine.presets` returns every preset in the bank (name, program, bank MSB/LSB, drum flag). MS Basic measured **311 presets**, **39 drum presets** and **16 banks** in HeadlessChrome 156. The Web host can render a complete instrument chooser from that list; no chooser UI is added by this change.

Pages load `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**.

## 2026-12-06 — Sustained 48-note chord evidence

The browser smoke tool plays a 48-note chromatic chord through the production Web asset. Analyser peak stayed at 0.039 at 1.1 s and 0.023 at 1.75 s of a 2 s whole note. This supplements the earlier load, cancellation, first-sound and end-status measurements.

Pages load `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**.

## 2026-12-06 — Decoded PCM footprint evidence

Parsing the public MS Basic object's `shdr` records gives a decoded 16-bit PCM footprint of **102,004,432 bytes** from a **51,278,610-byte** file (1.99x). The loaded bank exposes **311 presets**, **39 drum presets** and **16 banks**. This is a header calculation, not a worklet-heap reading.

Pages load `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**.

## 2026-12-06 — Pause, resume and seek reach the browser host

The production Sound bundle passed a full lifecycle check in HeadlessChrome 156: pause froze the position at 0.401 s across 400 ms, resume advanced it to 0.701 s, seek while paused moved to 1.5 s and resumed at 1.651 s, `seek(999)` clamped to the 4 s duration, negative seek raised `INVALID_SEEK_POSITION`, and stop returned position 0 with status `stopped`. A 4x CPU-throttled repeat passed the same checks.

Pages load `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**.

## 2026-12-06 — Multiple D.S. marks reach the Web host

The Notation public timeline now follows more than one dal-segno return, each mark once. The sequence `a1 segno → a2 → a3 D.S. a1 → b1 segno → b2 → b3 D.S. b1 → c1` plays indexes `[0,1,2,0,1,2,3,4,5,3,4,5,6]`; the legacy Sound path produces the matching note-ons.

Pages load `notation-engine-public.js?v=7893653197f2`, `sound-engine.js?v=af88e12a21ef`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Notation Engine **179/179**, Sound Engine **56/56**, Writer workspace **20/20**.

## 2026-12-06 — Create Video export advances through pages

`drum-studio.js` imports the Video Engine's `createNotationVideoSource()`,
`createNotationVideoTimeline()` and `resolveVideoDuration()`. The export builds
one source per Notation page, distributes the pages across the canonical score
duration and redraws the canvas on every animation frame. Multi-page scores
switch page on that same canvas; the video does not draw a page label. `resolveVideoDuration()` returns the score
duration, a 2.5 s floor, a 60 s cap and a `capped` flag.

Cache keys: `drum-studio.js?v=91b098042fae`, `notation-video-adapter.js?v=56e0b3f56a10` and `notation-preview.js?v=014247cacabf`. The adapter's Web copy is byte-identical to the Video Engine source and is checked by a Video test.

Verification: Video Engine **13/13**, Notation Engine **179/179**, Sound Engine **56/56**, Writer workspace **20/20**.

## 2026-12-06 — Create Video export now carries Sound Engine audio

The export creates a `MediaStreamAudioDestinationNode` on the shared AudioContext, connects the selected Sound Engine model to it, adds its audio track to the canvas capture stream, and calls `play()` from the encoder's start callback. The timeline is fitted to the canonical score duration, so picture and audio start and end together.

`Website/Web/test-create-video-browser.mjs` is the end-to-end check. It serves the Web root, loads `drum-44-30.musicxml`, switches to Page view (2 pages), generates the video, and inspects the produced blob. The current run measures:

```json
{
  "pages": 2,
  "previewInk": 11780,
  "playTime": "0:01",
  "previewCanvas": { "width": 1920, "height": 1080, "displayWidth": 699 },
  "status": "Video ready with audio. Download video is enabled.",
  "blob": { "size": 1896666, "type": "video/webm;codecs=vp9", "hasOpus": true, "hasVp9": true, "videoDuration": 54 },
  "visual": { "redPixels": 688, "logoPixels": 4392, "videoWidth": 1920, "videoHeight": 1080 }
}
```

Run it with `node Website/Web/test-create-video-browser.mjs`. It needs Chromium and the public MS Basic bank.

Cache keys: `drum-studio.js?v=91b098042fae`, `notation-video-adapter.js?v=56e0b3f56a10`, `sound-engine.js?v=af88e12a21ef`, `notation-engine-public.js?v=7893653197f2`, and `notation-editor.js?v=4f2d8ca08bb3`.

Verification: Web export browser check **pass**, Sound Engine **56/56**, Notation Engine **179/179**, Writer workspace **20/20**.

## 2026-12-06 — The preview keeps the title-strip design, without the pad row

The video preview uses the earlier title-strip design: red logo square, title
and subtitle, and the TIME / BPM / COUNTS boxes. The browser scrollbar and the
seven-pad drum row inside the preview are not part of the video and are not
drawn by `composeVideoFrame()`. The canvas keeps its 1920×1080 backing store
but is CSS-scaled to 699 px inside the stage, so it cannot widen the page.

`Website/Web/Web/drum-visuals.js` still owns the General MIDI drum map and its
unit test stays green, but the video composition no longer imports it.

The browser check now asserts the scaled preview and the export. Last run: the
preview canvas is `1920×1080` with a 699 px display width and **11,780 ink
samples**; Play advanced the time to `0:01`. The 54-second score-length WebM
contains **688 red pixels** from the metadata borders and **4,392 blue pixels**
from an uploaded 32×32 logo.

Tests: `node --test Website/Web/test-drum-visuals.test.mjs` — **3/3**; Video Engine — **13/13**.

## 2026-12-06 — Device audio check page

`Website/Web/Web/device-audio-check.html` is the real-device measurement harness. Open `/device-audio-check.html` on a phone or tablet, tap **Run check**, and copy the JSON. It reports:

- `userAgent`, `platform`, `hardwareConcurrency`, `deviceMemoryGb`, `devicePixelRatio`, `screen`
- `audio.sampleRate`, `baseLatencySeconds`, `outputLatencySeconds`, `outputTimestamp`
- `loadMs` for the MS Basic bank, `firstSoundMs`, `sustainedPeak`
- `lifecycle.pausedStatus`, frozen position after a 300 ms wait, resumed position, `seekPosition`, `stoppedStatus`

The page uses the production Sound Engine and the same 51 MB bank as Create Video. `Website/Web/test-device-audio-check-browser.mjs` runs it under 390×844 mobile emulation at DPR 3. Last run: load **1531 ms**, first sound **104 ms**, sustained peak **0.078**, paused position frozen, seek **0.25**, stopped. Mobile emulation validates the harness; it does not replace a real device's audio route, latency or battery.

Run: `node Website/Web/test-device-audio-check-browser.mjs`. Cache key: `device-audio-check.js?v=e72f3f802baa`.


## 2026-12-06 — Drum Studio plays the drum the notation names

Drum Studio was receiving correct channel-9, program-0 events from the Sound
Engine, but a MusicXML note without `<midi-unpitched>` reached the timeline one
semitone low. The Notation Engine inferred the GM key from the written staff
position and then decremented it a second time. The visible notehead was
correct, so the defect was audible only: the F4 kick became key 35, the C5
snare became 37 (side stick), and the G5 closed hi-hat became 41 (low floor
tom).

The inferred path now keeps the GM key as returned by `drumKeyForPitch`;
explicit `<midi-unpitched>` values remain 1-based and are still decremented.
A new mapping test covers F4, C5 and G5 together and expects timeline keys
`[36, 38, 42]`.

Verification: Notation Engine **180/180**, Sound Engine **57/57**, Writer
workspace **20/20**. Pages load
`notation-engine-public.js?v=4e4e0b550d94`.


## 2026-12-06 — The notation cursor is a theme-coloured capsule

The Notation Editor now asks the Notation Engine for the playhead shape:
`computeCursorShape()` returns the rounded top, straight sides and pointed
bottom of the capsule, plus the measure-number baseline. The host only creates
the SVG path and text nodes; the geometry stays in the engine and can be reused
by another host.

`renderScore()` now reports `measureNumber`, `staffTop` and `staffBottom` on
each source-map entry. The cursor therefore wraps the staff the selected note
belongs to, instead of a fixed four spaces above and below the note.

The cursor colour is read from the page's `--accent` custom property, so both
the playback cursor and the edit cursor follow the theme. The measure number is
drawn in the same colour at reduced opacity.

Verification: Notation Engine **183/183**, Sound Engine **57/57**, Writer
workspace **20/20**. Pages load
`notation-engine-public.js?v=406d93c08f40` and
`notation-editor.js?v=64c2cf422a9b`.

## 2026-12-06 — Video Preview notation uses six-measure systems

The Drum Studio Horizontal preview used to render every measure on one system.
A 24-measure score therefore scaled the staff down to about 25 px tall. The
video preview now wraps at six measures per system and trims the rendered page
to the last system's bottom plus 6 units; the page is then scaled into the
notation band.

On `drum-44-30.musicxml` the preview canvas went from **11,780** notation-ink
samples to **34,997**, with four rows beginning at measures 1, 7, 13 and 19.
Page view is unchanged: four measures per system and two pages for this file.

`notation-preview.js` still calls only Notation Engine layout and render APIs.
`drum-studio.js` passes `trimPage: true`. Cache keys:
`notation-preview.js?v=8b60a5eb7c5c`, `drum-studio.js?v=fa62ad329afc`.

## 2026-12-06 — Drum beaming and tempo reach the Video Preview

The Notation Engine now beams drum voices separately, four notes per group
(eighth notes across two beats, sixteenth notes across one beat), and keeps an
initial tempo inside the page's top margin. The Drum Studio preview and the
Notation Editor both load the new bundle:
`notation-engine-public.js?v=83dd2ff26e4a`.

A synthetic 16th-note hi-hat/kick/snare pattern lays out as four beams of four
hi-hats with the kick on its own downward stems. The initial tempo sits at
`y = 4` and the first staff at `y = 10`, so `♩ = 100` is visible instead of
being clipped above the page. Notation Engine **184/184**; the create-video
browser suite still reports `previewInk: 34487` on the 24-measure fixture.

## 2026-12-09 — Chord & Lyrics library, key change and metronome

Created `Website/Web/Web/chord-lyrics/` with `index.html`,
`chord-lyrics.css`, `chord-lyrics.js` and `chord-lyrics-core.js`. The Header
Bar `Chord & Lyrics` links now point to `chord-lyrics/index.html` from the
home, Create Video, Notation Lab and Notation Editor pages.

The page has two library boxes: singers and songs. Clicking a singer filters
the song cards; clicking a song opens its chord sheet. The sheet shows title,
singer, composer, key, BPM and time signature.

Admin content fields are song title, singer, composer, key, BPM, time
signature and chord/lyric text. Inline chords use `[C]`, `[Am7]`, `[C/E]`
syntax. Songs are saved to `localStorage` under
`msharing.chordLyrics.songs.v1`; JSON import/export and demo restore are
included. The page states that this storage is browser-local because the
static Web host has no account service.

Key Change transposes every chord and the key label. The original key can be
restored with `Original`. Play starts a Web Audio metronome: one full bar of
count-in first, then the continuing beat, with the count-in and beat shown in
the transport. Stop clears the timer.

Tests:

- `node --test Website/Web/test-chord-lyrics.test.mjs` — 6/6 pass
- `node Website/Web/test-chord-lyrics-browser.mjs` — Chromium pass:
  4 singer cards (All + three singers), 4 song cards, singer filtering,
  song sheet, G→A transposition, count-in → playing → idle, admin save,
  localStorage persistence.

Changed files: `Website/Web/Web/chord-lyrics/index.html`,
`chord-lyrics.css`, `chord-lyrics.js`, `chord-lyrics-core.js`,
`Website/Web/test-chord-lyrics.test.mjs`,
`Website/Web/test-chord-lyrics-browser.mjs`, and the four navigation links.

## 2026-12-09 — Music Lab instruments, Guitar tuner and metronome

Created `Website/Web/Web/music-lab/` with `index.html`, `music-lab.css`,
`music-lab.js` and `music-lab-core.js`. The Header Bar `Music Lab` links from
the home, Create Video, Notation Lab, Notation Editor and Chord & Lyrics pages
now point to `music-lab/index.html`.

The landing page has four boxes: Guitar, Piano, Violin and Metronome. Guitar
opens Tune and Chord boxes. Tune has six standard-tuning string cards with
reference tones and a microphone pitch detector showing the nearest note,
frequency, cents and tune-up/down guidance. Chord has `C G D A E Am Em Dm F
Bm` with an SVG fretboard diagram, note list and strum playback.

Piano has the same chord set, a C4–C6 keyboard with highlighted chord tones and
tap-to-play. Violin has the same chord set plus `G3 D4 A4 E5` reference tones.
Metronome supports BPM 20–300, six time signatures, Play/Stop, accented first
beats and a visible beat counter.

Tests:

- `node --test Website/Web/test-music-lab.test.mjs` — 5/5 pass
- `node Website/Web/test-music-lab-browser.mjs` — Chromium pass:
  4 instrument choices, 6 guitar strings, 10 guitar chords, fretboard dots,
  reference tone, chord playback, 25 piano keys, 4 violin strings and
  metronome playing → idle.

Changed files: `Website/Web/Web/music-lab/index.html`, `music-lab.css`,
`music-lab.js`, `music-lab-core.js`, `Website/Web/test-music-lab.test.mjs`,
`Website/Web/test-music-lab-browser.mjs`, and the five navigation links.

## 2026-12-09 — Video notation matches the Notation Editor

The Drum Video preview used its own layout numbers (`pageWidth: 200`,
`staffHeight: 9`, up to 8 measures per system, `systemGap: 4`) while the
Notation Editor used the Engine defaults (`pageWidth: 80`, `staffHeight: 4`,
`maxMeasuresPerSystem: 8`, `systemGap: 6`, A4 page). For
`drum-44-30.musicxml` that produced six measures and a nine-space staff in the
video against four measures and a four-space staff in the Editor.

`notation-preview.js` now accepts `pageWidth`, `staffHeight`,
`maxMeasuresPerSystem`, `systemGap` and `pageHeight` and defaults to the
Editor values. `drum-studio.js` no longer suppresses the score header, so the
initial tempo mark is drawn, and it uses the same layout as
`notation-engine.renderScore`. The Video still packages one system per page in
Horizontal view and trims the page to that system.

The second mismatch was the score model. The Video fed the reader's raw
`read.score` straight into layout, while the Editor ran `toWriterDocument()`
then `toCanonicalScore()`. Noteheads, stems, percussion routing and instrument
identity are decided in that canonical step, so the Video could draw different
note shapes from the same file. `notation-preview.js` now runs the same two
conversions before `layoutScore`.

Verified in Chromium: the first system is `4` measures, `72` wide, at `y: 16`,
with a `4`-space staff in both the Video preview and the Editor; the Video SVG
contains the `= 30` tempo text; and every event group's SVG `outerHTML` matches
the Editor's canonical render. The Create Video suite passes, including a band
height of 455 px and a 1920×1080 preview; the screenshot is
`/tmp/create-video-preview.png`.

Changed: `Website/Web/Web/notation-preview.js`, `Website/Web/Web/drum-studio.js`,
`Website/Web/Web/create-video.html` cache keys, and
`Website/Web/test-create-video-browser.mjs`.

## 2026-12-09 — Fix false MEASURE_OVERFLOW in canonical conversion

The Video diagnostics reported:

- `MEASURE_OVERFLOW: Event P1-s1-m24-v1-e5 extends past the measure`
- `MEASURE_OVERFLOW: Event P1-s1-m24-v2-e10 extends past the measure`

The canonical adapter, not the source MusicXML, was creating the overflow.
`toCanonicalScore()` rebuilt every measure with the current meter's length and
`toWriterDocument()` kept time, clef and key only on the measure that restated
them. A final bar longer than the meter, or a meter inherited from an earlier
measure, could therefore be shortened in the canonical score while its events
still reached their original end. The adapter also dropped `writtenDuration`,
so a tuplet could be rounded to a quarter and extend past the bar.

Fixed in `Website/Web/Web/writer-score-adapter.js`:

- `toCanonicalScore()` uses a stated `measure.length` instead of replacing it
  with the meter.
- `toWriterDocument()` carries time, clef and key forward per staff.
- `toWriterDocument()` carries `writtenDuration` (base, dots, tuplet) and
  `toCanonicalScore()` reuses it instead of re-deriving from the fraction.

Regression assertions in `test-create-video-browser.mjs`: a `5/4` final measure
stays `5/4` with no `MEASURE_OVERFLOW`, and an eighth-note triplet keeps
`{ base: 8, tuplet: { actual: 3, normal: 2 } }`. The Create Video suite and all
14 Web unit tests pass. Cache keys for the adapter, preview, studio and page
were refreshed.

## 2026-12-09 — Any supported score file opens in Lab and Drum Studio

Notation Lab's MusicXML path could stop at the Editor without drawing, while
Drum Studio only accepted MusicXML text. The two pages were making separate
decisions about file types and about whether a reader diagnostic should block
the score.

Added `Website/Web/Web/notation-file.js` as the one host reader. It accepts
text, bytes or an ArrayBuffer, calls `readMusicFile()` with the real filename,
converts MIDI with `midiToScore()`, then canonicalises every format through
`toWriterDocument()` → `toCanonicalScore()`. The canonical score is used for
engraving; the source score is kept for playback.

The Notation Editor now opens any reader result that contains a score. Reader
errors are kept in the diagnostics panel instead of replacing the score with a
blank surface. Drum Studio's file control now accepts MusicXML, MXL, MuseScore,
ABC, MEI and MIDI, reads `File.arrayBuffer()` so binary formats work, and passes
the filename to the reader.

Verified in Chromium: `drum-44-30.musicxml` opens through Notation Lab with
156 note groups, `simple.mid` opens with 3 note groups, and both files reach
`Notation preview rendered` in Drum Studio. Tests:
`test-notation-open-browser.mjs` (new) and `test-create-video-browser.mjs`.
Cache keys refreshed for `notation-file.js`, `notation-preview.js`,
`drum-studio.js`, `create-video.html` and `notation-editor.html`.

## 2026-12-10 — Create sheet choices build real staves

The Notation Lab Create dialog already offered a sheet choice, but the Editor
created one staff for every instrument and warned that the chosen layout was
not modeled. `setupToScore()` now turns the choice into a staff plan:

- Piano Grand staff: treble (G2) and bass (F4), both five lines.
- Piano Single staff: one treble staff.
- Guitar Treble Clef + Tab Clef: treble and a six-line TAB staff.
- Guitar Single staff: one treble staff.

Each staff gets its own measure and voice IDs, while meter, key and tempo stay
shared. The renderer's existing same-part brace groups the two staves, so the
piano and guitar pairs close as one braced system. The dialog labels now name
the clefs, and the Editor status reports the created staff count.

`test-notation-open-browser.mjs` drives the dialog for all four cases and reads
the persisted draft to assert staff count, clef signs, line counts and brace.
The Lab key is `notation-lab.js?v=b2d583c31dd9` and the Editor key is
`notation-editor.js?v=7c675e18f512`.

## 2026-12-10 — Notation engine note spacing reaches the Web bundle

The Notation Engine now gives every measure a natural width from a defined
note gap. The gap minimum depends on the note type: a sixteenth note gets 2.8
staff spaces, an eighth 3.0, a quarter 3.2, and so on; `noteSpacing` (2.2 by
default) is only the floor. Dense measures therefore grow instead of packing
noteheads together, and a run of sixteenth notes moves to one bar per system.
The Web bundle `notation-engine-public.js` was rebuilt from that engine, and
both pages that load it (`notation-editor.html`, `create-video.html`) use the
new key `?v=67b1672f8cad`. The engine's 194 tests and
`test-notation-open-browser.mjs` pass.

## 2026-12-10 — Sound Engine model data comes from a JSON manifest

The Sound Engine bundle now exports `loadSoundFontManifest()`,
`parseSoundFontManifest()`, `soundFontModelsFromManifest()` and
`soundFontAssetUrl()`. A host can fetch `SoundEngine/manifest.json` (directly
from R2 or through the Worker's `/api/sound-engine` route), pass the resulting
models to `R2SoundFontLoader`, and resolve the selected bank through
`/api/sound-engine/asset/{id}`.

The Worker routes are `/api/sound-engine`, `/api/sound-engine/manifest`,
`/api/sound-engine/asset/{id}` and `/api/sound-engine/inventory`. The Worker
does not keep a second model table; it reads `SoundEngine/manifest.json` from
R2.

The committed JSON source is
`Website/Sound/Sound Engine/r2/SoundEngine/manifest.json`. The published
browser bundle key is `sound-engine.js?v=7446ce886993`; the Sound Engine test
suite is 66/66. `SoundEngine/manifest.json` must be uploaded to R2 before the
Worker manifest route can answer; the public direct URL currently returns 404.

## 2026-12-10 — Notation Engine continuous layout option

`layoutScore(score, { layoutMode: "continuous" })` now returns one page and one
system containing every measure, with the page widened to the run's natural
width. The default `"page"` mode is unchanged. The published browser bundle is
`notation-engine-public.js?v=7feb401a06b0`.


## 2026-12-10 — Editor Page / Continuous, fingering, chord diagrams and swing

`notation-editor.js` now uses the Editor Header's `Page` / `Continuous`
controls. `renderNotation()` passes `layoutMode: view` to
`renderScore()`, renders one sheet in continuous view, and passes `view` to
`setNotation()` so the score surface can scroll the wide SVG. The default is
`Page`.

The Settings dialog adds a Playback swing selector. `playScore()` calls
`soundEngine.play(documentModel, { swing: { ratio, unit: 8 } })` for 2:1 or
3:1 swing and no option for Straight.

The engine and Writer adapter changes that back these controls are recorded in
`Website/Notation/Notation Doc/DOC.md` and
`Website/Writer/Writer Engine Doc/DOC.md`.

The Editor now keeps explicit accidentals: `accidentalDisplay` on a note and
`pitchAccidentals`/`toneAccidentalDisplays` on a chord survive import and
export, so a cautionary natural does not disappear when the file is edited.

Cache keys: `notation-engine-public.js?v=7f1205ed6441`,
`sound-engine.js?v=f958fa00e86a`, `notation-editor.js?v=fff1a3938cc2`,
`writer-notation-workspace.js?v=7095da3109ef`, and
`writer-score-adapter.js?v=d109f796f206`.

## 2026-12-06 — Notation Editor writes into the selected bar

The Editor score surface is now an editing surface, not only a preview. The
Notation Engine emits an optional transparent hit rectangle per measure when
`measureHitTargets` is true; the rectangle carries `data-measure-id`,
`data-part-id` and `data-staff-number`. Clicking empty staff space selects that
whole bar, and clicking an event selects the event and its measure/voice.

Note duration buttons write at the clicked point in the selected bar. If a
note is selected, the next note follows it; if the bar is full, the host
appends a new aligned measure and continues there. The score draft is updated
through `applyHistoryCommand`/`applyHistoryTransaction`, so Undo and Redo cover
the written notes and the automatic bar.

Notation tools now read the selection instead of always using the latest
events. A selected event is the tool target; with a whole-bar selection, the
articulation, slur, beam, tuplet and tie tools operate on the bar's events.
The accidental buttons alter the selected note/chord, and fall back to setting
the next-note accidental when no event is selected. The `tuplet-3-2` toolbar
id is mapped to the tuplet command, which was previously unreachable.

Engine source-map entries also expose `partId`, `staffId`, `measureId`,
`voiceId`, `staffNumber`, `voiceNumber` and `measureIndex`, so a host can keep
selection stable without parsing SVG ids.

Verification: Notation Engine **216/216**, Writer workspace **19/19**;
`test-notation-open-browser.mjs` writes three notes, selects the bar, applies
accent, tie, slur, beam, tuplet and accidental, then checks Add Measure,
Undo/Redo, Voice 2, Rest and the automatic bar append. Cache keys:
`notation-engine-public.js?v=54eab2f5a44d`,
`notation-editor.js?v=c033f55c49b0`,
`writer-notation-workspace.js?v=3fd9d75a8017`,
`writer-notation-workspace.css?v=adf7a2d4a8bb`.

## 2026-12-06 — Editor clicks write the pointed staff pitch and drum voice

The measure hit rectangle now covers 0.75 staff height above and below the
staff, so a click above the staff (a hi-hat) or below it still selects the bar.
The rectangle carries `data-staff-ratio-top` and `data-staff-ratio-height`;
the Writer workspace converts the pointer position back to a staff ratio and
passes it to `onMeasureSelect` as `verticalRatio`.

`notation-editor.js` uses `pitchAtStaffY()` from the public engine bundle to
turn that ratio into the written pitch under the pointer, including the key
signature's accidental. For a percussion
part it then asks `drumDisplayForPitch()` for the drum's `notehead` and
`stem`, so a kick click writes F4 with a down stem, a snare click writes C5,
and a hi-hat click writes G5 with an `x` head. Horizontal entry chooses the
nearest free duration slot to the click instead of falling back to the end of
the voice.

Percussion automatic beams now group eighth notes by beat (`2 + 2 + 2 + 2` in
4/4), and every percussion beam group in one staff/system shares the highest
note's baseline, so all group lines sit at the same height.

Verification: Notation Engine **218/218**, Writer workspace **19/19**, and
`test-notation-open-browser.mjs` uses real CDP mouse clicks at the snare line,
kick space and above-staff hi-hat and checks pitch, notehead and stem. Cache
keys: `notation-engine-public.js?v=7432eefb95c3`,
`notation-editor.js?v=32ee7fff623f`,
`writer-notation-workspace.js?v=35c2794ccdca`,
`writer-notation-workspace.css?v=adf7a2d4a8bb`.

## 2026-12-06 — Note entry writes on click; Select highlights one bar

Note-entry mode now behaves as a direct writing mode: the duration buttons
only choose the duration, and clicking a staff position writes one note at
that pitch and nearest free onset. It does not select the whole bar. Select
mode is the whole-bar mode: a bar click selects the bar, while a note click
selects the note.

The visible bar highlight uses a new staff-height `data-measure-highlight`
rectangle; the larger transparent `data-measure-hit` rectangle remains only
for pointer capture, so the selection no longer looks oversized. The
workspace shows the bar highlight only when no individual event is selected.

Verification: Notation Engine **218/218**, Writer workspace **19/19**, and
`test-notation-open-browser.mjs` checks the staff-height highlight, direct
Note-entry clicks, and the drum pitch/notehead/stem mapping. Cache keys:
`notation-engine-public.js?v=7432eefb95c3`,
`notation-editor.js?v=32ee7fff623f`,
`writer-notation-workspace.js?v=35c2794ccdca`,
`writer-notation-workspace.css?v=adf7a2d4a8bb`.

## 2026-12-06 — Chord mode, and Note Entry / Select are exclusive

Select mode and Note Entry mode are now mutually exclusive in the toolbar:
selecting one clears the other, and the duration buttons only show as active
while Note Entry is active. In Note Entry, writing a note advances the
insertion position to the next duration slot; the status reports the next
position. Clicking an existing note in Note Entry writes after it instead of
selecting it; Select mode is for selection.

**Chord mode** is the new companion toggle. Hold it with Note Entry to keep
writing notes at the current position instead of advancing, so several drum
hits or chord tones can share one onset. Selecting Select mode turns Chord
mode off.

Verification: Notation Engine **219/219**, Writer workspace **19/19**, and
`test-notation-open-browser.mjs` checks the exclusive pressed states, onset
advance, and two chord notes sharing an onset. Cache keys:
`notation-engine-public.js?v=7432eefb95c3`,
`notation-editor.js?v=32ee7fff623f`,
`writer-notation-workspace.js?v=35c2794ccdca`,
`writer-notation-workspace.css?v=adf7a2d4a8bb`.

## 2026-12-06 — Note Entry cursor and keyboard writing; empty bars show a rest

The Editor now shows a blue insertion cursor in Note Entry and accepts
keyboard note writing: `A`-`G` write at the cursor, `1`-`7` select a duration
(`0` is a dotted quarter), `R` writes a rest, and the arrow keys move the
cursor by the current duration. Chord mode applies to keyboard entry as well.
The cursor follows staff clicks and disappears in Select mode.

Empty measures now show the engine's centred whole-measure rest, so a newly
added bar reads as a real bar instead of a blank strip. **Add bar** appends a
bar, selects it, puts the Note Entry cursor at its start and scrolls it into
view; clicking it again appends another bar. The control now sits in the first
toolbar group, so a narrow window does not leave it off-screen behind the
toolbar's hidden horizontal scroll.

Verification: Notation Engine **220/220**, Writer workspace **19/19**, and
`test-notation-open-browser.mjs` covers repeated Add Bar, keyboard entry,
cursor visibility and cursor movement. Cache keys:
`notation-engine-public.js?v=7432eefb95c3`,
`notation-editor.js?v=32ee7fff623f`,
`writer-notation-workspace.js?v=35c2794ccdca`,
`writer-notation-workspace.css?v=adf7a2d4a8bb`.

## 2026-12-06 — Engine audit bundle refresh

The published Engine bundle changed with the audit closures (exact fraction
domain, non-throwing validation and XML entities, bounded MXL/MSCZ extraction,
ABC/MuseScore/MIDI reader fixes, system-local span geometry, and semantic SVG
event labels). Production pages now load
`notation-engine-public.js?v=d6f7511f1e30`. The other Editor asset keys are
unchanged. Verification: Notation Engine **228/228**, Writer **19/19**, Video
**13/13**.

## 2026-12-06 — Video Engine export snapshot and encoder hardening

Drum Studio's export now builds an immutable `createExportSnapshot()` from the
current score pages, images, title/colors, meter/BPM, count mode, timeline,
cursor events and duration. Every exported frame is drawn by
`composeSnapshotFrame()`, so changing a form while recording cannot alter the
clip. Page changes use the Sound Engine event list (`createNotationVideoTimeline`
with `events`), falling back to equal page slices when a page has no event.

`recordCanvasVideo()` now tries VP9 → VP8 → WebM, reports constructor,
recorder, draw and stop-timeout failures, supports `AbortSignal` cancellation
and cleans engine-owned tracks and frame handles. The Studio passes a required
audio track and the shared `AudioContext` start clock; a missing audio track
stops the export instead of silently producing a silent clip. The Cancel
button aborts an in-flight export. Count Voice controls were removed because
the Plan still marks the R2 voice mapping as unconfirmed.

Verification: Video Engine **21/21**, Web drum map **3/3**, Create Video
browser test passes with a 54-second 1920×1080 VP9/Opus WebM. Cache keys:
`drum-studio.js?v=893eff58e583`,
`notation-video-adapter.js?v=a02d8b6bc914`,
`video-encoder.js?v=23427023a4ed`,
`video-session.js?v=f8f08456fe16`.

## 2026-12-11 — Drum Studio draws the R2 drum photos

Drum Studio now loads the R2 drum-kit photos and draws them in the preview and
the exported video. `drum-kit.js` asks the Worker manifest first, then the R2
`manifest.json`, then the checked-in `msdrums/ms1/16x9` catalog; the bucket
currently serves `Drum Bg.png`, `35.png`, `36.png` and `44.png`.

`video-composition.js` anchors the body to the bottom of the frame, keeps its
16:9 aspect in 16:9, 1:1 and 9:16, draws the highlight for a hit within 0.28 s
and reserves the notation band above the body's first ink row. The export
snapshot carries the loaded kit and the playback hits, so the preview and every
recorded frame use the same photos. The Drum Brand/Model selects now expose only
the R2-backed `msdrums` / `ms1` kit.

Measured in `test-create-video-browser.mjs` at 1920×1080: bottom-frame ink
**230,981** pixels, and the 54-second export remains VP9/Opus. Video Engine
**28/28**, Web drum map **3/3**. Cache keys:
`drum-studio.js?v=d11aeec629e6`, `drum-kit.js?v=3cc29c0a53a1`,
`video-composition.js?v=9fb42e07e74e`, `video-session.js?v=9cebac350c52`.

## 2026-12-11 — MIDI preview fills the notation band; score header stays out of video

A MIDI file has no written notation, so Drum Studio generates a score from
note timing and pitch. That preview was being fitted by both width and height,
which left a short system small in the middle of the band. The video host now
renders the Horizontal view on a 160-unit page (`pageWidth: 160`), so a trimmed
one-system page has the band's aspect ratio and scales across the full width.

The video also passes `includeHeader: false`. The score's own title and composer
(for example a MIDI filename such as `44 50.mid` and `Composer / arranger`) are
no longer drawn inside the notation image. The Title 1 / Title 2 fields above
the preview remain the video's only title.

The generated-MIDI diagnostic is informational for this host: `MIDI_NOTATION_PREVIEW`
is filtered from the diagnostics panel and from the status sentence, so the
page shows `Notation preview rendered` instead of `0 error(s), 1 warning(s)`.
Real parse errors and other warnings are still listed.

Verified with `simple.mid` at 1920×1080: the Horizontal page is `160 × 24`
units, the system is one measure wide, the MIDI warning panel is hidden, and
`test-create-video-browser.mjs` passes including the export. Cache key:
`drum-studio.js?v=d3252234fabd`.

## 2026-12-12 — Count Voice restored from R2 and notation enlarged

Drum Studio now has the full Count Voice control again: the voice selector
(`Count Voice 1`, `Count Voice 2`, `None`), an On/Off selector, and a volume
slider plus number input. The selection is no longer cosmetic.

`count-voice.js` loads one R2 recording per beat. It asks the documented
`Counts  vocal` folder first (the name with two spaces), then `Counts vocal`,
then `Voices`, and accepts `M1.wav` … `M7.wav` with the older `1.wav` …
`7.wav` names as a fallback. The first beat that answers fixes the folder for
the rest of the bar. If the bucket cannot answer, the count still keeps time
with a short click and the export status says so instead of silently dropping
the count.

The count-in is one bar at the score's own meter and BPM. Preview Play schedules
the count recordings before `SoundEngine.play()`; export prepends the same bar
to the recorded audio and video. `SoundEngine.play()` accepts
`startDelaySeconds`, and `video-session.js` carries `countInSeconds` so the
notation stays on its first frame and the COUNT box runs `1…N` during the
count-in. Horizontal notation now renders at `staffHeight: 5` (was the engine
default), so the same 160-unit page gives a slightly larger staff. Drum Studio
no longer applies the old 60-second export cap: a 54-second score plus an
8-second count-in exports as 62 seconds instead of truncating the score.

Preview audio is prepared as soon as the notation is rendered, not on the first
Play press. `ensureSoundEngine()` is serialized through one promise, so a
preload and a Play click cannot create two engines while the first model is
still loading (that race returned `SOUNDFONT_NOT_LOADED`). On Play the audio
context is resumed inside the click, the count-in is scheduled immediately, and
the score is started after the model is ready with a delay aligned to that
count-in. Measured in headless Chromium: Play reports playing in 6 ms, the first
count click reaches the output at 100 ms, and the score follows after the
count-in.

The notation viewport is now a host decision, not a file-format decision. The
Studio render ignores file-supplied `<print>` system distances, measure spacing
and forced layout breaks, uses the same 160-unit page and 5-unit staff for every
format, and gives a one-system page a minimum height of its system height plus
16 units. MusicXML and MIDI therefore produce the same 1600 × 250 SVG page
shape and the same 5-unit staff; before this change the MusicXML first page was
1600 × 310.72 while MIDI was 1600 × 250.

Tests: `test-count-voice.test.mjs` 4/4; Video Engine **29/29** (count-in
snapshot test added); Sound Engine **68/68** (delayed scheduling test added).
Cache keys: `drum-studio.js?v=0f65160af75e`,
`notation-preview.js?v=1ca132851a2d`,
`count-voice.js?v=f2053d724250`, `video-session.js?v=fc13a85b8beb`,
`sound-engine.js?v=253a8a8458ce`,
`device-audio-check.js?v=a3c0e50ca9cc`,
`notation-editor.js?v=197e91346c3a`.

## 2026-12-06 — Guitar technique drawing reaches the Web bundles

The Notation Engine now publishes guitar-technique model fields, SVG marks and
`PlaybackTimeline.techniqueEvents`; the Sound Engine consumes the marks. The
Web pages load the rebuilt assets with these cache keys:

- `notation-engine-public.js?v=d8e031f56d18`
- `sound-engine.js?v=8eb004f34951`
- `notation-editor.js?v=c4f2a5df8d65`
- `drum-studio.js?v=268ad817cb25`
- `device-audio-check.js?v=5847f9aa400f`

Verification: Notation Engine **293/293**; Sound Engine **71/71**.

## 2026-12-06 — Guitar Pro file pickers

The Notation Lab and Create Video file pickers now accept `.gp3`, `.gp4`,
`.gp5`, `.gpx` and `.gp` as well as the existing formats. The engine's
`readMusicFile()` dispatches binary Guitar Pro files by their
`FICHIER GUITAR PRO` header and package files by their `score.gpif` member,
so the browser path needs no separate adapter. The GP readers are independent
implementations from public format descriptions; AlphaTab is MPL-2.0 and its
source was not copied.

The published engine key is `notation-engine-public.js?v=d8e031f56d18`.

## 2026-12-06 — Time → cursor position API for the Web hosts

The Notation Engine now publishes `buildCursorMap(score, layout, timeline)`,
`cursorAtTick(map, tick)` and `cursorAtTime(map, seconds)` alongside the
existing cursor shape. A host can precompute the map once, then ask for the
playhead's page `x`/`y`, page/system, staff top/bottom and measure occurrence
on every animation frame. Repeat, D.C., D.S. and To Coda transitions are
exposed as `CursorMap.jumps` and on the entered measure's anchors, so a
cursor never interpolates backwards through a jump.

The published engine key is `notation-engine-public.js?v=d8e031f56d18`.

## 2026-12-06 — Guitar staff display selector

The Notation Engine now exposes `Staff.display` and the
`LayoutOptions.staffDisplay` preview override for a single guitar staff:
`standard`, `tab`, `both`, `slash` and `numbered`. The Video and Notation Lab
hosts can switch the preview without rebuilding the score; `both` keeps the
standard heads and places the fret numbers below the same staff. The
published engine key is `notation-engine-public.js?v=d8e031f56d18`.

## 2026-12-06 — MusicXML and MIDI export in the published engine

The published Notation Engine now exposes `exportMusicXml()`, `exportMidi()`
and `exportScore()`. Read → write → read is verified for the partwise,
grand-staff, timewise and drum fixtures; MIDI output is read back with
`readMidiFile()` for notes, tempo, time/key signatures and routing. Scores
with validation errors return diagnostics instead of malformed files.

The Web pages were re-keyed to the rebuilt bundle:
`notation-engine-public.js?v=c35368c1a9dd`.

Verification: `npm run verify` in the Notation Engine passes **314/314** tests.

## 2026-12-06 — Expanded reader coverage

The published engine now reads MuseScore `<Part>` groups as separate
parts (with names and MIDI program/channel), MuseScore repeat barlines, volta
endings, chord symbols, ornaments and text-line/trill spanners, ABC `V:`
voices, repeat barlines, alternate endings, quoted chord symbols and broken
rhythm, and MIDI CC7 volume/CC10 pan plus truncation diagnostics. MIDI remains
a generated preview, as documented in `FORMAT_SUPPORT.md`.

The Web pages were re-keyed to the rebuilt bundle:
`notation-engine-public.js?v=327f0e13ed6a`.

Verification: `npm run verify` in the Notation Engine passes **319/319** tests.


## 2026-12-06 — Engraving quality fixtures

The Notation Engine now has a 30-fixture engraving-quality suite that measures
accidental columns, lyric/dynamic collision bands, slur and tie arc growth,
beam slope and cross-staff beams, and spacing for dense and text-heavy
measures. Lyrics and dynamics use separate vertical bands; long lyrics,
dynamics and accidental columns reserve local spacing; beams slope with a
1/3 cap and secondary segments follow it.

The Web pages were re-keyed to `notation-engine-public.js?v=327f0e13ed6a`.
`npm run verify` passes **349/349** tests.


## 2026-12-06 — Engine transpose, hit-testing, history and chord diagram API

**Superseded by the ownership correction at the end of this file.**

The Notation Engine now exports `transposeScore()` / `transposeCommand()`,
`hitTest()` / `hitTestEvent()` / `hitTestMeasure()`, `ScoreHistory` and
`chordFrameFromFrets()`. Transpose is a pure score transformation with key and
chord-symbol movement; hit-testing uses layout geometry with stable source IDs;
history is UI-free; chord diagrams can be built from string/fret positions and
render through the existing chord-frame SVG path. Guitar Pro's binary chord
blocks remain an acknowledged reader omission.

`npm run verify` passes **358/358** tests. The published bundle key is
`notation-engine-public.js?v=327f0e13ed6a`.

## 2026-12-06 — Ownership correction for output, chord diagrams and transpose

The earlier engine-side note that claimed `transposeCommand()`/`ScoreHistory`
were Notation APIs is superseded. Writer now owns command history and PDF/PNG
output plans (`Website/Writer/Writer Engine/history.js` and `output.js`).
Notation keeps only the pure `transposeScore()` transform, chord-diagram
model/layout/SVG, and layout-space `hitTest()` including
`hitTestChordSymbol()`. A Web host that adds the export button must call
`renderPageSvg()` and the Writer output plan; it must not add PDF/PNG writing
to Notation.

## 2026-12-06 — Editor consumes hit-test and cursor-map APIs

`notation-editor.js` now uses the Notation Engine's layout-space `hitTest()`
instead of deriving selection from DOM rectangles. The Writer workspace
converts pointer coordinates through the page SVG's `getScreenCTM()` and
reports `{ pageIndex, x, y }`; the host resolves notes, chord tones, chord
symbols, empty-measure rests and bare measures. Chord-tone hits select their
parent chord, so both the selection highlight and edit cursor keep a valid
source id.

Playback uses `buildCursorMap()` and `cursorAtTime()` for every part/staff.
The cursor now follows the map's real page, x, staff top/bottom and measure
number, including repeat and navigation jumps, instead of looking up only the
last note-on event in the source map.

Verification: Writer workspace **26/26**; the Web Editor browser flow passed
all of its file-open, view, entry-mode, drum, toolbar, keyboard and Add-bar
assertions. Cache keys: `writer-notation-workspace.js?v=0dacb287bd12`,
`notation-editor.js?v=7b1125a8ea13`.

## 2026-12-06 — Editor transpose and Writer-owned undo history

The Editor Header now offers semitone Transpose Down and Transpose Up after
Settings. The host calls `transposeWriterDocument()`: Writer document to
canonical, Notation `transposeScore()`, then back to a Writer document while
keeping Writer-only part instrument metadata. Pitches, key signatures and
chord symbols move; percussion parts follow the Engine's transpose policy.

All Editor edits now use `WriterHistory` from the published
`writer-history.js` mirror. Undo/Redo buttons and titles carry the Writer
label of the edit (`Undo transpose up 1 semitone`), and keyboard shortcuts use
the same stack. The old host `createHistory`/Engine `undo`/`redo` imports were
removed.

Verification: Writer suite **28/28**. Browser flow: two keyboard notes C4/D4,
transpose up, undo, redo; measured pitches C4/D4 → C#4/Eb4 → C4/D4 →
C#4/Eb4, with the expected Undo/Redo titles.

Cache keys: `notation-editor.js?v=f655caf2e44b`,
`writer-notation-workspace.js?v=b87fd9e1f8cd`,
`writer-score-adapter.js?v=f0a662080e88`,
`writer-history.js?v=4d81ca8c29d3`.

## 2026-12-06 — Editor export menu

The Editor Header Export control opens MusicXML, MIDI, PDF and PNG actions.
MusicXML and MIDI come from the Notation Engine's `exportMusicXml()` /
`exportMidi()` on the canonical score. PDF and PNG use the Writer output plan:
`createExportPlan()` builds A4 pages from `renderScore()` /
`renderPageSvg()`, PDF goes through `buildPrintDocument()` in a hidden print
iframe, and PNG rasterizes each page SVG to a 2x canvas before downloading.
`writer-output.js` is the published mirror of Writer `output.js`.

The export menu reports its result in the Header status and keeps Engine
diagnostics visible. Browser verification downloaded MusicXML
(`<score-partwise`), MIDI (`MThd`) and PNG (`89504e470d0a1a0a`) files; the PDF
print document is covered by the Writer output test.

Cache keys: `notation-editor.js?v=22c2ed87673f`,
`writer-notation-workspace.js?v=c1b3761a9753`,
`writer-notation-workspace.css?v=db59e2c29ef1`,
`writer-score-adapter.js?v=f0a662080e88`,
`writer-history.js?v=4d81ca8c29d3`,
`writer-output.js?v=a15a52ed52e3`.

## 2026-12-14 — Chord & Lyrics hub, song page and instrument chord rack

The Chord & Lyrics landing page now has exactly two boxes: **Artists** and
**သီချင်းများ**. The page is hash-routed (`#/artists`, `#/songs`,
`#/artist/<name>`, `#/song/<id>`), so the browser Back button and a direct
song link both work.

- **Artists** opens circular artist boxes, each showing the artist's initial
  and song count. Choosing an artist opens that artist's songs.
- **သီချင်းများ** opens 1:1 square song boxes. Each box shows the title,
  artist, key, BPM and time signature.
- A song box opens the song page. Its bottom bar is icon-only: play/stop,
  a status dot, volume, the Chords toggle and five instrument icons. The
  bar replaces the site footer on the song page: it is fixed to the bottom
  edge, spans the full page width and uses the footer height. The old
  footer is hidden while a song is open.
- The KEY box is a select and the BPM box is a number field, so both are
  editable on the song page. The separate Key/Original row was removed.
- Playback is a small Web Audio chord synth. Each line is one bar; its chord
  tokens share the bar equally. The active chord token turns solid accent,
  and the matching chord card is outlined while it sounds.
- The Chords rack draws the selected instrument: guitar and ukulele use known
  shapes with a generated fallback, bass uses the four-string neck, piano
  highlights the chord keys and violin shows the chord tones on its strings.
- Key change still transposes every chord and the chord rack. The Original
  button restores the song key.

Verification:

- `node --test Website/Web/test-chord-lyrics.test.mjs` — **8/8** pass,
  including `chordTones()` qualities and the bar-based `buildChordTimeline()`.
- `node Website/Web/test-chord-lyrics-browser.mjs` — Chromium pass: two hub
  boxes, three circular artists, one artist song, four 1:1 song boxes,
  guitar → piano → ukulele diagram changes, chord toggle, key change G → A,
  active chord highlight while playing, volume set to 35, and no page errors.
  Screenshot: `/tmp/chord-lyrics-page.png`.

Cache keys: `chord-lyrics.css?v=d81d48f8cb94`,
`chord-lyrics.js?v=5e0e72a96e53`,
`chord-lyrics-core.js?v=101ebe883f93`.

## 2026-12-06 — Drum Studio export quality and format

Drum Studio now lets the host choose the export format and quality before
recording. **Export Format** is `Auto · best available`, `MP4 · H.264` or
`WebM · VP9`; **Export Quality** is `Best · 1080p60 · 12 Mbps`,
`High · 1080p30 · 8 Mbps` or `Light · 1080p30 · 4 Mbps`.

The encoder keeps WebM VP9 first for `Auto`, so the Plan's V1 path is
unchanged. Choosing MP4 tries H.264 (`video/mp4;codecs=avc1`) and falls back
to WebM when the browser cannot record it. The export progress bar fills
while the canvas is recorded, the status line reports format, quality and
file size, and the download name uses `.mp4` or `.webm` from the recorded
MIME type.

Measured on `drum-44-30.musicxml` in headless Chromium: 62-second 1920×1080
VP9 WebM with Opus audio, 20,893,663 bytes, `1080p60`, progress 100%, and a
separate MP4 smoke export at `video/mp4;codecs=avc1` with audio.
Cache keys: `video-encoder.js?v=2e9248399a25` (re-derived after this record),
`drum-studio.js` hash in `create-video.html`, `styles.css?v=2026-12-06a`.

## 2026-12-06 — Page notation matches Horizontal size

Drum Studio's Notation View now uses one scale for both choices. Horizontal
and Page render on a 160-unit page with `staffHeight: 5`; Page uses at most two
systems per page and trims the page to its content. `video-composition.js`
takes `notationFit: "width"` for Page, so the page fills the notation band's
width and crops around the cursor's system when it is taller than the band.
Horizontal keeps the original fit-both-dimensions path.

Measured in `test-create-video-browser.mjs`: staff-line spacing is 14 px in
Horizontal and 15 px in Page at 1920×1080, within the test's 2 px tolerance.
Cache keys: `drum-studio.js?v=6033f0ef037d`,
`notation-preview.js?v=7a314fd99a48`,
`video-composition.js?v=c63286063b98`,
`video-session.js?v=784163d49c41`.

## 2026-12-06 — Export Format and Export Quality controls removed

Those two selects were not requested. Drum Studio no longer shows them and
always records with `mp4` MIME preference and the `best` preset in the
background. The encoder still accepts a format or quality when a caller asks
for one; only the visible controls are gone. Cache key:
`drum-studio.js?v=c14315c3fdcb`.

## 2026-12-06 — MP4 export and R2 highlight check

Drum Studio asks for `video/mp4;codecs=avc1`, so the download is
`msharing-drum-16x9.mp4` instead of a WebM. The browser test measures
`video/mp4;codecs=avc1`, 12,102,488 bytes, 69 s, and decodes 68.92 s of audio.

The three highlight photos under `drums/msdrums/ms1/16x9/` load at 1920×1080
and draw for MIDI 35, 36 and 44. An active hit changes 18,017, 18,017 and
2,813 pixels respectively. The R2 manifest is still 404, so the checked-in
catalog supplies the list while the photos themselves come from R2.
