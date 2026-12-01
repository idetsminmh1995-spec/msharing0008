# Notation Engine — Phase 0 Architecture

## Boundary

The engine owns the flow:

```text
MusicXML source -> parse -> score model -> layout -> SVG
```

Only the orchestration boundary is public at this phase. The parser, score model, geometry/layout, and SVG renderer remain replaceable internal modules.

## Initial module ownership

- `src/index.ts`: public types and pipeline contract.
- `src/parser/`: Phase 1 MusicXML subset parser and diagnostics.
- `src/model/`: Phase 1 instrument-neutral score model.
- `src/layout/`: Phase 2 geometry and spacing.
- `src/render/`: Phase 3 SVG renderer.
- `test/fixtures/`: representative inputs owned by the notation engine only.

The module directories will be added only when their phase starts; this scaffold does not create empty implementation paths.

## Non-goals for this phase

No MusicXML parsing, score mutation, layout algorithm, SVG output, host UI integration, audio, or Video/Writer integration is implemented yet.
