# MIDI scope and notation boundary

MIDI is event and timing data, not notation. The Notation Engine reads Standard
MIDI Files into a `MidiFile` so a host can inspect, play, or map them. It does
not silently turn MIDI into a `Score`, and it does not infer spelling, voices,
beaming, clefs, or engraving.

## Supported

- Standard MIDI File format 0 and format 1.
- Ticks-per-quarter-note division.
- Tracks with names, channel prefixes, end ticks, event counts, and note counts.
- Variable-length delta times and running status.
- Tempo meta events (0x51), time signatures (0x58), key signatures (0x59),
  markers (0x06), and track names (0x03).
- Channel events:
  - note on / note off, including note-on velocity 0 as note off;
  - program change;
  - controller changes, including bank select (CC 0/32) and all-notes-off
    (CC 120/123);
  - overlapping notes on the same pitch (FIFO pairing).
- Program and bank identity captured on each note at note-on time.
- Note ticks and absolute seconds. Tempo changes are integrated across a note's
  span.
- Stable note IDs derived from track, channel, pitch, start tick, and occurrence.

## Reported, not represented

- SysEx content (`SYSEX_NOT_REPRESENTED`).
- Pitch bend (`PITCH_BEND_NOT_REPRESENTED`).
- Polyphonic and channel aftertouch (`AFTERTOUCH_NOT_REPRESENTED`,
  `CHANNEL_AFTERTOUCH_NOT_REPRESENTED`).
- Text, lyric, cue, and instrument-name meta events
  (`TEXT_META_NOT_REPRESENTED`).
- Unknown meta events (`UNSUPPORTED_META_EVENT`).

Controllers are recorded as data. Sustain (CC 64) is not applied to note
lengths; the host may interpret it.

## Rejected

- MIDI format 2 (`UNSUPPORTED_MIDI_FORMAT`).
- SMPTE time division (`UNSUPPORTED_SMPTE_DIVISION`).
- Missing/truncated headers or tracks (`TRUNCATED_MIDI`).
- Invalid running status, data bytes, or tempo values (`MALFORMED_MIDI`,
  `INVALID_MIDI_TEMPO`).
- Inputs above the configured byte, track, event, or tick limits
  (`INPUT_TOO_LARGE`, `MIDI_TRACK_LIMIT_EXCEEDED`,
  `MIDI_EVENT_LIMIT_EXCEEDED`, `MIDI_TICK_LIMIT_EXCEEDED`).

## Timing

- `ticksPerQuarter` comes from the header.
- A tempo is microseconds per quarter note; the default is 500,000 (120 BPM)
  with `DEFAULT_MIDI_TEMPO`.
- Each tempo/time/key/program/controller/marker event carries `tick` and
  absolute `time` in seconds. Notes carry `startTick`/`endTick` and
  `startTime`/`endTime`/`duration`.
- Seconds are rounded to 9 decimal places.
- Note pairing is FIFO for overlapping notes on the same track/channel/pitch.
  An unmatched note off is `UNMATCHED_NOTE_OFF`; a note still open at the track
  end is closed at the track end and reported as `UNTERMINATED_NOTE`.

## API

```ts
readMidiFile(bytes: Uint8Array, options?: ReadOptions): ReadResult
readMusicFile(input: Uint8Array | string, options?: ReadOptions): ReadResult
```

`readMusicFile` detects `MThd` by content. A MIDI result has
`format: "midi"`, `container: "binary"`, `fidelity: "event-timing"`,
`midi: MidiFile`, and no `score`.

## Boundary

The MIDI reader imports nothing from the Sound Engine, WebAudio, audio, DOM, or
network. It returns data only. MIDI-to-notation policy belongs to the host:
choosing a clef, spelling an accidental, assigning a voice, quantizing, and
deciding how a controller should affect playback are host decisions.
