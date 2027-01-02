# M Sharing Web — Web-wide Plan

**Status:** Active working plan; updated incrementally with each approved web task  
**Scope date:** 2026-12-03  
**Product:** M Sharing Web  
**Primary web directory:** `Website/Web/Web/`  
**Plan owner:** M Sharing

---

## 0. Product architecture rule — Notation Engine is the source of truth

The **Notation Engine is always the central, downstream-consumed notation authority**. It owns reading MusicXML into the public score model, interpreting notation semantics and timing, and producing the notation/layout/rendering data that other products display or use. Other engines and Web workflows must call the Notation Engine public API instead of independently reimplementing MusicXML interpretation, notation semantics, or score timing.

The intended dependency direction is:

```text
MusicXML / score input
          │
          ▼
Notation Engine — semantic score, timing, layout, notation rendering
       ┌──────────────┬─────────────────┬─────────────────────┐
       ▼              ▼                 ▼                     ▼
Writer Engine     Sound Engine      Video Engine          Web host/UI
writing workflow  audio adapter     video composition      orchestration
       │              │                 │
       └──── calls documented Notation Engine APIs ──────────┘
```

### 0.1 Engine responsibilities

- **Notation Engine:** Read and understand MusicXML, own the canonical `ScoreDocument`, exact timing, pure score-edit operations, notation layout/rendering, export data services, and the public score/notation contracts. It is not a page editor, audio player UI, or video renderer.
- **Writer Engine:** Own the Notation Lab writing experience, editor workflow,
  note-entry UI, selection/cursor behavior, and authoring intent. It calls the
  Notation Engine public score/edit API for model creation, validation,
  transformation, and mutation; it does not replace the Engine model.
- **Sound Engine:** Stay behind Notation Engine as an audio consumer. It converts the Notation Engine score/timing or host-provided notation playback plan into backend audio events and SoundFont output. It does **not** need its own Play/Pause buttons or standalone playback UI; the Web/Writer/Video host owns user controls and calls the Sound Engine API when needed.
- **Video Engine / Create Video:** Own video composition, frame timing, export, and download. For Drum Video, the MusicXML file is read through Notation Engine; the resulting notation view is displayed inside the reserved Video Area, and audio is produced from the same Notation Engine notation/timing through Sound Engine. Video Engine must not implement a second MusicXML/notation interpreter.
- **Web:** Own routing, file open, local persistence handoff, Worker/R2 calls,
  forms, and host-level status/control wiring. Web is a thin host only; the
  authoring logic currently in `notation-editor.js` is planned to move to
  Writer Engine. Web must not own a parallel score model, command semantics,
  timing policy, or notation renderer.

### 0.2 Drum Video contract

```text
Drum Studio MusicXML file
          ▼
Notation Engine parses/normalizes score and produces notation + timing
       ┌──────────────┴──────────────┐
       ▼                             ▼
Video Area notation view        Sound Engine audio events
       ▼                             ▼
Video composition/export        Drum/SoundFont audio output
```

The Drum Video Preview must reserve a notation display area. The notation shown in the final video is a Notation Engine output, not a separately drawn Web approximation. The generated audio follows the same notation timing and event meaning. The current local MusicXML metadata preview and empty video scaffold are transitional Web behavior and must be migrated to this contract before the Create Video workflow is called complete.

### 0.3 Change-control rule

When an engine needs a new capability, first extend or consume the appropriate Notation Engine public contract. Do not add a parallel parser, score model, timing policy, notation renderer, or user-facing playback control to a downstream engine. Every integration must preserve the one-way dependency direction and keep Notation Engine independently testable.

## 1. Plan purpose

This is the single living plan for the M Sharing Web product. It will be expanded one approved feature at a time while implementation proceeds. Each completed change must be recorded in `Website/Web/Web Doc/DOC.md`, including the changed files, verification result, completed work, and remaining work.

The plan describes the Web host product and its user-facing boundaries. The
current repository still contains three score representations at the boundary:
canonical Engine `ScoreDocument`, the legacy Web Engine model, and the Writer
host document view. The migration target is one canonical Engine model; Web
must not add another representation or command implementation.

## 2. Current product boundary

The Web product is the user-facing entry point for M Sharing’s music tools. The initial information architecture includes:

- Courses
- Store
- Create Video
- Notation Lab
- Chord & Lyrics
- Music Lab

The Web shell also provides global actions for search, appearance, language, notifications, favorites, and account access.

The current repository contains a static Web placeholder. Authentication, persistence, real search, notifications, favorites, language switching, and tool workflows are not yet implemented unless a later phase explicitly adds them.

## 3. Phase 1 — Compact global Header Bar

### 3.1 Approved header inventory

The Header Bar must contain these groups, in this order on wide screens:

1. **Brand:** M Sharing logo and wordmark.
2. **Primary navigation:** Courses, Store, Create Video, Notation Lab, Chord & Lyrics, Music Lab.
3. **Global actions:** Search icon, Dark/Light mode icon, language-change icon, notification icon, favorite icon, and account icon.

On narrow screens, the same destinations and actions must remain reachable without causing the page to overflow horizontally. The exact mobile navigation pattern is still open and will be decided before mobile interaction work begins.

### 3.2 Compact visual requirements

- Reduce the current 72px header to a compact target of approximately 56px on desktop and 52px on small screens.
- Keep the header fixed at the top with a subtle border and shadow so content remains visually separated from the chrome.
- Use restrained spacing, small text, and icon buttons so the Header Bar feels lighter than the previous placeholder.
- Keep the logo visually prominent enough to identify the product while giving navigation and actions equal access priority.
- Use relative sizing and CSS variables so the compact height can be adjusted without rewriting layout rules.

### 3.3 Semantic and accessibility requirements

- Use a real `header` and `nav` landmark.
- Use links for destinations and buttons for actions.
- Every icon-only action must have an accessible name through `aria-label` and a visible focus state.
- Decorative SVG paths must be hidden from assistive technology.
- The document language must remain explicit on the root `html` element.
- The header must remain keyboard reachable and must not depend on hover alone.

### 3.4 Phase 1 implementation boundary

This first Header Bar slice includes the structure, labels, compact styling, responsive layout, and accessible controls. It does **not** yet include:

- Real route navigation or page content for each module.
- Search UI or search behavior.
- Dark/light theme state or persistence.
- Language selection and translation data.
- Notification data, favorite state, or account authentication.
- Mobile menu interaction.
- Backend, database, or cloud account integration.

### 3.5 Phase 1 acceptance criteria

- All approved header labels and six global action controls are present in the DOM.
- The Header Bar is visibly smaller than the previous 72px placeholder.
- Desktop and narrow viewport layouts do not require page-level horizontal overflow.
- Destination items are links; global actions are buttons with accessible names.
- Focus styles are visible for keyboard users.
- The implementation uses no external icon, font, backend, or account dependency.
- The completed work and open items are recorded in `Website/Web/Web Doc/DOC.md`.

## 4. Planned follow-up phases

The following phases are intentionally open and will be detailed only when approved and worked on:

- **Phase 2 — Header behavior:** real routes, active navigation state, mobile navigation, search interaction, and theme/language controls.
- **Phase 3 — Web shell pages:** landing/dashboard content and the first page for each primary navigation destination.
- **Phase 4 — Tool integrations:** connect Web to documented Notation, Sound, Video, Writer, and future Chord/Lyrics contracts.
- **Phase 5 — User state:** account, favorites, notifications, preferences, and persistence policy.
- **Phase 6 — Content and commerce:** Courses and Store information architecture, content model, and purchase boundaries.
- **Phase 7 — Quality and release:** responsive checks, accessibility checks, performance budget, error/empty states, security review, and deployment contract.

No later phase is considered approved merely because it appears in this list.

## 5. Working and change-control rules

