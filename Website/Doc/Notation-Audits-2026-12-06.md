# Notation Engine audits and source-oracle pass — 2026-12-06

## Scope

Close the parts of Notation Plan §6.2 that can be automated now: the
model-to-layout semantic audit, the glyph/mark mapping audit, the reader
format-fidelity audit and the diagnostics audit. The source oracle was also
extended from a pitch multiset to written spelling and percussion key.

## What changed

- `test/source-oracle.mjs` now reads the written spelling from MusicXML
  `<pitch>`, MuseScore `tpc` and the Guitar Pro display value, and compares it
  with the engine's written pitches. Percussion is compared separately as a GM
  key multiset through `soundingPitch`.
- `src/read/guitarpro.ts` keeps Guitar Pro's stored pitch as `soundingPitch`
  and writes a pitched staff one octave above it. A TAB track keeps its TAB
  clef; a pitched guitar/bass staff gets `G2 8vb` / `F4 8vb`.
- `src/layout/layout.ts` traces pedal and octave-shift spans to the real
  `Direction` ids instead of a synthetic `pedal-*` / `ottava-*` string.
- The corpus grew from 26 to 31 files: a MuseScore 4 ensemble archive and
  Finale, Sibelius and Dorico enharmonic MusicXML fixtures.
- Four new audits:
  `test/semantic-audit.test.mjs`, `test/glyph-mark-audit.test.mjs`,
  `test/format-fidelity-audit.test.mjs` and
  `test/diagnostics-audit.test.mjs`.
- `Notation Doc/DIAGNOSTICS.md` is generated from 127 source codes with
  severity, emitting file and site count. The diagnostics audit fails if the
  table drifts.
- `Notation Doc/AUDITS.md` records what each audit checks and what remains
  open.

## Verification

`npm run verify` passes **518/518** tests. The browser bundle hash is
`2e77218964cb`, and both `Website/Web/Web/notation-editor.html` and
`create-video.html` reference that key.

## Still open

- Owner-reviewed musical expectations (Plan §8).
- Engraving geometry, spacing and collision audit.
- Public-contract alignment against Plan §3.
