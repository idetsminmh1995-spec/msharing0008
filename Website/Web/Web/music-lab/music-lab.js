import {
  GUITAR_CHORDS,
  GUITAR_TUNING,
  PIANO_CHORDS,
  VIOLIN_CHORDS,
  VIOLIN_TUNING,
  buildMetronomePlan,
  closestGuitarString,
  detectPitch,
  nearestNote,
  noteFrequency,
} from "./music-lab-core.js?v=13b32082abfa";

const state = {
  view: "home",
  audioContext: null,
  selected: { guitar: "C", piano: "C", violin: "C" },
  tuner: { stream: null, source: null, analyser: null, timer: null, running: false },
  metronome: { playing: false, timer: null, beatIndex: 0 },
};

const elements = {
  cards: [...document.querySelectorAll("[data-instrument]")],
  panels: [...document.querySelectorAll("[data-panel]")],
  back: [...document.querySelectorAll("[data-back]")],
  guitarStrings: document.querySelector("[data-guitar-strings]"),
  tunerTarget: document.querySelector("[data-tuner-target]"),
  tunerStart: document.querySelector("[data-tuner-start]"),
  tunerNote: document.querySelector("[data-tuner-note]"),
  tunerFrequency: document.querySelector("[data-tuner-frequency]"),
  tunerCents: document.querySelector("[data-tuner-cents]"),
  tunerNeedle: document.querySelector("[data-tuner-needle]"),
  tunerStatus: document.querySelector("[data-tuner-status]"),
  guitarChords: document.querySelector("[data-guitar-chords]"),
  guitarChordLabel: document.querySelector("[data-guitar-chord-label]"),
  guitarDiagram: document.querySelector("[data-guitar-diagram]"),
  guitarNotes: document.querySelector("[data-guitar-notes]"),
  guitarPlay: document.querySelector("[data-guitar-play]"),
  guitarStatus: document.querySelector("[data-guitar-status]"),
  pianoChords: document.querySelector("[data-piano-chords]"),
  pianoChordLabel: document.querySelector("[data-piano-chord-label]"),
  pianoNotes: document.querySelector("[data-piano-notes]"),
  pianoPlay: document.querySelector("[data-piano-play]"),
  pianoStatus: document.querySelector("[data-piano-status]"),
  pianoKeyboard: document.querySelector("[data-piano-keyboard]"),
  pianoKeyStatus: document.querySelector("[data-piano-key-status]"),
  violinChords: document.querySelector("[data-violin-chords]"),
  violinChordLabel: document.querySelector("[data-violin-chord-label]"),
  violinNotes: document.querySelector("[data-violin-notes]"),
  violinPlay: document.querySelector("[data-violin-play]"),
  violinStatus: document.querySelector("[data-violin-status]"),
  violinStrings: document.querySelector("[data-violin-strings]"),
  violinStringStatus: document.querySelector("[data-violin-string-status]"),
  metronomeBox: document.querySelector("[data-metronome-box]"),
  metronomeBpmNumber: document.querySelector("[data-metronome-bpm-number]"),
  metronomeBpmRange: document.querySelector("[data-metronome-bpm-range]"),
  metronomeMeter: document.querySelector("[data-metronome-meter]"),
  metronomePlay: document.querySelector("[data-metronome-play]"),
  metronomeBeats: document.querySelector("[data-metronome-beats]"),
  metronomeStatus: document.querySelector("[data-metronome-status]"),
  metronomeState: document.querySelector("[data-metronome-state]"),
};

function getAudioContext() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return null;
  if (!state.audioContext) state.audioContext = new AudioContextConstructor();
  void state.audioContext.resume();
  return state.audioContext;
}

function playTone(frequency, duration = 1.4, type = "sine", gainValue = 0.14, delay = 0) {
  const context = getAudioContext();
  if (!context || !Number.isFinite(frequency)) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.03);
}