1. Work one approved Web slice at a time.
2. Update this plan when scope or a decision changes.
3. Record actual implementation evidence in `Web Doc/DOC.md` after each slice.
4. Separate completed work from open work; do not mark a feature complete based on markup alone when its behavior is still absent.
5. Keep engine responsibilities in their own folders and use documented public boundaries for integrations.
6. Run the relevant static checks or browser-facing checks before committing.
7. Commit and push each approved completed slice to `main`, unless the user explicitly changes that instruction.

## 6. Current status

### Completed in this slice

- Created this Web-wide living plan.
- Defined the approved Header Bar inventory and compact-header direction.
- Added the first compact, semantic Header Bar implementation.
- Added accessible labels and keyboard focus treatment for global icon controls.
- Recorded implementation evidence in `Website/Web/Web Doc/DOC.md`.

### Still open

- Header actions are visual/semantic placeholders and have no product behavior yet.
- Destination routes and active states are not implemented.
- Mobile menu behavior is not decided.
- The page content below the header is not yet planned in detail.
- Dark/light mode, language switching, notifications, favorites, account, search, Courses, Store, and tool workflows need separate approved slices.


## 7. Phase 2A — Theme control and compact Bottom Bar

### Completed in this slice

- Dark/Light Mode is now functional through the Header Bar theme button.
- The selected theme is stored locally under `m-sharing-theme` and restored on the next visit.
- When no saved choice exists, the browser's `prefers-color-scheme` preference is used.
- The compact Bottom Bar has been added with app-download links on the left, centered copyright text, and payment marks on the right.
- The Bottom Bar follows the same light/dark color tokens and remains usable at narrow widths.

### Acceptance criteria

- Theme button changes the page between light and dark modes without a reload.
- Theme state is persisted with browser-local storage and does not require an account or backend.
- Theme state exposes `aria-pressed` and an action label that reflects the next available mode.
- Bottom Bar contains the three requested zones: downloads left, copyright center, payments right.
- Bottom Bar stays compact and does not create page-level horizontal overflow.
- Payment and download controls have accessible names and visible focus styles.

### Still open

- Theme choice is local to the browser; account-level cross-device preference is not implemented.
- App download destinations are placeholder links until official store URLs are approved.
- Payment marks are visual placeholders and do not start checkout.
- Footer legal links, regional copyright text, and the final payment-provider list remain open decisions.

## 8. Phase 2B — Compact Create Video menu

### Approved behavior

Selecting **Create Video** from the Header Bar opens a compact menu directly below the header. The menu contains small selectable boxes for the first video-making choices: Drum, Piano, Guitar, Bass, Violin, Cello, and Metronome.

The box size is intentionally constrained. Cards must be easy to scan and click, but they must not become large feature tiles or dominate the page. The first slice is a compact navigation surface; the actual instrument/video workflows remain separate work.

### Completed in this slice

- Create Video is now a button-like navigation control with `aria-expanded` state.
- Clicking Create Video opens and closes the compact choice menu.
- Clicking outside the menu or pressing Escape closes it.
- Added small cards for Drum, Piano, Guitar, Bass, Violin, Cello, and Metronome.
- Added responsive wrapping while preserving the small-card visual rule.

### Still open

- The instrument and Metronome cards do not yet open their real creation workflows.
- Active selection state and route destinations are not implemented.
- The menu's final icon artwork and detailed instrument taxonomy remain open.
- Mobile navigation and menu placement need a dedicated interaction pass.



## 9. Phase 2C — Direct Create Video page and brand color

### Revised decision

Create Video is a direct page destination, not a dropdown menu. Selecting Create Video from the Header Bar must navigate to `create-video.html`, and the Header Bar must not show an arrow beside the label.

The dedicated Create Video page contains compact boxes for Drum, Piano, Guitar, Bass, Violin, Cello, and Metronome. These are page-level starting choices, not oversized dashboard tiles. Their real workflows will be added in later slices.

### Brand color contract

The Web theme accent color is fixed as:

- HEX: `#FF0006`
- RGB: `255, 0, 6`

This color is used as the primary brand/accent token across light and dark theme surfaces. Any future color variation requires an explicit Plan update.

### Completed in this slice

- Removed the Create Video dropdown and arrow behavior.
- Added direct navigation from the Header Bar to the Create Video page.
- Added the dedicated Create Video page with seven compact choice boxes.
- Added an active navigation state for Create Video on its page.
- Applied the approved `#FF0006` / `rgb(255, 0, 6)` brand accent token.

### Still open

- Instrument and Metronome boxes still use placeholder destinations.
- Creation workflows, setup forms, and video rendering are not implemented.
- Final icon artwork and detailed instrument taxonomy remain open.


## 10. Phase 2D — Drum Studio workspace and Preview Video split

### Approved direction

Selecting the Drum choice at `create-video.html#drum` opens a Drum Studio workspace. The main content is split into two parts: Drum Studio on the left and Preview Video on the right. Changes made in Drum Studio are reflected immediately in the Preview Video surface.

The Drum Studio control inventory is: MusicXML file, Logo, Title 1, Title 2, Drum Brand, Drum Model, Count Voice, Sound Model, Count, Video Ratio, and Video Color. The workspace also includes Generate Video, Download video, and a small Cancel control.

Video Ratio must provide all three choices: `16:9` at `1920 × 1080`, `9:16` at `1080 × 1920`, and `1:1` at `1080 × 1080`.

### Completed in this slice

- Added `create-video.html#drum` route behavior.
- Added the two-part Drum Studio / Preview Video workspace.
- Added all requested Drum Studio controls and compact action buttons.
- Added live preview binding for text, count, model, ratio, and color fields.
- Added MusicXML filename feedback and logo image preview feedback.
- Added all three requested video ratio options and dimensions.

### Still open

- MusicXML parsing and score-driven drum rendering are not connected yet.
- Generate Video is currently a preparation/status placeholder; no renderer is connected.
- Download video is currently a status placeholder; no generated file exists yet.
- Sound Model, Count Voice, and drum-specific behavior need final product decisions.
- The detailed visual design and preview content will be refined after the user supplies the next specifications.

## 11. Phase 2E — Full Web View and compact action row

### Revised layout direction

The Drum route must use the available Web View as fully as practical. The extra `Create Video / Drum` eyebrow and `Drum Studio` page heading are removed from the top of the route. The two working areas remain identified by their panel headings, while unnecessary top whitespace is removed.

The action controls are one compact row at the bottom of the Drum Studio panel: Generate Video, Download video, and Cancel. Cancel is not a separate top-level action.

### Completed in this slice

- Removed the extra route-level `Create Video / Drum` and `Drum Studio` heading block.
- Added full-view route styling with reduced outer spacing.
- Kept the Drum Studio and Preview Video panels as the main split view.
- Moved Cancel into the same action row as Generate Video and Download video.

### Still open

- The user will provide the next detailed visual and behavior requirements.
- Video rendering, MusicXML interpretation, and download output remain unconnected.


## 12. Phase 2F — Simplified Drum Studio controls

### Revised control direction

MusicXML file, Logo, Title 1, Title 2, and similar control rows do not need individual card-like boxes. They should remain compact, readable form rows inside the Drum Studio panel without unnecessary nested boxes.

Drum Brand, Drum Model, and Count are selection controls, not free-text fields. They must be presented as selectable options so the user chooses a supported value instead of typing arbitrary text.

### Completed in this slice

- Removed individual boxed-card treatment from Drum Studio control rows.
- Converted Drum Brand, Drum Model, and Count to select controls.
- Added initial option sets for supported brands, models, and count patterns.
- Kept MusicXML, Logo, titles, Count Voice, Sound Model, Video Ratio, and Video Color compact and readable.

### Still open

- Final brand/model/count option lists need product confirmation.
- MusicXML validation and supported asset rules remain open.

## 13. Phase 2G — Drum Studio media row and title styling

### Revised requirements

MusicXML file and Logo controls share one row on the desktop Drum Studio form. Video Color is a two-option selection containing only Black and White. Video Ratio displays only `16:9`, `9:16`, and `1:1`, without resolution text in the control or preview label.

