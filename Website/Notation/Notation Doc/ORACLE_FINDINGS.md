# External oracle findings (alphaTab 1.9.0, scratch only)

alphaTab was installed under `/tmp` as a removable scratch oracle. It is not a
dependency, is not imported by `src/` or `test/`, and no alphaTab code or output
is committed. The last live import (`test/source-oracle.mjs`) and the
`@coderline/alphatab` devDependency were removed on 2026-12-06. Only plain
counts are kept in `test/corpus/expected.json`; the Guitar Pro source facts in
that file are the historical scratch result.

## Guitar Pro ties

The GP reader stored a tie only on the destination note and only looked at the
first note of a beat. A tie on a chord tone, or a tie whose origin was in the
previous bar, therefore had no origin. The reader now tracks the last note on
each `(voice, string)` across bars, marks the origin, and marks a middle note of
a tie chain as both destination and origin. A rest clears the pending note on
that voice. A destination with no origin, or an explicit GPIF origin with no
destination, emits `GP_TIE_ORPHAN`.

| File | Attacks before | Attacks after | alphaTab | Tie origins before | Tie origins after | alphaTab |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `bach-prelude.gp` | 59 | 47 | 47 | 0 | 12 | 12 |
| `serenade.gp` | 2462 | 2450 | 2450 | 12 | 24 | 24 |

Ties are now drawn on TAB staves as well as standard staves; a tie that crosses
a system break is split into one segment per system, so the SVG has 34
`data-span="tie"` paths for the 24 serenade origins.

## Whole-corpus comparison

Compared keys: attacks, tie origins, tuplets, pitch multiset, ghost/dead notes,
bend/slide/hammer/vibrato/let-ring/palm-mute, tempo/time/key changes and repeat
structure. The table lists the files where a key differed after the reader
fixes above. The 9 uncompressed MusicXML files and the GP files
`chords.gp5`, `chords.gpx`, `percussion-all.gp5`, `bends.gp4`, `slides.gp3`
and the three `tuplets` files agree on attacks, tie origins and tuplets.

| File | Key | alphaTab | Engine | Verdict |
| --- | --- | ---: | ---: | --- |
| `bends.gp4` | bend | 3 | 3 | engine matches; the first comparison double-counted a note event and its tone |
| `slides.gp3` | slide | 4 | 4 | engine matches; same double-count in the comparison script |
| `percussion-all.gp5` | pitch hash | different | different | not comparable: alphaTab reports written `realValue`, the engine reports GM sounding pitch |
| `percussion-all.gp5` | dead | 0 | 12 | engine is right: an `x` head is the normal percussion notehead, not a dead-note technique |
| `serenade.gp` | hammer | 48 | 0 | alphaTab is wrong: the GPIF has no `HammerOn`, `PullOff` or hammer property |
| `serenade.gp` | let-ring | 131 notes | 104 events | engine was 0 before this pass; GPIF uses `<LetRing/>` direct elements, now read. 104 chord events cover 131 note marks |
| `beach-fairy-lullaby.mxl` | attacks / ties | 182 / 17 | 184 / 23 | engine is right: the source has cue notes inside chords that alphaTab drops with "`<chord />` cannot be set on the first note" |
| `beach-o-mistress-mine.musicxml` | attacks | 232 | 234 | engine is right: same cue-note chord case |
| `wolf-der-schreckenberger.mxl` | tuplets | 48 | 68 | engine is right: the source has 90 `<time-modification>` notes, including 36 `2:1` duplets that alphaTab does not count |
| `wolf-das-staendchen.mxl` | attacks | 739 | 740 | engine is right: alphaTab drops the orphan tie stop at bar 66, and the old scratch run reported 742 by also counting three tie continuations; the engine keeps the source's 739 attacks plus that one diagnosed orphan |
| MuseScore corpus | all | unreadable | read | alphaTab has no MuseScore importer |

The 4 `.mxl` files were unzipped in the scratch directory and the inner
`score.xml` was given to alphaTab. alphaTab can read them; the earlier note that
it cannot was wrong.

### Wolf 742 vs 740, line by line

The 742 in the table is the old scratch count. Re-running alphaTab 1.9.0 on the
same `score.xml` gives 739 attacks: 762 noteheads minus 23 `isTieDestination`
notes. The old run missed three of those 23 tie destinations. The engine's 740
is the source's 739 non-tie-stop attacks plus the one orphan tie stop
`P2-s2-m66-v5-e2`, which is diagnosed rather than silently dropped. The net
difference is two: the old 742 counted three tie continuations; the engine
counts one of those three (the orphan) and diagnoses it.

The old 742 is three above alphaTab's current 739 because it missed three tie
destinations. The engine's 740 is one above 739 because it keeps the orphan
tie stop and suppresses every other continuation. The tie destinations in the
extracted `score.xml` (the `.mxl` is a zip; these are its line numbers):

| Bar | Source lines | Voice | Note | What the source says |
| ---: | --- | ---: | --- | --- |
| 66 | 15392, 15395–15401 | 1 | D4 | `<tie type="stop"/>` and `<tie type="start"/>`; no new attack |
| 66 | 15414–15421 | 1 | F#4 | same stop/start pair |
| 66 | 15445–15451 | 5 | D3 | same stop/start pair; this is the orphan the engine diagnoses |
| 66 | 15464–15470 | 5 | A3 | same stop/start pair |
| 67 | 15528, 15531–15536 | 1 | D4 | `<tie type="stop"/>` only |
| 67 | 15548–15554 | 1 | F#4 | `<tie type="stop"/>` only |
| 67 | 15568–15573 | 5 | D3 | `<tie type="stop"/>` only |
| 67 | 15585–15590 | 5 | A3 | `<tie type="stop"/>` only |

