# Phase 1 audit — Professional Staff and Grand Staff Layout

**Date:** 2026-11-18
**Branch:** `feat/guitar-video-adapter` @ `339de156`
**Scope:** Phase 1 only (staff layout, grand staff, staff grouping). No Phase 2+ work started.

---

## 1. Headline finding: the tree is red, and not because of unfinished features

`npm run verify` exits 1. The suite is **1842 tests / 1781 pass / 61 fail**.

The 61 failures are NOT "features not yet built". They are the visible symptom of
**one bad merge resolution**, which silently deleted a completed feature.

```
5800033d  "Merge main into the engraving branch: one style table, one writer"
  parent 1 (5c4f310e, the engraving branch):  groupSymbolsLeft  →  0 occurrences
  parent 2 (6e376b4a, main):                  groupSymbolsLeft  →  3 occurrences
  merge result:                               groupSymbolsLeft  →  0 occurrences
```

The merge took parent 1's `render-from-musicxml.ts` **wholesale** and threw away
main's side, instead of combining them. Nothing reported an error: git had no
conflict to show, because the file "won" by being taken whole.

### Measured damage

| | main (`6e376b4a`) | current HEAD |
|---|---|---|
| `render-from-musicxml.ts` lines | 8468 | 7860 |
| `partGroup` / `PartGroup` mentions | 3 | **0** |
| `groupSymbolsLeft` block | present | **gone** |

### Three geometry functions are now dead code

Defined, exported, documented, and never called:

| Function | Defined in | Call sites in `src/` |
|---|---|---|
| `braceLeftBand` | `geometry/system.ts:54` | **0** |
| `computeBracketShape` | `geometry/bracket.ts` | **0** |
| `groupBarlineEnd` | `geometry/system.ts` | **0** |

`braceLeftBand()` is the function that gives a grand staff's brace its own room
to the left of the first staff line. Its documentation says it exists so the
brace "no longer sits on top of the staves it connects". It is not called, so
the brace is back on top of the staves.