Title 1 and Title 2 remain editable text fields. Each title also needs an editable font size and font color so those settings update the Preview Video directly.

### Completed in this slice

- Placed MusicXML file and Logo in the same desktop form row.
- Replaced Video Color with Black/White selection and mapped it to the preview background.
- Simplified Video Ratio labels to the three requested ratio values.
- Added Title 1 and Title 2 font-size controls.
- Added Title 1 and Title 2 font-color controls.
- Added live preview updates for title text, size, color, ratio, and background color.

### Still open

- Final title typography limits and default values need product confirmation.
- MusicXML rendering and generated-video output remain open.

## 14. Phase 2H — Borderless main controls and compact title style boxes

### Revised control presentation

The main Drum Studio controls—MusicXML file, Logo, Title 1, Title 2, Drum Brand, Drum Model, Count Voice, Sound Model, Count, Video Ratio, and Video Color—remain borderless compact rows. Other supporting controls may use small boxes where that improves grouping.

Visible labels such as `Title 1 Font Color` and `Title 2 Font Color` are not required. For each title, font styling is grouped into one compact box containing a size slider, a numeric size input, and a color swatch on the same row.

### Completed in this slice

- Kept the requested main controls borderless.
- Removed visible Title Font Size and Title Font Color labels.
- Added one compact boxed typography row for each title.
- Put the size slider, numeric input, and color box on one row.
- Kept slider and numeric input synchronized with live Preview Video updates.

### Still open

- Final typography ranges and default values remain subject to product confirmation.
- MusicXML parsing and generated-video output remain open.

## 15. Phase 2I — Labels outside, controls inside boxes

### Corrected presentation rule

Every Drum Studio interactive control is enclosed by its own compact bordered box. The control title remains outside that box as the field label. This applies to MusicXML file, Logo, Title 1, Title 2, Drum Brand, Drum Model, Count Voice, Sound Model, Count, Video Ratio, Video Color, and the title styling controls.

Title styling keeps its compact single-row arrangement: the size slider, numeric size input, and color swatch remain together inside a small box, with the descriptive title treated as the external field heading rather than a visible Font Color label.

### Completed in this slice

- Wrapped all file, text, select, range, number, and color controls in bordered control boxes.
- Kept every field heading outside its corresponding box.
- Preserved compact two-column spacing and responsive one-column stacking.
- Preserved live title, ratio, background-color, and selection preview behavior.

### Still open

- Final visual polish and typography limits remain subject to product confirmation.
- MusicXML parsing and generated-video output remain open.

## 16. Phase 2J — Polished title control layout

### Visual refinement

Each title is presented as a compact vertical group: the small `Title 1` or `Title 2` heading sits above its text-entry box, and the font-size slider, numeric size field, and color swatch sit together in a compact row below the text box. The title group stays within the existing two-column form without excess whitespace.

MusicXML file, Logo, and the remaining controls use the same restrained visual hierarchy: a small label above a compact control box. Labels are intentionally small and do not dominate the form.

### Completed in this slice

- Combined each title's text and typography controls into one vertical group.
- Put the Title 1/Title 2 heading above the text box as requested.
- Put the size slider, number input, and color box directly below the title text box on one row.
- Reduced border radius, padding, label weight, and gaps for a cleaner compact appearance.
- Preserved the responsive two-column-to-one-column behavior.

### Still open

- Final visual polish remains subject to future product feedback.
- MusicXML parsing and generated-video output remain open.

## 17. Phase 2K — Borderless title typography tools

### Revised title-style presentation

The Font Size and Font Color tools do not need an outer box. Each title keeps a slim, long font-size bar, a compact number input, and a small color swatch on one row beneath its text-entry box.

The size bar and number input are bidirectionally synchronized: dragging the bar updates the number, and typing a valid number updates the bar. The color swatch remains directly available without a surrounding card.

### Completed in this slice

- Removed the outer box around title typography tools.
- Made the font-size slider slim and horizontally long.
- Kept the number input compact and borderless.
- Kept the color control as a small swatch without an outer box.
- Preserved bidirectional slider/number synchronization and live Preview Video updates.

### Still open

- Final slider ranges and typography defaults remain subject to product confirmation.
- MusicXML parsing and generated-video output remain open.

## 18. Phase 2L — Count Voice and Sound Model volume controls

### Revised audio controls

Count Voice now provides an On/Off selection. Its volume control appears beside that selection as a compact slider with a number input. Sound Model also receives a compact volume slider and number input below the Sound Model heading.

Both audio volume pairs are bidirectionally synchronized: dragging a bar updates its number, and entering a number updates the bar. The controls are ready for later connection to the actual audio renderer.

### Completed in this slice

- Added Count Voice On/Off options.
- Added Count Voice volume slider and number input.
- Added Sound Model volume slider and number input.
- Added bidirectional slider/number synchronization for both volume controls.
- Kept the audio controls compact within their existing control boxes.

### Still open

- Volume values are currently local UI state and are not connected to an audio engine.
- MusicXML parsing and generated-video output remain open.

## 19. Phase 2M — Title-like vertical audio control groups

### Revised audio layout

Count Voice and Sound Model follow the same vertical pattern as Title 1 and Title 2. The heading sits at the top, the selection control box sits directly below it, and the volume slider plus number input sit on the next row below the box. The selector and volume controls are no longer combined on one horizontal row.

### Completed in this slice

- Restructured Count Voice into heading, On/Off box, and volume row.
- Restructured Sound Model into heading, model-selection box, and volume row.
- Kept both volume rows compact and synchronized with their number inputs.
- Preserved the existing two-column form and responsive stacking behavior.

### Still open

- Volume controls remain local UI state until connected to the audio engine.
- MusicXML parsing and generated-video output remain open.

## 20. Phase 2N — Count Voice selection and draggable title size bars

### Revised behavior

Count Voice first offers the voice selection options `Count Voice 1`, `Count Voice 2`, and `None`. Its volume row then begins with the On/Off selector, followed by the volume bar and number input.

Title font-size bars are explicitly draggable controls. Dragging a title bar updates its number field and preview size; entering a number updates the bar and preview size.

### Completed in this slice

- Restored Count Voice selection options before its audio controls.
- Moved the On/Off selector to the start of the Count Voice volume row.
- Kept Count Voice preview text aware of the selected voice and enabled state.
- Added explicit draggable cursor and sizing behavior to both title font-size bars.
- Preserved bidirectional title slider/number synchronization.

### Still open

- Audio volume and voice selection are local UI state until connected to the audio engine.
- MusicXML parsing and generated-video output remain open.

## 21. Phase 2O — Count patterns and working title sliders

### Revised behavior

Count provides exactly three selectable patterns: `1 2 3 4`, `1& 2& 3& 4&`, and `1e&a 2e&a 3e&a 4e&a`.

Title Font Size bars must respond to dragging. The range inputs are excluded from the generic preview listener so their dedicated handlers can first copy the dragged value into the number input, then synchronize the preview. Entering a number continues to move the corresponding bar. No custom mouse-pointer style is added.

### Completed in this slice

- Replaced Count options with the three requested rhythm patterns.
- Fixed the event-order issue that prevented title sliders from keeping dragged values.
- Preserved bidirectional title slider/number synchronization.
- Removed the custom `ew-resize` cursor styling and restored the default pointer behavior.

### Still open

- Count patterns and title settings remain local UI state until connected to the renderer.
- MusicXML parsing and generated-video output remain open.

## 22. Phase 2P — Borderless full Preview Video controls

### Revised preview behavior

The Preview Video area should not look like a nested card or boxed video. The preview surface uses the available Preview panel area directly, with the preview stage expanded and the panel border/padding removed.

The preview now includes Play/Pause and Full screen controls. Play toggles the visible playing state of the local preview scaffold, while Full screen uses the browser Fullscreen API on the preview frame.

