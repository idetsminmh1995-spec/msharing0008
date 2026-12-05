# M Sharing Video Engine — Documentation

## Cross-engine architecture contract — approved 2026-12-06

Video Engine is a downstream consumer of Notation Engine. For Drum Video, the selected MusicXML must be interpreted by Notation Engine. Notation Engine output provides the notation shown in the reserved Video Area and the score/timing meaning that Sound Engine uses to produce audio.

```text
MusicXML → Notation Engine → notation in Video Area
                         └→ score/timing → Sound Engine → audio
```

Video Engine owns composition, frame timing, preview/export, encoding, and download. Web owns the user-facing Create Video controls and orchestration. Writer Engine owns authoring UI in Notation Lab. No downstream component should implement a parallel MusicXML parser, score model, notation renderer, or conflicting timing policy.

The current Web Drum Studio metadata parser and visual preview scaffold are transitional. They do not yet implement the final Notation Engine-driven notation overlay, Sound Engine-driven audio, or generated video export. Those remain the next integration work.