The G4 at the barline is a separate case in bars 1–2. The source writes an
explicit forward before it, so it is not an attack at the barline:

| Bar | Source lines | Voice | Event | What the source says |
| ---: | --- | ---: | --- | --- |
| 1 | 3286–3288 | 2 | `<forward><duration>6</duration></forward>` | moves the voice to the second eighth |
| 1 | 3290–3296 | 2 | G4 eighth | starts at tick 480, after the forward |
| 2 | 3562–3564 | 2 | `<forward><duration>6</duration></forward>` | same offset in the next bar |
| 2 | 3566–3572 | 2 | G4 eighth | starts after the forward, not at the barline |

The engine keeps the forward as time, not as an event, so the G4 is one attack
at its written position. That is why the engine's 740 is the honest count and
the old 742 is not.

## Visual comparison

The visual half was run on 2026-12-06 with a scratch alphaTab renderer that
captures every partial SVG. It confirmed two engine defects — a tie stop
repeating its accidental, and a Guitar Pro placeholder rest voice being
engraved. Both fixes landed on 2026-12-23 with regression tests. The wrong
date appeared because this section was first written at the start of the
2026-12-06 session, before the fixes existed, and the sentence was never
updated when the commits landed; the visual run date in the file name is
correct, and only the fix date was missing. MusicXML stems and Guitar Pro
stems/accidentals remain unverified because alphaTab does not preserve the
source stem and does not expose an unambiguous beat-to-stem mapping for TAB.
See [`Notation-Oracle-Visual-2026-12-06.md`](Notation-Oracle-Visual-2026-12-06.md)
for the files, method, measurements and limits.

## Opening-clef evidence for every corpus staff without a stated opening clef

The table lists every MuseScore corpus staff whose first measure has no explicit
`<Clef>`. `Instrument default` is the part's `defaultClef` or instrument clef;
`First explicit clef` is the first clef the file itself states; `Notes before it`
is the sounding range the rule sees; `Rule choice` is the clef the engine puts
in measure 1; `Max ledger lines` is the worst note under that choice. Every
staff is at or below four ledger lines, so the inferred opening is plausible
for the music that follows. Staff 1 is omitted where the file states its
opening clef in measure 1.

| File | Staff | Instrument default | First explicit clef | Notes before it | Rule choice | Max ledger lines |
| --- | ---: | --- | --- | --- | --- | ---: |
| `bantock-under-the-moon.mscx` | 1 | none | none | C4–E5 | G2 | 1 |
| `bantock-under-the-moon.mscx` | 2 | none | none | F3–G6 | G2 | 4 |
| `beach-take-o-take.mscx` | 1 | none | none | E4–A5 | G2 | 1 |
| `beach-take-o-take.mscx` | 2 | none | none | E3–A5 | G2 | 3 |
| `beach-take-o-take.mscx` | 3 | F | none | C2–E4 | F4 | 2 |
| `beethoven-bitten.mscx` | 1 | none | none | E4–F5 | G2 | 0 |
| `beethoven-bitten.mscx` | 2 | none | none | F3–F5 | G2 | 3 |
| `beethoven-bitten.mscx` | 3 | F | none | B1–F4 | F4 | 2 |
| `beethoven-die-liebe-des-naechsten.mscx` | 2 | none | none | F3–G5 | G2 | 3 |
| `beethoven-die-liebe-des-naechsten.mscx` | 3 | F | m17 G | B1–E4 | F4 | 2 |
| `wolf-der-musikant.mscx` | 1 | none | none | E4–E5 | G2 | 0 |
| `wolf-der-musikant.mscx` | 2 | none | none | C4–A6 | G2 | 4 |
| `wolf-der-musikant.mscx` | 3 | F | m4 F | E4–A4 | G2 | 0 |
| `wolf-der-soldat-ii.mscx` | 1 | none | m4 G | no notes | G2 | 0 |
| `wolf-der-soldat-ii.mscx` | 2 | none | none | F3–A6 | G2 | 4 |
| `wolf-der-soldat-ii.mscx` | 3 | F | m3 G | G1–E4 | F4 | 3 |
| `wolf-verschwiegene-liebe.mscx` | 1 | none | none | C4–F5 | G2 | 1 |
| `wolf-verschwiegene-liebe.mscx` | 2 | none | none | A3–A6 | G2 | 4 |
| `wolf-verschwiegene-liebe.mscx` | 3 | F | m9 F | A3–D5 | G2 | 2 |

The synthetic cases in `test/musescore-clef-synthetic.test.mjs` cover the
decisions this table cannot show: a declared bass clef that loses to high notes
and a later treble clef, alto and tenor clefs, an octave-transposing treble
clef, and a percussion clef.

## Still not verified

- MuseScore corpus files, because alphaTab cannot import `.mscx`/`.mscz`.
- Exact playback durations, tempo, key and repeat expansion; the comparison
  used score-model counts and did not align tick timelines.
- Per-note guitar techniques on chords: the model stores techniques on the
  chord event, so a `<LetRing/>` on one chord tone is applied to the whole
  chord. The source has 131 let-ring note marks; the engine has 104 let-ring
  events.
- A TAB let-ring label is wider than one fret column. The layout raises its
  lane until the text clears the staff's own fret numbers, draws one label per
  contiguous let-ring run, and drops a label that would still overlap another
  let-ring label. Every corpus score then keeps its let-ring labels without
  colliding with frets, stems or ties.
- MusicXML stem direction, Guitar Pro stem/accidental direction, generic
  accidental counts and beam grouping; the 2026-12-06 visual pass explains
  why each is not a trustworthy alphaTab key. MuseScore files have no visual
  oracle at all.