### Completed in this slice

- Removed the Preview panel's outer border and padding.
- Expanded the preview frame to use the available panel area.
- Added Play/Pause control with accessible labels.
- Added Full screen control using the browser Fullscreen API.
- Added a subtle visible playing-state animation for the current local preview scaffold.

### Still open

- The current preview is still a local visual scaffold; actual generated video playback will be connected when the renderer provides a media file or stream.
- MusicXML parsing and generated-video output remain open.

## 23. Phase 2Q — Preview panel box with borderless video stage

### Corrected visual rule

The Preview Video panel keeps the same compact outer box treatment as the Drum Studio panel. The video preview itself must not receive a second independent border or frame; it sits directly inside the Preview panel. Play/Pause and Full screen controls remain available within the preview stage.

### Completed in this slice

- Restored the Preview panel's compact outer border, radius, and padding.
- Kept the inner preview frame and video stage free of an additional border.
- Preserved the expanded stage sizing and preview controls.

### Still open

- Actual generated video playback remains pending a renderer-provided media source.

## 24. Phase 2R — Restore simple Preview Video view

### User-requested temporary state

The Preview Video has been returned to the earlier simple presentation so the user can capture a screenshot and provide the next visual specification. The preview is again only the panel heading and the live preview stage, without the recently added Play/Pause and Full screen controls or preview-frame wrapper.

### Completed in this slice

- Restored the prior simple Preview Video markup.
- Removed the temporary Play/Pause and Full screen controls.
- Restored the earlier preview-stage sizing and styling.
- Kept the existing live settings-to-preview bindings intact.

### Still open

- The next Preview Video design should follow the user's screenshot and explicit visual instructions.

## 25. Phase 2S — Screenshot-matched Preview Video area and controls

### Approved visual direction from screenshot

The Preview Video panel remains the outer box. The entire inner panel area beneath the heading is the video area; there is no separate smaller video-file frame inside it. The preview content sits in that full area, and the bottom edge contains the playback controls.

The control row includes Play/Pause, a horizontal video progress line, a small elapsed-time display, and Full screen. The progress line can be dragged and advances while the local preview is playing.

### Completed in this slice

- Expanded the preview stage to use the full inner Preview panel area.
- Removed the extra inner preview-frame concept.
- Added a bottom Play/Pause control row.
- Added a draggable progress line and elapsed-time display.
- Added Full screen behavior on the preview stage.
- Kept the Preview panel outer box and the live preview content bindings.

### Still open

- The controls currently operate on the local preview scaffold; an actual generated video source will replace this local playback state later.
- MusicXML parsing and generated-video output remain open.

## 26. Phase 2T — Edge-to-edge Preview stage inside outer panel

### Corrected spacing rule

The outer Preview panel remains boxed, but its inner video stage must extend to the panel's inner edges. The panel no longer adds content padding around the stage. The heading keeps only its own compact padding, and the heading-to-stage margin is removed so no gap remains between the requested outer target area and the video stage.

### Completed in this slice

- Removed Preview panel content padding around the video stage.
- Made the stage use the full panel width and height available below the heading.
- Removed the heading-to-stage gap.
- Preserved the outer Preview panel border and bottom playback controls.

### Still open

- The next screenshot review may refine exact control iconography and spacing.
- Actual generated video playback remains pending the renderer media source.

## 27. Phase 2U — Restore Preview to the earlier simple version

### User-requested rollback

The Preview Video has been returned to the earlier simple state for now: the Preview Video heading and the live preview stage remain, while the screenshot-specific edge-to-edge layout, playback row, progress line, and Full screen controls are removed.

### Completed in this slice

- Restored the simple Preview Video markup and styling.
- Removed the screenshot-specific playback controls and progress behavior.
- Removed the edge-to-edge stage adjustments.
- Kept all Drum Studio form controls and live preview bindings unchanged.

### Still open

- Preview design will be revisited only after the user provides the next explicit specification.

## 28. Phase 2V — Red-marked area as the full Video Area

### Confirmed visual model

The red-marked rectangle is the Video Area. It is the single preview stage inside the Preview Video panel. The blue-marked inner boundary remains only the preview content safe area; it is not a second video box.

The Video Area contains the live preview content and its bottom playback row: Play/Pause, a draggable progress line, elapsed time, and Full screen. No additional preview-frame wrapper is introduced.

### Completed in this slice

- Used the red-marked preview rectangle as the Video Area.
- Kept the blue-marked inner boundary as the content safe area.
- Added Play/Pause, progress, elapsed time, and Full screen inside the same Video Area.
- Preserved the existing Preview panel and live settings bindings.

### Still open

- Playback remains a local preview scaffold until an actual generated video source is connected.
- The exact control icons and final spacing can be refined from a later screenshot if requested.

## 29. Phase 2W — Red Area as the only Video Area

### Confirmed implementation rule

The red-marked Preview Area is the Video Area and is used as the full preview stage. No separate meaning, label, or area classification is assigned to the inner content wrapper. The preview content and playback controls remain inside the one Video Area.

### Completed in this slice

- Removed the inner content boundary styling so it no longer appears as another box.
- Kept the red-marked Preview Area as the only visible Video Area.
- Kept Play/Pause, progress, elapsed time, and Full screen inside that Video Area.
- Did not add any new semantic classification for the previously highlighted inner region.

### Still open

- Actual generated video playback remains pending the renderer media source.

## 30. Phase 2X — Clear the current Video Area contents

### Completed in this slice

- Removed the currently circled preview text, count display, logo preview, and playback controls from inside the Video Area.
- Left the Video Area itself present and empty for the user’s next placement instruction.
- Kept the Preview Video heading and ratio label outside the cleared area.

### Still open

- The user will specify the next content placement inside the empty Video Area.

## 31. Phase 2Y — Fixed Video Area with controls below

### Completed in this slice

- Kept the Video Area at a fixed 16:9 display area so changing Video Ratio does not enlarge or shrink the surrounding area.
- Reserved the selected ratio for the future video content fitting inside that fixed area.
- Placed Play/Pause, timeline, elapsed time, and Full screen controls below the Video Area, outside it.

### Still open

- Connect the generated video source and fit each selected ratio inside the fixed Video Area without changing the surrounding layout.

## 32. Phase 3A — Notation Lab entry page

### Approved direction

Notation Lab is the first Web shell page for the notation workflow. Selecting it from the Header Bar opens a dedicated page with three compact Create Video-style choice boxes: **Open**, **Create**, and **Scan**.

The first slice is a visual entry surface only. It must not imply that file parsing, score editing, camera scanning, OCR, or persistence already exists.

### Completed in this slice

- Added `notation-lab.html` with active Header Bar navigation.
- Added compact responsive Open, Create, and Scan choice boxes with original inline icons, short descriptions, hover treatment, and keyboard focus treatment.
- Wired the Home and Create Video Header Bar Notation Lab links to the new page.
- Reused the shared M Sharing accent, theme behavior, Header Bar, and Bottom Bar.

### Acceptance criteria

- The Notation Lab page is reachable from the existing Header Bar.
- Exactly three first-step choices are visible: Open, Create, and Scan.
- The choices follow the compact visual language of the Create Video boxes rather than becoming oversized dashboard tiles.
- The page remains responsive, keyboard reachable, and visually compatible with light and dark themes.
- The implementation does not add backend, account, camera, OCR, or score-editor behavior before those workflows are separately approved.
- Actual files, checks, open work, and limitations are recorded in `Website/Web/Web Doc/DOC.md`.

### Still open

Open must later receive a score-file selection and Notation Engine import path. Create must later receive a score creation flow and editor entry. Scan must later receive an image/camera input and notation-recognition decision. The card destinations are placeholders until those workflows are approved.

## 33. Phase 3B — Notation Lab Open score-file entry

### Approved direction