function playClick(accent = false) {
  const context = getAudioContext();
  if (!context) return;
  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "square";
  oscillator.frequency.value = accent ? 1480 : 980;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(accent ? 0.2 : 0.12, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.07);
}

function playNotes(notes, options = {}) {
  const gap = options.gap ?? 0;
  const duration = options.duration ?? 1.35;
  const type = options.type ?? "triangle";
  notes.forEach((note, index) => {
    const frequency = noteFrequency(note);
    if (frequency) playTone(frequency, duration, type, options.gain ?? 0.12, index * gap);
  });
}

function showView(name) {
  const next = ["guitar", "piano", "violin", "metronome"].includes(name) ? name : "home";
  state.view = next;
  for (const panel of elements.panels) panel.hidden = panel.dataset.panel !== next;
  for (const card of elements.cards) card.classList.toggle("is-active", card.dataset.instrument === next);
  if (next !== "guitar") stopTuner(false);
  if (next !== "metronome") stopMetronome();
  if (next !== "home") document.querySelector(`[data-panel="${next}"]`)?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function createChordButtons(container, chordSet, selected, onSelect) {
  if (!container) return;
  container.replaceChildren(...Object.keys(chordSet).map((chord) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `chord-button${chord === selected ? " is-active" : ""}`;
    button.dataset.chord = chord;
    button.textContent = chord;
    button.addEventListener("click", () => onSelect(chord));
    return button;
  }));
}

function setTunerStatus(message, tone = "") {
  if (!elements.tunerStatus) return;
  elements.tunerStatus.textContent = message;
  elements.tunerStatus.dataset.tone = tone;
}

function renderTunerTargets() {
  if (!elements.tunerTarget) return;
  elements.tunerTarget.replaceChildren(...GUITAR_TUNING.map((string) => {
    const option = document.createElement("option");
    option.value = String(string.string);
    option.textContent = `String ${string.string} — ${string.note}`;
    return option;
  }));
  elements.tunerTarget.value = "6";
}

function markGuitarString(stringNumber) {
  for (const button of elements.guitarStrings?.querySelectorAll("[data-string]") ?? []) {
    button.classList.toggle("is-active", Number(button.dataset.string) === Number(stringNumber));
  }
}

function selectGuitarString(stringNumber, play = true) {
  const string = GUITAR_TUNING.find((entry) => entry.string === Number(stringNumber));
  if (!string) return;
  if (elements.tunerTarget) elements.tunerTarget.value = String(string.string);
  markGuitarString(string.string);
  if (play) playTone(string.frequency, 1.7, "sine", 0.16);
  setTunerStatus(`${string.note} reference tone${play ? " playing" : ""} · ${string.frequency.toFixed(1)} Hz.`);
}

function renderGuitarStrings() {
  if (!elements.guitarStrings) return;
  elements.guitarStrings.replaceChildren(...GUITAR_TUNING.map((string) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "string-button";
    button.dataset.string = String(string.string);
    const note = document.createElement("strong");
    note.textContent = string.note;
    const detail = document.createElement("small");
    detail.textContent = `String ${string.string} · ${string.frequency.toFixed(1)} Hz`;
    button.append(note, detail);
    button.addEventListener("click", () => selectGuitarString(string.string));
    return button;
  }));
  markGuitarString(6);
}

function stopTuner(announce = true) {
  if (state.tuner.timer !== null) window.clearInterval(state.tuner.timer);
  state.tuner.timer = null;
  state.tuner.running = false;
  for (const track of state.tuner.stream?.getTracks() ?? []) track.stop();
  try { state.tuner.source?.disconnect(); } catch { /* The stream may already be closed. */ }
  state.tuner.stream = null;
  state.tuner.source = null;
  state.tuner.analyser = null;
  if (elements.tunerStart) elements.tunerStart.textContent = "Start microphone";
  if (announce) setTunerStatus("Microphone stopped. Reference tones are still available.");
}

