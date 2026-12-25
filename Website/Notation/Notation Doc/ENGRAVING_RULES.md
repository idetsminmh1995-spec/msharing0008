# Engraving rules and sources

This is the short, sourced table behind the engine's default appearance. A
value is either taken from a public specification, taken from the bundled
Bravura metadata, or marked as house style.

| Rule | Value / behaviour | Source |
| --- | --- | --- |
| Staff line thickness | 0.13 staff spaces | Bravura `engravingDefaults.staffLineThickness` |
| Stem thickness | 0.12 spaces | Bravura `engravingDefaults.stemThickness` |
| Stem attachment | `stemUpSE` / `stemDownNW`; the stem centre sits half a stroke inside the anchor | Bravura `glyphsWithAnchors` |
| Stem length | 3.5 spaces from the attachment anchor to the tip | SMuFL stem-length convention |
| Flag attachment | `stemUpNW` / `stemDownSW`; the flag's left edge meets the stem's right edge | Bravura `glyphsWithAnchors` |
| Ledger extension | `legerLineExtension` (0.4 spaces) past the head's own bbox | Bravura `engravingDefaults` |
| Ledger line thickness / extension | 0.16 / 0.4 spaces | Bravura `engravingDefaults.legerLineThickness` and `legerLineExtension` |
| Thin barline | 0.16 spaces | Bravura `engravingDefaults.thinBarlineThickness` |
| Thick barline / thin-thick separation | 0.5 / 0.4 spaces | Bravura `engravingDefaults.thickBarlineThickness` and `thinThickBarlineSeparation` |
| Beam thickness / spacing | 0.5 / 0.25 spaces | Bravura `engravingDefaults.beamThickness` and `beamSpacing` |
| Tie endpoint / midpoint thickness | 0.1 / 0.22 spaces | Bravura `engravingDefaults.tieEndpointThickness` and `tieMidpointThickness` |
| Slur endpoint / midpoint thickness | 0.1 / 0.22 spaces | Bravura `engravingDefaults.slurEndpointThickness` and `slurMidpointThickness` |
| Hairpin thickness | 0.16 spaces | Bravura `engravingDefaults.hairpinThickness` |
| Tuplet bracket thickness | 0.16 spaces | Bravura `engravingDefaults.tupletBracketThickness` |
| Octave line / pedal line thickness | 0.16 spaces | Bravura `engravingDefaults.octaveLineThickness` and `pedalLineThickness` |
| Glyph names, bBox, anchors, advance | SMuFL names and Bravura metrics | SMuFL 1.4 specification and bundled Bravura metadata |
| Accidentals in one column | split when their staff positions differ by less than 2.8 spaces | house style; keeps two accidental glyphs from overlapping |
| First accidental after a header | at least 0.5 spaces right of clef, key and time ink | house style; derived from the measured header ink |
| Grace note size | 0.7 of the parent note | house style, overridable through `note.graceNoteMag` |
| Cue note size | 0.6 of the parent note | house style, overridable through `note.cueNoteMag` |
| Voice clearance | a lower voice's ink stays 0.3 spaces below an upper voice's ink | house style; prevents notehead/stem collisions |
| Chord second | the lower head moves right by one head width instead of sharing a column | house style; follows the conventional second-interval displacement |
| Tab tie | a tie arc is drawn on TAB as well as standard notation | house style; the tie is a duration fact, not a staff-specific mark |
| Tie across a system break | split into one segment per system | house style; the span is cut where the system is cut |
| Percussion notehead | GM drum mapping chooses the SMuFL notehead | General MIDI 1 percussion map and SMuFL unpitched noteheads |
| `<tie>` / `<tied>` | both directions are read; a tie is stored on both notes | W3C MusicXML 4.0, tie and tied elements |
| `<time-modification>` | `actual-notes` / `normal-notes` becomes the tuplet ratio | W3C MusicXML 4.0, time-modification |
| `<transpose>` | applied to sounding pitch only; written notation is unchanged | W3C MusicXML 4.0, transpose |

The engine keeps the values in `src/config/style.ts` (`ENGRAVING_STYLE`), and
the Bravura font's `engravingDefaults` is the source of truth for stroke
thicknesses. A host changes them through `config.style`; a value that is not
understood is reported as `UNKNOWN_CONFIG_FIELD` or `INVALID_CONFIG_VALUE`.
