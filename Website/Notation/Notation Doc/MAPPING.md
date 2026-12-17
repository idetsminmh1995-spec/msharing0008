# Percussion mapping

The canonical General MIDI percussion map. Each row is one instrument with one
fixed staff position, one notehead and one stem. The source table
(`DRUM_INSTRUMENTS`) is frozen, and `DRUM_DISPLAY` is derived from it, so a
caller cannot change one instrument's position, notehead or stem on its own.

Regenerate with `npm run mapping:update`; `test/mapping-audit.test.mjs` fails
when this table drifts.

| Key | Instrument | Position | Notehead | Stem |
| ---: | --- | --- | --- | --- |
| 27 | High Q | A5 | x | up |
| 28 | Slap | C5 | normal | up |
| 29 | Scratch Push | B5 | x | up |
| 30 | Scratch Pull | B5 | x | up |
| 31 | Sticks | C5 | x | up |
| 32 | Square Click | C5 | x | up |
| 33 | Metronome Click | C5 | x | up |
| 34 | Metronome Bell | F5 | x | up |
| 35 | Acoustic Bass Drum | F4 | normal | down |
| 36 | Bass Drum 1 | F4 | normal | down |
| 37 | Side Stick | C5 | x | up |
| 38 | Acoustic Snare | C5 | normal | up |
| 39 | Hand Clap | C5 | x | up |
| 40 | Electric Snare | C5 | normal | up |
| 41 | Low Floor Tom | A4 | normal | down |
| 42 | Closed Hi-Hat | G5 | x | up |
| 43 | High Floor Tom | A4 | normal | down |
| 44 | Pedal Hi-Hat | D4 | x | down |
| 45 | Low Tom | B4 | normal | down |
| 46 | Open Hi-Hat | G5 | x-open | up |
| 47 | Low-Mid Tom | B4 | normal | down |
| 48 | Hi-Mid Tom | D5 | normal | down |
| 49 | Crash Cymbal 1 | A5 | x | up |
| 50 | High Tom | D5 | normal | down |
| 51 | Ride Cymbal 1 | F5 | x | up |
| 52 | Chinese Cymbal | A5 | x | up |
| 53 | Ride Bell | F5 | x | up |
| 54 | Tambourine | B5 | x | up |
| 55 | Splash Cymbal | A5 | x | up |
| 56 | Cowbell | B5 | x | up |
| 57 | Crash Cymbal 2 | A5 | x | up |
| 58 | Vibraslap | B5 | x | up |
| 59 | Ride Cymbal 2 | F5 | x | up |
| 60 | Hi Bongo | C5 | normal | up |
| 61 | Low Bongo | A4 | normal | down |
| 62 | Mute Hi Conga | D5 | normal | up |
| 63 | Open Hi Conga | B4 | normal | down |
| 64 | Low Conga | G4 | normal | down |
| 65 | High Timbale | A4 | normal | down |
| 66 | Low Timbale | F4 | normal | down |
| 67 | High Agogo | C5 | x | up |
| 68 | Low Agogo | A4 | x | down |
| 69 | Cabasa | B5 | x | up |
| 70 | Maracas | B5 | x | up |
| 71 | Short Whistle | B5 | x | up |
| 72 | Long Whistle | B5 | x | up |
| 73 | Short Guiro | B5 | x | up |
| 74 | Long Guiro | B5 | x | up |
| 75 | Claves | B5 | x | up |
| 76 | Hi Wood Block | B5 | x | up |
| 77 | Low Wood Block | A5 | x | up |
| 78 | Mute Cuica | B5 | x | up |
| 79 | Open Cuica | B5 | x | up |
| 80 | Mute Triangle | B5 | x | up |
| 81 | Open Triangle | B5 | x | up |
| 82 | Shaker | B5 | x | up |
| 83 | Jingle Bell | B5 | x | up |
| 84 | Belltree | A5 | x | up |
| 85 | Castanets | B5 | x | up |
| 86 | Mute Surdo | F4 | normal | down |
| 87 | Open Surdo | F4 | normal | down |
