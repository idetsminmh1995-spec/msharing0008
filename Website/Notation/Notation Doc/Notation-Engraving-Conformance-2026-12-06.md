# Engraving conformance pass — 2026-12-06

This pass read `Notation Plan/PLAN.md`, then changed the engine where the Plan
and the measured output disagreed.

## Done

- **B1 — stroke thicknesses come from Bravura.** `src/render/svg.ts` imports
  `BRAVURA_METADATA.engravingDefaults`; staff lines use 0.13, ledger and thin
  barlines 0.16, hairpins 0.16, tuplet brackets 0.16, ending lines 0.16, and
  octave/pedal lines 0.16. The render test and the golden SVG hash were
  updated to those numbers.
- **A1 — a first accidental clears the measure header.** The layout keeps a
  0.75-space gap between the header's ink and the first accidental, including
  the accidental's own column width. The grace-note path now keeps its 1.1-space
  lead even when the header floor applies, and the main note moves right if the
  two would meet.
- **Voice clearance.** A lower voice at one onset starts 0.3 spaces right of
  the upper voice's notehead or stem ink, and a rest that would still touch a
  flag at the same onset moves to the flag's right edge plus 0.3 spaces.
  Percussion notes are exempt because their different lanes separate them
  vertically; a percussion rest still
  moves clear. This fixed a real guitar-corpus collision where a voice-2 rest
  sat on a voice-1 chord's accidental-shifted noteheads.
- **E1/E2 — visual review by family.** `GLYPH_VISUAL_REVIEW.md` names every
  glyph sheet; `LAYOUT_VISUAL_REVIEW.md` lists the placement difference and
  status for every layout family. `glyph-visual-review.test.mjs` keeps both
  lists complete.
- **Chord seconds.** A chord whose tones are a second apart now puts the
  lower notehead one head width to the right and moves the stem to the
  rightmost head edge, so the two heads no longer print on top of each other.
- **F1 — the whole suite is green:** 877 tests pass. `npm run typecheck` and
  `npm run build` pass. `test/corpus/expected.json` and the percussion SVG
  snapshot were regenerated because the stroke widths and voice clearance
  changed the drawn output.

## Still open

The open engraving gaps are the ones listed in `LAYOUT_VISUAL_REVIEW.md`:
simultaneous voices sharing dot/flag/accidental x, unstacked direction texts,
wide beams, and the unapplied `<offset>`/`<placement>`/`<autoplace>` hints
recorded in `MUSESCORE_HINTS.md`.