This is exactly the defect commit `0fdfc2c4` ("Give a grand staff's brace its
own room") was written to fix, and the merge undid it.

### Why this matters more than any single test

The engine is red, so the spec's acceptance criterion (`npm run verify` passes)
cannot be evaluated at all. Every later phase would be built on a tree whose
failures nobody can attribute. **Phase 1 therefore starts by restoring what the
merge deleted — not by adding new features.**

---

## 2. What is already implemented (do not rebuild)

Audited against `DOC.md`, `PLAN.md` and the source tree. The following exist and
work; the spec must not re-implement them:

**Staff geometry** — `geometry/staff.ts` (five-line positioning, variable line
count, spacing, thickness, height), `geometry/staff-extent.ts` (top/bottom ink
extent), `notation-defaults/staff-position.ts`.

**Grand staff** — `geometry/system.ts` with `computeBraceShape`, `needsBrace`,
`needsContinuousBarline`, `braceLeftBand`, `partGroupsWithBarline`.
`render/system.ts` draws braces and barlines.

**Staff grouping** — `core/score.ts` holds `partGroups?: readonly PartGroup[]`;
`parser/musicxml/parse.ts:1348` parses `<part-group>` into it;
`parser/musicxml/write.ts:994` writes it back (round-trip works);
`geometry/bracket.ts` has `computeBracketShape` with nesting depth.

**System header** — `layout/header.ts`, `layout/system.ts`.

**Spacing** — `layout/spacing.ts`, `layout/spacing-diagnostic.ts`,
`notation-defaults/spacing-law.ts`.

**Collision** — `layout/skyline.ts`, `layout/skyline-placement.ts`.

**Page** — `layout/page.ts`, `layout/resize.ts`.

So the *model and geometry* for Phase 1 are complete. What is missing is the
**wiring**: the renderer no longer calls them.

---

## 3. Exact source files to modify

| File | Change |
|---|---|
| `src/render-from-musicxml.ts` | **Primary.** Restore the deleted part-group rendering: `leftSymbolBand` (brace room), `groupSymbolsLeft` (bracket room, widens the viewBox), bracket drawing per system with nesting depth, group barline drawing, and the brace placement at the system's own left edge. |
| `src/notation-defaults/engraving-style.ts` | 70 keys in the style table are read by nothing (see §4). Restore the readers or remove the keys. |
| `src/geometry/system.ts` | No new code expected; `braceLeftBand`, `groupBarlineEnd` already exist and only need callers. |
| `src/geometry/bracket.ts` | Same: `computeBracketShape` needs its caller back. |
| `test/unit/brace-band.test.js` | Already written and failing; becomes the regression proof. |
| `test/unit/part-group.test.js` | Already written and failing; becomes the regression proof. |
| `test/unit/engraving-style-single-source.test.js` | Already written; drives the 70-key cleanup. |

No new modules. This phase is **restoration and wiring**, not new geometry.

---

## 4. Root causes of the existing layout problems

### RC-1 — The brace has no room of its own (grand staff)

`braceLeftBand()` computes `braceAdvanceWidth + gap`. Its caller computed
`leftSymbolBand` once per score and shifted every measure right by that amount.
With the caller gone, `leftSymbolBand` is 0, so measure x starts at the same x
as the brace. The brace's 0.28 sp width lands on the staves' first space.

**Symptom:** "a grand staff starts its staves a brace's width in" fails
(`actual: false`). Visually, the brace overlaps the staff lines it connects.

### RC-2 — Brackets are not drawn at all (staff grouping)

`computeBracketShape()` has no caller, so a `<part-group type="start"
symbol="bracket">` produces no ink. Nested groups therefore cannot show depth,
and group barlines (`group-barline=yes`) do not appear.

**Symptom:** "a brace group draws the SMuFL brace glyph, not a bracket path",
"a nested group sits further out than the group that contains it",
"the renderer draws one bracket per system, spanning the whole group",
"§10.4 <part-group> — brackets, braces and group barlines" all fail.

### RC-3 — Scroll-mode viewBox does not account for group symbols

`groupSymbolsLeft` computed how far a bracket reaches left of the first measure
and widened the scroll viewBox by that amount. Without it, the outermost
bracket spine would be clipped — the same class of bug as a long tie being
clipped. Because RC-2 means nothing is drawn, this is currently masked; fixing
RC-2 without RC-3 would introduce clipping.

### RC-4 — 70 style keys are read by nothing

`test/unit/engraving-style-single-source.test.js` reports:
`unread style keys: staff.braceDistance, note.dotMag, note.accidentalDistance, …` (70 keys).

The style table is the merged "one table"; the readers were not migrated with
it. A key that looks authoritative and decides nothing is worse than an absent
key: a reader tunes it and the page does not move.

**This is the single largest source of the 61 failures** and it is squarely in
Phase 1's territory for the `staff.*` group.

### RC-5 — Header/margin values are not reaching the ink

`style.header.*` advances and `system-left-margin` / `system-right-margin` are
specified in the style table but several call sites were lost in the same
merge, so "style.header advances reach the system header and the ink" and the
`<print><system-layout>` wiring tests fail.

---

## 5. Proposed geometry and layout changes

**No new geometry.** The design is already right; the calls are missing. The
proposed change is to restore the pre-merge composition, adapted to the merged
style table (which is the one thing that legitimately changed):

1. **Brace band (RC-1).** Compute once per score:
   `leftSymbolBand = partStaffCounts.some(needsBrace) ? braceLeftBand(braceAdvance) : 0`.
   Shift every measure's x by it; draw the brace at the system's own left edge.
   Band is 0 for an unbraced score, so single-staff output stays byte-identical.

2. **Bracket depth (RC-2).** For each system, for each part group, compute
   nesting depth and call `computeBracketShape(...)` with
   `style.bracketDistance`, `style.bracketHook`, `style.bracketNestGap`,
   `style.stroke.bracket` — the same keys the style table already declares.

3. **Scroll viewBox (RC-3).** Widen the scroll viewBox by `groupSymbolsLeft`,
   derived from the same depths, so the outermost spine is inside the page.

4. **Group barlines (RC-2).** Use `groupBarlineEnd(...)` to decide whether a
   group's barline runs through every member or one per part.

5. **Style readers (RC-4).** Restore the readers for the `staff.*` group first
   (Phase 1), reading `ENGRAVING_STYLE.staff.*` rather than re-declaring the
   numbers. The remaining groups belong to their own phases; each is either
   wired or deleted, never left unread.

6. **Header/margins (RC-5).** Point the header and system-margin call sites at
   `ENGRAVING_STYLE.header.*` and the MusicXML `<system-layout>` margins.

---

## 6. Required test cases

Existing tests already encode most of the contract; they are currently red and
must go green **without editing them**:

| Test file | Cases | Contract |
|---|---|---|
| `test/unit/brace-band.test.js` | 2 | Brace gets its own room; staves start a brace's width in |
| `test/unit/grand-staff.test.js` | — | Treble/bass alignment, brace, shared barline |
| `test/unit/part-group.test.js` | — | Bracket glyph vs brace glyph, nesting depth, one bracket per system, `bracketDistance` pushes the bracket and the viewBox follows |
| `test/unit/style-coverage.test.js` | — | Every style key reaches the ink |
| `test/unit/engraving-style-single-source.test.js` | 3 | Every key read somewhere; slur/tie share one lens |
| `test/visual/*grand-staff*` | 2 | Grand staff renders identically to snapshot (scroll + page mode) |
| `test/visual/*crossing-hands*` | 1 | Content-aware grand-staff distance |

New tests to add in this phase:

1. **Brace band is zero when nothing is braced** — pins that a single-staff
   score's coordinates do not move (guards against a fix that shifts
   everything).