Selecting **Open** from Notation Lab must open the user's local file picker. The first supported file set is MusicXML (`.musicxml`, `.xml`, `.mxl`) and MIDI (`.mid`, `.midi`). The browser keeps the selected `File` in the local page state; no upload or backend storage is introduced in this slice.

### Completed in this slice

- Replaced the Open placeholder anchor with an accessible button that launches a hidden file input.
- Added the supported MusicXML and MIDI extensions and MIME hints to the file input.
- Added client-side extension validation while keeping the selected `File` local in the hidden file input.
- The selected-score status panel is not part of the current Open flow.

### Acceptance criteria

- Clicking Open invokes the device file picker.
- The picker accepts MusicXML and MIDI file types while rejecting unsupported extensions in the page state.
- The selected file remains in local page state without a selected-score status panel.
- No file is uploaded or persisted by this static Web slice.
- The implementation remains keyboard accessible and does not break the existing three-choice layout.

### Still open

The selected `File` is not yet passed to the Notation Engine parser or rendered in an editor. Import validation, score normalization, MIDI interpretation, editor routing, and persistence remain follow-up work.

## 34. Phase 3C — Notation Lab Create score setup

### Approved direction

Selecting **Create** inside the Create-triggered Writer Engine chooser changes the contents of that same modal into the score setup flow; it must not open a separate page-level panel. Step 1 requires an instrument and sheet selection before **Next** works. Step 2 requires Title, Composer, and BPM, and lets the user choose a Time signature, with `4/4` selected by default. Do not add an unrequested Key field.

Selecting **Done** closes the setup box and opens the Notation Lab **Note Editor** entry state. This Web slice is the Writer-style host workflow; it does not move Writer Engine UI responsibilities into the independent Notation Engine package.

### Completed in this slice

- Replaced the Create placeholder anchor with an accessible button and compact setup panel.
- Added required instrument choices for piano, guitar, bass, drums, violin, viola, cello, flute, and clarinet.
- Added sheet choices for single staff, grand staff, tablature, and drum staff.
- Added Next/Back step navigation with required-field validation.
- Added required Title, Composer, and BPM fields plus selectable Time signature with `4/4` as the default meter.
- Added Done behavior that produces a Note Editor entry state with a readable score summary.
- Added a Setup action to return from the editor entry state to the creation form.

### Boundary and acceptance criteria

The workflow must remain a Web/Writer host concern and must not add browser DOM or editor UI code to Notation Engine. The current Note Editor surface is an entry scaffold: it confirms the selected setup and reserves the editor canvas boundary. The actual Writer Engine note-entry tools and the Notation Engine document creation/API adapter remain separate follow-up work.

### Still open

The form does not yet construct a Notation Engine score document, persist the score, or render editable notation. Instrument-specific Writer panels, note input, selection/cursor behavior, undo/redo integration, and save/export remain open.

## 35. Phase 3D — Remove unnecessary Preview panel tail space

### Approved visual correction

The Drum Studio Preview Video panel must end after the fixed Video Area and its playback controls. The unused blank tail below the controls, shown in the user's red-marked screenshot area, is not part of the Preview Box and must not be retained.

### Completed in this slice

- Removed the route-level full-height stretch from the Preview Video panel.
- Kept the Drum Studio panel full-height for the existing workspace alignment.
- Kept the Preview Video heading, fixed Video Area, playback controls, and Full screen control unchanged.
- Made the Preview panel size itself to its content and align to the top of the split layout.

### Acceptance criteria

- The Preview Video panel ends immediately after the playback-control row.
- No extra blank panel area appears below the controls on the Drum route.
- The Preview Video content and controls remain available.
- The Drum Studio controls and responsive stacked layout remain unchanged.


## 36. Drum Studio — Notation View and output controls layout

### Approved UI change

At the former Video Ratio position, Drum Studio now presents **Notation View** with exactly two choices: **Horizontal** and **Page**. **Video Ratio** remains a selectable field and sits on the same row as **Video Color**.

### Scope boundary

This is a control-layout change only. No notation reflow, page rendering, or other view behavior is added here.


## 37. Drum Studio — Preview actions and content-fit panel

### Approved layout change

Move **Generate Video**, **Download video**, and **Cancel** into the Preview Video panel, directly below its Play/timeline/time/Full screen controls. Remove forced split-panel minimum height and Drum Studio full-height styling so the Drum Studio panel ends with its content.

### Scope boundary

Keep the existing button handlers and preview behavior unchanged; this change only moves the controls and removes unused panel height.


## 38. Drum preview — Frameless upper title strip

### Visual correction

The upper title/logo/metadata strip must not have an enclosing border, card background, shadow, or rounded frame. The individual Time, BPM, and Counts boxes remain separate visible boxes.


## 39. Drum Studio — Live Logo propagation

### Approved behavior

- Selecting a logo image immediately replaces the drum-mark placeholder in the Video Preview.
- Preserve the uploaded image's aspect ratio; use the Studio upload control's filename as its visible label.
- Studio settings are intended to flow to both the Video Preview and final render as those settings are implemented.

### Current implementation boundary

This repository does not yet contain a video renderer or export path. The logo is now reflected in Preview, but final video output cannot consume it until that renderer exists. Do not enable or present a fake downloadable video in the meantime.


## 40. Drum Preview — Remove duplicate mark and sync titles

- Remove the built-in drum SVG after a valid user logo loads, so the preview shows only the uploaded logo.
- Make Title 1/Title 2 text, size, and color controls update the preview immediately; preserve foreground contrast for the selected Video Color.
- Keep Time/BPM/Counts values as placeholders until MusicXML metadata processing is explicitly implemented. The reference currently also shows placeholder dashes.


## 41. Drum Preview — Larger logo, outline metadata, fixed positioning

- Increase the logo display slot to 52 × 52 px so uploaded logo artwork is more visible.
- Render Time, BPM, and Counts with a red outline and transparent fill.
- Keep the strip height and the logo/metadata anchors fixed; title resizing stays within its reserved area and must not move the other elements.


## 42. Drum Studio — MusicXML metadata and meter-aware Counts

### Temporary Preview metadata behavior

The current Drum Studio implementation is a limited Preview metadata bridge: it extracts Time/BPM metadata and derives the displayed Count text from the meter and Count selection. It is not the product’s complete MusicXML import or score-rendering pipeline. Treat this browser-side metadata extraction as temporary; the production engine integration supersedes it.

### Engine ownership

The **Notation Engine** owns loading and interpreting the MusicXML score and rendering its notation for display over the video. The **SoundEngine** produces the corresponding synchronized audio. The Web layer passes the selected score and relevant settings through their documented public contracts and presents the resulting preview; it must not reimplement full score interpretation, notation rendering, or audio generation.

### Current metadata-bridge acceptance

- For the temporary metadata preview only, support namespaced or unnamespaced `score-partwise` and `score-timewise` MusicXML, including additive meters and common/cut time symbols.
- For that preview, prefer the first `<sound tempo>` value and fall back to the first metronome `<per-minute>` value. Derive the number of beats from MusicXML and time the active Count pulse from that BPM.
- In the Preview Counts box, show only the active token, never the whole bar at once. Quarter mode shows one beat number (`1`, then `2`, and so on); replace it with the next number at the next beat. Eighth and sixteenth modes preserve subdivisions but show one token at a time (`1`, `&`, `2`; or `1`, `e`, `&`, `a`, `2`), not combined labels.
- Keep Count-choice options derived from the meter and selected subdivision. Playback updates the active token; pausing holds it, and scrubbing repositions it. If no positive MusicXML tempo is available, show `—` because the Preview cannot time the beat.
- Keep the current metadata preview local to the browser; do not upload or persist the score.
- This work updates Preview only. Final video rendering/export is not available until a renderer is implemented.


## 43. Drum Preview — Compact upper-strip spacing

### Approved visual correction

