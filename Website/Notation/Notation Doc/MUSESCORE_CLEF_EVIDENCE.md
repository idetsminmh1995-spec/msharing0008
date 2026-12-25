# MuseScore opening-clef evidence

Every MuseScore corpus staff whose first measure does not state a clef. The
instrument default is the Part's `defaultClef` or the Instrument's `<clef>`.
The first explicit clef is the first `<Clef>` in a later measure, or `none`.
The pitch range is the notes before that clef. The ledger cost is the sum of
ledger lines for the declared clef, G2 and F4; the lowest cost wins, and the
declared clef wins a tie.

| File | Staff | Instrument default | First explicit clef | First-bars pitch range | Ledger cost | Rule choice | Engine clef | Ambiguous diagnostic |
| --- | ---: | --- | --- | --- | --- | --- | --- | --- |
| bantock-under-the-moon.mscx | 1 | none | none | C4–E5 (MIDI 60–76) | G2=8, F4=146 | G2 has fewest ledger lines | G2 | no |
| bantock-under-the-moon.mscx | 2 | none | none | F3–G6 (MIDI 54–91) | G2=63, F4=678 | G2 has fewest ledger lines | G2 | no |
| beach-take-o-take.mscx | 1 | none | none | E4–A5 (MIDI 64–81) | G2=1, F4=441 | G2 has fewest ledger lines | G2 | no |
| beach-take-o-take.mscx | 2 | none | none | E3–A5 (MIDI 52–81) | G2=57, F4=935 | G2 has fewest ledger lines | G2 | no |
| beach-take-o-take.mscx | 3 | F4 | none | C2–E4 (MIDI 36–64) | F4=49, G2=523, F4=49 | instrument default wins tie | F4 | no |
| beethoven-bitten.mscx | 1 | none | none | E4–F5 (MIDI 64–78) | G2=0, F4=265 | G2 has fewest ledger lines | G2 | no |
| beethoven-bitten.mscx | 2 | none | none | F3–F5 (MIDI 54–78) | G2=68, F4=648 | G2 has fewest ledger lines | G2 | no |
| beethoven-bitten.mscx | 3 | F4 | none | B1–F4 (MIDI 35–66) | F4=48, G2=644, F4=48 | instrument default wins tie | F4 | no |
| beethoven-die-liebe-des-naechsten.mscx | 2 | none | none | F3–G5 (MIDI 53–79) | G2=27, F4=441 | G2 has fewest ledger lines | G2 | no |
| beethoven-die-liebe-des-naechsten.mscx | 3 | F4 | bar 17: G2 | A1–D4 (MIDI 34–63) | F4=15, G2=183, F4=15 | instrument default wins tie | F4 | no |
| wolf-der-musikant.mscx | 1 | none | none | D4–E5 (MIDI 63–76) | G2=0, F4=435 | G2 has fewest ledger lines | G2 | no |
| wolf-der-musikant.mscx | 2 | none | none | C4–G6 (MIDI 61–92) | G2=148, F4=2149 | G2 has fewest ledger lines | G2 | no |
| wolf-der-musikant.mscx | 3 | F4 | bar 4: F4 | D4–A4 (MIDI 63–69) | F4=39, G2=0, F4=39 | G2 has fewest ledger lines | G2 | no |
| wolf-der-soldat-ii.mscx | 1 | none | bar 4: G2 | no notes | n/a | no pitch evidence: G2 fallback | G2 | yes |
| wolf-der-soldat-ii.mscx | 2 | none | none | F3–G6 (MIDI 53–92) | G2=279, F4=960 | G2 has fewest ledger lines | G2 | yes |
| wolf-der-soldat-ii.mscx | 3 | F4 | bar 3: G2 | G1–D4 (MIDI 31–63) | F4=10, G2=46, F4=10 | instrument default wins tie | F4 | yes |
| wolf-verschwiegene-liebe.mscx | 1 | none | none | C4–F5 (MIDI 61–78) | G2=5, F4=355 | G2 has fewest ledger lines | G2 | no |
| wolf-verschwiegene-liebe.mscx | 2 | none | none | A3–A6 (MIDI 57–93) | G2=217, F4=1408 | G2 has fewest ledger lines | G2 | no |
| wolf-verschwiegene-liebe.mscx | 3 | F4 | bar 9: F4 | A3–D5 (MIDI 57–74) | F4=204, G2=4, F4=204 | G2 has fewest ledger lines | G2 | no |

Staffs with no explicit opening clef: 19.

The same inference is exercised by `test/musescore-clef-oracle.test.mjs` and
by the synthetic cases in `test/musescore-clef-synthetic.test.mjs`.
