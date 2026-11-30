# Glyph system

The engine draws notation with glyphs it defines itself: paths, boxes and
anchors that live in this repository. No artwork, outline, metric table or
anchor set is taken from another font, and no font binary is read to draw.

`Glyph-Inventory.md` is the generated list of every glyph and its state.
This document explains how the pieces fit and what is still missing.

## Layers

| Layer | File | Holds |
|---|---|---|
| design grid | `src/glyphs/original/design.ts` | staff-space unit, primitives, path measurement |
| artwork | `src/glyphs/original/geometry.ts` | one definition per glyph: paths, advance, anchors |
| identity and contract | `src/glyphs/original/index.ts` | registry, measured metrics, provider, SVG output |

The engine's font-metrics contract (`MusicFontMetricsProvider`, from the
N.5 work) is unchanged. The M Sharing provider implements it, so a host
that already selects metrics by font name can select these.

## The grid

One unit is one staff space. A staff space is 250 design units of a
1000-unit em, so a stem is 0.12 spaces (120 units) and a staff line 0.13
(130 units) — the numbers in the source are the numbers a designer would
say out loud.

Paths are written y-up, the convention the existing `GlyphBBox` type uses.
The renderer flips the axis exactly once, in the `<g transform>`; nothing
inside a path knows about screen coordinates.

## Metrics are measured, not copied

A glyph's ink box is computed from its own paths: fills contribute their
own bounds, strokes contribute theirs grown by half the stroke width. The
provider returns that measured box, so the metrics cannot drift from the
artwork — there is only one source of truth, and the tests compare the two
independently anyway.

Anchors (stem attachment, notehead centre, staff reference) are declared,
because a stem's attachment point is a design decision rather than a
consequence of the outline. They are not trusted blindly: a test asserts
every declared anchor sits inside its glyph's ink.

## SMuFL is a label, not a source

A glyph may carry a `smuflName` so a host can map its own vocabulary onto
these glyphs. It carries no codepoint, and the provider returns an empty
`char` on purpose: these glyphs are geometry, and asking a font for the
character would reintroduce the dependency the system exists to remove.

## Missing glyphs are reported, never faked

A planned glyph has no paths. Asking for one returns `undefined` from the
provider and `GLYPH_NOT_DRAWN` from `missingOriginalGlyphDiagnostic`, which
distinguishes "planned but not drawn" from "no such glyph". Nothing is
drawn in its place: a plausible-looking wrong notehead is worse than a
reported gap.

## Determinism

Path data is literal strings, numbers are rounded to three decimals, and
size is a transform. The same glyph at the same size produces the same
bytes on every run, which is what makes the SVG snapshots meaningful and
what lets a host cache by glyph id plus size.

## Working on it

```
npm run glyphs        # regenerate Glyph-Inventory.md
npm run glyphs:check  # fail if the document and the definitions disagree
npm test              # includes test/unit/glyph-system.test.js
```

`glyphs:check` runs as part of `npm run verify`, so adding a glyph without
regenerating the inventory fails CI rather than quietly going unnoticed.

## Where this stands

Drawn (34): G, F, C and percussion clefs; filled, half, whole, double
whole, x, diamond, triangle and slash noteheads; whole through sixteenth
rests; five accidentals; eighth and sixteenth flags; staccato, tenuto,
accent and fermata; single, double, repeat and final barlines; the
augmentation dot.

Planned (9): octave-transposing clef, cluster notehead, thirty-second rest
and flag, microtonal accidental, marcato, trill, time-signature digits and
common time.

Not applicable (2): slurs and tuplet brackets are fitted spans, not
stamped glyphs.

Still open in Part W: the production renderer still draws through the
bundled third-party font, so the glyphs above are available and tested but
not yet the default drawing path (W.5), and the font has therefore not
been removed from the bundle (W.6). Visual baselines for the new artwork
are also not established yet (W.7).
