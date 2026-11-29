# src/geometry

Pure functions only -- no SVG, no DOM. Staff-position math, glyph metrics,
beam-slope calculation, spacing/formatting math. Everything here is
unit-testable without rendering anything.

Each notation element's _geometry_ lives here; the matching _drawing_
lives in src/render. The measurements themselves come from
`src/notation-defaults/engraving-style.ts`.

`staff.ts`: `computeStaffGeometry(numLines)` -- staff line y-positions for
any line count (1-6+), bottom line always at y=0. The places that still
assume five lines are tracked in `../Notation Plan/PLAN.md` Part F.

`span.ts`: the one place a marking that runs left to right is measured.
`SpanEnds` (`startX`/`endX`) is what a tie, a slur, a hairpin, a tuplet
bracket, a pedal line, a lyric extender and a slide all have in common;
`HorizontalSpan` adds the `y` those that run at one height share.
`spanWidth()` and `spanHasWidth()` answer "how wide" and "is there ink"
for every one of them, and `splitSpanAcrossSystems()` decides where a span
that runs off one system and back in on the next is cut -- so a fix to the
split fixes every marking at once.

`arc.ts`: the tapered lens -- the one curve shape in the engine. A tie and
a slur are different musical ideas drawn with the same curve, so they
share `ArcShape` (a `HorizontalSpan` plus the `side` it bulges to and the
`bulgeHeight` it reaches) and `computeArcShape()`. Their names stay, and
so do their height rules: `computeTieShape` and `computeSlurShape` each
compute `bulgeHeight` their own way and pass it in.
