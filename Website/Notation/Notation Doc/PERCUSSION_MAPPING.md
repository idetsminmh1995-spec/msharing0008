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

| Key | Instrument | Position | Notehead | Stem | Alias of | Convention | Source |
| ---: | --- | --- | --- | --- | ---: | --- | --- |
| 27 | High Q | A3 | x | down | — | standard | GM1/GM2 |
| 28 | Slap | A3 | triangle | down | — | standard | GM1/GM2 |
| 29 | Scratch Push | A3 | cross | down | — | standard | GM1/GM2 |
| 30 | Scratch Pull | A3 | circle-x | down | — | standard | GM1/GM2 |
| 31 | Sticks | G3 | x | down | — | standard | GM1/GM2 |
| 32 | Square Click | G3 | triangle | down | — | standard | GM1/GM2 |
| 33 | Metronome Click | G3 | cross | down | — | standard | GM1/GM2 |
| 34 | Metronome Bell | G3 | circle-x | down | — | standard | GM1/GM2 |
| 35 | Acoustic Bass Drum | F4 | normal | down | — | standard | GM1/GM2 |
| 36 | Bass Drum 1 | F4 | normal | down | 35 | standard | GM1/GM2 |
| 37 | Side Stick | C5 | x | up | — | standard | GM1/GM2 |
| 38 | Acoustic Snare | C5 | normal | up | — | standard | GM1/GM2 |
| 39 | Hand Clap | B5 | circle-x | up | — | house | house; SMuFL/Gould/Behind Bars |
| 40 | Electric Snare | C5 | normal | up | 38 | standard | GM1/GM2 |
| 41 | Low Floor Tom | E4 | normal | up | — | house | house; SMuFL/Gould/Behind Bars |
| 42 | Closed Hi-Hat | G5 | x | up | — | standard | GM1/GM2 |
| 43 | High Floor Tom | G4 | normal | up | — | house | house; SMuFL/Gould/Behind Bars |
| 44 | Pedal Hi-Hat | D4 | x | down | — | standard | GM1/GM2 |
| 45 | Low Tom | A4 | normal | up | — | house | house; SMuFL/Gould/Behind Bars |
| 46 | Open Hi-Hat | G5 | x-open | up | — | standard | GM1/GM2 |
| 47 | Low-Mid Tom | B4 | normal | up | — | house | house; SMuFL/Gould/Behind Bars |
| 48 | Hi-Mid Tom | D5 | normal | up | — | house | house; SMuFL/Gould/Behind Bars |
| 49 | Crash Cymbal 1 | A5 | x | up | — | standard | GM1/GM2 |
| 50 | High Tom | E5 | normal | up | — | house | house; SMuFL/Gould/Behind Bars |
| 51 | Ride Cymbal 1 | F5 | x | up | — | standard | GM1/GM2 |
| 52 | Chinese Cymbal | B5 | triangle | up | — | house | house; SMuFL/Gould/Behind Bars |
| 53 | Ride Bell | F5 | diamond | up | — | standard | GM1/GM2 |
| 54 | Tambourine | C6 | x | up | — | house | house; SMuFL/Gould/Behind Bars |
| 55 | Splash Cymbal | C6 | triangle | up | — | house | house; SMuFL/Gould/Behind Bars |
| 56 | Cowbell | B5 | diamond | up | — | house | house; SMuFL/Gould/Behind Bars |
| 57 | Crash Cymbal 2 | A5 | x | up | 49 | standard | GM1/GM2 |
| 58 | Vibraslap | C6 | circle-x | up | — | standard | GM1/GM2 |
| 59 | Ride Cymbal 2 | F5 | x | up | 51 | standard | GM1/GM2 |
| 60 | Hi Bongo | B5 | normal | up | — | house | house; SMuFL/Gould/Behind Bars |
| 61 | Low Bongo | C6 | normal | up | — | house | house; SMuFL/Gould/Behind Bars |
| 62 | Mute Hi Conga | D6 | normal | up | — | house | house; SMuFL/Gould/Behind Bars |
| 63 | Open Hi Conga | D6 | x | up | — | house | house; SMuFL/Gould/Behind Bars |
| 64 | Low Conga | D6 | triangle | up | — | house | house; SMuFL/Gould/Behind Bars |
| 65 | High Timbale | D6 | diamond | up | — | house | house; SMuFL/Gould/Behind Bars |
| 66 | Low Timbale | D6 | cross | up | — | house | house; SMuFL/Gould/Behind Bars |
| 67 | High Agogo | D6 | circle-x | up | — | house | house; SMuFL/Gould/Behind Bars |
| 68 | Low Agogo | B5 | cross | up | — | house | house; SMuFL/Gould/Behind Bars |
| 69 | Cabasa | C6 | cross | up | — | house | house; SMuFL/Gould/Behind Bars |
| 70 | Maracas | D6 | square | up | — | house | house; SMuFL/Gould/Behind Bars |
| 71 | Short Whistle | C6 | diamond | up | — | house | house; SMuFL/Gould/Behind Bars |
| 72 | Long Whistle | C6 | square | up | — | house | house; SMuFL/Gould/Behind Bars |
| 73 | Short Guiro | C6 | slash | up | — | house | house; SMuFL/Gould/Behind Bars |
| 74 | Long Guiro | B5 | slash | up | — | house | house; SMuFL/Gould/Behind Bars |
| 75 | Claves | B5 | square | up | — | house | house; SMuFL/Gould/Behind Bars |
| 76 | Hi Wood Block | B5 | x | up | — | house | house; SMuFL/Gould/Behind Bars |
| 77 | Low Wood Block | A5 | triangle | up | — | house | house; SMuFL/Gould/Behind Bars |
| 78 | Mute Cuica | A5 | diamond | up | — | house | house; SMuFL/Gould/Behind Bars |
| 79 | Open Cuica | A5 | circle-x | up | — | house | house; SMuFL/Gould/Behind Bars |
| 80 | Mute Triangle | A5 | cross | up | — | house | house; SMuFL/Gould/Behind Bars |
| 81 | Open Triangle | A5 | square | up | — | house | house; SMuFL/Gould/Behind Bars |
| 82 | Shaker | A5 | slash | up | — | house | house; SMuFL/Gould/Behind Bars |
| 83 | Jingle Bell | D6 | slash | up | — | house | house; SMuFL/Gould/Behind Bars |
| 84 | Belltree | A5 | normal | up | — | house | house; SMuFL/Gould/Behind Bars |
| 85 | Castanets | G5 | normal | up | — | house | house; SMuFL/Gould/Behind Bars |
| 86 | Mute Surdo | A3 | normal | down | — | house | house; Gould/Behind Bars (low surdo) |
| 87 | Open Surdo | G3 | normal | down | — | house | house; Gould/Behind Bars (low surdo) |

