# Mapping

## Instrument profiles and clefs

`profileForInstrumentName()` and `profileForMidiProgram()` own the written
clef and the written-to-sounding transposition. A real MIDI track name wins
over its General MIDI program, so a `Bass Clarinet` track keeps the
bass-clarinet transposition even when its program is a generic clarinet, and
a `Cello` track keeps bass clef even when its program is a piano. Named
profiles cover the common transposing families: guitar/bass/contrabass, the
flute family, Eb/A/bass/contrabass clarinets, saxophones, C/D/Eb trumpets,
cornet, flugelhorn, tenor horn, alto/bass trombone, horn, and celesta,
glockenspiel, xylophone and tubular bells. GM 8/9/13/14 carry the same
chromatic-percussion octave shifts.

A clef's 8/15 sign is a sounding instruction. It changes `soundingPitch`, not
the written staff position: written C4 under a G2 8vb clef stays at the
normal treble C4 position and sounds C3. `staffY()` can apply the sign when a
caller is converting a sounding pitch; layout passes the written basis, and
key signatures ignore the sign entirely. MusicXML `<clef-octave-change>`
becomes `soundingPitch` when the part has no `<transpose>`.

A percussion clef has no pitch meaning. Its `<line>` places the glyph only;
the GM lane table below decides every drum position. A percussion staff draws
no key signature and no accidental, even when the file carries a non-zero key.

## Percussion mapping

The canonical General MIDI percussion map. Each row is one instrument with one
fixed lane: a staff position, a notehead and a stem. The source table
(`DRUM_INSTRUMENTS`) is frozen, and `DRUM_DISPLAY` is derived from it, so a
caller cannot change one instrument's lane on its own.

A row with an **Alias of** key names the same instrument as that key and shares
its lane. Different instruments never share a lane; where two families meet,
they use different noteheads (x, diamond, triangle, cross, circle-x, square).

An `x-open` row is the open hi-hat: it draws the same x head as `x` with a
small `o` (`brassMuteOpen`) above, so open and closed hi-hat are
distinguishable without a second x glyph.

When a percussion note or chord tone arrives without a notehead or stem, the
layout resolves both from the written step and octave in this table. A
notehead or stem the file states still wins.

Playback resolves the same event to one GM drum key through
`percussionKeyForNote()`. An explicit sounding pitch that differs from the
written pitch wins (MusicXML `<midi-unpitched>`, MIDI, Guitar Pro, or the
editor's resolved key); otherwise the written position + notehead + stem goes
through `drumKeyForPitch()`. If the lane table has no match, the note is silent
and `UNSUPPORTED_PERCUSSION_MAPPING` is reported; a written display pitch is
never sent as a pitched MIDI key.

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
Auxiliary and Latin instruments use ledger lanes outside the kit -- 60-85
above the staff and 86-87 below it -- with distinct noteheads so they do not
collide with the kit lanes.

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
| 41 | Low Floor Tom | E4 | normal | down | — |
| 42 | Closed Hi-Hat | G5 | x | up | — |
| 43 | High Floor Tom | G4 | normal | down | — |
| 44 | Pedal Hi-Hat | D4 | x | down | — |
| 45 | Low Tom | A4 | normal | down | — |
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
| 63 | Open Hi Conga | E6 | normal | up | — |
| 64 | Low Conga | F6 | normal | up | — |
| 65 | High Timbale | G6 | normal | up | — |
| 66 | Low Timbale | A6 | normal | up | — |
| 67 | High Agogo | B6 | normal | up | — |
| 68 | Low Agogo | B5 | cross | up | — |
| 69 | Cabasa | C6 | cross | up | — |
| 70 | Maracas | D6 | cross | up | — |
| 71 | Short Whistle | E6 | cross | up | — |
| 72 | Long Whistle | F6 | cross | up | — |
| 73 | Short Guiro | G6 | cross | up | — |
| 74 | Long Guiro | A6 | cross | up | — |
| 75 | Claves | B6 | cross | up | — |
| 76 | Hi Wood Block | C6 | diamond | up | — |
| 77 | Low Wood Block | D6 | diamond | up | — |
| 78 | Mute Cuica | E6 | diamond | up | — |
| 79 | Open Cuica | F6 | diamond | up | — |
| 80 | Mute Triangle | G6 | diamond | up | — |
| 81 | Open Triangle | A6 | diamond | up | — |
| 82 | Shaker | B6 | diamond | up | — |
| 83 | Jingle Bell | C6 | square | up | — |
| 84 | Belltree | D6 | circle-x | up | — |
| 85 | Castanets | E6 | circle-x | up | — |
| 86 | Mute Surdo | A3 | normal | down | — |
| 87 | Open Surdo | G3 | normal | down | — |
