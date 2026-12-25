# Percussion open hi-hat, voice stems and field diagnostics

Work record for the percussion notation pass on 2026-12-06. It records what
was written and what the tests measure; the lane table itself stays in
[`PERCUSSION_MAPPING.md`](PERCUSSION_MAPPING.md).

## Completed

- **A1 — x noteheads follow duration.** `x-open` and the other x families use
  `noteheadXWhole` / `noteheadXHalf` / `noteheadXBlack` by written duration,
  for a note and for every chord tone.
- **A2 — open hi-hat marker.** The open state is the x head plus a small SMuFL
  `pictOpen` ring above the head. Half-open and closed states use their own
  SMuFL pictograms. The marker sits above the stem, beam or flag when the stem
  goes up, so it never covers the stem or breaks a beam group.
- **A3 — beamed 16th.** An open 16th in a beamed group clears the beam and the
  group stays intact.
- **B1 — separate voice stems.** Two voices at one onset keep separate stem
  lines. When their stems would coincide and overlap, the higher voice moves
  to the other edge of its notehead. A down-stem voice no longer merges into a
  single continuous line with another down-stem voice.
- **B2 — one note column.** All voices at an onset share the same notehead x.
  Unison pitches in two voices stay two events and two noteheads.
- **B3 — sounding-key lane resolution.** A tone without a notehead is resolved
  from its sounding GM key first, then from the written lane table. The chord
  event's notehead is never used for a tone.
- **C1 — Writer adapter conformance.** The Writer `score-adapter.js` and the
  equivalent MusicXML produce the same noteheads, stems and open-hi-hat
  markers.
- **C2 — derived and missing fields are reported.** `PERC_FIELD_DERIVED` names
  the field and whether the sounding key or the lane table supplied it;
  `PERC_FIELD_MISSING` reports a field that cannot be resolved instead of
  guessing it.
- **C3 — dropped notes are reported.** A malformed `<unpitched>` note is
  dropped with `MUSICXML_PERCUSSION_DROPPED_EVENT`, naming the event and the
  missing display field or invalid range. The good notes in the measure
  survive.

## Tests

`Notation Engine/test/percussion-open-hihat.test.mjs` holds one test per item
above. The lane-table audit is `test/drum-render-audit.test.mjs`; its
expectation follows the sounding key when the source event carries one, and
the written lane otherwise. `test/mapping.test.mjs` and
`test/read-musicxml.test.mjs` cover the parser and mapping sides.

## Diagnostics

`PERC_FIELD_DERIVED`, `PERC_FIELD_MISSING` and
`MUSICXML_PERCUSSION_DROPPED_EVENT` are in
[`DIAGNOSTICS.md`](DIAGNOSTICS.md). The catalogue is regenerated with
`npm run diagnostics:update`.

## Open limits

- The written `(step, octave)` lane is ambiguous for instruments that share a
  position (for example the G5 hi-hat family). Without a sounding key or an
  explicit notehead the engine cannot choose between them; it reports
  `PERC_FIELD_MISSING` rather than picking one silently.
- A beamed stem is not moved by the B1 separation rule, because moving one
  stem would detach it from its beam. Two voices with identical beams remain a
  separate engraving decision.
