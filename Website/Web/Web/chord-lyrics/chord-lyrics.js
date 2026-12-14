import {
  buildChordTimeline,
  chordTones,
  filterSongs,
  keyOptions,
  loadSongs,
  parseSongBody,
  prefersFlat,
  transposeChord,
  uniqueSingers,
} from "./chord-lyrics-core.js?v=101ebe883f93";
import { GUITAR_CHORDS } from "../music-lab/music-lab-core.js";

const INSTRUMENTS = {
  guitar: { label: "Guitar", strings: ["E2", "A2", "D3", "G3", "B3", "E4"], octave: 4, type: "triangle" },
  bass: { label: "Bass", strings: ["E1", "A1", "D2", "G2"], octave: 2, type: "sine" },
  ukulele: { label: "Ukulele", strings: ["G4", "C4", "E4", "A4"], octave: 5, type: "triangle" },
  piano: { label: "Piano", strings: [], octave: 4, type: "sine" },
  violin: { label: "Violin", strings: ["G3", "D4", "A4", "E5"], octave: 4, type: "sawtooth" },
};

const UKULELE_SHAPES = {
  C: [0, 0, 0, 3], G: [0, 2, 3, 2], D: [2, 2, 2, 0], A: [2, 1, 0, 0], E: [4, 4, 4, 2],
  Am: [2, 0, 0, 0], Em: [0, 4, 3, 2], Dm: [2, 2, 1, 0], F: [2, 0, 1, 0], Bm: [4, 2, 2, 2],
};

const NOTE_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const state = {
  songs: loadSongs(),
  view: "home",
  artist: "",
  selectedId: null,
  targetKey: null,
  bpm: null,
  instrument: "guitar",
  chordsVisible: true,
  volume: 72,
  audioContext: null,
  masterGain: null,
  nodes: [],
  timer: null,
  playStart: 0,
  playing: false,
  timeline: [],
  activeEntry: null,
};

const elements = {
  views: [...document.querySelectorAll("[data-view]")],
  artistCount: document.querySelector("[data-artist-count]"),
  songCount: document.querySelector("[data-song-count]"),
  artistGrid: document.querySelector("[data-artist-grid]"),
  songGrid: document.querySelector("[data-song-grid]"),
  songsTitle: document.querySelector("[data-songs-title]"),
  songsSubtitle: document.querySelector("[data-songs-subtitle]"),
  songSinger: document.querySelector("[data-song-singer]"),
  songTitle: document.querySelector("[data-song-title]"),
  songCredit: document.querySelector("[data-song-credit]"),
  songBpm: document.querySelector("[data-song-bpm]"),
  songMeter: document.querySelector("[data-song-meter]"),
  keySelect: document.querySelector("[data-key-select]"),
  chordLines: document.querySelector("[data-chord-lines]"),
  chordRack: document.querySelector("[data-chord-rack]"),
  chordCards: document.querySelector("[data-chord-cards]"),
  rackInstrument: document.querySelector("[data-rack-instrument]"),
  play: document.querySelector("[data-play]"),
  playStatus: document.querySelector("[data-play-status]"),
  volume: document.querySelector("[data-volume]"),
  chordsToggle: document.querySelector("[data-chords-toggle]"),
  instrumentButtons: [...document.querySelectorAll("[data-instrument]")],
  back: [...document.querySelectorAll("[data-back]")],
};

const selectedSong = () => state.songs.find((song) => song.id === state.selectedId) ?? null;
const currentKey = (song) => state.targetKey ?? song?.key ?? "C";
const currentBpm = (song) => state.bpm ?? song?.bpm ?? 100;

function setPlayStatus(label) {
  if (!elements.playStatus) return;
  const text = String(label || "Ready");
  elements.playStatus.dataset.state = text.toLowerCase().split(/[^a-z]+/)[0] || "ready";
  elements.playStatus.setAttribute("aria-label", text);
  elements.playStatus.title = text;
}