function updateTunerReadout(frequency) {
  const target = GUITAR_TUNING.find((string) => string.string === Number(elements.tunerTarget?.value)) ?? closestGuitarString(frequency);
  if (!target || !elements.tunerNote) return;
  const note = nearestNote(frequency);
  const cents = Math.round(1200 * Math.log2(frequency / target.frequency));
  elements.tunerNote.textContent = note?.note ?? "—";
  if (elements.tunerFrequency) elements.tunerFrequency.textContent = `${frequency.toFixed(1)} Hz`;
  if (elements.tunerCents) elements.tunerCents.textContent = `${cents >= 0 ? "+" : ""}${cents} cents`;
  if (elements.tunerNeedle) elements.tunerNeedle.style.left = `${50 + Math.max(-50, Math.min(50, cents))}%`;
  if (Math.abs(cents) <= 5) setTunerStatus(`${target.note} is in tune.`, "ok");
  else if (cents < 0) setTunerStatus(`Tune up ${Math.abs(cents)} cents toward ${target.note}.`, "warn");
  else setTunerStatus(`Tune down ${cents} cents toward ${target.note}.`, "warn");
}

function tunerLoop() {
  if (!state.tuner.running || !state.tuner.analyser || !state.audioContext) return;
  const buffer = new Float32Array(state.tuner.analyser.fftSize);
  state.tuner.analyser.getFloatTimeDomainData(buffer);
  const frequency = detectPitch(buffer, state.audioContext.sampleRate);
  if (frequency) updateTunerReadout(frequency);
  else {
    if (elements.tunerNote) elements.tunerNote.textContent = "—";
    if (elements.tunerFrequency) elements.tunerFrequency.textContent = "Listening…";
    if (elements.tunerCents) elements.tunerCents.textContent = "—";
    if (elements.tunerNeedle) elements.tunerNeedle.style.left = "50%";
    setTunerStatus("Listening… play one string at a time.");
  }
}

async function startTuner() {
  if (state.tuner.running) {
    stopTuner();
    return;
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    setTunerStatus("This browser cannot open a microphone. Use the reference tones instead.", "warn");
    return;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const context = getAudioContext();
    if (!context) throw new Error("Web Audio is unavailable.");
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    state.tuner.stream = stream;
    state.tuner.source = source;
    state.tuner.analyser = analyser;
    state.tuner.running = true;
    if (elements.tunerStart) elements.tunerStart.textContent = "Stop microphone";
    setTunerStatus("Listening… play one string at a time.");
    state.tuner.timer = window.setInterval(tunerLoop, 120);
  } catch (error) {
    setTunerStatus(error?.message?.includes("Permission") ? "Microphone permission was denied. Reference tones still work." : "The microphone could not be opened. Reference tones still work.", "warn");
  }
}

