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
| artwork, by family | `src/glyphs/original/numerals.ts`, `symbols.ts` | digits; ornaments, articulations, dynamics, techniques, tremolos, grace notes |
| definition type | `src/glyphs/original/types.ts` | the shape every family file returns |
| identity and contract | `src/glyphs/original/index.ts` | registry, measured metrics, provider, SVG output |
| notation mapping | `src/glyphs/original/mapping.ts` | notation vocabulary -> glyph id, or a diagnostic |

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

Every glyph in the inventory is drawn, so `status: 'planned'` is now a
guard rather than a description: the code path and its wording still
exist, and a definition with no paths still returns `undefined` from the
provider and `GLYPH_NOT_DRAWN` from `notDrawnDiagnostic`. Nothing is drawn
in its place: a plausible-looking wrong notehead is worse than a reported
gap.

Glyphs outside the inventory are a different case. A score can still ask
for something nobody has drawn -- `ppp`, a square notehead, an unusual
brass technique -- and those keep coming from the bundled font. That is
deliberate: the font is a floor under the artwork, not a dependency of it,
and `Glyph-Coverage.md` measures exactly how much of a real corpus still
reaches it.

## Notation vocabulary becomes a glyph id in one place

`mapping.ts` is the only boundary between what the parser knows and what
the glyph system knows. Given a note type, a clef sign, an accidental
value, an articulation name, a bar style or a flag count, it answers with
a glyph id -- or with `GLYPH_NOT_DRAWN`, naming the notation it could not
answer for.

Every table is data (`glyphMappingTables()`), so a test walks the whole
table instead of the cases someone remembered: a drawn entry must resolve,
a planned entry must be refused, and no entry may point at an id the
inventory does not hold. A near-neighbour glyph is never substituted --
`marcato` does not quietly become `accent`.

The parser is untouched by this. It gains nothing to know about glyphs,
and the glyph system gains nothing to know about MusicXML.

## Determinism

Path data is literal strings, numbers are rounded to three decimals, and
size is a transform. The same glyph at the same size produces the same
bytes on every run, which is what makes the SVG snapshots meaningful and
what lets a host cache by glyph id plus size.

## Choosing the source at run time

`config.glyphs.source` decides where a music symbol comes from:

| value | drawing path |
|---|---|
| `font` (default) | the bundled SMuFL font, unchanged |
| `original` | this engine's own artwork, glyph by glyph, falling back to the font for anything not in the inventory |

The switch is threaded through every renderer that stamps a glyph, not
only the noteheads: time-signature digits, repeat dots, metronome marks,
accidentals, rests, clefs, flags, articulations and the brace. A test
renders the whole fixture corpus with `original` and fails if any glyph
that has artwork still came from the font -- that check exists because
three renderers (time signatures, repeat dots, metronome marks) had each
built their own local option object and silently kept the font.

## Working on it

```
npm run glyphs:inventory # regenerate Glyph-Inventory.md
npm run glyphs:specimen  # regenerate Glyph-Specimen.svg
npm run glyphs:coverage  # regenerate Glyph-Coverage.md from the fixture corpus
npm run glyphs:check     # fail if any generated glyph document has drifted
npm test                 # includes test/unit/glyph-system.test.js
```

`Glyph-Specimen.svg` is every drawn glyph on one sheet at one size, by
category, with its command count. The failure a glyph system actually
suffers is visual -- a family that does not look like one family -- and
that shows up in the SVG diff of a pull request, not in a number.

`glyphs:check` runs as part of `npm run verify`, so adding a glyph without
regenerating the inventory fails CI rather than quietly going unnoticed.

## Where this stands

Every glyph in the inventory is drawn: 93 glyphs across clefs, noteheads,
rests, accidentals, flags, articulations, ornaments, barlines, time
signatures and the metronome dot. Two entries are marked not applicable
rather than drawn -- a slur and a tuplet bracket are fitted spans, not
stamped glyphs, so there is no artwork to make.

Measured against the 69 MusicXML fixtures in this repository, all 67
distinct glyphs the corpus asks for now come from this engine's own
artwork (`Glyph-Coverage.md`), which is what makes `glyphs.source =
"original"` a complete drawing path for those scores rather than a partial
one.

What the font is still used for, by design:

- dynamic letters other than `ff` and `mf` (`p`, `pp`, `ppp`, `mp`, `sf`, ...)
- notehead shapes outside the inventory (square, rectangle, heavy x-hat
  variants)
- tablature and percussion symbols the fixtures do not exercise

Removing the bundled font from the build is a separate decision and is not
done here: the font is what a host gets if it never opts into the original
artwork, and what covers the cases above.
