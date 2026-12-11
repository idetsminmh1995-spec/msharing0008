# Drum Video work record

## 2026-12-09 — notation size, playhead cursor, and the real R2 layout

### Notation in the video

The reference video uses one large staff across the frame. The Horizontal
view now fits up to eight measures per system instead of four.

- A sparse score (at most eight attacks in any measure) uses eight measures
  and staff height 9.
- A denser score uses four measures and staff height 5 so noteheads keep
  their room.
- One system is shown per video page. Page view still renders a full page.

Measured in `test-create-video-browser.mjs` at 1920×1080:

- notation band ink: 23,442 pixels
- notation band height: 231 pixels
- page count in Horizontal: 4

### Playhead cursor

The cursor is a red rounded rectangle around the active note column. It is
built from `buildCursorEvents()` in `drum-studio.js`:

- playback `note-on` time -> layout event -> page and x position
- staff top and bottom come from the staves in that system
- the box starts 2.5 staff spaces above the top line, ends 1 staff space
  below the bottom line, and is 3 staff spaces wide

`video-composition.js` draws it after the notation image. The same code is
used by the live preview and the exported video, so the exported file has the
same cursor.

Measured at 1920×1080:

- cursor red pixels in the band: 836
- cursor size: 31 × 120 pixels
- first-note x: 9.908 page units
- 25% playback x: 113.377 page units

The browser test checks that the cursor is visible, is tall enough to frame
the staff, and moves when the preview time changes.

### R2 drum-kit layout

The public bucket stores the photos directly under the ratio folder, not
under a `photo/` folder:

```text
drums/msdrums/ms1/16x9/Drum Bg.png
drums/msdrums/ms1/16x9/35.png
drums/msdrums/ms1/16x9/36.png
drums/msdrums/ms1/16x9/44.png
```

`Drum Bg.png` and all three highlights are 1920×1080. A 16:9 frame draws them
at their stored size. The bucket currently has no 1:1 or 9:16 folder, so those
frames scale the 16:9 artwork down to fit and anchor it to the bottom; the
loader reports the fallback instead of inventing a per-ratio filename.

The Worker now:

- lists `drums/{brand}/{model}/{ratio}/` directly
- accepts `Drum Bg` as the body, with `bg` as an alias
- keeps the MIDI number and `L`/`R` suffix as the highlight key

The public `r2.dev` URL serves individual objects but does not list folders.
Common hand names (`38L`, `38R`, `42L`, `42R`) were not found in the current
bucket, so a complete inventory needs the R2 API or the full file list.

### Verification

- `npm run release:check` in the Notation Engine: pass
- `node Website/Web/test-create-video-browser.mjs`: pass
- Worker manifest read: reviewed against the bucket layout (no separate Worker test file in this tree)

### Files

- `Website/Web/Web/notation-preview.js`
- `Website/Web/Web/drum-studio.js`
- `Website/Web/Web/drum-kit.js`
- `Website/Web/Web/video-composition.js`
- `Website/Video/Video Engine/Video Engine/drum-kit.js`
- `Website/Video/Video Engine/Video Engine/video-composition.js`
- `Website/Web/test-create-video-browser.mjs`
- `Website/Worker/worker.js`
- `Website/Video/Drum Video/plan/plan.md`

## 2026-12-11 — R2 photos are now drawn by Drum Studio

The Web Drum Studio now loads the R2 kit and draws it in both the preview and
the export. The body is `drums/msdrums/ms1/16x9/Drum Bg.png`; the three
highlights the bucket currently serves are `35.png`, `36.png` and `44.png`.
The loader tries the Worker manifest first, then the R2 manifest, then the
checked-in catalog.

`video-composition.js` anchors the body to the bottom of the frame, keeps its
16:9 aspect in every export ratio, draws a highlight for a hit inside 0.28 s
and reserves the notation band above the body's first ink row. The export
snapshot carries the loaded kit and the hit list, so preview and recording use
the same photos. The Brand/Model selects now offer only the R2-backed
`msdrums` / `ms1` kit.

Measured on `drum-44-30.musicxml` at 1920×1080: bottom-frame ink **230,981**
pixels; export remains a 54-second VP9/Opus WebM. Video Engine **28/28**.
