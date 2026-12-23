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
| `wolf-das-staendchen.mxl` | attacks | 742 | 740 | engine is right: alphaTab counts tie continuations at bars 66/67 and reports the G4 at the barline although the source writes `<forward>6</forward>`; the engine keeps the source's 739 attacks plus one diagnosed orphan tie stop |
| MuseScore corpus | all | unreadable | read | alphaTab has no MuseScore importer |

The 4 `.mxl` files were unzipped in the scratch directory and the inner
`score.xml` was given to alphaTab. alphaTab can read them; the earlier note that
it cannot was wrong.

## Visual comparison

The visual half was run on 2026-12-06 with a scratch alphaTab renderer that
captures every partial SVG. It confirmed two engine defects — a tie stop
repeating its accidental, and a Guitar Pro placeholder rest voice being
engraved — both now fixed with regression tests. MusicXML stems and Guitar Pro
stems/accidentals remain unverified because alphaTab does not preserve the
source stem and does not expose an unambiguous beat-to-stem mapping for TAB.
See [`Notation-Oracle-Visual-2026-12-06.md`](Notation-Oracle-Visual-2026-12-06.md)
for the files, method, measurements and limits.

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
