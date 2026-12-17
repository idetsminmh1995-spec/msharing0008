# Notation drum lanes — 2026-12-06

## Scope

Give every General MIDI percussion instrument its own lane. This is the
Notation Engine only; Writer, Video and UI logic are not touched.

## Problem

`src/mapping/drums.ts` mapped 61 GM keys onto 14 lanes. Low timbale 66, 86 and
87 all appeared on the kick lane F4; the six toms used three positions; ride,
ride bell and ride 2 shared F5 x; crash, china and splash shared A5 x; and 15
keys shared B5 x.

## Mapping

- **Kit (standard):** kick F4, snare C5, side stick C5 x, closed/open hi-hat
  G5, pedal hi-hat D4, ride F5, ride bell F5 diamond, crash A5, high tom E5,
  hi-mid tom D5, low-mid tom B4, low tom A4, high floor tom G4, low floor tom
  E4.
- **Six-tom split (house convention):** 50 E5, 48 D5, 47 B4, 45 A4, 43 G4,
  41 E4. F5 is reserved for the ride, C5 for the snare and F4 for the kick.
  Wikipedia's "Percussion notation" says non-pitched notation is less
  standardized, and its six-tom picture is labelled a possible legend; it is
  not a single published standard. That picture uses F5, E5, D5, B4, A4 and
  G4. Keeping the ride on F5 and the kick on F4 gives this table E5, D5, B4,
  A4, G4 and E4 for the six toms. The table records the choice as a house
  convention rather than a standard.
- **Auxiliary/Latin 60-87:** ledger lanes outside the kit (60-85 above the
  staff, 86-87 below), with x, diamond, triangle, cross, circle-x and square
  noteheads so each instrument is distinct. Ride bell is F5 diamond; china is B5 triangle; splash is C6
  triangle; tambourine is C6 x; cowbell is B5 diamond.
- **GM2 effects 27-34:** low ledger lanes A3/G3 with distinct noteheads.
- **Aliases:** 36 -> 35, 40 -> 38, 57 -> 49, 59 -> 51. Aliases share the
  target's lane and are marked in `MAPPING.md`.
- **Reverse mapping:** `drumKeyForPitch` checks the exact lane first, so every
  written lane resolves to one instrument. `DRUM_KEY_PREFERENCE` supplies the
  canonical key when a file gives no notehead.
- **MusicXML:** an `<unpitched>` note with `<midi-unpitched>` now takes its
  written pitch, notehead and stem from the table; the GM key remains the
  sounding pitch.

## Tests

- `test/mapping-audit.test.mjs` (8 tests): completeness, frozen table, display
  derivation, reverse mapping, no shared lane between different instruments
  (GM 35-81 and all GM), kick-only F4, aliases, and the generated `MAPPING.md`.
- `test/mapping.test.mjs`: updated kit/aux expectations and exact-lane reverse
  cases.
- `test/guitar-pro-reader.test.mjs`: the GP5 percussion fixture now reads the
  first event on the A3 x lane.
- `test/corpus/expected.json`: only `guitarpro/percussion-all.gp5` changed.

## Verification

- Before/after sample rendered with toms, ride/ride bell, crash/china/splash,
  Latin and surdo keys; checked by eye before regenerating the corpus baseline.
- `npm run verify` passes **529/529** tests.