function svgNode(tag, attributes = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

function renderGuitarDiagram(chordName) {
  if (!elements.guitarDiagram) return;
  const chord = GUITAR_CHORDS[chordName];
  if (!chord) return;
  const svg = svgNode("svg", { viewBox: "0 0 260 285", role: "img", "aria-label": `${chordName} guitar chord diagram` });
  const left = 38;
  const right = 222;
  const top = 58;
  const fretGap = 34;
  const stringGap = (right - left) / 5;
  const title = svgNode("text", { x: 130, y: 24, "text-anchor": "middle", fill: "currentColor", "font-size": 18, "font-weight": 800 });
  title.textContent = chordName;
  svg.append(title);
  for (let fret = 0; fret <= 5; fret += 1) {
    svg.append(svgNode("line", { x1: left, y1: top + fret * fretGap, x2: right, y2: top + fret * fretGap, stroke: "currentColor", "stroke-width": fret === 0 ? 3 : 1, opacity: fret === 0 ? 0.95 : 0.38 }));
  }
  for (let string = 0; string < 6; string += 1) {
    const x = left + string * stringGap;
    svg.append(svgNode("line", { x1: x, y1: top, x2: x, y2: top + 5 * fretGap, stroke: "currentColor", "stroke-width": 1, opacity: 0.55 }));
    const fret = chord.frets[string];
    if (fret === -1) {
      const mark = svgNode("text", { x, y: top - 12, "text-anchor": "middle", fill: "currentColor", "font-size": 13, "font-weight": 800 });
      mark.textContent = "×";
      svg.append(mark);
    } else if (fret === 0) {
      svg.append(svgNode("circle", { cx: x, cy: top - 18, r: 5, fill: "none", stroke: "currentColor", "stroke-width": 1.5 }));
    } else {
      const dot = svgNode("circle", { cx: x, cy: top + (fret - 0.5) * fretGap, r: 9, fill: "var(--accent)" });
      svg.append(dot);
    }
    const label = svgNode("text", { x, y: top + 5 * fretGap + 20, "text-anchor": "middle", fill: "currentColor", "font-size": 9, opacity: 0.62 });
    label.textContent = ["E", "A", "D", "G", "B", "E"][string];
    svg.append(label);
  }
  elements.guitarDiagram.replaceChildren(svg);
}

function renderGuitarChord(chordName) {
  const chord = GUITAR_CHORDS[chordName];
  if (!chord) return;
  state.selected.guitar = chordName;
  createChordButtons(elements.guitarChords, GUITAR_CHORDS, chordName, renderGuitarChord);
  if (elements.guitarChordLabel) elements.guitarChordLabel.textContent = chordName;
  if (elements.guitarNotes) elements.guitarNotes.textContent = chord.notes.join(" · ");
  renderGuitarDiagram(chordName);
  if (elements.guitarStatus) elements.guitarStatus.textContent = `${chordName} chord selected.`;
}

function playGuitarChord() {
  const chord = GUITAR_CHORDS[state.selected.guitar];
  if (!chord) return;
  playNotes(chord.notes, { gap: 0.06, duration: 1.35, type: "triangle", gain: 0.1 });
  if (elements.guitarStatus) elements.guitarStatus.textContent = `Playing ${state.selected.guitar} chord.`;
}

const PIANO_WHITE_NOTES = ["C4", "D4", "E4", "F4", "G4", "A4", "B4", "C5", "D5", "E5", "F5", "G5", "A5", "B5", "C6"];
const PIANO_BLACK_NOTES = [
  [0, "C#4"], [1, "D#4"], [3, "F#4"], [4, "G#4"], [5, "A#4"],
  [7, "C#5"], [8, "D#5"], [10, "F#5"], [11, "G#5"], [12, "A#5"],
];

function playPianoKey(note) {
  const frequency = noteFrequency(note);
  if (frequency) playTone(frequency, 1.2, "sine", 0.14);
  if (elements.pianoKeyStatus) elements.pianoKeyStatus.textContent = `${note} · ${frequency?.toFixed(1) ?? "—"} Hz.`;
}

function buildPianoKeyboard() {
  if (!elements.pianoKeyboard) return;
  const whiteRow = document.createElement("div");
  whiteRow.className = "piano-white-row";
  for (const note of PIANO_WHITE_NOTES) {
    const key = document.createElement("button");
    key.type = "button";
    key.className = "piano-key piano-key-white";
    key.dataset.note = note;
    key.textContent = note;
    key.addEventListener("click", () => playPianoKey(note));
    whiteRow.append(key);
  }
  const blackRow = document.createElement("div");
  blackRow.className = "piano-black-row";
  for (const [whiteIndex, note] of PIANO_BLACK_NOTES) {
    const key = document.createElement("button");
    key.type = "button";
    key.className = "piano-key piano-key-black";
    key.dataset.note = note;
    key.setAttribute("aria-label", note);
    key.style.left = `${((whiteIndex + 1) / PIANO_WHITE_NOTES.length) * 100 - 2.1}%`;
    key.addEventListener("click", () => playPianoKey(note));
    blackRow.append(key);
  }
  elements.pianoKeyboard.replaceChildren(whiteRow, blackRow);
}

function highlightPianoChord(notes) {
  for (const key of elements.pianoKeyboard?.querySelectorAll("[data-note]") ?? []) {
    key.classList.toggle("is-active", notes.includes(key.dataset.note));
  }
}

function renderPianoChord(chordName) {
  const chord = PIANO_CHORDS[chordName];
  if (!chord) return;
  state.selected.piano = chordName;
  createChordButtons(elements.pianoChords, PIANO_CHORDS, chordName, renderPianoChord);
  if (elements.pianoChordLabel) elements.pianoChordLabel.textContent = chordName;
  if (elements.pianoNotes) elements.pianoNotes.textContent = chord.notes.join(" · ");
  highlightPianoChord(chord.notes);
  if (elements.pianoStatus) elements.pianoStatus.textContent = `${chordName} chord selected.`;
}

function playPianoChord() {
  const chord = PIANO_CHORDS[state.selected.piano];
  if (!chord) return;
  playNotes(chord.notes, { gap: 0, duration: 1.5, type: "sine", gain: 0.1 });
  if (elements.pianoStatus) elements.pianoStatus.textContent = `Playing ${state.selected.piano} chord.`;
}

function selectViolinString(stringNumber) {
  const string = VIOLIN_TUNING.find((entry) => entry.string === Number(stringNumber));
  if (!string) return;
  for (const button of elements.violinStrings?.querySelectorAll("[data-string]") ?? []) {
    button.classList.toggle("is-active", Number(button.dataset.string) === Number(stringNumber));
  }
  playTone(string.frequency, 1.7, "sine", 0.16);
  if (elements.violinStringStatus) elements.violinStringStatus.textContent = `${string.note} reference tone · ${string.frequency.toFixed(1)} Hz.`;
}

function renderViolinStrings() {
  if (!elements.violinStrings) return;
  elements.violinStrings.replaceChildren(...VIOLIN_TUNING.map((string) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "violin-string";
    button.dataset.string = String(string.string);
    const note = document.createElement("strong");
    note.textContent = string.note;
    const detail = document.createElement("span");
    detail.textContent = `String ${string.string} · ${string.frequency.toFixed(1)} Hz`;
    button.append(note, detail);
    button.addEventListener("click", () => selectViolinString(string.string));
    return button;
  }));
}

