
## Phase 3Y — Final declared-subset acceptance gate

**Date:** 2026-12-03
**Status:** Complete for the declared, tested MusicXML subset

### Acceptance decision

Phase 3 is complete for the documented subset defined by the importer/exporter implementation and owned fixtures. The gate is closed because the repository now has evidence for deterministic parse → model → export → parse behavior, multi-part/multi-staff/multi-voice timing, supported score metadata and event fields, supported directions and notations, bounded parser recovery, and explicit importer/exporter loss diagnostics.

### Supported subset evidenced by owned tests and fixtures

- `score-partwise` documents with title/work metadata, ordered parts, part names, measures, staff counts, staff-scoped attributes, clefs, key signatures, meters, and measure-level tempo.
- Notes, rests, chords, pitch alterations, written durations, exact onset positions, tuplets, voices, staff routing, ties including per-tone chord ties, articulations, lyrics, and note text.
- Tempo, dynamic, and text directions, including supported placement and arbitrary dynamic/articulation values through `other-dynamics` and `other-articulation`.
- Deterministic MusicXML export with selected divisions, multi-staff voice cursor recovery, forward/backup timing, XML escaping, and stable output for equal documents.
- Source-located warnings/errors for malformed input, unsupported elements/attributes, display-only metadata, timing approximation, staff/voice metadata loss, unsupported tempo units, and exporter downgrade cases.

### Verification evidence

```text
npm run verify  -> pass; 83 passed, 0 failed, 0 skipped
npm run typecheck -> pass
npm run build     -> pass
node --test       -> 83 passed, 0 failed, 0 skipped
git diff --check -> pass
```

Owned evidence includes `phase-1-subset.musicxml`, `phase-1-multistaff.musicxml`, and `phase-3-multipart.musicxml`, plus the MusicXML regression suite's focused malformed-input, loss-diagnostic, timing, direction, notation, and round-trip cases. The final suite is deterministic and runs without DOM, network, audio, or host-application dependencies.

### Explicit fidelity limits

This gate does not claim complete MusicXML 4.0 coverage, byte-for-byte preservation, layout/display preservation, or engine-generated ID preservation. Unsupported constructs remain recoverable where possible and produce stable diagnostics. The current semantic model intentionally does not retain arbitrary MusicXML formatting attributes, note display metadata such as accidental/notehead/type/dots, rest display metadata, direction voice/formatting details, all metronome semantics, nested tuplets, grace notes, visual-only notation beyond the supported subset, or every MusicXML structural/navigation feature. Export timing can be rounded when divisions are capped, and those cases are diagnosed.

Phase 3 is therefore complete as a bounded interchange contract, not as universal MusicXML compatibility. Future expansion belongs to a separately scoped follow-up increment and must add owned semantic fixtures and loss coverage before claiming support.

### Changed files for the final gate

- `Website/Notation/Notation Plan/PLAN.md`
- `Website/Notation/Notation Doc/DOC.md`

### Next step

Proceed to Phase 4 only when its geometry scope is explicitly scheduled; do not treat this Phase 3 gate as completion of engraving, layout, renderer, or advanced notation phases.
