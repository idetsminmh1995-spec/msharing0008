# Notation corpus semantics before hashes — 2026-12-14

The real-score corpus pinned counts and SVG/page hashes only. That made a
wrong clef, a tie away from its noteheads, or a mis-scaled Guitar Pro bend
look "expected" as soon as `npm run corpus:update` wrote the new hash.

## What is checked now

`Website/Notation/Notation Engine/test/corpus-semantics.test.mjs` checks the
musical facts, and `npm run corpus:update` runs that file before writing any
hash, so the updater cannot bless a wrong picture:

- **Clefs:** 1,560 clef symbols across the 26 files must match the staff's
  effective clef at that measure and sit on the declared staff line. Each
  system must draw its opening clef, and all 59 mid-measure changes must draw.
- **Ties:** 263 tie spans must join same-pitch noteheads, start and end on
  their edges when the segment is on their system, keep their heights, and
  use the stem-opposite side. Every non-TAB tie start must produce a span.
  TAB ties stay represented by the tied fret number.
- **Bends:** `guitarpro/bends.gp4` must read `[2, 2, 6]` semitones, and its
  three bend marks must carry those values, their source event IDs and a
  rising arrow. `MarkLayout.sourceId` was added so a bend mark can be traced
  to the event that owns it.

## Part-name clearance

The visual review found `Singstimme Voice` drawn through the opening clef.
The gutter used 0.62 staff spaces per character plus a 1.2-space gap; the
measured width of that name at the part-name font size is 13.55 spaces. The
estimate is now 0.8 per character plus a 2-space gap. The Beethoven, Beach and
Bantock pages were rendered and inspected before the corpus was regenerated.

## Result

- `npm run verify` passes **465/465** tests.
- 17 corpus entries changed. Some page counts grew because the part-name
  gutter is wider; the symbol and span counts changed only through the layout
  reflow.
- The hash regression test (`real-score-corpus.test.mjs`) still pins the
  deterministic output, but it is no longer the only evidence: the semantic
  gate runs first.
- Published browser bundle key is `notation-engine-public.js?v=0ce4001dd923`.
