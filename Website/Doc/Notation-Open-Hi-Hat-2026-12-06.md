# Notation open hi-hat — 2026-12-06

## Problem

`src/layout/pitch.ts` mapped the semantic notehead `x-open` to
`noteheadXHalf`, so an open hi-hat drew a half-note x under the real x head
and looked like a double x. `src/read/midi-to-score.ts` also rewrote
`x-open` to `x` when grouping drum voices, so open and closed hi-hat could
not stay separate.

## Fix

- `noteheadGlyphFor("x-open")` now returns the same x head as `x`:
  `noteheadXWhole`, `noteheadXHalf` or `noteheadXBlack` by duration.
- Layout adds an `open-hi-hat` articulation for an `x-open` note. It is
  mapped to `brassMuteOpen` and forced above the note, using the existing
  `ARTICULATION_GLYPHS` path.
- MIDI import keeps `x-open` in `percussionDisplayKey()`. Open and closed
  hi-hat on one onset are therefore separate events; the open one carries the
  o mark.
- `MAPPING.md` explains that `x-open` means the x head plus a small o.

## Tests

- `test/mapping.test.mjs`: key 46 draws one `noteheadXBlack`, exactly one
  `open-hi-hat` mark with `brassMuteOpen` above the head, and key 42 stays
  closed.
- `test/read-musicxml.test.mjs`: open hi-hat keeps the filled x head plus the
  o mark; open and closed hi-hat on one onset stay separate.
- `test/corpus/expected.json`: `guitarpro/percussion-all.gp5` gained one mark
  and a new SVG hash.

## Verification

- Before/after sample with notes 42, 46, 42, 46 was rendered and checked:
  before shows the double-x open head, after shows one x with a small o above.
- `npm run verify` passes **530/530** tests.
