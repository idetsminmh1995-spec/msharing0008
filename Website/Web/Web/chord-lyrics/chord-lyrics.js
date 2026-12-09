import {
  buildMetronomePlan,
  createSong,
  defaultSongs,
  filterSongs,
  importSongs,
  keyDistance,
  keyOptions,
  loadSongs,
  parseSongBody,
  prefersFlat,
  saveSongs,
  transposeChord,
  uniqueSingers,
  validateSong,
} from "./chord-lyrics-core.js?v=fe8837d1a380";

const state = {
  songs: loadSongs(),
  singer: "all",
  selectedId: null,
  targetKey: null,
  editingId: null,
  audioContext: null,
  timer: null,
  beatIndex: 0,
  playing: false,
};

const elements = {
  singerList: document.querySelector("[data-singer-list]"),
  singerCount: document.querySelector("[data-singer-count]"),
  songList: document.querySelector("[data-song-list]"),
  songCount: document.querySelector("[data-song-count]"),
  songView: document.querySelector("[data-song-view]"),
  songSinger: document.querySelector("[data-song-singer]"),
  songTitle: document.querySelector("[data-song-title]"),
  songCredit: document.querySelector("[data-song-credit]"),
  songKey: document.querySelector("[data-song-key]"),
  songBpm: document.querySelector("[data-song-bpm]"),
  songMeter: document.querySelector("[data-song-meter]"),
  chordLines: document.querySelector("[data-chord-lines]"),
  keySelect: document.querySelector("[data-key-select]"),
  keyReset: document.querySelector("[data-key-reset]"),
  play: document.querySelector("[data-play]"),
  playStatus: document.querySelector("[data-play-status]"),
  adminToggle: document.querySelector("[data-admin-toggle]"),
  adminPanel: document.querySelector("[data-admin-panel]"),
  adminStatus: document.querySelector("[data-admin-status]"),
  adminList: document.querySelector("[data-admin-list]"),
  singerOptions: document.querySelector("[data-singer-options]"),
  form: document.querySelector("[data-song-form]"),
  formKey: document.querySelector("[data-form-key]"),
  save: document.querySelector("[data-save-song]"),
  newSong: document.querySelector("[data-new-song]"),
  exportSongs: document.querySelector("[data-export-songs]"),
  importSongs: document.querySelector("[data-import-songs]"),
  restoreDemos: document.querySelector("[data-restore-demos]"),
};

const selectedSong = () => state.songs.find((song) => song.id === state.selectedId) ?? null;
const byId = (id) => state.songs.find((song) => song.id === id) ?? null;

function showAdminStatus(message, tone = "") {
  if (!elements.adminStatus) return;
  elements.adminStatus.textContent = message;
  elements.adminStatus.dataset.tone = tone;
}

function createSingerCard(name, count) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `singer-card${state.singer === name ? " is-active" : ""}`;
  button.dataset.singer = name;
  const avatar = document.createElement("span");
  avatar.className = "singer-avatar";
  avatar.textContent = name === "all" ? "♪" : name.trim().charAt(0).toUpperCase() || "♪";
  const copy = document.createElement("span");
  copy.className = "singer-name";
  copy.textContent = name === "all" ? "All singers" : name;
  const badge = document.createElement("span");
  badge.className = "singer-count";
  badge.textContent = String(count);
  button.append(avatar, copy, badge);
  button.addEventListener("click", () => {
    state.singer = name;
    if (state.selectedId && !filterSongs(state.songs, name).some((song) => song.id === state.selectedId)) {
      state.selectedId = null;
      stopMetronome("Ready");
    }
    renderSingers();
    renderSongs();
    renderSheet();
  });
  return button;
}

function renderSingers() {
  if (!elements.singerList) return;
  const singers = uniqueSingers(state.songs);
  elements.singerList.replaceChildren(
    createSingerCard("all", state.songs.length),
    ...singers.map((singer) => createSingerCard(singer, state.songs.filter((song) => song.singer === singer).length)),
  );
  if (elements.singerCount) elements.singerCount.textContent = String(singers.length);
}

