# Chord & Lyrics hub and song page — 2026-12-14

## What changed

- The landing view is now only two boxes: Artists and သီချင်းများ.
- Artists opens circular artist boxes. Choosing one shows that artist's songs.
- Songs opens 1:1 square song boxes.
- A song opens its own view with a full-width bottom bar in the footer
  position: fixed to the bottom edge at the footer height. Every control is
  a small icon: play/stop, status dot, volume, Chords toggle and the five
  instrument icons. The old footer is hidden on the song page.
- The chord rack changes with the instrument: guitar/ukulele fretboards,
  bass neck, piano keyboard and violin string tones.
- Playback uses Web Audio chord tones on a bar-based timeline. The chord
  token in the lyric sheet and its card highlight while the chord sounds.
- The KEY box is a select and the BPM box is a number field, so both can be
  changed on the song page. The separate Key/Original row is gone.
- Key change transposes the lyric chords and the chord rack together.

## Files

- `Website/Web/Web/chord-lyrics/index.html`
- `Website/Web/Web/chord-lyrics/chord-lyrics.css`
- `Website/Web/Web/chord-lyrics/chord-lyrics.js`
- `Website/Web/Web/chord-lyrics/chord-lyrics-core.js`
- `Website/Web/test-chord-lyrics.test.mjs`
- `Website/Web/test-chord-lyrics-browser.mjs`

## Verification

- Core: **8/8** tests.
- Browser: two hub boxes, three artists, one artist song, four 1:1 songs,
  guitar → piano → ukulele, chord toggle, key G → A, active highlight,
  volume 35, no page errors.
- Cache keys: `chord-lyrics.css?v=d81d48f8cb94`,
  `chord-lyrics.js?v=5e0e72a96e53`,
  `chord-lyrics-core.js?v=101ebe883f93`.