function renderViolinChord(chordName) {
  const chord = VIOLIN_CHORDS[chordName];
  if (!chord) return;
  state.selected.violin = chordName;
  createChordButtons(elements.violinChords, VIOLIN_CHORDS, chordName, renderViolinChord);
  if (elements.violinChordLabel) elements.violinChordLabel.textContent = chordName;
  if (elements.violinNotes) elements.violinNotes.textContent = chord.notes.join(" · ");
  if (elements.violinStatus) elements.violinStatus.textContent = `${chordName} chord selected.`;
}

function playViolinChord() {
  const chord = VIOLIN_CHORDS[state.selected.violin];
  if (!chord) return;
  playNotes(chord.notes, { gap: 0, duration: 1.6, type: "sawtooth", gain: 0.07 });
  if (elements.violinStatus) elements.violinStatus.textContent = `Playing ${state.selected.violin} chord.`;
}

function metronomeBeatsPerBar() {
  return Number(String(elements.metronomeMeter?.value ?? "4/4").split("/")[0]) || 4;
}

function renderMetronomeBeats() {
  if (!elements.metronomeBeats) return;
  const beats = metronomeBeatsPerBar();
  elements.metronomeBeats.replaceChildren(...Array.from({ length: beats }, (_, index) => {
    const dot = document.createElement("span");
    dot.className = "metronome-beat";
    dot.dataset.beat = String(index + 1);
    dot.textContent = String(index + 1);
    return dot;
  }));
}

function setMetronomeState(label, value) {
  if (elements.metronomeState) elements.metronomeState.textContent = label;
  if (elements.metronomeBox) elements.metronomeBox.dataset.metronomeState = value;
}

