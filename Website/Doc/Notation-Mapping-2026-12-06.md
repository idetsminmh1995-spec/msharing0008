# Notation percussion mapping — 2026-12-06

## Scope

Make the percussion mapping one precise, immutable row per instrument. Each row
must state the GM key, instrument name, staff position, notehead and stem, and
no caller may change one field on its own.

## What changed

- `src/mapping/drums.ts` now owns `DRUM_INSTRUMENTS`, a canonical table for GM
  keys 27-34, 35-81 and 82-87. Every row has all five fields, including a
  required notehead (`normal`, `x` or `x-open`) and stem.
- The table and every row are frozen. `DRUM_DISPLAY` is derived from the rows
  and is frozen too, so the old second table can no longer drift.
- `drumInstrumentFor(key)` returns the frozen instrument row.
- `test/mapping-audit.test.mjs` checks the 61 keys, unique names, valid
  positions/noteheads/stems, immutability, the derived display, position
  round-tripping and the document.
- `Notation Doc/MAPPING.md` lists the full table; `npm run mapping:update`
  regenerates it from the built engine.

## Verification

`npm run verify` passes **523/523** tests. Browser bundle hash is
`7a605fc8da2d`.

## Note

The canonical row is the mapping authority. MusicXML may still state an
explicit `<notehead>` or `<stem>` for a note, because that is source notation,
not a rewrite of the mapping table.
