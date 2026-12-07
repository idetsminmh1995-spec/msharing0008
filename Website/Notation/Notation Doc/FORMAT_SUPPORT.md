# Reader format support

**Phase:** 5a — MusicXML and MXL only. Other readers are not claimed yet.

| Format | Status | Declared subset | Known losses |
|---|---|---|---|
| MusicXML `.musicxml` / `.xml` | Supported | partwise, parts, staves, measures, divisions, key, time, clef, notes, rests, chords, voices, backup/forward, type/dots, tuplets, ties, slurs, beams, articulations, ornaments, lyrics, dynamics, directions, tempo, chord symbols, barlines | grace notes are diagnosed and skipped; transpose is diagnosed but not applied to sounding pitch; timewise and non-4/4 divisions are bounded by the same model |
| MXL `.mxl` | Supported | ZIP container, `META-INF/container.xml`, first rootfile, otherwise first `.musicxml`/`.xml` | compressed score must be a partwise MusicXML file |
| MuseScore `.mscx` / `.mscz` | Not yet | — | — |
| ABC | Not yet | — | — |
| MEI | Not yet | — | — |
| MIDI | Not yet | — | — |

## Safe intake

- plain file limit: 20,000,000 bytes
- XML character limit: 5,000,000
- XML element limit: 50,000
- XML depth limit: 200

Malformed input returns diagnostics and never throws. A reader result carries
`format`, an optional `score`, and diagnostics.
