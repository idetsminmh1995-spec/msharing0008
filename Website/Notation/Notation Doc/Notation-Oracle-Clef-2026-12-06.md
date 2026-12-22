# MuseScore initial clef, oracle closure and header clearance — 2026-12-06

This pass worked from the Main Plan and the engine's own oracle notes. It
changed three behaviors, added regression tests that fail on the old behavior,
and removed the last live alphaTab import from the repository.

## 1. MuseScore initial clef (A1–A3)

### What the source decides

MuseScore writes a `Part/Staff/defaultClef` and, for some instruments, an
`Instrument/clef staff="N"` declaration. It writes no `<Clef>` in bar 1 when the
staff opens on that declared default. The old reader used the declaration as a
hard answer. The corpus shows that the declaration is not always the clef the
notes need:

- `wolf-der-musikant.mscx` staff 3 declares `F` but its first three bars are
  E-flat 4 / A 4; a bass clef forces three ledger lines above the staff.
- `wolf-verschwiegene-liebe.mscx` staff 3 has the same shape.

### The rule now implemented

`inferInitialClef()` in `src/read/musescore.ts` scores the declared clef and the
two plausible defaults (G2 and F4) by the ledger lines they would force on the
notes **before the first explicit `<Clef>`**. The declared clef wins a tie,
because the source did state it. If no clef is declared and the notes do not
separate the candidates, the reader uses G2 and emits `MSCX_CLEF_AMBIGUOUS`
rather than silently guessing. A clef that is explicit in bar 1 is left alone.

Mid-score clef changes are still read exactly as before; only the opening clef
is inferred.

### Measurements

| File | Staff | Old opening | New opening | Source notes before first clef |
| --- | ---: | --- | --- | --- |
| `wolf-der-musikant.mscx` | 3 | F4 | **G2** | E-flat 4, A 4 (bars 1–3) |
| `wolf-verschwiegene-liebe.mscx` | 3 | F4 | **G2** | high piano figuration before bar 4 |
| `wolf-der-soldat-ii.mscx` | 1 | G2 | G2 (ambiguous, G2 kept) | no notes before the first clef |
| `beethoven-die-liebe-des-naechsten.mscx` | 3 | F4 | F4 | low opening, F4 has the lower ledger cost |
| `bantock-under-the-moon.mscx` | 3 | F4 | F4 (explicit in bar 1) | source states F |

`test/musescore-clef-oracle.test.mjs` replaces the old declaration-only oracle.
It parses the `.mscx`/`.mscz` XML independently, derives the expected clef in
force at every measure from the source notes, and compares that sequence with
`measure.attributes.clef`. The test fails on the old reader for both Wolf
staves. A second test covers the empty/undecided staff diagnostic.

## 2. The last alphaTab mismatch (B1–B2)

`wolf-das-staendchen.mxl` was the remaining file where alphaTab counted 742
piano attacks and the engine counted 740.

The source explains all of the difference:

- The piano part has **no grace notes and no cue notes** (`<grace>` and `<cue>`
  both absent).
- The repeated G4 at the start of bars 1 and 2 is preceded by
  `<forward><duration>6</duration></forward>`. The engine starts it at tick
  480 and 3360. alphaTab reports it at the barline (tick 0 and 2880), so those
  two keys are a tick-offset difference, not a missing attack.
- Bars 66 and 67 contain tie continuations (A3 and F4) that alphaTab counts as
  fresh attacks. The engine merges a tie stop into its origin, which is the
  correct playback meaning.
- The source has one **orphan tie stop** at bar 66 (D3 with `tie type="stop"`
  and no matching start). The engine keeps it as an attack and reports
  `UNMATCHED_TIE_STOP`, so 739 source attacks become 740 engine attacks.

Verdict: the engine's 740 is correct for attacks. `test/oracle-findings.test.mjs`
pins the forward offset, the tie merge, the orphan diagnostic and the 739/740
relationship. `test/corpus-track-attacks.test.mjs` now checks the stored
per-track attack counts from `test/corpus/expected.json`, so the check needs no
live alphaTab.

`@coderline/alphatab` was removed from `devDependencies` and from
`test/source-oracle.mjs`. The Guitar Pro source comparison is kept as stored
facts; no test imports alphaTab.

## 3. Header-to-accidental clearance (C)

The first accidental after a clef, key or time signature was placed 0.5 staff
spaces from the header ink. On a 4/4 time signature the natural sign read as
touching the `4`.

The documented minimum is now **0.75 staff spaces**. The number is a house
style value: Bravura supplies the ink boxes, but SMuFL does not state a
minimum header-to-accidental distance. The layout also clamps the accidental's
x after voice offsets, so a negative voice offset cannot eat the clearance.

`test/corpus-accidental-header-gap.test.mjs` measures the real Bravura ink
boxes for every corpus file and now requires `>= 0.75`. It failed at 0.5
before the layout change and passes after it.
The corrected opening clef also moved a lower-voice rest onto the other
voice's flag in `wolf-verschwiegene-liebe.mscx`. A rest now checks the real
flag box at its own onset and moves only when the two boxes overlap; the
clearance is the flag's right edge plus 0.3 spaces. This is narrower than a
global voice-width increase, which moved unrelated rests into noteheads and
raised the `notehead|rest` overlap count from 5 to 8.

## 4. MuseScore layout hints (D)

`Notation Doc/MUSESCORE_HINTS.md` was regenerated. The engine still recomputes
stems and beams rather than copying MuseScore's `StemDirection`/`BeamMode`, and
it does not yet consume `<offset>`, `<placement>` or `<autoplace>`. The report
keeps those counts visible; they are open work, not claimed as matched.

alphaTab is not imported anywhere in the repository. No headless alphaTab
renderer was available in this session, so the visual comparison is still not
run.

The glyph sheet audit (`glyph-sheets`, `glyph-mark-audit`,
`glyph-visual-review`) passes for all 24 families. No new glyph defect was
found by those checks; a fresh human review of every sheet was not completed in
this pass.

## 5. Plan §8 and Writer input (E)

The Plan withdraws Notation-side editing, history and export workflows. The
current tree has no `ScoreHistory`; `exportScore()` is a data dispatcher and
`transposeScore()` is a pure transform, which matches the Plan. Options for the
owner:

1. Keep the data services as they are and leave all workflow in Writer (the
   current documented position).
2. Move `exportScore()`/`transposeScore()` to Writer and reduce Notation to
   layout/SVG only.
3. Add a thin host wrapper in Writer while keeping the engine services.

No decision was taken here. The Writer drum-score problem was not reproduced
because no Writer input file was supplied; it stays open until one is
available.
