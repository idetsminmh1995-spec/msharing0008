# MuseScore tpc octave accounts for the alteration

## Problem

`tpcToPitch()` in `Website/Notation/Notation Engine/src/read/musescore.ts`
took the octave straight from the sounding MIDI number:

```ts
const octave = Math.floor(midi / 12) - 1;
```

The MuseScore `<tpc>` element names the written pitch, while `<pitch>` is the
sounding MIDI number. When the alteration crosses a C boundary the two
disagree by an octave:

| Written | tpc | MIDI | Old read | Old playback | Correct |
| --- | --- | --- | --- | --- | --- |
| Cb4 | 7 | 59 | Cb3 | 47 | Cb4 / 59 |
| B#3 | 26 | 60 | B#4 | 72 | B#3 / 60 |

## Fix

```ts
const octave = Math.floor((midi - alter) / 12) - 1;
```

The alteration is removed before the octave is taken, so the written octave
and the sounding MIDI number agree. Playback reads the corrected pitch, and
`exportMusicXml()` writes the corrected `<step>/<alter>/<octave>`.

## Coverage

`test/read-formats.test.mjs` adds a synthetic MuseScore file with Cb4 and B#3
and asserts:

- the written pitches are `{ C, -1, 4 }` and `{ B, 1, 3 }`;
- `buildPlaybackTimeline()` emits MIDI 59 and 60;
- the exported MusicXML contains `<alter>-1</alter><octave>4</octave>` and
  `<alter>1</alter><octave>3</octave>`.

Six of the eight MuseScore corpus files changed, matching the reported six:

- `beethoven-bitten.mscx`
- `beethoven-die-liebe-des-naechsten.mscx`
- `beethoven-vom-tode.mscx`
- `wolf-der-musikant.mscx`
- `wolf-der-soldat-ii.mscx`
- `wolf-verschwiegene-liebe.mscx`

`npm run corpus:update` regenerated their SVG/page hashes after
`corpus-semantics.test.mjs` passed. The other two files had no altered note
crossing a C boundary.

## Verification

- `npm run verify` — **466/466** tests pass
- Browser bundle: `notation-engine-public.js?v=e676be13f0af`
- Cache keys updated in `create-video.html` and `notation-editor.html`