## Open and closed hi-hat markers

An open hi-hat is an ordinary x notehead plus a small marker, not a different
notehead. The x head follows the note's duration (`noteheadXWhole` for a whole,
`noteheadXHalf` for a half, `noteheadXBlack` for a quarter or shorter). The
marker is a SMuFL pictogram:

| Model notehead | Marker | SMuFL name | Size |
| --- | --- | --- | --- |
| `x-open` | open ring | `pictOpen` (U+E7F8, description "Open") | 0.35 of the glyph's normal size |
| `x-half-open` | half-open | `pictHalfOpen1` (U+E7F6) | 0.35 |
| `x-half-open-2` | half-open (Weinberg) | `pictHalfOpen2` (U+E7F7) | 0.35 |
| `x-closed` | closed / muted | `brassMuteClosed` (U+E5E5, description "Muted (closed)") | 0.35 |

The source is the SMuFL 1.4 percussion pictogram range and the Bravura
`glyphnames.json`/`Bravura.json` metadata committed under
`third_party/bravura`. The size is chosen to sit in the staccato-dot family
(Bravura `articStaccatoAbove` is 0.336 staff spaces across; `pictOpen` at 0.35
is 0.400 staff spaces). The marker is centred on the x head's ink centre, with
a fixed gap above the head. When the stem goes up, or the note is beamed or
flagged, the marker sits above the stem/beam/flag instead, so it cannot cover
the stem or break beam grouping.

Regenerate with `npm run mapping:update`; `test/mapping-audit.test.mjs`
fails when this table drifts.
