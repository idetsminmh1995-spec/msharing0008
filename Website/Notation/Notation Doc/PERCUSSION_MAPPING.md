# Percussion mapping

This is the notation-facing catalogue for `DRUM_INSTRUMENTS`. It repeats the
canonical lane table and adds the **Convention** column: `standard` means the
kit lane is the common published legend, while `house` means the placement is
this engine's documented choice. The source comment beside the table in
`src/mapping/drums.ts` names SMuFL percussion notehead notes, Gould,
*Behind Bars* (percussion chapter), and common drum-notation guides.

Every row is one instrument, one position, one notehead and one stem. A row
marked with an **Alias of** key is the same instrument as that key and shares
its lane. Different instruments never share the same
`(step, octave, notehead)`; where a family needs another instrument on the
same line, it uses a different notehead shape (x, diamond, triangle, cross,
circle-x, square, slash). No aux/Latin lane needs more than two ledger lines
above or below the staff.

| Key | Instrument | Position | Notehead | Stem | Alias of | Convention |
| ---: | --- | --- | --- | --- | ---: | --- |
| 27 | High Q | A3 | x | down | — | standard |
| 28 | Slap | A3 | triangle | down | — | standard |
| 29 | Scratch Push | A3 | cross | down | — | standard |
| 30 | Scratch Pull | A3 | circle-x | down | — | standard |
| 31 | Sticks | G3 | x | down | — | standard |
| 32 | Square Click | G3 | triangle | down | — | standard |
| 33 | Metronome Click | G3 | cross | down | — | standard |
| 34 | Metronome Bell | G3 | circle-x | down | — | standard |
| 35 | Acoustic Bass Drum | F4 | normal | down | — | standard |
| 36 | Bass Drum 1 | F4 | normal | down | 35 | standard |
| 37 | Side Stick | C5 | x | up | — | standard |
| 38 | Acoustic Snare | C5 | normal | up | — | standard |
| 39 | Hand Clap | B5 | circle-x | up | — | house |
| 40 | Electric Snare | C5 | normal | up | 38 | standard |
| 41 | Low Floor Tom | E4 | normal | down | — | house |
| 42 | Closed Hi-Hat | G5 | x | up | — | standard |
| 43 | High Floor Tom | G4 | normal | down | — | house |
| 44 | Pedal Hi-Hat | D4 | x | down | — | standard |
| 45 | Low Tom | A4 | normal | down | — | house |
| 46 | Open Hi-Hat | G5 | x-open | up | — | standard |
| 47 | Low-Mid Tom | B4 | normal | up | — | house |
| 48 | Hi-Mid Tom | D5 | normal | up | — | house |
| 49 | Crash Cymbal 1 | A5 | x | up | — | standard |
| 50 | High Tom | E5 | normal | up | — | house |
| 51 | Ride Cymbal 1 | F5 | x | up | — | standard |
| 52 | Chinese Cymbal | B5 | triangle | up | — | house |
| 53 | Ride Bell | F5 | diamond | up | — | standard |
| 54 | Tambourine | C6 | x | up | — | house |
| 55 | Splash Cymbal | C6 | triangle | up | — | house |
| 56 | Cowbell | B5 | diamond | up | — | house |
| 57 | Crash Cymbal 2 | A5 | x | up | 49 | standard |
| 58 | Vibraslap | C6 | circle-x | up | — | standard |
| 59 | Ride Cymbal 2 | F5 | x | up | 51 | standard |
| 60 | Hi Bongo | B5 | normal | up | — | house |
| 61 | Low Bongo | C6 | normal | up | — | house |
| 62 | Mute Hi Conga | D6 | normal | up | — | house |
| 63 | Open Hi Conga | D6 | x | up | — | house |
| 64 | Low Conga | D6 | triangle | up | — | house |
| 65 | High Timbale | D6 | diamond | up | — | house |
| 66 | Low Timbale | D6 | cross | up | — | house |
| 67 | High Agogo | D6 | circle-x | up | — | house |
| 68 | Low Agogo | B5 | cross | up | — | house |
| 69 | Cabasa | C6 | cross | up | — | house |
| 70 | Maracas | D6 | square | up | — | house |
| 71 | Short Whistle | C6 | diamond | up | — | house |
| 72 | Long Whistle | C6 | square | up | — | house |
| 73 | Short Guiro | C6 | slash | up | — | house |
| 74 | Long Guiro | B5 | slash | up | — | house |
| 75 | Claves | B5 | square | up | — | house |
| 76 | Hi Wood Block | B5 | x | up | — | house |
| 77 | Low Wood Block | A5 | triangle | up | — | house |
| 78 | Mute Cuica | A5 | diamond | up | — | house |
| 79 | Open Cuica | A5 | circle-x | up | — | house |
| 80 | Mute Triangle | A5 | cross | up | — | house |
| 81 | Open Triangle | A5 | square | up | — | house |
| 82 | Shaker | A5 | slash | up | — | house |
| 83 | Jingle Bell | D6 | slash | up | — | house |
| 84 | Belltree | A5 | normal | up | — | house |
| 85 | Castanets | G5 | normal | up | — | house |
| 86 | Mute Surdo | A3 | normal | down | — | house |
| 87 | Open Surdo | G3 | normal | down | — | house |

Regenerate with `npm run mapping:update`; `test/mapping-audit.test.mjs`
fails when this table drifts.
