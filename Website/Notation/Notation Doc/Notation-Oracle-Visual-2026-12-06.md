# Visual oracle comparison — 2026-12-06

This pass ran the visual half of the alphaTab comparison that
[`ORACLE_FINDINGS.md`](ORACLE_FINDINGS.md) had left open. alphaTab 1.9.0 was
installed only under `/tmp/alphatab-scratch`; it is not a dependency, is not
imported by `src/` or `test/`, and no alphaTab output is committed.

## Method

- Rendered each file headlessly with alphaTab's `ScoreRenderer`, a
  `platform.CssFontSvgCanvas` subclass, and a custom `RenderEngineFactory`
  registered as the `capture` engine. Every `partialRenderFinished` SVG was
  collected.
- Read the same bytes with the engine's `readMusicFile()` and
  `layoutScore()`.
- Matched bars by index, voices by the non-empty voice order, and beats by
  event order. alphaTab beat groups carry `class="b<beatId>"`; glyph names came
  from the Bravura `glyphnames.json` codepoints.
- Compared rests, tie starts (`tieDestination` on the alphaTab model), slur
  starts (`slurDestination`), tuplets, stem direction, and accidentals.
- Stem direction was read from the SVG stem `<rect>` whose x matches a
  notehead and whose y range touches that notehead. Stems the source states
  with `<stem>` were excluded from the comparison, because alphaTab's MusicXML
  importer does not preserve them.

Files compared:

| File | Shape | Result |
| --- | --- | --- |
| `musicxml/round3-band-orchestra.musicxml` | 4 parts, 2 bars | no disagreement in rests, ties, slurs, tuplets or unstipulated stems |
| `musicxml/wolf-das-staendchen.mxl` | 2 parts, 3 staves, 24 systems | tie-stop accidentals repeated by the engine; no other confirmed key |
| `guitarpro/tuplets.gp5` | 1 track, 2 bars | engine engraved a placeholder rest voice that alphaTab drops |
| `guitarpro/serenade.gp` | 4 tracks, 20 systems | GP stems/accidentals not comparable; see limits |

## Confirmed engine defects, now fixed

### 1. A tie stop repeated its accidental

`wolf-das-staendchen.mxl` measure 23 opens with a C double-sharp tied from the
previous measure. The source writes `<tie type="stop"/>` and no `<accidental>`,
so the accidental is already in force. The engine's per-measure accidental
state reset at the barline and drew the double sharp again; alphaTab omitted
it.

The accidental pass now marks a tone whose tie is a stop and does not
auto-generate an accidental for it, while still recording the pitch in the
accidental state for the notes that follow. An explicit `<accidental>`
(cautionary or otherwise) that the file states on the tie stop is still drawn;
`bantock-old-fisherman.musicxml` and `wolf-das-staendchen.mxl` both carry
`cautionary="yes"` flats/naturals on tie stops, and those pictures are kept.

Regression: `test/accidental-collision.test.mjs` — “a tie stop never repeats
the accidental of the note it continues”. It fails on the old behavior.

### 2. Guitar Pro's reserved second voice became a visible rest

A Guitar Pro 5 file reserves two voices in every bar. When the second voice is
empty, the file still stores one rest beat there. The reader turned that beat
into a quarter rest in voice 2, so the engraving showed an extra rest that is
not in the music. alphaTab drops the voice.

The reader now keeps only voices that contain a non-rest event; if every voice
is rest-only it keeps the first, so a genuinely empty measure still shows its
rest.

Regression: `test/guitarpro-counts.test.mjs` — “Guitar Pro's reserved second
voice is not engraved when it holds only rests”. It fails on the old behavior.

## Keys that the oracle could not verify

- **MusicXML stem direction.** alphaTab does not import `<stem>`. In
  `wolf-das-staendchen.mxl` measure 9 the source says `<stem>up</stem>` for the
  A4 and alphaTab renders a down stem. Once source-stated stems are excluded,
  round3 and wolf have no stem disagreement.
- **Guitar Pro stems and accidentals.** alphaTab's GP import builds its own
  stem/beam model, and its SVG does not expose an unambiguous beat-to-stem
  mapping for TAB staves. The engine's serenade first note is C5 near the top
  of a six-line staff and stems down, which is the conventional direction;
  alphaTab's up stem is not evidence of an engine defect.
- **Accidentals in general.** alphaTab draws accidental glyphs outside the
  `b<beatId>` group, so a generic accidental count from the SVG is not
  trustworthy. Only the tie-stop case above was confirmed by both the source
  and the picture.
- **Beam grouping.** alphaTab's model does not expose its computed beam groups
  and its SVG beam paths are not tied to beat ids, so beam grouping is still
  not compared visually.
- **MuseScore corpus.** alphaTab has no `.mscx`/`.mscz` importer, so those
  files have no visual oracle in this pass.

## Verification

- `npm run build` (TypeScript) passed.
- `node --test test/*.test.mjs` passed **885/885**.
- `test/corpus/expected.json` and `test/corpus/geometry-baseline.json` were
  regenerated for the changed SVGs and the removed placeholder rests.
- The browser bundle `Web/Web/notation-engine-public.js` was not rebuilt in
  this pass.
