export const DRUM_PADS = [
  { key: "kick", label: "Kick", notes: [35, 36] },
  { key: "snare", label: "Snare", notes: [37, 38, 39, 40] },
  { key: "hat", label: "Hi-Hat", notes: [42, 44, 46] },
  { key: "tom", label: "Tom", notes: [41, 43, 45, 47, 48, 50] },
  { key: "crash", label: "Crash", notes: [49, 52, 55, 57, 58] },
  { key: "ride", label: "Ride", notes: [51, 53, 59] },
  { key: "perc", label: "Perc", notes: [] },
];

const PAD_BY_NOTE = new Map(DRUM_PADS.flatMap((pad, index) => pad.notes.map((note) => [note, index])));

export function drumPadFor(midiNote) {
  return PAD_BY_NOTE.get(midiNote) ?? 6;
}

export function drumHitsFromEvents(events) {
  return events
    .filter((event) => event.type === "note-on" && Number.isFinite(event.midiNote) && event.midiNote >= 35 && event.midiNote <= 81)
    .map((event) => ({ timeSeconds: event.timeSeconds, padIndex: drumPadFor(event.midiNote), velocity: event.velocity ?? 0.8 }))
    .sort((left, right) => left.timeSeconds - right.timeSeconds || left.padIndex - right.padIndex);
}

export function activeDrumPads(hits, timeSeconds, windowSeconds = 0.28) {
  const intensities = DRUM_PADS.map(() => 0);
  for (const hit of hits) {
    const age = timeSeconds - hit.timeSeconds;
    if (age < 0 || age >= windowSeconds) continue;
    intensities[hit.padIndex] = Math.max(intensities[hit.padIndex], (1 - age / windowSeconds) * hit.velocity);
  }
  return intensities;
}