Reduce the excess unused space in the blue-marked upper strip by tightening its outer inset, padding, and gaps between the identity group and Time/BPM/Counts boxes. Keep the logo slot and uploaded logo display at their current 52 × 52 px size. Preserve responsive fit and keep title resizing from shifting the logo or metadata anchors.

## 44. Phase 3E — Notation Lab entry choices

### Approved direction

Keep the page-level **Open**, **Create**, and **Scan** cards visible as three compact responsive choices, without an enclosing chooser box. Selecting page-level **Create** opens the Writer Engine modal directly at Instrument and Sheet setup. Open and Scan remain their own page-level choices.

### Ownership and boundaries

The Web page retains the host workflows, while the Create setup modal is owned by Writer Engine as specified in Phase 3F. Browser DOM/editor UI remains outside Notation Engine.

### Acceptance criteria

- Exactly three entry choices—Open, Create, and Scan—remain visible as compact cards without an additional outer chooser box or heading.
- Open's supported-file selection and Scan-coming-soon behavior remain intact; Create starts the setup modal directly.
- Scan communicates that it is not yet available and does not imply camera/OCR support.
- The three choice cards remain keyboard accessible, responsive, and compatible with light/dark themes.
- Actual implementation and verification evidence are recorded in `Website/Web/Web Doc/DOC.md`.

## 45. Phase 3F — Create-triggered Writer Engine entry chooser

### Approved direction

Selecting the page-level **Create** choice opens the Writer Engine-owned dialog directly at the Web-hosted two-step score setup form. The dialog starts with Instrument and the instrument-dependent Sheet selector; it does not show Open/Create/Scan choices. The form requires Instrument, Sheet, BPM, and Time signature, with `4/4` as the default. Title and Composer are optional. For every pitched instrument, show a required Key selector alongside BPM and Time signature; hide and disable Key for Drum so the existing Drum details form remains unchanged. Close, Escape, and backdrop dismissal remain supported.

Open and Scan remain page-level choices outside the dialog. The dialog includes its close control and setup form.

### Ownership boundary

The user explicitly assigns the modal box to Writer Engine. `Website/Writer/Writer Engine/entry-chooser.js` owns the dialog DOM, compact styles, accessibility, and dismissal behavior. The Web page supplies the setup form, instrument-dependent Sheet options, field validation, and route transition. This is a narrowly scoped UI exception to the Writer Engine's prior DOM-free core; it does not move UI into Notation Engine or implement score editing in the chooser.

### Acceptance criteria

- Clicking the page-level Create choice opens the Writer Engine dialog.
- The dialog opens directly to Instrument/Sheet setup and contains no Open/Create/Scan choice box.
- The page-level Open and Scan cards retain their existing Web host behaviors.
- Close, Escape, backdrop click, keyboard focus, responsive layout, and light/dark styling work.
- The page-level Open and Scan controls remain separate from the modal; setup fields and validation run inside it.
- The chooser browser script is served from `Website/Web/Web/`, the configured Cloudflare Pages asset root; it must not depend on files outside that root.
- Sheet options depend on the chosen instrument; Next requires Instrument and Sheet.
- Key is shown and required for pitched instruments, with C major as the default; selecting Drum hides and disables Key.
- Title and Composer may be blank; BPM and Time signature are required, with `4/4` as the default.
- Done navigates to `notation-editor.html`, which contains only the shared Header Bar and theme behavior, with no footer or editor content.

## 46. Drum Preview — Right-aligned Time, BPM, and Counts boxes

### Approved visual correction

Place the Time, BPM, and Counts boxes as a compact group at the far right of the upper Preview strip, using the strip’s small right inset. Preserve the current compact strip spacing, keep the logo at 52 × 52 px, and keep metadata anchored when either title changes size. The right alignment must remain responsive.


## 47. Drum Preview — Show one active Counts pulse

### Approved behavior

The Preview Counts box shows only the beat or subdivision that is active at the current playback position. In quarter mode, beat 1 is the only count shown during beat 1; when playback reaches beat 2, replace it with `2` and hide `1`. The value follows the MusicXML-derived meter and BPM, holds when playback is paused, and updates when the Preview timeline is scrubbed. The selected eighth/sixteenth subdivision remains available, with one pulse token shown at a time. This remains a Preview-only bridge; final video export awaits a renderer.

## 48. Phase 4A — Drum Studio MusicXML notation in Preview

### Approved direction

Connect the Drum Studio MusicXML file to the independent Notation Engine so the score's notes render inside the existing Preview Video stage. The existing **Notation View** selector controls the rendered layout: **Horizontal** is a single wide, horizontally scrollable system; **Page** uses the Engine's page/system breaks and presents each page as a horizontally swipeable page. Page selection must affect the actual SVG geometry, not only the CSS label or viewport.

### Ownership boundary

The Notation Engine remains responsible for MusicXML parsing, engraving geometry, layout placements, SVG rendering, and stable diagnostics. The Web host owns the local file selection, the Notation View selector, and the preview overlay. A minimal Engine-owned layout-aware SVG composition API is allowed only to connect the already existing geometry/layout/renderer layers. Compiled ESM modules required by the browser must be served from `Website/Web/Web/`, the Cloudflare Pages asset root; they must be synchronized from the Engine build and checked for exact parity. Sound synchronization, final video encoding/export, uploads, and broader MusicXML support are not part of this slice.

### Acceptance criteria

- A valid supported `score-partwise` MusicXML file renders Engine-generated notation in the Preview stage.
- Switching **Horizontal** / **Page** rerenders the same score using the corresponding actual Engine layout; Horizontal remains one continuous wide system, and Page uses page-sized SVGs with layout-assigned measure placements.
- Time, BPM, and Counts metadata plus the one-active-beat/subdivision behavior remain unchanged.
- Parser, engraving, layout, and render diagnostics are visible to the user; an unsupported file reports the Engine's reason without losing metadata already readable by the existing Preview metadata bridge.
- The browser module import graph is available beneath `Website/Web/Web/` and parity with the compiled Engine ESM build is verified.
- Final video rendering and download remain unavailable until a video renderer is implemented.

### Known limits

The Engine currently accepts raw `score-partwise` XML only (not `score-timewise` or compressed `.mxl`) and renders its declared notation subset. Unsupported or partial constructs remain visible as Engine diagnostics. This Preview connection does not imply general MusicXML fidelity, audio playback, or final video export.

### Current status

**Implemented and verified on 2026-12-05** for the declared integration scope. Engine tests, browser runtime parity, and Chromium checks for Horizontal/Page rendering, metadata/Counts preservation, custom logo behavior, and unsupported-root diagnostics are recorded in `Website/Web/Web Doc/DOC.md`. Final video rendering/export remains open.

## 49. Phase 4B — Drum Video notation preview audio connection

### Approved direction

Start the Drum Video workflow with both visible notation and audible playback. The Web host passes the same Notation Engine-produced `ScoreDocument` to Sound Engine; it must not parse the MusicXML a second time or synthesize an unrelated preview sound. The existing Preview Video stage remains the host surface where the Notation Engine SVG is shown, while Sound Engine produces the corresponding SoundFont audio behind the host-owned Play/Pause/timeline controls.

### Ownership boundary

- **Notation Engine:** MusicXML parsing, semantic score, notation layout/rendering, and the score/timing source.
- **Sound Engine:** notation-derived playback event generation, percussion General MIDI key mapping, SoundFont loading, and AudioWorklet scheduling. It owns no user-facing buttons.
- **Web/Drum Studio:** local file selection, Preview Video stage, status/diagnostic presentation, and host invocation of Sound Engine lifecycle methods.
- **Video Engine:** final composition/encoding/export, which is not enabled by this preview slice.

### Completed in this slice

- Added deterministic Sound Engine mapping for supported Notation Engine unpitched drum events to General MIDI drum keys on channel 10.
- Bundled the tested Sound Engine browser entry under `Website/Web/Web/sound-engine.js` and served `spessasynth_processor.min.js` from the same static asset root.
- Connected Preview Play/Pause and timeline seek to lazy AudioContext/SoundFont loading and Sound Engine `play`, `pause`, `resume`, and `seek` calls.
- Preserved the existing Notation Engine SVG display and diagnostics in the Preview Video stage.

