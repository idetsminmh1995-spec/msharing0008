# Percussion mapping

The canonical General MIDI percussion map. Each row is one instrument with one
fixed lane: a staff position, a notehead and a stem. The source table
(`DRUM_INSTRUMENTS`) is frozen, and `DRUM_DISPLAY` is derived from it, so a
caller cannot change one instrument's lane on its own.

A row with an **Alias of** key names the same instrument as that key and shares
its lane. Different instruments never share a lane; where two families meet,
they use different noteheads (x, diamond, triangle, cross, circle-x, square).

An `x-open` row is the open hi-hat: it draws the x head for its duration
(`noteheadXWhole`, `noteheadXHalf` or `noteheadXBlack`) with a small SMuFL
`pictOpen` ring above. Half-open and closed states use `pictHalfOpen1`,
`pictHalfOpen2` and `brassMuteClosed`. The ring and the x head keep open and
closed hi-hat distinct at score size.

When a percussion note or chord tone arrives without a notehead or stem, the
layout resolves both from the sounding GM key first, then from the written
step and octave in this table. A notehead or stem the file states still wins.
A derived field emits `PERC_FIELD_DERIVED`; a field with no answer emits
`PERC_FIELD_MISSING` instead of being guessed.

The kit positions in the first block follow the Percussive Arts Society /
Weinberg convention and the common drum legend reproduced by Wikipedia:
bass drum F4, snare C5, side stick C5 x, hi-hat G5, pedal hi-hat D4, ride F5,
crash A5, high tom E5, hi-mid tom D5, low-mid tom B4, low tom A4, high floor
tom G4 and low floor tom E4.

The six-tom split, the auxiliary/Latin positions (GM 60-87) and the GM2 effect
positions (27-34) are house conventions, not a single published standard.
Wikipedia calls percussion notation "less standardized" and its six-tom example
is a possible legend. That picture itself uses F5, E5, D5, B4, A4 and G4. This
table keeps the ride on F5 and the kick on F4, so it places the six toms on E5,
D5, B4, A4, G4 and E4.
Auxiliary and Latin instruments stay inside two ledger lines of the staff:
60-85 sit above it and 86-87 below it, with distinct noteheads so they do not
collide with the kit lanes. The six-tom split, China/Splash, clap, tambourine,
cowbell, surdo and aux/Latin placements are house conventions rather than a
single published standard. Sources: SMuFL percussion notehead notes, Gould,
*Behind Bars*, percussion chapter, and common drum-notation legends.

Regenerate with `npm run mapping:update`; `test/mapping-audit.test.mjs` fails
when this table drifts.

| Key | Instrument | Position | Notehead | Stem | Alias of |
| ---: | --- | --- | --- | --- | ---: |
| 27 | High Q | A3 | x | down | — |
| 28 | Slap | A3 | triangle | down | — |
| 29 | Scratch Push | A3 | cross | down | — |
| 30 | Scratch Pull | A3 | circle-x | down | — |
| 31 | Sticks | G3 | x | down | — |
| 32 | Square Click | G3 | triangle | down | — |
| 33 | Metronome Click | G3 | cross | down | — |
| 34 | Metronome Bell | G3 | circle-x | down | — |
| 35 | Acoustic Bass Drum | F4 | normal | down | — |
| 36 | Bass Drum 1 | F4 | normal | down | 35 |
| 37 | Side Stick | C5 | x | up | — |
| 38 | Acoustic Snare | C5 | normal | up | — |
| 39 | Hand Clap | B5 | circle-x | up | — |
| 40 | Electric Snare | C5 | normal | up | 38 |
| 41 | Low Floor Tom | E4 | normal | up | — |
| 42 | Closed Hi-Hat | G5 | x | up | — |
| 43 | High Floor Tom | G4 | normal | up | — |
| 44 | Pedal Hi-Hat | D4 | x | down | — |
| 45 | Low Tom | A4 | normal | up | — |
| 46 | Open Hi-Hat | G5 | x-open | up | — |
| 47 | Low-Mid Tom | B4 | normal | up | — |
| 48 | Hi-Mid Tom | D5 | normal | up | — |
| 49 | Crash Cymbal 1 | A5 | x | up | — |
| 50 | High Tom | E5 | normal | up | — |
| 51 | Ride Cymbal 1 | F5 | x | up | — |
| 52 | Chinese Cymbal | B5 | triangle | up | — |
| 53 | Ride Bell | F5 | diamond | up | — |
| 54 | Tambourine | C6 | x | up | — |
| 55 | Splash Cymbal | C6 | triangle | up | — |
| 56 | Cowbell | B5 | diamond | up | — |
| 57 | Crash Cymbal 2 | A5 | x | up | 49 |
| 58 | Vibraslap | C6 | circle-x | up | — |
| 59 | Ride Cymbal 2 | F5 | x | up | 51 |
| 60 | Hi Bongo | B5 | normal | up | — |
| 61 | Low Bongo | C6 | normal | up | — |
| 62 | Mute Hi Conga | D6 | normal | up | — |
| 63 | Open Hi Conga | D6 | x | up | — |
| 64 | Low Conga | D6 | triangle | up | — |
| 65 | High Timbale | D6 | diamond | up | — |
| 66 | Low Timbale | D6 | cross | up | — |
| 67 | High Agogo | D6 | circle-x | up | — |
| 68 | Low Agogo | B5 | cross | up | — |
| 69 | Cabasa | C6 | cross | up | — |
| 70 | Maracas | D6 | square | up | — |
| 71 | Short Whistle | C6 | diamond | up | — |
| 72 | Long Whistle | C6 | square | up | — |
| 73 | Short Guiro | C6 | slash | up | — |
| 74 | Long Guiro | B5 | slash | up | — |
| 75 | Claves | B5 | square | up | — |
| 76 | Hi Wood Block | B5 | x | up | — |
| 77 | Low Wood Block | A5 | triangle | up | — |
| 78 | Mute Cuica | A5 | diamond | up | — |
| 79 | Open Cuica | A5 | circle-x | up | — |
| 80 | Mute Triangle | A5 | cross | up | — |
| 81 | Open Triangle | A5 | square | up | — |
| 82 | Shaker | A5 | slash | up | — |
| 83 | Jingle Bell | D6 | slash | up | — |
| 84 | Belltree | A5 | normal | up | — |
| 85 | Castanets | G5 | normal | up | — |
| 86 | Mute Surdo | A3 | normal | down | — |
| 87 | Open Surdo | G3 | normal | down | — |
