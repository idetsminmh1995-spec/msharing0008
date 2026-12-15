# Notation source-vs-model oracle

**Date:** 2026-12-06

The Notation Engine now has a corpus-wide oracle that reads each source file
with a parser that is independent of the Engine and compares the musical facts
against the Engine's `ScoreDocument`.

## What the oracle checks

`test/source-oracle.mjs` builds four facts for every corpus file:

- the measure count;
- the multiset of written MIDI pitches;
- the written note duration per measure;
- the effective key and time signature at every measure.

The source side uses `@xmldom/xmldom` for MusicXML and MuseScore XML,
`fflate` for `.mxl` packages, and `@coderline/alphatab` for Guitar Pro 3-8.
The Engine side reads the same bytes through `readMusicFile()`. Both sides are
normalized to the same units (quarter-note ticks) before comparison.

`test/source-oracle.test.mjs` runs the comparison for all 26 corpus files:
8 MuseScore, 8 MusicXML and 10 Guitar Pro. A failure names the first
differing pitch, the measure whose duration differs, or the key/time entry
that does not match.

Pitched-note duration is compared rather than every rest event, because the
Guitar Pro reader keeps an explicit rest for an empty voice while AlphaTab
drops that voice. The rest is model structure, not a source note, so the
oracle compares the notes the file actually carries.

## Defect found and fixed

The oracle exposed a Guitar Pro 6/7/8 (`GPIF`) string-mapping defect. GPIF
`<String>` is 0-based from the lowest string, while the Engine's internal
string index is 0-based from the highest. `gpifNote()` used the GPIF value
directly, so every note was read on the wrong string. The tuning was also
ignored: GPIF stores `<Property name="Tuning"><Pitches>` low-to-high, and the
reader did not find it, so every GPIF file fell back to standard tuning.

`gpifNote()` now receives the track's string count and converts
`<String>` with `stringCount - 1 - stringValue`. `parseTuning()` reads
`<Pitches>` and reverses it into the Engine's high-to-low tuning order.
`parseGpifTrack()` finds the `Property` named `Tuning`.

Three corpus files changed: `guitarpro/bach-prelude.gp`,
`guitarpro/chords.gpx` and `guitarpro/serenade.gp`. Serenade is in D
standard tuning, so the old fallback shifted every pitch by two semitones;
the other two had string-index shifts. Their SVG/page hashes were regenerated
with `npm run corpus:update` after the semantic gate passed.

## Verification

- `npm run verify` passes **492/492** Engine tests.
- The new oracle suite is 26 tests; the previous suite was 466 tests.
- Published browser bundle: `notation-engine-public.js?v=6aaf811f68fd`.
- `Website/Web/Web/notation-editor.html` and
  `Website/Web/Web/create-video.html` use the new bundle key.