### Still open

- Final notation-plus-audio video encoding and Download video output.
- End-of-score stopping/status, browser/device audio latency measurements, and full percussion catalog coverage.
- `.mxl`/`score-timewise` support and broader unsupported MusicXML constructs.


## 50. Phase 3G — Notation Editor Writer workspace and Engine integration

### Approved direction

Continue `notation-editor.html` beneath the existing fixed Header Bar. The Header Bar itself is immutable for this slice: do not alter its markup, labels, order, spacing, colors, height, behavior, or shared CSS. The new route content is a MuseScore-workspace-inspired but M Sharing-branded writing surface, not a clone: compact score actions and entry controls around an Engine-rendered score stage, with a restrained inspector/transport area sized for the existing Web design system.

### Ownership and integration boundaries

- Writer Engine owns the workspace UI/component and its user interactions. The browser copy under the Web static root must match Writer Engine source exactly and have a focused parity test.
- The Web host owns route mounting, local file selection, score setup handoff, and a small adapter that calls only public engine entry points.
- Notation Engine owns score creation/import, semantics, pure commands/transactions,
  timing, engraving, Page/Horizontal layout, SVG rendering, export data
  services, and diagnostics. Writer owns authoring intent and WriterHistory;
  Web only hosts routing/persistence/runtime calls.
- Sound Engine owns the declared SoundFont model loader, playback event mapping, browser synthesizer backend, and playback diagnostics. The Web host initializes it only on an explicit user gesture and uses the existing public R2 URL/model registry; no credentials or SoundFont bytes are added to the repository.

### First-slice behavior

- Create a blank score from the existing Notation Lab setup, or open a local `.xml`, `.musicxml`, or `.mxl` MusicXML score through the standalone Notation Engine; no upload is introduced.
- Render supported `score-partwise` MusicXML through Notation Engine; MIDI (performance events), `score-timewise`, malformed, or unsupported content must be reported and never silently presented as rendered.
- Provide basic pitch/duration note and rest entry through Writer-owned authoring
  intent and the canonical Notation Engine public commands/transactions.
  Undo/Redo remains WriterHistory-owned.
- Provide Page and Horizontal/continuous view choices backed by actual Engine layout/render calls, not CSS-only switching.
- Provide Sound Model selection, explicit SoundFont load, Play, and Stop through Sound Engine; loading status, backend failure, and unsupported playback diagnostics remain visible. Do not download any SoundFont automatically; MuseScore General SF2 is over 215 MB.
- Preserve the Header Bar and omit a new Bottom Bar/footer on the focused Editor workspace.

### Acceptance criteria

- The current Header Bar DOM remains unchanged, and the new workspace begins immediately below it.
- Writer Engine supplies the responsive workspace UI; published browser assets are byte-identical to their Writer Engine source.
- A blank score is created using the Notation Engine public API from setup metadata; a supported raw MusicXML score can be opened locally and rendered through Engine output.
- Note/rest edits are planned to alter the canonical semantic document through
  Writer-owned intent and Notation Engine commands/transactions; WriterHistory
  restores the expected states for Undo/Redo.
- Page and Horizontal/continuous choices invoke the actual corresponding Engine layout/render behavior.
- Sound loading is user-initiated; sound playback calls Sound Engine and communicates asset/backend/unsupported-feature diagnostics without secrets or silent fallbacks.
- Existing Notation Lab, Drum Studio, and shared Header Bar behavior remain intact.
- Changed files, verified behavior, remaining limits, and the no-export/no-persistence boundary are recorded in Web Doc.

### Known limits

Only the Notation Engine's declared `score-partwise` MusicXML subset is available through `.xml`, `.musicxml`, and `.mxl`; MIDI notation import, scan/OCR, cloud saving, PDF/video output, advanced score editing, and synchronized playback cursor are out of scope. Final exported media is not implied by the editor's local playback controls.


### Phase 3G implementation status — 2026-12-06

**Implemented for the scoped first slice and verified.** Writer Engine provides the workspace controls and the Web route is a thin host adapter to the public Notation and Sound Engine browser APIs. Tests/builds and Chromium evidence are recorded in `Website/Web/Web Doc/DOC.md`. The fixed Header Bar is unchanged. The Sound Engine bundle/worklet are mirrored under the deployed Web asset root through `npm test` / `npm run web:sync`; Notation Engine JavaScript mirror parity is verified by its release suite.

Outstanding known boundaries: only the declared `score-partwise` MusicXML subset is imported; MIDI, timewise XML, scan/OCR, multi-staff templates for selected setup variants, cloud save/export, advanced editing, synced playback cursor, pause/seek, and actual public SoundFont network/decode/audio smoke tests are not implemented or claimed. SoundFont load remains an explicit user gesture and no sound model auto-downloads.

## 51. Phase 3G follow-up — visible Notation Editor score surface

### Completed in this bounded slice

- Connected the existing Editor host to the public Notation Engine `engraveScore` → `layoutScore` → `renderScoreLayoutSvg` pipeline.
- Added an Engine-rendered SVG score surface below the unchanged fixed Editor Header, including a title, render status, page containers, and an accessible empty state.
- Re-rendered the visible notation after setup creation, MusicXML import, and
  note/rest edits; WriterHistory undo/redo remains the host-owned history path
  pending canonical command consumer migration.
- Kept the Writer Engine workspace source and deployed Web mirror byte-identical.

### Still open

- Selection overlay, caret/cursor, and click-to-select behavior are not part of this subslice.
- This exact correction does not add a new Page/Horizontal selector; it uses the existing continuous Editor render path.
- No broader notation editing, export, persistence, or playback behavior was changed.

### Verification

- Writer workspace tests, JavaScript syntax checks, Engine SVG smoke test, parity check, and `git diff --check` passed before commit.


## 52. Phase 3G follow-up — standalone Engine Open flow to Editor Canvas (2026-12-07)

### Completed

- Preserved Notation Lab's local IndexedDB `pending-file` handoff and consumed/deleted that entry in the Editor; the file is never uploaded.
- Added a canonical standalone Engine browser bundle at `Website/Web/Web/notation-engine-public.js`, generated from the package browser build and copied by `npm run web:sync`. Engine tests enforce byte-for-byte parity with `dist/browser/notation-engine.js`.
- Switched the Open-file display path to `readMusicFile(Uint8Array, { filename })` → `validateScore` → `renderSvg`, and run `checkDisplaySoundConsistency` for diagnostics before passing the SVG to the Writer score canvas.
- Support MusicXML (`.xml`, `.musicxml`, `.mxl`), MuseScore (`.mscx`, `.mscz`), ABC (`.abc`), and MEI (`.mei`) within the standalone Engine's declared subsets. MIDI is explicitly identified as performance data and not treated as a notation score.

### Scope and remaining boundary

This completes only the requested Open/display connection. Imported files are display-only in this slice; blank-score creation and Writer edit/history commands still use the existing Web adapter. Consumer migration and full host-bundle retirement are not claimed. `score-timewise`, unsupported/malformed content, scan/OCR, cloud persistence, and export remain outside this integration.

### Verification and deployment boundary

Notation Engine `npm run verify` passed **105/105**; Writer Engine tests passed **10/10**. Local Chromium completed Open → IndexedDB → Editor Canvas with MusicXML, ABC, MEI, MuseScore `.mscx`, and archived `.mscz` fixtures; each rendered source-addressed notes with an accessible filename label, Engine API 1.0.0 loaded, the pending handoff was consumed, and no upload request, page exception, or non-favicon HTTP failure occurred. This local result does not assert deployment: the public workers.dev route has not been redeployed or verified by this code change.

## 53. Phase 3H — Chord & Lyrics library

