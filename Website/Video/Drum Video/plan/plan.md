# M Sharing Drum Video — Plan

Status: draft. Owner decisions recorded 2026-12-09.

## 1. Purpose and output format

Drum Video turns a music-note file into a finished drum performance video. The
video is one composed frame, not a screen recording of the editor:

```text
┌──────────────────────────────────────────────────────────────┐
│ logo   Drum Performance / title        TIME   BPM   COUNT   │
├──────────────────────────────────────────────────────────────┤
│                                                              │
│        notation band (score follows the music timeline)      │
│                                                              │
│        drum body image + highlight photos                    │
│        human drummer / drumstick layer                       │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

- The title strip carries the logo, title, and the TIME / BPM / COUNT cards.
- The notation band shows the canonical score from Notation Engine.
- The drum kit is drawn from R2 photos: one `bg` body image plus highlight
  images named by MIDI number and hand.
- The human drummer and drumsticks animate from the same drum-hit timeline.
- Drum Animation shows exactly the highlight and hand decision that Human
  Drumstick calculated.
- The ending is a Thank You clip, not a frozen final frame.

## 2. Engine ownership

| Engine | Owns | Must not own |
| --- | --- | --- |
| Notation Engine | Reading every supported note file, the canonical `Score`, timing, layout, notation SVG, drum-note mapping | Video frames, UI, drum-kit artwork |
| Sound Engine | Turning the canonical score and timing into audio with one of the three approved sound models | A second note-file parser, notation layout |
| Video Engine | Frame composition, frame timing, transitions, recording, export quality, audio/video sync | A second MusicXML/MIDI parser, notation layout |
| Human Drumstick Engine | Drum-hit timing, lookahead/lookbehind, left/right hand assignment, stick pose and motion | Score reading, notation drawing, video encoding |
| Drum Animation Engine | Drum-kit body and highlight animation driven by the Human Drumstick result | Deciding left/right hand, score reading, video encoding |
| 3D Model (future) | 3D model asset and 3D scene surface | MVP frame composition until the 3D phase starts |

The MVP depends on **Notation, Sound, Video, Human Drumstick and Drum
Animation**. 3D Model is a later output path. When it starts, add only the
engine surface it needs; do not fork the five MVP engines.

## 3. Input contract

Drum Video must not ask the user to choose a music-file format first.

- A MusicXML file, a MIDI file, or another music-note file type is handed
  directly to Notation Engine.
- Notation Engine detects the file type, reads it, and returns a canonical
  `Score` plus diagnostics.
- Drum Video consumes only the canonical `Score` and its timing. It never
  parses the file a second time.
- A file that cannot be read returns a named diagnostic and a clear status
  message; it must not produce a silent or empty video.

This keeps the format surface in one place. Adding a new note-file type is a
Notation Engine change, not a Drum Video change.

## 4. Data flow

```text
music-note file
      │
      ▼
Notation Engine ── canonical Score + timing ──┬──► Video Preview
      │                                       │
      │                                       └──► Drum Video export
      │
      ├── drum hits ──► Human Drumstick Engine ──┐
      │        │                                  │
      │        └── hand + highlight timing ──► Drum Animation Engine
      │                                          │
      ├── score + timing ──► Sound Engine ───────┤
      │                                          ▼
      └── score timing ─────────────────────► Video Engine
                                               compose → record → WebM
```

The preview and the export use the same composition function at the export's
own canvas size. A smaller preview canvas is not a different picture.

## 5. Drum kit assets: R2 + Worker JSON

Drum-kit photos live in R2. The browser must not call R2 directly. A Worker
turns the R2 listing into a JSON manifest, and later reads use that JSON
manifest instead of re-listing R2.

### 5.1 R2 layout

```text
drums/{brand}/{model}/{ratio}/
  Drum Bg.webp (or .jpg, selected by size test)
  highlights.svg
