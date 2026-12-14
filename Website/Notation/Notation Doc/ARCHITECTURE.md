# Notation Engine architecture

## Boundary

The Notation Engine is a pure library. It owns the score model, readers,
SMuFL/Bravura glyph access, engraving, layout, SVG/layout output, playback
timeline, and score-format writers for a supplied `ScoreDocument`. It does not
import Writer, Sound, Video, DOM, audio, or network code.

```text
Writer -> Notation public API -> { SVG/layout, PlaybackTimeline,
                                  MusicXML/MIDI/JSON } -> Video/Sound/host
```

## Modules

| Module | Responsibility |
|---|---|
| `model` | Canonical score, parts, staves, measures, voices, events, attributes |
| `fraction` | Exact reduced fractions for positions and durations |
| `pitch` / `duration` | Pitch and written-duration values |
| `build` | Validated model builders |
| `validate` | Stable diagnostics for malformed scores |
| `smufl` | Bravura glyph table, metrics, anchors, bounding boxes |
| `engraving` | Note/rest/beam/accidental/mark geometry |
| `layout` | Measure/system/page composition and layout JSON |
| `render` | Deterministic SVG |
| `mapping` | General MIDI instrument profiles, default clefs, written/sounding transposition, and the GM drum table |
| `read` | Format readers; `readScore()` text-or-bytes dispatch |
| `write` | MusicXML, MIDI and JSON writers for a supplied score |
| `edit` | Pure score transformations (`transposeScore`); Writer owns command history |
| `hit-test` | Layout-space note/chord/rest/chord-symbol/measure lookup with stable source IDs |
| `timeline` | Playback timeline |
| `api` | Public entry points and version |

## Glyph policy

- Bravura 1.482 is the only glyph source.
- Glyph names follow SMuFL.
- A missing glyph is a diagnostic, not a silent fallback.
- Writer toolbar icons call the same `glyphSvg()` API.
- Layout and spacing are engine logic; SMuFL does not provide them.

## Output contracts

`LayoutResult` is JSON serializable. `RenderResult` adds SVG, a `sourceMap`
from `sourceId` to the rendered event, the layout, diagnostics, and the public
version. Video may consume either. Sound consumes `PlaybackTimeline` only.

The Writer Editor imports the public reader (`readMusicFile`) and converts the
canonical score to its editing document with `toWriterDocument()`. A host that
needs an interchange file calls `exportMusicXml()`, `exportMidi()` or
`exportScore()` with the canonical score; the engine validates before writing.
Writer owns command history and the output workflow:
`WriterHistory`/`transposeCommand` live in Writer Engine, and PDF/PNG export
plans are built there from the Notation SVG. The Engine keeps only the pure
`transposeScore()`, chord-diagram and `hitTest()` data services; it has no PDF
or PNG writer and no editor undo stack.