### Approved direction

`Chord & Lyrics` is a Web route under `Website/Web/Web/chord-lyrics/`. It is a
song library, not a score editor. The first view has two compact boxes:
`အဆိုတော်` (singers) and `သီချင်းများ` (songs). A singer card filters the song
cards; a song card opens the chord sheet.

### Admin content model

An admin song has these required fields:

- song title
- singer
- composer (`တေးရေး`)
- key (`C`, `F#`, `Bb`, `Am`, `F#m`, ...)
- BPM (20–300)
- time signature (`4/4`, `3/4`, `6/8`, ...)
- chord and lyric text

Chords are written inline before the lyric they belong to, for example
`[C]စာသား [G]စာသား`. Slash chords such as `[C/E]` are supported. The admin
form saves to `localStorage` because the static site has no account or
database service yet. JSON import/export lets an admin move the library
between browsers.

### User controls

- **Key Change** transposes every chord and the displayed key together. The
  original key is one click away.
- **Play** starts a metronome at the song's BPM and time signature. The first
  bar is a count-in; after that the metronome keeps the beat until Stop. The
  count-in and the current beat are visible next to the button.

### Scope boundary

This slice does not add server authentication, a shared database, recorded
audio, lyric synchronization, or a chord-diagram editor. The admin page is a
local authoring surface until a backend is approved.

### Implementation status — 2026-12-09

Implemented and verified in the Web static root. Unit tests cover chord
transposition, key spelling, inline chord parsing, validation, storage and the
one-bar metronome plan. A Chromium test covers singer filtering, song
selection, key change, count-in → playing → stop, and admin save persistence.
The record is in `Website/Web/Web Doc/DOC.md`.

## 54. Phase 3I — Music Lab instruments

### Approved direction

`Music Lab` is a Web route under `Website/Web/Web/music-lab/`. It presents four
compact choices: Guitar, Piano, Violin and Metronome. Each choice opens its own
instrument panel; the landing view remains a chooser, not a long page.

### Guitar panel

The Guitar panel has two boxes:

- **Tune** — standard tuning `E2 A2 D3 G3 B3 E4`. Each string card plays a
  reference tone. `Start microphone` opens the microphone, detects the played
  pitch with autocorrelation, shows the nearest note and cents, and tells the
  player to tune up or down toward the selected string.
- **Chord** — ten common open/barre chords with a fretboard diagram, note list
  and `Play chord` strum. Chords: `C G D A E Am Em Dm F Bm`.

### Piano and Violin panels

- Piano has the same chord set, a C4–C6 keyboard, highlighted chord notes and
  individual key playback.
- Violin has the same chord set, `G3 D4 A4 E5` string reference tones and chord
  playback.

### Metronome

BPM (20–300), time signature (`4/4`, `3/4`, `6/8`, `2/4`, `5/4`, `7/8`),
Play/Stop and a visible beat counter. The click is generated with Web Audio; the
accented first beat of each bar uses a higher pitch.

### Scope boundary

No audio recording, microphone recording, score import, song persistence or
account storage is added. The tuner needs microphone permission and is a
reference/pitch aid, not a calibrated strobe tuner. The chord tables are a
curated practice set, not a complete chord dictionary.

### Implementation status — 2026-12-09

Implemented and verified. Unit tests cover note frequency, nearest note and
cents, guitar string matching, chord tables, metronome planning and synthetic
pitch detection. A Chromium test covers the four choices, Guitar Tune/Chord,
Piano keyboard, Violin strings and Metronome start/stop. The work record is in
`Website/Web/Web Doc/DOC.md`.

## 55. Video notation must use the Editor's notation layout

The Video notation band and the Notation Editor must draw the same score the
same way. The band is allowed to package one system per video page, but it must
not invent a different staff size, measure count, page width or header policy.

The shared values are the Editor's: `pageWidth: 80`, `staffHeight: 4`,
`maxMeasuresPerSystem: 8`, `systemGap: 6`, A4 page height for Page view, and
`includeHeader` on. `notation-preview.js` now accepts these as options and
defaults to them. Drum Studio passes the same options as the Editor and lets
`trimPage` reduce a horizontal page to its one system.

### Shared score model

The Video preview also fed the reader's raw `read.score` into layout, while the
Editor fed `toWriterDocument()` then `toCanonicalScore()`. That is the mapping
boundary: noteheads, stems, percussion routing and instrument identity are
decided there. `notation-preview.js` now performs the same two conversions
before `layoutScore`, so the Video and Editor engrave the same canonical score.

### Verification

`test-create-video-browser.mjs` now renders the same fixture through the Video
preview and through the Editor's canonical `renderScore` path, then compares the
first system's measure count, width, y and staff height, requires the initial
tempo text (`= 30`) in the Video SVG, and compares every event group's SVG
`outerHTML`. Chromium passes with `measures: 4`, `width: 72`, `y: 16`,
`staffHeight: 4` and identical note-shape groups on both sides.

### Canonical conversion must not create a false overflow

`MEASURE_OVERFLOW` is a validation error, so the Video and Editor must not
report one for a measure the source file actually fits. The canonical adapter
was rebuilding every measure with the current meter's length and only the
opening measure's time/clef/key. That loses a pickup or extended final bar and
loses inherited attributes, which can make a valid last measure look overfull.

`toCanonicalScore()` now preserves a stated `measure.length`. `toWriterDocument()`
carries time, clef and key forward across measures that do not restate them.
`toWriterDocument()` also carries `writtenDuration` and the tuplet ratio, so a
tuplet is not rounded to a quarter and pushed past the bar.

Regression coverage in `test-create-video-browser.mjs`: a final measure with
`5/4` length keeps `5/4` and reports no `MEASURE_OVERFLOW`; an eighth-note
triplet keeps `{ base: 8, tuplet: { actual: 3, normal: 2 } }`.

## 56. One score-file reader for every supported notation format

Notation Lab, the Notation Editor and Drum Studio must not each decide which
files the Notation Engine can read. `Website/Web/Web/notation-file.js` is now
the single host reader:

- `readMusicFile()` identifies MusicXML, MXL, MuseScore, ABC, MEI and MIDI.
- MIDI is converted with `midiToScore()`, then the result takes the same
  `toWriterDocument()` → `toCanonicalScore()` path as every other format.
- The returned `score` is the canonical score used for engraving; `sourceScore`
  is kept for playback because MIDI carries performance events that the Writer
  document does not.
- Diagnostics from the reader, MIDI conversion and canonical conversion are
  returned together.

The Editor opens a score whenever the reader produced one; reader errors are
shown in the diagnostics panel instead of blanking the score surface. Drum
Studio now accepts every format in that list, reads bytes rather than text, and
passes the filename so `.mid` and `.mxl` are identified correctly.

### Verification

`test-notation-open-browser.mjs` opens `drum-44-30.musicxml` and `simple.mid`
through Notation Lab's IndexedDB handoff and asserts that the Editor renders
156 and 3 note groups respectively. `test-create-video-browser.mjs` loads both
files into Drum Studio and asserts that each reaches `Notation preview
rendered`.


## Single Engine host boundary — planned migration (2026-12-27)

The Web layer is a thin host: routing, file open, local persistence, and
Worker/R2 calls only. Writer Engine owns the authoring logic currently in
`Website/Web/Web/notation-editor.js`, including selection and command intent.
The canonical Notation Engine owns the `ScoreDocument` model and pure
`applyCommand`/`applyTransaction` semantics. The legacy model and Writer document
view are temporary boundary representations to be reduced during migration; no
new parallel score model may be added.

## Metronome Video design-plan reference

| Feature | Design assets | Plan |
| --- | --- | --- |
| Metronome Video | [`Website/Video/Metronome Video/design/`](../../Video/Metronome%20Video/design/) | [`Website/Video/Metronome Video/plan/plan.md`](../../Video/Metronome%20Video/plan/plan.md) |