function createSongCard(song) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `song-card${song.id === state.selectedId ? " is-active" : ""}`;
  button.dataset.song = song.id;
  const title = document.createElement("span");
  title.className = "song-card-title";
  title.textContent = song.title;
  const singer = document.createElement("span");
  singer.className = "song-card-singer";
  singer.textContent = song.singer;
  const meta = document.createElement("span");
  meta.className = "song-card-meta";
  for (const text of [song.key, `${song.bpm} BPM`, song.meter]) {
    const chip = document.createElement("span");
    chip.className = "song-chip";
    chip.textContent = text;
    meta.append(chip);
  }
  button.append(title, singer, meta);
  button.addEventListener("click", () => selectSong(song.id));
  return button;
}

function renderSongs() {
  if (!elements.songList) return;
  const songs = filterSongs(state.songs, state.singer);
  if (elements.songCount) elements.songCount.textContent = String(songs.length);
  if (songs.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = state.singer === "all" ? "No songs yet. Open Admin to add the first one." : "No songs for this singer yet.";
    elements.songList.replaceChildren(empty);
    return;
  }
  elements.songList.replaceChildren(...songs.map(createSongCard));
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
  elements.keySelect.value = state.targetKey && options.includes(state.targetKey) ? state.targetKey : song.key;
  state.targetKey = elements.keySelect.value;
}

function renderChords(song) {
  if (!elements.chordLines) return;
  const shift = keyDistance(song.key, state.targetKey || song.key);
  const flat = prefersFlat(state.targetKey || song.key);
  const lines = parseSongBody(song.body).map((line) => {
    const lineElement = document.createElement("div");
    lineElement.className = "chord-line";
    const hasInk = line.segments.some((segment) => segment.chord || segment.text.trim());
    if (!hasInk) lineElement.classList.add("is-blank");
    for (const segment of line.segments) {
      if (!segment.chord && !segment.text) continue;
      const wrapper = document.createElement("span");
      wrapper.className = "chord-segment";
      const chord = document.createElement("span");
      chord.className = "chord-token";
      chord.textContent = segment.chord ? transposeChord(segment.chord, shift, flat) : "";
      const lyric = document.createElement("span");
      lyric.className = "lyric-token";
      lyric.textContent = segment.text;
      wrapper.append(chord, lyric);
      lineElement.append(wrapper);
    }
    return lineElement;
  });
  elements.chordLines.replaceChildren(...lines);
}

function renderSheet() {
  const song = selectedSong();
  if (!elements.songView) return;
  if (!song) {
    elements.songView.hidden = true;
    return;
  }
  elements.songView.hidden = false;
  if (!state.targetKey) state.targetKey = song.key;
  if (elements.songSinger) elements.songSinger.textContent = song.singer;
  if (elements.songTitle) elements.songTitle.textContent = song.title;
  if (elements.songCredit) elements.songCredit.textContent = `တေးရေး: ${song.composer}`;
  if (elements.songBpm) elements.songBpm.textContent = String(song.bpm);
  if (elements.songMeter) elements.songMeter.textContent = song.meter;
  if (elements.songKey) elements.songKey.textContent = state.targetKey;
  renderKeySelect(song);
  renderChords(song);
}

