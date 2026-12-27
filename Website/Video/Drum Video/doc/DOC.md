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

**Planned asset migration:** the current per-highlight PNG files remain the
fallback. The owner plans one `highlights.svg` per ratio with hidden named
`hl-<key><L|R>` groups, shared `<use>` path data, Worker-only delivery and a
versioned `image/svg+xml` manifest entry. This is planned, not done; acceptance
requires a two-drum pixel diff against the owner's PNG, exact file-size and
per-frame render-time measurements.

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

## 2026-12-11 — MIDI preview fills the band; no score title/composer in video

MIDI previews now render on a 160-unit Horizontal page, so the trimmed system
fills the video's notation band instead of sitting small in the middle. Drum
Studio passes `includeHeader: false` to the Notation Engine, which keeps the
generated score's title (for example `44 50.mid`) and composer out of the
notation image. The Title 1 / Title 2 controls remain the only video titles.

The `MIDI_NOTATION_PREVIEW` diagnostic is informational for this host and is
filtered from the diagnostics panel and status; parse errors and other
warnings still show. Verified with `simple.mid` at 1920×1080 (page `160 × 24`,
warning panel hidden) and the Create Video browser export. Cache key:
`drum-studio.js?v=d3252234fabd`.

## 2026-12-12 — Count Voice and larger notation

Drum Studio's Count Voice control is restored with voice selection, On/Off and
volume. The selected voice loads one R2 recording per beat (`M1.wav` … `M7.wav`,
with the older numeric names as fallback) from `Counts  vocal`, then
`Counts vocal`, then `Voices`. One bar of count plays before the MusicXML/MIDI
score starts, in both Preview and the exported video; a missing R2 file falls
back to a timed click and reports that in the export status.

Horizontal notation now uses `staffHeight: 5`, so the score is a little larger
inside the same band. Preview audio now preloads with the notation, resumes the
audio context on the Play click, and starts the count-in immediately while the
Sound Engine model finishes loading; the score is aligned to that count-in.
Measured Play feedback is 6 ms and the first count click reaches the output at
100 ms. File-supplied layout is ignored in the Studio so MusicXML and MIDI share
the same 1600 × 250 page shape and 5-unit staff. Cache keys:
`drum-studio.js?v=0f65160af75e`, `notation-preview.js?v=1ca132851a2d`,
`count-voice.js?v=f2053d724250`.

## 2026-12-06 — Page notation uses the Horizontal size

Page view no longer shrinks the score to fit a whole A4 page. Both views now
render on the same 160-unit page with `staffHeight: 5`; Page puts at most two
systems on a page, trims unused page height, and the video fits that image to
the band's width. When a page is taller than the band, the composition crops
vertically around the cursor's system instead of shrinking it.

Measured in `test-create-video-browser.mjs` at 1920×1080 on
`drum-44-30.musicxml`: Horizontal staff-line spacing **14 px**, Page **15 px**
(one antialiased pixel apart; the test allows 2 px). Horizontal has 4 pages,
Page has 2. The same run exports a 62-second VP9/Opus WebM at 1080p60.

This replaces the earlier note that Page view rendered a full page: it still
renders a page of two systems, but at the same readable size as Horizontal.

## 2026-12-06 — The final video ends on the R2 Thank You clip

Drum Studio now appends the R2 Thank You clip after the one-second music tail.
The clip is chosen by the frame's ratio and the Video Color control:

```text
thankvideo/drum/16x9/16x9 Black.mp4
thankvideo/drum/16x9/16x9 White.mp4
thankvideo/drum/1x1/1x1 Black.mp4
thankvideo/drum/9x16/9x16 Black.mp4
```

The Video Engine's `thank-you.js` builds the path, reads the clip duration,
draws its frames and routes its audio into the same export destination as the
Sound Engine. The exact colour is used first; the other colour is the fallback
so a missing upload costs the colour, not the ending. The export duration is
`count-in + score + 1 s tail + clip duration`.

Measured in `test-create-video-browser.mjs` on `drum-44-30.musicxml` at
1920×1080: `videoDuration = 69 s`, `thankYouDuration = 6 s`, the URL is
`thankvideo/drum/16x9/16x9 Black.mp4`, and the recorded file is still a
MP4 H.264. Cache keys: `thank-you.js?v=fbae8c8ce645`,
`video-session.js?v=d1812174b267`, `drum-studio.js?v=c14315c3fdcb`.

## 2026-12-06 — Generate, download, score audio and Thank You audio verified

The browser test now decodes the recorded file and clicks the real download
button, instead of only reading metadata.

- Decoded audio duration: **69.06 s**
- Score RMS (5–10 s): **0.0238**
- One-second tail RMS (62–62.5 s): **0.00026** — the planned hold, not a gap
- Thank You RMS (64–68 s): **0.0844**
- Final frame differs from the music-end frame by **135,052 pixels**
- Download click: `blob:` URL, name `msharing-drum-16x9.mp4`

So Generate Video produces a playable file, the Download button has a real
blob to save, the score is audible, and the R2 Thank You clip is both seen and
heard at the end.

## 2026-12-06 — MP4 output and all three R2 highlights verified

Drum Studio now requests `video/mp4;codecs=avc1` instead of auto-picking WebM.
The exported file is MP4 H.264 with AAC audio. A browser without MP4
MediaRecorder support gets a clear message and no WebM file.

The three R2 highlight photos in `drums/msdrums/ms1/16x9/` decode at
1920×1080 and are drawn from the catalog mapping:

| MIDI | File | Pixels changed by an active hit |
| --- | --- | --- |
| 35 | `35.png` | 18,017 |
| 36 | `36.png` | 18,017 |
| 44 | `44.png` | 2,813 |

The R2 and Worker manifests still answer 404, so `loadDrumKit()` falls back to
the checked-in catalog. The catalog points at the real R2 photos, and the
browser test proves each one loads and draws. Uploading a manifest later takes
priority without a code change.

MP4 export measured on `drum-44-30.musicxml` at 1920×1080:

- `video/mp4;codecs=avc1`, **12,102,488 bytes**, **69 s**
- decoded audio **68.92 s**
- score RMS **0.0236**, tail RMS **0.00023**, Thank You RMS **0.0838**
- final frame differs from the music-end frame by **135,416 pixels**
- download name `msharing-drum-16x9.mp4`
