# Sheet and fixture truth — 2026-12-06

Base: `main 3cac26c6`. Scope: `Website/Notation/` only. Every change has a test
that failed on the old fixture before the fix. No tolerance was widened.

## A. Stale fixtures

- The percussion sheet was a stale Guitar Pro render. It carried
  `brassMuteOpen` and had no GM 35–87 review. It now renders the synthetic
  `percussionReviewScore()` fixture with duration variants and the small
  `pictOpen` open-hi-hat marker. `test/percussion-sheet.test.mjs` fails on the
  old sheet with "open hi-hat marker is missing: 0" and
  "noteheadXWhole is missing".
- Time-signature digits were 1.5 staff spaces above the staff because the
  direct sheet reused the above-staff placement. Digits and common/cut now sit
  on line 3, and the sheet carries stacked 3/4, 6/8, 12/8, 5/4, 7/8 and 2/2
  examples using the layout's numerator/denominator rule.
  `test/time-signature-sheet.test.mjs` fails on the old sheet with
  "3/4 is missing" and "timeSig0 expected offset".
- Every direct-sheet item now sits on a staff that spans its cell, and its
  caption is below the ink. `test/glyph-sheet-staff.test.mjs` fails on the old
  report with "clefs gClef has no staff".
- Before/after hashes are in `GENERATED_ARTIFACTS.md`.

## B. Placement review

- B1: the staff now spans the cell (`cellWidth - 4`) instead of 16 units.
- B2: every rendered item carries a glyph box, staff box and caption box.
  `test/glyph-sheet-geometry.test.mjs` checks finite boxes, viewBox containment,
  staff containment, caption clearance and the 0.02-space offset.
- B3: stacked time signatures are measured against the layout's own 3/4
  numerator/denominator offsets.
- B4: `GLYPH_VISUAL_REVIEW.md` now has a position section and a per-item offset
  table for all 24 families. Every row states expected offset, observed offset
  and verdict.

## C. Percussion

- `PERCUSSION_SHEET_REVIEW.md` lists all 53 GM keys (35–87) with lane, quarter
  head, expected head, stem, ledger lines, open marker and verdict. All rows
  pass. The x head follows duration: whole → `noteheadXWhole`, half →
  `noteheadXHalf`, quarter/eighth → `noteheadXBlack`.
- `test/percussion-open-hihat.test.mjs` adds the four-beat case: hi-hat+snare in
  voice 1 over a kick in voice 2, every beat with separate stems and no stem
  spanning the other voice. The open hi-hat on beat 3 has exactly one marker.

## D. Oracle

`SOURCE_ORACLE_REPORT.md` compares source XML with the model for clefs, ties,
slurs, tuplets, lyrics and pitched attacks. The remaining 14 rows are
explained in the report: multi-staff clef ordering in the source oracle and
one-slur-per-chord-event counting. Single-staff clef sequences pass, and ties,
tuplets and lyrics now agree.

## E. Public bundle

`Website/Web/Web/notation-engine-public.js` is older than
`dist/browser/notation-engine.js`: 1,963,961 bytes / sha256
`77093010567e18bf...` versus 2,024,113 bytes / sha256 `1f8f46f6cc553fea...`,
first difference at byte 628,049. The workspace rule forbids rebuilding it
without asking, so `STALE_PUBLIC_BUNDLE.md` records the exact difference and the
file is untouched.

## Verification

- `npm test`: 948 tests, 948 pass, 0 fail.
- `npm run typecheck`: pass.
- `npm run build`: pass.
- `npm run glyph:sheets`, `npm run coverage:sheets`, `npm run percussion:snapshot`,
  `npm run glyph:review`, `npm run percussion:review`, `npm run oracle:report`
  all regenerate their committed outputs.