```

Example:

```text
drums/msdrums/ms1/16x9/Drum Bg.webp
drums/msdrums/ms1/16x9/highlights.svg
```

- `msdrums` is the drum **brand**.
- `ms1` is the drum **model**.
- `16x9`, `1x1` and `9x16` are the video **ratios**.
- `Drum Bg` is the drum body image. `bg` is accepted as a shorter alias.
- `highlights.svg` is the planned single vector highlight asset for the ratio.
- Its `viewBox` equals the ratio canvas (`0 0 1920 1080` for 16:9).
- It has one hidden-by-default `<g id="hl-<key><L|R>">` per existing drum key
  and hand, uses no external href, DOCTYPE, metadata or Illustrator `st0`–`st6`
  classes, and reuses shared path data with `<use>`. Text is converted to paths.
- The PNG highlight path remains the documented fallback until SVG acceptance
  passes; this SVG work is **planned**, not implemented.
- Extensions may be `webp`, `jpg`/`jpeg`, `avif` or `svg`.
- Photos are used at their stored pixel dimensions. Drum Animation positions
  the body and highlight layers; it does not scale, crop or stretch them.

### 5.2 JSON manifest

The Worker returns one manifest per brand/model/ratio:

```json
{
  "version": 1,
  "brand": "msdrums",
  "model": "ms1",
  "ratio": "16x9",
  "body": {
    "name": "Drum Bg.png",
    "url": "/api/drums/msdrums/ms1/16x9/asset/Drum%20Bg.png"
  },
  "highlights": [
    {
      "midi": 36,
      "hand": null,
      "limb": "foot",
      "name": "36.png",
      "url": "/api/drums/msdrums/ms1/16x9/asset/36.png"
    },
    {
      "midi": 38,
      "hand": "L",
      "limb": "hand",
      "name": "38L.png",
      "url": "/api/drums/msdrums/ms1/16x9/asset/38L.png"
    },
    {
      "midi": 38,
      "hand": "R",
      "limb": "hand",
      "name": "38R.png",
      "url": "/api/drums/msdrums/ms1/16x9/asset/38R.png"
    }
  ]
}
```

The manifest is the only drum-kit contract the Web host and the animation
engines need. They do not guess filenames from a MIDI note at runtime.

For the planned SVG path, the manifest also carries:

```json
"highlightsSvg": {
  "name": "highlights.v3.svg",
  "url": "/api/drums/msdrums/ms1/16x9/asset/highlights.v3.svg",
  "ids": ["hl-35L", "hl-35R", "hl-36", "hl-38L", "hl-38R"]
}
```

The Worker remains the only route; the browser never calls R2 directly. It
serves the SVG as `image/svg+xml` with a versioned filename for long caching.
Drum Animation fetches the SVG text once from the owner's bucket, injects only
that owner-supplied asset, and toggles each group's `style.display` from the
Human Drumstick result. User-uploaded SVG is never injected.

#### Open questions for the owner

- Do keys 35, 37 and 38 mean GM MIDI keys or custom drum identifiers?
- Which hit layers intentionally share one colour?
- Do 1:1 and 9:16 require separate SVG geometry rather than a scaled 16:9 file?
- Is the source background photo resolution 822×548 in the PSD sufficient for
  video above 1080p?

#### Planned acceptance test

For two drums, render the planned SVG and compare it pixel-for-pixel with the
owner's PNG reference. Record the exact differing-pixel count without widening
the tolerance, plus file sizes and per-frame render time. Keep the PNG fallback
documented until this test passes.

### 5.3 Worker cache behaviour

The Worker lives in `Website/Worker/worker.js`.

- `GET /api/drums/{brand}/{model}/{ratio}` returns the JSON manifest.
- `GET /api/drums/{brand}/{model}/{ratio}/asset/{name}` streams one R2 photo
  through the Worker.
- First request: check the edge cache, then the R2 manifest, then list the
  `drums/{brand}/{model}/{ratio}/` prefix once, build the JSON, write it to R2
  as `manifest.json`, cache it, and return it.
- Later requests: return the cached JSON, or the stored `manifest.json`. They
  do not list the photo prefix again.
- `?refresh=1` rebuilds the manifest from R2 and replaces the stored JSON.
- Missing `Drum Bg`, missing R2 binding, an invalid brand/model/ratio or an unknown
  asset is a named JSON error, never an empty drum kit.

The Worker must be deployed with an R2 binding named `DRUM_BUCKET`.

## 6. Video timeline

The video has five parts, in this order:

1. **Lead-in — 3 seconds.** The opening frame, title strip and first notation
   view are visible.
2. **Count Voice — one bar.** After the 3-second lead-in, play the count for
   exactly one bar at the score's BPM and metre.
3. **Performance.** Notation, drum body/highlights, human drummer/drumsticks
   and drum-kit animation follow the score timeline. The video is as long as
   the music here.
4. **Tail — 1 second.** After the music ends, hold the final musical frame for
   one second before the ending.
5. **Thank You.** Play the Thank You clip after the 1-second tail.

Total duration:

```text
3 s + one bar at score BPM + score duration + 1 s + Thank You duration
```

A 4/4 bar at 120 BPM is 2 seconds. A 6/8 bar at 120 BPM (dotted-quarter beat)
is 3 seconds. The count-in length must come from the score's own metre and BPM,
not from a fixed 4/4 assumption.

### Count Voice source

- Count Voice comes from the R2 bucket, not from a synthesized click.
- Use one recording per beat number under the `Counts vocal/` prefix
  (`M1`…`M7` in the current bucket layout).
- `4/4` counts `1, 2, 3, 4`; `6/8` counts `1…6`. Meters above 7 remain open
  until matching recordings exist.
- If the preferred folder is unavailable, fall back to the other count folder
  rather than silencing the count.
- The count must follow the score BPM; each beat number starts on its beat.

## 7. Video Engine quality rules

- Preview and export share `composeVideoFrame()` and the same notation page
  geometry.
- Frame timing is driven by the canonical score timeline, not by wall-clock
  guesses.
- The transition from lead-in to count, count to performance, performance to
  tail, and tail to Thank You must be smooth: no black frame, no frozen frame,
  no audio/video drift.
- The notation must stay fully visible; a note must not be cut at a band edge.
- Export keeps the chosen ratio and resolution, and reports the codec and
  duration in the UI.
- If sound cannot be prepared, the export says so instead of recording a
  silently broken file.

### Notation view rules

Notation View has exactly two choices:

- **Horizontal** — one system per video page. The cursor must stay inside the
  video frame; the system advances before the cursor reaches the right edge.
  The video must not scroll sideways or push the cursor outside the frame.
- **Page** — one page per video page. The page fits the frame; the video must
  not scroll up or down.

Horizontal fits up to eight measures in the frame, like the reference video.
A sparse exercise (at most eight attacks in any measure) uses eight measures
and staff height 9; a denser measure uses four measures and staff height 5 so
the noteheads still have room. The result is one large staff across the width,
not several small systems stacked in the band.

The playhead is a red rounded rectangle around the active note column. It
spans the staff from 2.5 staff spaces above the top line to 1 staff space
below the bottom line, and its width is 3 staff spaces. It follows playback
time and moves with the notation page; it is never drawn outside the frame.

## 8. Human Drumstick Engine — MVP

Input: the canonical score's drum hits and the current video time.

Output: a deterministic frame state containing, for every hit near the current
time, the MIDI note, the limb (`hand` or `foot`), the hand (`L`, `R` or `null`),
the strike time, the strength, and the highlight photo the Drum Animation
Engine must draw.

The engine calculates:

- which notes are sounding now, and which notes are coming next (lookahead),
- which notes have just passed (lookbehind), so a stick is already moving
  before the hit and is not frozen after it,
- left/right hand assignment by drum role and by the surrounding note pattern,
  not by a single note in isolation,
- foot hits with no hand suffix,
- stick strike and rebound pose,
- the exact highlight start and end time for each photo.

Drum Animation does not decide any of this. It renders the Human Drumstick
result. The same result is the input for the later 3D Model phase.

The engine does not own a notation model, a score parser or video encoding.

## 9. Drum Animation Engine — MVP

Input: the Human Drumstick result and the drum-kit JSON manifest.

Output: the drum-kit state for the current frame.

MVP behaviour:

- draw the `bg` body image first,
- draw the highlight photo for the active MIDI note and hand above it,
- show the active pad or cymbal in the video,
- decay the highlight back to the body image,
- keep the drum kit and the human sticks on the same hit,
- be deterministic and frame-rate independent.

The engine does not choose left/right hand and does not read the score.

## 10. Sound Engine

Sound Engine plays the notation's sound from the canonical score and timing.
It is not a second note-file parser.

The Notation Editor offers exactly these three models:

1. `MuseScore_General.sf2`
2. `FluidR3_GM.sf2`
3. `MS Basic.sf3`

These three are the current and final set. Drum Video must not add a fourth
sound model. A final render uses one selected model; it does not mix models.

## 11. 3D Model — later phase

3D Model is not part of the first Drum Video release. It will be added when the
3D output path is approved. At that point:

- keep the canonical `Score` and the Human Drumstick result as the only
  inputs,
- add a 3D scene surface beside the current 2D composition,
- do not duplicate Notation Engine parsing or Video Engine timing,
- keep the existing 2D preview/export working.

## 12. Acceptance criteria

- Any supported note file can be selected without choosing a format first.
- An unsupported file produces a named error, not an empty video.
- The preview shows the same notation, drum body, highlights, drummer, drum
  kit and cards as the export.
- The R2 drum-kit listing is reached only through the Worker JSON manifest.
- A second load uses the JSON manifest and does not list the R2 photo prefix.
- Human Drumstick assigns hands with lookahead/lookbehind and supplies the
  highlight timing; Drum Animation follows it.
- The timeline is exactly: 3 s lead-in + one bar count + score + 1 s tail +
  Thank You.
- Count Voice is the R2 recording and follows the score BPM and metre.
- The Thank You clip starts one second after the music ends.
- Transitions are smooth and audio stays in sync.
- The Video Engine, Human Drumstick Engine and Drum Animation Engine have
  tests that read the same hit timeline.
- The Sound Engine uses one of the three approved models.

## 13. Open questions

- What exactly is shown during the 3-second lead-in: title only, first score
  page, or a short drummer intro?
- Which Thank You clip is selected for each ratio, instrument and colour?
- What count recording should be used for metres above 7?
- Which 3D model format and renderer will the 3D phase use?

**Single public notation boundary (2026-12-27):** The canonical Notation Engine is the single public Notation Engine; no legacy notation engine is a supported dependency.
