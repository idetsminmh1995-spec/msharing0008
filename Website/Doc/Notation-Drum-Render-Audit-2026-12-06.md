# Notation drum render audit — 2026-12-06

## Scope

After the drum-lane and open-hi-hat fixes, render every GM drum key 35-81 from
MIDI channel 10 and render a 16th-note groove. Check that each distinct
instrument has its own picture, ledger lines appear where needed, and beams
and stems are correct.

## GM keys 35-81

Each key was rendered as a one-note MIDI score on channel 10 and laid out
through the engine.

- 47 keys produce 47 events and one notehead each.
- 43 distinct picture signatures; the four aliases (36, 40, 57, 59) match
  their target exactly.
- Every note on or beyond a ledger line has the expected ledger line count:
  for example 39/49/52/56/60/68 have 1, 54/55/58/61/62/69/70/76/77 have 2,
  and 67/75 have 5.
- Key 46 draws one `noteheadXBlack` with one `brassMuteOpen` mark above.
- Two contact sheets were rendered and checked: GM 35-59 and GM 60-81.

## 16th groove

Voice 1 has 16 hi-hat 16ths, with a snare chord on beats 2 and 4. Voice 2 has
kick quarter notes on beats 1 and 3.

- Four beam groups, four events per group, two beams each.
- Every voice 1 stem points up; both voice 2 kick stems point down.
- The two snare chords each carry an x hi-hat head and a normal snare head,
  with the chord stem up.
- The groove was rendered and checked by eye.

## Tests

`test/drum-render-audit.test.mjs` pins both checks: unique lanes and ledger
lines for GM 35-81, and the four-group beam/stem/chord contract for the groove.

## Verification

- `npm run verify` passes **532/532** tests.
- No corpus baseline changed in this audit; the baseline from the open-hi-hat
  fix already records the one new `open-hi-hat` mark on
  `guitarpro/percussion-all.gp5`.