function parseNote(value) {
  const match = /^([A-G][#b]?)(-?\d+)$/.exec(String(value ?? "").trim());
  if (!match) return null;
  const pitchClass = (NOTE_INDEX[match[1][0]] + (match[1][1] === "#" ? 1 : match[1][1] === "b" ? -1 : 0) + 12) % 12;
  return { pitchClass, octave: Number(match[2]) };
}

function svgNode(tag, attributes = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
  return node;
}

function navigate(path) {
  location.hash = `#/${path}`;
}

function route() {
  const parts = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  if (parts[0] === "artists") return { view: "artists" };
  if (parts[0] === "artist" && parts[1]) return { view: "songs", artist: parts.slice(1).join("/") };
  if (parts[0] === "songs") return { view: "songs", artist: "" };
  if (parts[0] === "song" && parts[1]) return { view: "song", id: parts.slice(1).join("/") };
  return { view: "home" };
}

function showView(name) {
  for (const view of elements.views) view.hidden = view.dataset.view !== name;
  document.body.classList.toggle("is-song-view", name === "song");
  state.view = name;
}

function renderHome() {
  if (elements.artistCount) elements.artistCount.textContent = String(uniqueSingers(state.songs).length);
  if (elements.songCount) elements.songCount.textContent = String(state.songs.length);
}

function renderArtists() {
  if (!elements.artistGrid) return;
  const artists = uniqueSingers(state.songs);
  elements.artistGrid.replaceChildren(...artists.map((artist) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "artist-card";
    button.dataset.artist = artist;
    const avatar = document.createElement("span");
    avatar.className = "artist-avatar";
    avatar.textContent = artist.trim().charAt(0).toUpperCase() || "♪";
    const name = document.createElement("span");
    name.className = "artist-name";
    name.textContent = artist;
    const count = document.createElement("span");
    count.className = "artist-count";
    count.textContent = `${state.songs.filter((song) => song.singer === artist).length} songs`;
    button.append(avatar, name, count);
    button.addEventListener("click", () => navigate(`artist/${encodeURIComponent(artist)}`));
    return button;
  }));
}

function renderSongs(artist = "") {
  if (!elements.songGrid) return;
  const songs = filterSongs(state.songs, artist || "all");
  if (elements.songsTitle) elements.songsTitle.textContent = artist || "သီချင်းများ";
  if (elements.songsSubtitle) elements.songsSubtitle.textContent = `${songs.length} songs`;
  elements.songGrid.replaceChildren(...songs.map((song, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "song-tile";
    button.dataset.song = song.id;
    const number = document.createElement("span");
    number.className = "song-tile-index";
    number.textContent = String(index + 1).padStart(2, "0");
    const title = document.createElement("span");
    title.className = "song-tile-title";
    title.textContent = song.title;
    const singer = document.createElement("span");
    singer.className = "song-tile-singer";
    singer.textContent = song.singer;
    const meta = document.createElement("span");
    meta.className = "song-tile-meta";
    for (const text of [song.key, `${song.bpm} BPM`, song.meter]) {
      const chip = document.createElement("span");
      chip.className = "song-chip";
      chip.textContent = text;
      meta.append(chip);
    }
    button.append(number, title, singer, meta);
    button.addEventListener("click", () => navigate(`song/${encodeURIComponent(song.id)}`));
    return button;
  }));
}

function renderKeySelect(song) {
  if (!elements.keySelect) return;
  const options = keyOptions(song.key);
  elements.keySelect.replaceChildren(...options.map((key) => {
    const option = document.createElement("option");
    option.value = key;
    option.textContent = key;
    return option;
  }));
  elements.keySelect.value = currentKey(song);
}

function keyShift(song) {
  const options = keyOptions(song.key);
  return (options.indexOf(currentKey(song)) + 12) % 12;
}

function renderLyrics(song) {
  if (!elements.chordLines) return;
  const shift = keyShift(song);
  const flat = prefersFlat(currentKey(song));
  const lines = parseSongBody(song.body).map((line, lineIndex) => {
    const lineElement = document.createElement("div");
    lineElement.className = "chord-line";
    if (!line.segments.some((segment) => segment.chord || segment.text.trim())) lineElement.classList.add("is-blank");
    line.segments.forEach((segment, segmentIndex) => {
      if (!segment.chord && !segment.text) return;
      const wrapper = document.createElement("span");
      wrapper.className = "chord-segment";
      const chord = document.createElement("span");
      chord.className = "chord-token";
      chord.dataset.chordToken = "";
      chord.dataset.lineIndex = String(lineIndex);
      chord.dataset.segmentIndex = String(segmentIndex);
      chord.textContent = segment.chord ? transposeChord(segment.chord, shift, flat) : "";
      const lyric = document.createElement("span");
      lyric.className = "lyric-token";
      lyric.textContent = segment.text;
      wrapper.append(chord, lyric);
      lineElement.append(wrapper);
    });
    return lineElement;
  });
  elements.chordLines.replaceChildren(...lines);
}

function uniqueSongChords(song) {
  const shift = keyShift(song);
  const flat = prefersFlat(currentKey(song));
  const seen = new Set();
  for (const line of parseSongBody(song.body)) {
    for (const segment of line.segments) {
      if (!segment.chord) continue;
      const chord = transposeChord(segment.chord, shift, flat);
      if (chord && !seen.has(chord)) seen.add(chord);
    }
  }
  return [...seen];
}

function fretShape(chord, strings, maxFret = 5) {
  const tones = chordTones(chord).pitchClasses;
  return strings.map((string) => {
    const open = parseNote(string);
    if (!open) return -1;
    for (let fret = 0; fret <= maxFret; fret += 1) {
      if (tones.includes((open.pitchClass + fret) % 12)) return fret;
    }
    return -1;
  });
}

function fretDiagram(chord, instrument) {
  const config = INSTRUMENTS[instrument];
  const frets = instrument === "guitar"
    ? GUITAR_CHORDS[chord]?.frets ?? fretShape(chord, config.strings)
    : instrument === "ukulele"
      ? UKULELE_SHAPES[chord] ?? fretShape(chord, config.strings)
      : fretShape(chord, config.strings);
  const width = 88;
  const height = 98;
  const left = 14;
  const top = 20;
  const right = width - 10;
  const bottom = height - 14;
  const strings = frets.length;
  const svg = svgNode("svg", { viewBox: `0 0 ${width} ${height}`, class: "chord-diagram", role: "img", "aria-label": `${chord} ${config.label} chord diagram` });
  const title = svgNode("title");
  title.textContent = `${chord} ${config.label}`;
  svg.append(title);
  for (let fret = 0; fret <= 5; fret += 1) {
    const y = top + (fret / 5) * (bottom - top);
    svg.append(svgNode("line", { x1: left, y1: y, x2: right, y2: y, stroke: "currentColor", "stroke-width": fret === 0 ? 2.4 : 1, opacity: fret === 0 ? 0.9 : 0.35 }));
  }
  frets.forEach((fret, index) => {
    const x = strings === 1 ? (left + right) / 2 : left + (index / (strings - 1)) * (right - left);
    svg.append(svgNode("line", { x1: x, y1: top, x2: x, y2: bottom, stroke: "currentColor", "stroke-width": 1, opacity: 0.5 }));
    if (fret === -1) {
      const text = svgNode("text", { x, y: top - 6, "text-anchor": "middle", "font-size": 9, fill: "currentColor" });
      text.textContent = "×";
      svg.append(text);
    } else if (fret === 0) {
      svg.append(svgNode("circle", { cx: x, cy: top - 7, r: 3, fill: "none", stroke: "currentColor", "stroke-width": 1.2 }));
    } else {
      svg.append(svgNode("circle", { cx: x, cy: top + ((fret - 0.5) / 5) * (bottom - top), r: 5.4, fill: "var(--accent)" }));
    }
  });
  return svg;
}

function pianoDiagram(chord) {
  const tones = new Set(chordTones(chord).pitchClasses);
  const width = 112;
  const height = 88;
  const white = ["C", "D", "E", "F", "G", "A", "B"];
  const svg = svgNode("svg", { viewBox: `0 0 ${width} ${height}`, class: "chord-diagram chord-diagram--wide", role: "img", "aria-label": `${chord} piano chord` });
  const title = svgNode("title");
  title.textContent = `${chord} piano chord`;
  svg.append(title);
  const keyWidth = width / 7;
  white.forEach((note, index) => {
    const active = tones.has(NOTE_INDEX[note]);
    svg.append(svgNode("rect", { x: index * keyWidth, y: 10, width: keyWidth - 1, height: 68, rx: 2, fill: active ? "var(--accent)" : "var(--page)", stroke: "currentColor", "stroke-width": 0.8, opacity: active ? 0.95 : 0.55 }));
    const text = svgNode("text", { x: index * keyWidth + keyWidth / 2, y: 74, "text-anchor": "middle", "font-size": 7, fill: active ? "#fff" : "currentColor", opacity: active ? 1 : 0.7 });
    text.textContent = note;
    svg.append(text);
  });
  const black = [["C#", 1], ["D#", 2], ["F#", 4], ["G#", 5], ["A#", 6]];
  black.forEach(([note, index]) => {
    const active = tones.has((NOTE_INDEX[note[0]] + 1) % 12);
    svg.append(svgNode("rect", { x: index * keyWidth - keyWidth * 0.28, y: 10, width: keyWidth * 0.56, height: 42, rx: 2, fill: active ? "var(--accent)" : "var(--ink)", opacity: active ? 1 : 0.82 }));
  });
  return svg;
}

function violinDiagram(chord) {
  const tones = chordTones(chord).notes;
  const svg = svgNode("svg", { viewBox: "0 0 112 88", class: "chord-diagram chord-diagram--wide", role: "img", "aria-label": `${chord} violin chord tones` });
  const title = svgNode("title");
  title.textContent = `${chord} violin chord tones`;
  svg.append(title);
  for (let index = 0; index < 4; index += 1) {
    const y = 16 + index * 17;
    svg.append(svgNode("line", { x1: 10, y1: y, x2: 102, y2: y, stroke: "currentColor", "stroke-width": 1, opacity: 0.3 }));
    const text = svgNode("text", { x: 12, y: y - 3, "font-size": 7, fill: "currentColor", opacity: 0.55 });
    text.textContent = ["G", "D", "A", "E"][index];
    svg.append(text);
  }
  const notes = svgNode("text", { x: 56, y: 52, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--accent)" });
  notes.textContent = tones.join(" · ");
  svg.append(notes);
  return svg;
}

function renderChordRack(song) {
  if (!elements.chordCards || !elements.chordRack) return;
  const chords = uniqueSongChords(song);
  const config = INSTRUMENTS[state.instrument] ?? INSTRUMENTS.guitar;
  if (elements.rackInstrument) elements.rackInstrument.textContent = config.label;
  elements.chordCards.replaceChildren(...chords.map((chord) => {
    const card = document.createElement("div");
    card.className = "chord-card";
    card.dataset.chordCard = chord;
    const title = document.createElement("span");
    title.className = "chord-card-title";
    title.textContent = chord;
    const diagram = state.instrument === "piano"
      ? pianoDiagram(chord)
      : state.instrument === "violin"
        ? violinDiagram(chord)
        : fretDiagram(chord, state.instrument);
    const notes = document.createElement("span");
    notes.className = "chord-card-notes";
    notes.textContent = chordTones(chord, prefersFlat(currentKey(song))).notes.join(" · ");
    card.append(title, diagram, notes);
    return card;
  }));
  elements.chordRack.hidden = !state.chordsVisible;
}

function renderSong(song) {
  if (!song) return;
  if (!state.targetKey) state.targetKey = song.key;
  if (elements.songSinger) elements.songSinger.textContent = song.singer;
  if (elements.songTitle) elements.songTitle.textContent = song.title;
  if (elements.songCredit) elements.songCredit.textContent = `တေးရေး: ${song.composer}`;
  if (elements.songBpm) elements.songBpm.value = String(currentBpm(song));
  if (elements.songMeter) elements.songMeter.textContent = song.meter;
  renderKeySelect(song);
  renderLyrics(song);
  renderChordRack(song);
}

function setActiveChord(entry) {
  for (const token of document.querySelectorAll("[data-chord-token].is-current")) token.classList.remove("is-current");
  for (const card of document.querySelectorAll("[data-chord-card].is-current")) card.classList.remove("is-current");
  if (!entry) return;
  const token = document.querySelector(`[data-chord-token][data-line-index="${entry.lineIndex}"][data-segment-index="${entry.segmentIndex}"]`);
  token?.classList.add("is-current");
  for (const card of document.querySelectorAll(`[data-chord-card="${CSS.escape(entry.chord)}"]`)) card.classList.add("is-current");
}

function getAudioContext() {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) return null;
  if (!state.audioContext) {
    state.audioContext = new AudioContextConstructor();
    state.masterGain = state.audioContext.createGain();
    state.masterGain.gain.value = state.volume / 100;
    state.masterGain.connect(state.audioContext.destination);
  }
  void state.audioContext.resume();
  return state.audioContext;
}

function chordFrequencies(chord, instrument) {
  const config = INSTRUMENTS[instrument] ?? INSTRUMENTS.guitar;
  const tones = chordTones(chord).pitchClasses;
  if (tones.length === 0) return [];
  const base = (config.octave + 1) * 12 + tones[0];
  return tones.map((pitchClass) => {
    let midi = (config.octave + 1) * 12 + pitchClass;
    while (midi < base) midi += 12;
    return 440 * 2 ** ((midi - 69) / 12);
  });
}

function scheduleChord(entry, when, beatSeconds) {
  const context = state.audioContext;
  if (!context || !state.masterGain) return;
  const config = INSTRUMENTS[state.instrument] ?? INSTRUMENTS.guitar;
  const duration = Math.max(0.14, entry.durationBeats * beatSeconds * 0.9);
  for (const frequency of chordFrequencies(entry.chord, state.instrument)) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = config.type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(state.instrument === "violin" ? 0.07 : 0.1, when + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
    oscillator.connect(gain);
    gain.connect(state.masterGain);
    oscillator.start(when);
    oscillator.stop(when + duration + 0.04);
    state.nodes.push(oscillator, gain);
  }
}

function updatePlayback() {
  if (!state.playing || !state.audioContext) return;
  const song = selectedSong();
  if (!song) return;
  const elapsed = state.audioContext.currentTime - state.playStart;
  const beatSeconds = 60 / currentBpm(song);
  const beat = elapsed / beatSeconds;
  const total = state.timeline.reduce((end, entry) => Math.max(end, entry.startBeat + entry.durationBeats), 0);
  if (beat >= total) {
    stopPlayback("Finished");
    return;
  }
  const active = state.timeline.find((entry) => beat >= entry.startBeat && beat < entry.startBeat + entry.durationBeats) ?? null;
  if (active !== state.activeEntry) {
    state.activeEntry = active;
    setActiveChord(active);
  }
  setPlayStatus(active ? `Playing · ${active.chord}` : "Playing");
}

function startPlayback() {
  const song = selectedSong();
  if (!song) return;
  const context = getAudioContext();
  if (!context) {
    setPlayStatus("Audio is unavailable.");
    return;
  }
  stopPlayback("Ready");
  const timeline = buildChordTimeline(song, { key: currentKey(song) });
  if (timeline.length === 0) {
    setPlayStatus("No chords to play.");
    return;
  }
  state.timeline = timeline;
  state.playStart = context.currentTime + 0.08;
  state.playing = true;
  state.activeEntry = null;
  const beatSeconds = 60 / currentBpm(song);
  for (const entry of timeline) scheduleChord(entry, state.playStart + entry.startBeat * beatSeconds, beatSeconds);
  if (elements.play) {
    elements.play.setAttribute("aria-label", "Stop");
    elements.play.title = "Stop";
    elements.play.classList.add("is-playing");
  }
  setPlayStatus("Playing");
  const songView = document.querySelector('[data-view="song"]');
  if (songView) songView.dataset.playState = "playing";
  state.timer = window.setInterval(updatePlayback, 60);
}

function stopPlayback(status = "Ready") {
  if (state.timer !== null) window.clearInterval(state.timer);
  state.timer = null;
  for (const node of state.nodes) {
    try { node.stop?.(); } catch { /* already stopped */ }
    try { node.disconnect?.(); } catch { /* already disconnected */ }
  }
  state.nodes = [];
  state.playing = false;
  state.activeEntry = null;
  setActiveChord(null);
  if (elements.play) {
    elements.play.setAttribute("aria-label", "Play");
    elements.play.title = "Play";
    elements.play.classList.remove("is-playing");
  }
  setPlayStatus(status);
  const songView = document.querySelector('[data-view="song"]');
  if (songView) songView.dataset.playState = "idle";
}

function renderRoute() {
  const next = route();
  if (next.view !== "song" || next.id !== state.selectedId) stopPlayback("Ready");
  if (next.view === "song") {
    const song = state.songs.find((item) => item.id === next.id);
    if (!song) {
      navigate("songs");
      return;
    }
    state.selectedId = song.id;
    state.targetKey = song.key;
    state.bpm = song.bpm;
    showView("song");
    renderSong(song);
  } else if (next.view === "songs") {
    state.artist = next.artist ?? "";
    showView("songs");
    renderSongs(state.artist);
  } else if (next.view === "artists") {
    showView("artists");
    renderArtists();
  } else {
    showView("home");
    renderHome();
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

for (const button of document.querySelectorAll("[data-go]")) {
  button.addEventListener("click", () => navigate(button.dataset.go));
}

for (const button of elements.back) {
  button.addEventListener("click", () => {
    if (button.dataset.back === "songs") {
      navigate(state.artist ? `artist/${encodeURIComponent(state.artist)}` : "songs");
    } else {
      navigate(button.dataset.back || "");
    }
  });
}

elements.keySelect?.addEventListener("change", () => {
  const song = selectedSong();
  if (!song) return;
  state.targetKey = elements.keySelect.value;
  stopPlayback("Ready");
  renderSong(song);
});

elements.songBpm?.addEventListener("change", () => {
  const song = selectedSong();
  if (!song) return;
  const value = Math.min(240, Math.max(40, Math.round(Number(elements.songBpm.value) || song.bpm)));
  state.bpm = value;
  elements.songBpm.value = String(value);
  stopPlayback("Ready");
});
elements.play?.addEventListener("click", () => {
  if (state.playing) stopPlayback("Stopped");
  else startPlayback();
});
elements.volume?.addEventListener("input", () => {
  state.volume = Number(elements.volume.value);
  if (state.masterGain) state.masterGain.gain.value = state.volume / 100;
});
elements.chordsToggle?.addEventListener("click", () => {
  state.chordsVisible = !state.chordsVisible;
  if (elements.chordRack) elements.chordRack.hidden = !state.chordsVisible;
  elements.chordsToggle.setAttribute("aria-pressed", String(state.chordsVisible));
});
for (const button of elements.instrumentButtons) {
  button.addEventListener("click", () => {
    state.instrument = button.dataset.instrument;
    for (const item of elements.instrumentButtons) item.setAttribute("aria-pressed", String(item === button));
    const song = selectedSong();
    if (!song) return;
    stopPlayback("Ready");
    renderChordRack(song);
  });
}
window.addEventListener("hashchange", renderRoute);
window.addEventListener("beforeunload", () => stopPlayback("Ready"));
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state.playing) stopPlayback("Stopped");
});

renderHome();
renderRoute();
