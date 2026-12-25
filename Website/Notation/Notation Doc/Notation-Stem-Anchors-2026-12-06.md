# Stem, flag, beam and ledger anchors

Date: 2026-12-06. Scope: `Website/Notation/Notation Engine/`.

## What changed

- Stems attach at the notehead's own SMuFL anchor instead of its bounding-box
  edge. An up-stem uses `stemUpSE`, a down-stem uses `stemDownNW`; the stored
  stem x is the centre, half of Bravura's `stemThickness` inside the anchor.
  `noteheadXBlack` now ends at `y - 0.444` for an up-stem, not at the head
  centre.
- The stem head is the chord's stem-side head. When two heads tie on that edge
  (an ordinary chord), the bottom head owns an up-stem and the top head owns a
  down-stem. A displaced second is therefore attached after its own shift.
- Stem length is 3.5 staff spaces from the anchor, so the tip moves by the
  anchor offset. Cue and grace stems scale the anchor, thickness and length
  together.
- Beams use the same anchor for each stem's x and for the stem end at the
  beam. The beam still spans the group; its ends sit on the first and last
  stems, not on the notehead boxes.
- Flags use `stemUpNW` / `stemDownSW`. Their left edge meets the stem's right
  edge, so a moved stem carries its flag without a gap.
- Shared percussion stems choose the anchor from the combined head set, not
  from the first event.
- Ledger lines use Bravura's `legerLineExtension` (0.4 spaces) past the
  notehead's own bbox, so X, diamond, triangle and slash heads get their real
  width instead of a fixed one.
- `noteheadNull` has no Bravura bbox or anchor. It takes the documented
  fallback (the bbox edge at the head centre) and emits
  `STEM_ANCHOR_FALLBACK`; no other head in the table needs the fallback.

The open hi-hat ring keeps its existing convention: centred over the
notehead, not the stem-side edge, with a 0.2-space clearance from the stem or
beam measured by the percussion tests.

## Measurements

| Fact | Value | Source |
| --- | --- | --- |
| `noteheadBlack` `stemUpSE` | `[1.18, 0.168]` | Bravura `glyphsWithAnchors` |
| `noteheadXBlack` `stemUpSE` | `[1.16, 0.444]` | Bravura `glyphsWithAnchors` |
| Stem thickness | 0.12 spaces | Bravura `engravingDefaults.stemThickness` |
| `legerLineExtension` | 0.4 spaces | Bravura `engravingDefaults` |
| Flag anchors | `stemUpNW [0,-0.04]`, `stemDownSW [0,0.132]` | Bravura `glyphsWithAnchors` |

## Tests

- `test/stem-anchor.test.mjs` covers every notehead glyph (normal, X, plus,
  diamond, arrows, circled, triangle, slash, square, null, circle-X and shape
  notes) at quarter/eighth/sixteenth, both stem directions and normal/cue
  scale. It also checks the X head's exact 0.444 anchor, the drawn stem
  rectangle against the head bbox, ledger extents and the percussion GM
  35-87 plus 16th-groove junctions.
- `test/stem-geometry.test.mjs`, `test/flag-geometry.test.mjs`,
  `test/chord-seconds.test.mjs`, `test/engraving-quality.test.mjs` and
  `test/p0-accuracy-benchmark.test.mjs` were restated from "stem x equals the
  head edge" to "stem centre is half a stroke inside the anchor" and from
  "stem y equals the head centre" to "stem y equals the anchor".
- `test/percussion-open-hihat.test.mjs` now measures the 0.2-space gap above
  the beam top and the flag at the stem's right edge.

## Regenerated artifacts

`glyph:sheets`, `coverage:sheets`, `percussion:snapshot`, `glyph:review`,
`percussion:review`, `corpus:update`, `corpus:geometry`, `api:surface` and
`diagnostics:update` were re-run after the geometry change. The golden layout
and SVG hashes in `test/hardening.test.mjs` and the corpus baselines moved
with the stems; no hand-edited geometry was substituted.

Two reviewed overlap ceilings moved by one each: `accidental|flag` 6 -> 7 and
`dot|flag` 4 -> 5. Both are cue-size flag tails that now reach the next
accidental or dot because the stem is 3.5 spaces from the anchor rather than
3.33 from the head centre. The allow-list reasons record the cause; the
geometry itself was not loosened.

## Verification

`npm run typecheck`, `npm run build` and `npm test` are green: 951 tests pass.
`npm run build:browser` was deliberately not run, per the standing rule about
`Web/notation-engine-public.js`.
