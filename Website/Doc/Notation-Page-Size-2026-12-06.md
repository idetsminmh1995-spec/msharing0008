# Notation View — Page size matches Horizontal

## Problem

Drum Studio's **Notation View** offered `Horizontal` and `Page`, but the two
views did not use the same notation scale.

- `Horizontal` rendered on a 160-unit page with `staffHeight: 5`, trimmed to
  one system. The video band fitted that wide image to its width.
- `Page` rendered on the default 80-unit page with `staffHeight: 4` and kept
  the whole A4 page height. The band fitted the whole page, so the staff was
  roughly 30% smaller than Horizontal.

The result was readable in Horizontal and visibly too small in Page.

## Change

- `notation-preview.js` now accepts `maxSystemsPerPage` and `systemGap` for
  page mode, and trims a page to its content when the host asks for
  `trimPage: true`. A page no longer keeps unused A4 space below its systems.
- Drum Studio renders **both** views on the same 160-unit page with
  `staffHeight: 5`. Page mode uses at most two systems per page and a 2-unit
  system gap.
- `video-composition.js` accepts `notationFit: "width"`. Page mode fits the
  page image to the band's width, exactly like Horizontal, and crops the
  source vertically around the cursor's system. Horizontal keeps the original
  fit-both-dimensions behaviour.
- `video-session.js` carries `notationFit` through the export snapshot, so
  Preview and exported video use the same placement.
- The Page image is still a page (two systems), but it is now drawn at the
  same staff size as Horizontal. A page taller than the band is cropped around
  the active system instead of being shrunk.

## Measured

`test-create-video-browser.mjs` renders `drum-44-30.musicxml` at 1920×1080,
switches from Horizontal to Page, and measures the distance between staff
lines in the preview canvas.

| View | Staff-line spacing | Pages |
| --- | --- | --- |
| Horizontal | 14 px | 4 |
| Page | 15 px | 2 |

The difference is one antialiased pixel; the assertion allows 2 px. The Page
view now shows two large systems instead of a small full page. The same run
still exports a 62-second VP9/Opus WebM at 1080p60 (21.1 MB) and the MP4
fallback smoke test passes.

## Files

- `Website/Web/Web/notation-preview.js`
- `Website/Web/Web/drum-studio.js`
- `Website/Web/Web/video-composition.js`
- `Website/Web/Web/video-session.js`
- `Website/Video/Video Engine/Video Engine/video-composition.js`
- `Website/Video/Video Engine/Video Engine/video-session.js`
- `Website/Web/test-create-video-browser.mjs`
- `Website/Video/Video Engine/Video Engine/test/video-session.test.mjs`

## Tests

- `node Website/Web/test-create-video-browser.mjs` — pass
- `npm test` in `Website/Video/Video Engine/Video Engine` — 32/32 pass