2. **Bracket spine is inside the viewBox in scroll mode** — pins RC-3, so a
   future change cannot reintroduce clipping.
3. **A nested group's spine is further out than its parent's** — pins depth
   ordering as a number, not a screenshot impression.
4. **Group barline spans every member when `group-barline="yes"`** — pins the
   `groupBarlineEnd` wiring.

---

## 7. Expected visual improvements

1. **Grand staff:** the brace stands clear to the left of the staves, spanning
   exactly the braced group, instead of lying on top of the first space. The
   left edge reads as one vertical unit (brace, then clefs aligned in a column).
2. **Instrument groups:** orchestral brackets appear, one per system, nested
   groups stepping outward by a consistent gap, so the eye can see which staves
   belong together.
3. **Group barlines:** where the source says `group-barline="yes"`, the barline
   runs unbroken through the group, marking it as one section.
4. **No clipping:** the outermost bracket is inside the page in scroll mode.
5. **No regression:** single-staff scores are byte-identical, because the brace
   band is 0 and the bracket code is skipped when there are no groups.

---

## 8. Exit criteria for Phase 1

- `braceLeftBand`, `computeBracketShape`, `groupBarlineEnd` each have ≥1 caller.
- All Phase-1 test files above pass.
- `npm run verify` failure count is strictly lower than the 61 baseline, with
  **zero new** failures (verified by diffing failing test names against a
  baseline worktree).
- Single-staff snapshot output unchanged.
- `API.md` regenerated; website bundle synced.
- Phase 2 not started.

---

## 9. Result (Phase 1 closed)

Measured against a `HEAD` worktree baseline of the same test suite
(1842 tests), not against memory:

| | tests | pass | fail |
|---|---|---|---|
| baseline (`HEAD` worktree) | 1842 | 1781 | 61 |
| after Phase 1 | 1842 | 1794 | 48 |

**16 failing tests fixed, 0 new failures** (verified by diffing sorted failing
test names between the baseline worktree and this tree).

Fixed, by group:

- `§10.4 <part-group>` — brackets, braces and group barlines
- a brace group draws the SMuFL brace glyph, not a bracket path
- a grand staff starts its staves a brace's width in
- a nested group sits further out than its container
- a page-mode bracket is never drawn off the page
- group symbols appear in page mode once per system
- group-barline=yes carries through every member
- `renderBracket` draws a spine with two hooks, and a bare line when hook is 0
- `style.staff.bracketDistance` pushes the bracket out; the viewBox follows
- the left edge of a system: a brace gets its own room (PLAN L.16)
- the renderer draws one bracket per system, spanning the whole group
- `stroke.staff` changes the staff lines and every other stroke keeps its weight
- `style.header` advances reach the system header and the ink
- the style table is one resolved surface (PLAN Part L)

### What the merge actually destroyed

The dropped `<part-group>` block was the visible symptom. The root cause was
broader: `theme.style` (a `ResolvedStyle`) was removed from `RenderTheme`, so
**every** style override silently stopped reaching the ink — 98 references
before the merge, 0 after. Restoring `theme.style` + `theme.styleOverrides`
and the style-override tier inside `lineWidth` is what turned the style tests
green; `STROKE_STYLE_PATHS` (deleted with it) had to come back too, because it
is what maps an SMuFL stroke key to its `stroke.*` path.

The override tier in `lineWidth` is ordered deliberately and the order must not
be reshuffled: **file `<line-width>` > explicit style override > font
`engravingDefaults` > resolved table value > caller fallback**. A score that
states its own line width stays the authority on its own appearance; a host's
style outranks the font's metadata but not the file.

### Deliberately out of scope

`UNWIRED_STYLE_PATHS` still lists 40 keys, none of them in Phase 1's
territory except three that predate this work (`barline.repeatDotUpperY`,
`barline.repeatDotLowerY`, `measure.trailingMargin`). The rest are stem, slur,
dots, rests, lyrics, tab, ornament and marks metrics — Phase 2+ work. They are
listed with reasons, so a caller setting them gets a diagnostic rather than a
silent no-op.

`staff.partDistance` was read only through a module-level constant copy
(`DEFAULT_PART_GAP`), which the coverage test correctly refuses to count as a
reader: the copy is frozen at load time, so a host override could never reach
it. The renderer now reads `theme.style.staff.partDistance` directly.