function stopMetronome() {
  if (state.metronome.timer !== null) window.clearTimeout(state.metronome.timer);
  state.metronome.timer = null;
  state.metronome.playing = false;
  state.metronome.beatIndex = 0;
  if (elements.metronomePlay) {
    elements.metronomePlay.textContent = "Play";
    elements.metronomePlay.classList.remove("is-playing");
  }
  for (const beat of elements.metronomeBeats?.querySelectorAll("[data-beat]") ?? []) beat.classList.remove("is-active");
  setMetronomeState("Ready", "idle");
  if (elements.metronomeStatus) elements.metronomeStatus.textContent = "BPM ရွေးပြီး Play နှိပ်ပါ။";
}

function startMetronome() {
  const bpm = Number(elements.metronomeBpmNumber?.value);
  const meter = elements.metronomeMeter?.value ?? "4/4";
  const plan = buildMetronomePlan({ bpm, meter, countInBars: 0, bars: 1 });
  if (!plan) {
    if (elements.metronomeStatus) elements.metronomeStatus.textContent = "BPM သို့မဟုတ် Time မှားနေပါတယ်။";
    return;
  }
  stopMetronome();
  state.metronome.playing = true;
  state.metronome.beatIndex = 0;
  if (elements.metronomePlay) {
    elements.metronomePlay.textContent = "Stop";
    elements.metronomePlay.classList.add("is-playing");
  }
  setMetronomeState("Playing", "playing");
  const tick = () => {
    if (!state.metronome.playing) return;
    const beat = (state.metronome.beatIndex % plan.beatsPerBar) + 1;
    state.metronome.beatIndex += 1;
    playClick(beat === 1);
    for (const dot of elements.metronomeBeats?.querySelectorAll("[data-beat]") ?? []) {
      dot.classList.toggle("is-active", Number(dot.dataset.beat) === beat);
    }
    if (elements.metronomeStatus) elements.metronomeStatus.textContent = `Beat ${beat} / ${plan.beatsPerBar}`;
    state.metronome.timer = window.setTimeout(tick, plan.beatSeconds * 1000);
  };
  tick();
}

function syncMetronomeBpm(value) {
  const bpm = Math.max(20, Math.min(300, Math.round(Number(value) || 90)));
  if (elements.metronomeBpmNumber) elements.metronomeBpmNumber.value = String(bpm);
  if (elements.metronomeBpmRange) elements.metronomeBpmRange.value = String(bpm);
  if (state.metronome.playing) {
    stopMetronome();
    startMetronome();
  }
}

for (const card of elements.cards) card.addEventListener("click", () => showView(card.dataset.instrument));
for (const button of elements.back) button.addEventListener("click", () => showView("home"));
elements.tunerTarget?.addEventListener("change", () => markGuitarString(elements.tunerTarget.value));
elements.tunerStart?.addEventListener("click", () => { void startTuner(); });
elements.guitarPlay?.addEventListener("click", playGuitarChord);
elements.pianoPlay?.addEventListener("click", playPianoChord);
elements.violinPlay?.addEventListener("click", playViolinChord);
elements.metronomePlay?.addEventListener("click", () => {
  if (state.metronome.playing) stopMetronome();
  else startMetronome();
});
elements.metronomeBpmNumber?.addEventListener("input", () => syncMetronomeBpm(elements.metronomeBpmNumber.value));
elements.metronomeBpmRange?.addEventListener("input", () => syncMetronomeBpm(elements.metronomeBpmRange.value));
elements.metronomeMeter?.addEventListener("change", () => {
  renderMetronomeBeats();
  if (state.metronome.playing) {
    stopMetronome();
    startMetronome();
  }
});
window.addEventListener("beforeunload", () => {
  stopTuner(false);
  stopMetronome();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopTuner(false);
    stopMetronome();
  }
});

renderTunerTargets();
renderGuitarStrings();
renderGuitarChord("C");
buildPianoKeyboard();
renderPianoChord("C");
renderViolinStrings();
renderViolinChord("C");
renderMetronomeBeats();
showView(location.hash.replace("#", "") || "home");
