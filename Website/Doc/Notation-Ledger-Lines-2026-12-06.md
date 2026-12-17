# Notation ledger lines — 2026-12-06

## Scope

Fix the missing first ledger line on every note outside the staff. This is the
Notation Engine only; no Writer, Video or UI code is touched.

## Root cause

`src/layout/layout.ts` started the ledger loop one line too far from the staff
and stepped by `2 * lineSpacing`. Ledger lines are one `lineSpacing` apart, so
the first line was skipped and every other line after it was missing.

## Fix

- Above the staff: start at `staffTop - lineSpacing`, step by `lineSpacing`.
- Below the staff: start at `staffTop + lines * lineSpacing`, step by
  `lineSpacing`.

Treble C4 now has one ledger line, A3 two, A5 one and C6 two. A note in the
space just outside the staff (G5 above, D4 below) still has none.

## Verification

- `test/ledger-lines.test.mjs` pins the four counts and the no-line space case.
- The sample `C4, A3, A5, C6` page was rendered before and after and checked by
  eye. Before: C4 0, A3 1, A5 0, C6 1. After: C4 1, A3 2, A5 1, C6 2.
- A real corpus page (`musescore/beethoven-bitten.mscx`) was rendered and
  checked after the fix.
- `npm run corpus:update` was run only after that check. The expected.json diff
  contains only `sha256` and `pageSha256` values; no counts changed.
- Golden layout/SVG hashes updated in `test/hardening.test.mjs`.
- `npm run verify` passes **525/525** tests. Browser bundle hash is
  `d8e3ba5624d9`.