function selectSong(id) {
  if (state.selectedId === id) return;
  stopMetronome("Ready");
  state.selectedId = id;
  const song = byId(id);
  state.targetKey = song?.key ?? null;
  renderSongs();
  renderSheet();
  elements.songView?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function stopMetronome(status = "Ready") {
  if (state.timer !== null) window.clearTimeout(state.timer);
  state.timer = null;
  state.beatIndex = 0;
  state.playing = false;
  if (elements.play) {
    elements.play.textContent = "Play";
    elements.play.classList.remove("is-playing");
  }
  if (elements.songView) elements.songView.dataset.playState = "idle";
  if (elements.playStatus) elements.playStatus.textContent = status;
}

function click(context, accent) {
  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = "square";
  oscillator.frequency.value = accent ? 1480 : 980;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(accent ? 0.22 : 0.14, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.08);
}

function startMetronome() {
  const song = selectedSong();
  if (!song) return;
  const plan = buildMetronomePlan({ bpm: song.bpm, meter: song.meter, countInBars: 1, bars: 1 });
  if (!plan) {
    if (elements.playStatus) elements.playStatus.textContent = "BPM or time signature is invalid.";
    return;
  }
  stopMetronome("Ready");
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (AudioContextConstructor) {
    try {
      state.audioContext ??= new AudioContextConstructor();
      void state.audioContext.resume();
    } catch {
      state.audioContext = null;
    }
  }
  state.playing = true;
  state.beatIndex = 0;
  if (elements.play) {
    elements.play.textContent = "Stop";
    elements.play.classList.add("is-playing");
  }
  if (elements.songView) elements.songView.dataset.playState = "count-in";
  const tick = () => {
    if (!state.playing) return;
    const index = state.beatIndex;
    state.beatIndex += 1;
    const countIn = index < plan.countInBeats;
    const beat = (index % plan.beatsPerBar) + 1;
    if (state.audioContext) {
      try { click(state.audioContext, beat === 1); } catch { /* Audio is optional for the visual counter. */ }
    }
    if (countIn) {
      if (elements.playStatus) elements.playStatus.textContent = `Count-in ${index + 1} / ${plan.countInBeats}`;
      if (elements.songView) elements.songView.dataset.playState = "count-in";
    } else {
      if (elements.playStatus) elements.playStatus.textContent = `Playing ${beat} / ${plan.beatsPerBar}`;
      if (elements.songView) elements.songView.dataset.playState = "playing";
    }
    state.timer = window.setTimeout(tick, plan.beatSeconds * 1000);
  };
  tick();
}

function renderAdminList() {
  if (!elements.adminList) return;
  if (state.songs.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-state";
    empty.textContent = "No saved songs.";
    elements.adminList.replaceChildren(empty);
    return;
  }
  elements.adminList.replaceChildren(...state.songs.map((song) => {
    const row = document.createElement("div");
    row.className = "admin-row";
    const copy = document.createElement("div");
    copy.className = "admin-row-copy";
    const title = document.createElement("strong");
    title.textContent = song.title;
    const meta = document.createElement("small");
    meta.textContent = `${song.singer} · ${song.key} · ${song.bpm} BPM · ${song.meter}`;
    copy.append(title, meta);
    const actions = document.createElement("div");
    actions.className = "admin-row-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.textContent = "Edit";
    edit.dataset.edit = song.id;
    edit.addEventListener("click", () => loadSongIntoForm(song));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.textContent = "Delete";
    remove.dataset.delete = song.id;
    remove.addEventListener("click", () => deleteSong(song.id));
    actions.append(edit, remove);
    row.append(copy, actions);
    return row;
  }));
}

function renderSingerOptions() {
  if (!elements.singerOptions) return;
  elements.singerOptions.replaceChildren(...uniqueSingers(state.songs).map((singer) => {
    const option = document.createElement("option");
    option.value = singer;
    return option;
  }));
}

function renderAll() {
  renderSingers();
  renderSongs();
  renderSheet();
  renderAdminList();
  renderSingerOptions();
}

function formValues() {
  const data = new FormData(elements.form);
  return {
    title: data.get("title"),
    singer: data.get("singer"),
    composer: data.get("composer"),
    key: data.get("key"),
    bpm: data.get("bpm"),
    meter: data.get("meter"),
    body: data.get("body"),
  };
}

function resetForm() {
  if (!elements.form) return;
  elements.form.reset();
  state.editingId = null;
  if (elements.formKey) elements.formKey.value = "C";
  if (elements.save) elements.save.textContent = "Save song";
  showAdminStatus("New song form is ready.");
}

function loadSongIntoForm(song) {
  if (!elements.form) return;
  elements.form.elements.title.value = song.title;
  elements.form.elements.singer.value = song.singer;
  elements.form.elements.composer.value = song.composer;
  elements.form.elements.key.value = song.key;
  elements.form.elements.bpm.value = String(song.bpm);
  elements.form.elements.meter.value = song.meter;
  elements.form.elements.body.value = song.body;
  state.editingId = song.id;
  if (elements.save) elements.save.textContent = "Update song";
  showAdminStatus(`Editing “${song.title}”.`);
  elements.form.scrollIntoView({ behavior: "smooth", block: "start" });
}

function deleteSong(id) {
  const song = byId(id);
  if (!song) return;
  state.songs = state.songs.filter((item) => item.id !== id);
  saveSongs(state.songs);
  if (state.selectedId === id) {
    state.selectedId = null;
    stopMetronome("Ready");
  }
  if (state.editingId === id) resetForm();
  renderAll();
  showAdminStatus(`Deleted “${song.title}”.`);
}

function saveForm(event) {
  event.preventDefault();
  const input = formValues();
  const validation = validateSong(input);
  if (!validation.ok) {
    showAdminStatus(validation.errors.join(" "), "error");
    return;
  }
  const existing = state.editingId ? byId(state.editingId) : null;
  const song = createSong(input, { id: existing?.id });
  if (existing) {
    state.songs = state.songs.map((item) => (item.id === existing.id ? song : item));
  } else {
    state.songs = [...state.songs, song];
  }
  const stored = saveSongs(state.songs);
  state.selectedId = song.id;
  state.targetKey = song.key;
  state.singer = "all";
  state.editingId = null;
  if (elements.save) elements.save.textContent = "Save song";
  renderAll();
  showAdminStatus(stored ? `Saved “${song.title}” in this browser.` : "The song is in this tab only; browser storage is unavailable.", stored ? "" : "error");
  elements.songView?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function exportSongs() {
  const blob = new Blob([JSON.stringify({ songs: state.songs }, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = "msharing-chord-lyrics.json";
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showAdminStatus(`Exported ${state.songs.length} songs.`);
}

async function importSongFile(file) {
  if (!file) return;
  try {
    const imported = importSongs(await file.text());
    const merged = new Map(state.songs.map((song) => [song.id, song]));
    for (const song of imported) merged.set(song.id, song);
    state.songs = [...merged.values()];
    saveSongs(state.songs);
    renderAll();
    showAdminStatus(`Imported ${imported.length} songs.`);
  } catch (error) {
    showAdminStatus(error?.message || "The JSON file could not be imported.", "error");
  }
}

function restoreDemos() {
  state.songs = defaultSongs();
  state.selectedId = null;
  state.targetKey = null;
  state.editingId = null;
  saveSongs(state.songs);
  stopMetronome("Ready");
  renderAll();
  showAdminStatus("Demo songs restored.");
}

function toggleAdmin() {
  if (!elements.adminPanel) return;
  const open = elements.adminPanel.hidden;
  elements.adminPanel.hidden = !open;
  elements.adminToggle?.setAttribute("aria-expanded", String(open));
  if (open) {
    resetForm();
    elements.form?.elements.title.focus();
  }
}

elements.keySelect?.addEventListener("change", () => {
  state.targetKey = elements.keySelect.value;
  const song = selectedSong();
  if (song) renderSheet();
});
elements.keyReset?.addEventListener("click", () => {
  const song = selectedSong();
  if (!song) return;
  state.targetKey = song.key;
  renderSheet();
});
elements.play?.addEventListener("click", () => {
  if (state.playing) stopMetronome("Stopped");
  else startMetronome();
});
elements.adminToggle?.addEventListener("click", toggleAdmin);
elements.form?.addEventListener("submit", saveForm);
elements.newSong?.addEventListener("click", resetForm);
elements.exportSongs?.addEventListener("click", exportSongs);
elements.importSongs?.addEventListener("change", () => {
  void importSongFile(elements.importSongs.files?.[0]);
  elements.importSongs.value = "";
});
elements.restoreDemos?.addEventListener("click", restoreDemos);
window.addEventListener("beforeunload", () => stopMetronome("Ready"));
document.addEventListener("visibilitychange", () => {
  if (document.hidden && state.playing) stopMetronome("Stopped");
});

if (elements.formKey) {
  const keyChoices = [...keyOptions("C"), ...keyOptions("Am")];
  elements.formKey.replaceChildren(...keyChoices.map((key) => {
    const option = document.createElement("option");
    option.value = key;
    option.textContent = key;
    return option;
  }));
}

renderAll();
