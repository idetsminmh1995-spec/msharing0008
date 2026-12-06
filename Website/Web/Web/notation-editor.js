import {
  addTimingPositions,
  applyHistoryCommand,
  createHistory,
  createScore,
  duration,
  effectiveTimingDuration,
  engraveScore,
  layoutScore,
  parseMusicXml,
  renderScoreLayoutSvg,
  redo,
  timingPosition,
  undo,
  validateScore,
} from "./notation-engine.js";
import {
  R2SoundFontLoader,
  SOUND_FONT_MODELS,
  SoundEngine,
  SpessaSynthBrowserBackend,
} from "./sound-engine.js";
import { mountNotationWorkspace } from "./writer-notation-workspace.js";

const PENDING_SETUP_KEY = "msharing.notationEditor.pendingSetup.v1";
const HANDOFF_DB_NAME = "msharing-notation-editor-local";
const DRAFT_KEY = "msharing.notationEditor.localDraft.v1";
const workspaceRoot = document.querySelector("[data-writer-workspace]");
if (!workspaceRoot) throw new Error("Notation Editor workspace root is missing");

let editor = null;
let history = null;
let documentModel = null;
let composer = "";
let sourceLabel = "New score";
let view = "continuous";
let diagnostics = [];
let status = "Create a score or open a local MusicXML file.";
let soundStatus = "SoundFont not loaded.";
let soundLoading = false;
let isPlaying = false;
let playbackTimer = null;
let soundContext = null;
let soundEngine = null;
let loadedSoundModel = null;
let selectedMeasureId = null;
let selectedVoiceId = null;

const instrumentSetup = {
  piano: { name: "Piano", family: "keyboard", clef: { sign: "G", line: 2 } },
  guitar: { name: "Guitar", family: "plucked", clef: { sign: "G", line: 2 } },
  bass: { name: "Bass", family: "plucked", clef: { sign: "F", line: 4 } },
  drums: { name: "Drums", family: "percussion", clef: { sign: "percussion" } },
  violin: { name: "Violin", family: "strings", clef: { sign: "G", line: 2 } },
  viola: { name: "Viola", family: "strings", clef: { sign: "C", line: 3 } },
  cello: { name: "Cello", family: "strings", clef: { sign: "F", line: 4 } },
  flute: { name: "Flute", family: "woodwind", clef: { sign: "G", line: 2 } },
  clarinet: { name: "Clarinet", family: "woodwind", clef: { sign: "G", line: 2 } },
};
const keyFifths = { C: 0, G: 1, D: 2, A: 3, E: 4, B: 5, "F#": 6, "C#": 7, F: -1, Bb: -2, Eb: -3, Ab: -4, Db: -5, Gb: -6, Cb: -7 };

editor = mountNotationWorkspace(workspaceRoot, {
  onNew: () => setScoreFromSetup({}),
  onFile: (file) => openLocalFile(file),
  onUndo: () => changeHistory(undo),
  onRedo: () => changeHistory(redo),
  onView: (mode) => { view = mode === "page" ? "page" : "continuous"; render(); },
  onTargetChange: (selection) => {
    selectedMeasureId = selection.measureId;
    selectedVoiceId = selection.voiceId;
    updateWorkspace();
  },
  onInsert: (kind, selection) => insertEvent(kind, selection),
  onLoadSound: (model) => loadSound(model),
  onPlay: () => playScore(),
  onStop: () => stopPlayback(),
});

function createId(prefix) {
  const suffix = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${suffix}`;
}

function setupToScore(setup = {}) {
  const instrument = instrumentSetup[setup.instrument] || instrumentSetup.piano;
  const [beatsText, beatUnitText] = String(setup.timeSignature || "4/4").split("/");
  const beats = Number(beatsText);
  const beatUnit = Number(beatUnitText);
  const meter = Number.isInteger(beats) && beats > 0 && Number.isInteger(beatUnit) && beatUnit > 0
    ? { beats, beatUnit }
    : { beats: 4, beatUnit: 4 };
  const fifths = keyFifths[setup.key] ?? 0;
  const title = String(setup.title || "Untitled score").trim() || "Untitled score";
  const bpm = Math.max(20, Math.min(320, Number(setup.bpm) || 120));
  const created = createScore({
    id: createId("score"),
    title,
    partName: instrument.name,
    meter,
    clef: instrument.clef,
    keySignature: { fifths, mode: "major" },
  });
  const parts = created.parts.map((part) => ({
    ...part,
    instrument: { name: instrument.name, family: instrument.family },
    staves: part.staves.map((staff) => ({
      ...staff,
      measures: staff.measures.map((measure) => ({ ...measure, tempo: { beatsPerMinute: bpm, beatUnit: 4 } })),
    })),
  }));
  return { document: { ...created, parts }, composer: String(setup.composer || "").trim(), sheet: String(setup.sheet || "single-staff") };
}

function setScoreFromSetup(setup) {
  const score = setupToScore(setup);
  documentModel = score.document;
  composer = score.composer;
  history = createHistory(documentModel);
  diagnostics = [];
  sourceLabel = "New score";
  selectedMeasureId = null;
  selectedVoiceId = null;
  status = score.sheet && score.sheet !== "single-staff"
    ? `Created a single-staff ${score.document.parts[0].name} score. The selected ${score.sheet.replaceAll("-", " ")} layout is not modeled in this Editor yet.`
    : "Blank score created with the selected setup.";
  view = "continuous";
  persistDraft();
  render();
}

function measureLocations(score) {
  const choices = [];
  for (const part of score.parts) for (const staff of part.staves) for (const measure of staff.measures) {
    choices.push({ id: measure.id, label: `${part.name} · measure ${measure.number}` });
  }
  return choices;
}

function voiceLocations(score, measureId) {
  for (const part of score.parts) for (const staff of part.staves) {
    const measure = staff.measures.find((item) => item.id === measureId);
    if (measure) return measure.voices.map((voice, index) => ({ id: voice.id, label: voice.label || `Voice ${index + 1}` }));
  }
  return [];
}

function selectedLocations() {
  const measures = documentModel ? measureLocations(documentModel) : [];
  if (!measures.some((item) => item.id === selectedMeasureId)) selectedMeasureId = measures[0]?.id ?? null;
  const voices = documentModel && selectedMeasureId ? voiceLocations(documentModel, selectedMeasureId) : [];
  if (!voices.some((item) => item.id === selectedVoiceId)) selectedVoiceId = voices[0]?.id ?? null;
  return { measures, selectedMeasureId, voices, selectedVoiceId };
}

function collectScoreLayout(score) {
  const engraved = engraveScore(score);
  const measureCount = Math.max(0, ...engraved.geometry.staves.map((staff) => staff.measures.length));
  const totalMeasureWidth = Math.max(1, ...engraved.geometry.staves.map((staff) => staff.measures.reduce((sum, measure) => sum + measure.bounds.width, 0)));
  const isPage = view === "page";
  const systemWidth = isPage ? 744 : Math.max(720, totalMeasureWidth + Math.max(0, measureCount - 1) * 8 + 1);
  const layoutResult = layoutScore(engraved.geometry, isPage
    ? { mode: "page", systemWidth, pageWidth: 840, pageHeight: 1100, marginX: 48, marginY: 52, systemGap: 64 }
    : { mode: "continuous", systemWidth, pageWidth: systemWidth + 96, pageHeight: Math.max(1000, engraved.geometry.bounds.height + 120), marginX: 48, marginY: 48, systemGap: 0 });
  const rendered = renderScoreLayoutSvg(engraved.geometry, layoutResult.layout, {
    document: score,
    title: score.title,
    description: `Notation Engine ${view} layout for ${score.title}`,
  });
  return { pages: rendered.pages, diagnostics: [...engraved.diagnostics, ...layoutResult.diagnostics, ...rendered.diagnostics] };
}

function render() {
  if (!documentModel) {
    editor.showPages([]);
    updateWorkspace();
    return;
  }
  try {
    const rendered = collectScoreLayout(documentModel);
    editor.showPages(rendered.pages);
    diagnostics = [...diagnostics.filter((item) => item.code?.startsWith("UNSUPPORTED_") || item.code?.startsWith("MUSICXML_") || item.code?.startsWith("SOUND_")), ...rendered.diagnostics];
    updateWorkspace();
  } catch (error) {
    editor.showPages([]);
    diagnostics = [...diagnostics, { severity: "error", code: "EDITOR_RENDER_FAILED", message: error instanceof Error ? error.message : String(error) }];
    status = "The score could not be rendered by the Notation Engine.";
    updateWorkspace();
  }
}

function updateWorkspace() {
  const locations = selectedLocations();
  editor.setState({
    title: documentModel?.title || "Untitled score",
    subtitle: composer ? `Composer: ${composer} · local workspace` : "Local score workspace",
    source: sourceLabel,
    meta: documentModel ? `${documentModel.parts.length} part${documentModel.parts.length === 1 ? "" : "s"} · ${view === "page" ? "Page layout" : "Continuous layout"}` : "No supported score loaded",
    status,
    view,
    hasScore: Boolean(documentModel),
    canUndo: Boolean(history?.past.length),
    canRedo: Boolean(history?.future.length),
    measures: locations.measures,
    selectedMeasureId: locations.selectedMeasureId,
    voices: locations.voices,
    selectedVoiceId: locations.selectedVoiceId,
    diagnostics,
    soundStatus,
    soundLoading,
    soundLoaded: Boolean(loadedSoundModel && soundEngine?.model === loadedSoundModel),
    isPlaying,
  });
}

function persistDraft() {
  if (!documentModel) return;
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ version: 1, document: documentModel, composer, sourceLabel, updatedAt: new Date().toISOString() }));
  } catch {
    status = "Score is open, but this browser could not save the local draft (storage may be full or blocked).";
  }
}

function changeHistory(operation) {
  if (!history) return;
  history = operation(history);
  documentModel = history.present;
  status = operation === undo ? "Last Notation Engine edit undone." : "Notation Engine edit restored.";
  persistDraft();
  render();
}

function insertEvent(kind, selection) {
  if (!history || !documentModel || !selection.measureId || !selection.voiceId) return;
  const target = documentModel.parts.flatMap((part) => part.staves.flatMap((staff) => staff.measures
    .filter((measure) => measure.id === selection.measureId)
    .flatMap((measure) => measure.voices.filter((voice) => voice.id === selection.voiceId).map((voice) => ({ part, staff, measure, voice })))))[0];
  if (!target) return;
  const [numerator, denominator] = selection.duration.split("/").map(Number);
  const eventDuration = duration(numerator, denominator);
  let cursor = timingPosition(0, 1);
  for (const event of target.voice.events) {
    const onset = event.onsetPosition || cursor;
    const end = addTimingPositions(onset, effectiveTimingDuration(event.duration, event.tuplet));
    if (end.numerator * cursor.denominator > cursor.numerator * end.denominator) cursor = end;
  }
  const [step, octaveText] = selection.pitch.match(/^([A-G])(-?\d+)$/)?.slice(1) || ["G", "4"];
  const event = kind === "rest"
    ? { kind: "rest", id: createId("rest"), onsetPosition: cursor, duration: eventDuration }
    : { kind: "note", id: createId("note"), onsetPosition: cursor, duration: eventDuration, pitch: { step, alter: 0, octave: Number(octaveText) } };
  const result = applyHistoryCommand(history, {
    type: "insert-event",
    partId: target.part.id,
    staffId: target.staff.id,
    measureId: target.measure.id,
    voiceId: target.voice.id,
    event,
  });
  if (!result.applied) {
    diagnostics = result.diagnostics;
    status = "Notation Engine rejected the edit; see diagnostics.";
    updateWorkspace();
    return;
  }
  history = result.history;
  documentModel = history.present;
  diagnostics = [];
  status = `${kind === "rest" ? "Rest" : `Note ${step}${octaveText}`} inserted through the Notation Engine.`;
  persistDraft();
  render();
}

async function openLocalFile(file) {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "mxl") return showFileFailure("Compressed MusicXML (.mxl) is not supported. Choose a raw .xml or .musicxml file.");
  if (["mid", "midi"].includes(extension)) return showFileFailure("MIDI is not a notation import format here. Choose raw .xml or .musicxml MusicXML.");
  if (!new Set(["xml", "musicxml"]).has(extension)) return showFileFailure("Choose a raw .xml or .musicxml MusicXML file.");
  try {
    const source = await file.text();
    const parsed = parseMusicXml(source);
    diagnostics = [...parsed.diagnostics];
    if (!parsed.document || parsed.diagnostics.some((item) => item.severity === "error")) {
      documentModel = null;
      history = null;
      sourceLabel = file.name;
      status = "This file was not opened: only valid score-partwise MusicXML in the Engine's supported subset is accepted.";
      render();
      return;
    }
    documentModel = parsed.document;
    history = createHistory(documentModel);
    selectedMeasureId = null;
    selectedVoiceId = null;
    composer = "";
    sourceLabel = file.name;
    status = "MusicXML was read locally and rendered through the Notation Engine. No file was uploaded.";
    persistDraft();
    render();
  } catch (error) {
    showFileFailure(`Could not read this local file: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function showFileFailure(message) {
  documentModel = null;
  history = null;
  sourceLabel = "Import not completed";
  status = message;
  diagnostics = [{ severity: "error", code: "UNSUPPORTED_LOCAL_FILE", message }];
  render();
}

async function loadSound(modelId) {
  if (!documentModel || soundLoading) return;
  const model = SOUND_FONT_MODELS[modelId];
  if (!model) {
    soundStatus = "Sound Engine did not recognize this model.";
    updateWorkspace();
    return;
  }
  soundLoading = true;
  soundStatus = `Loading ${model.displayName} (${model.bytes.toLocaleString()} bytes) from the public Sound Engine host…`;
  updateWorkspace();
  try {
    if (typeof AudioContext === "undefined") throw new Error("Web Audio AudioContext is not available in this browser.");
    if (!soundContext || soundContext.state === "closed") soundContext = new AudioContext();
    if (!soundEngine) {
      const backend = new SpessaSynthBrowserBackend(soundContext, { workletUrl: new URL("./spessasynth_processor.min.js", import.meta.url) });
      soundEngine = new SoundEngine(new R2SoundFontLoader(), backend);
    }
    await soundEngine.load(modelId);
    loadedSoundModel = modelId;
    soundStatus = `${model.displayName} loaded. Press Play to start playback.`;
    status = `Sound Engine loaded ${model.displayName}; model remains in this page's memory.`;
  } catch (error) {
    loadedSoundModel = null;
    soundStatus = `Sound load failed: ${error instanceof Error ? error.message : String(error)}`;
    status = "SoundFont loading failed; your score remains available without audio.";
    diagnostics = [...diagnostics, { severity: "error", code: "SOUND_LOAD_FAILED", message: soundStatus }];
  } finally {
    soundLoading = false;
    updateWorkspace();
  }
}

async function playScore() {
  if (!documentModel || !soundEngine || !loadedSoundModel) return;
  try {
    if (playbackTimer !== null) window.clearTimeout(playbackTimer);
    playbackTimer = null;
    await soundContext.resume();
    soundEngine.stop();
    const playback = soundEngine.play(documentModel);
    diagnostics = [...diagnostics.filter((item) => item.code !== "SOUND_PLAYBACK_DIAGNOSTIC"), ...playback.diagnostics.map((item) => ({ ...item, code: `SOUND_${item.code}` }))];
    isPlaying = playback.events.some((item) => item.type === "note-on");
    const playbackEndSeconds = Math.max(0, ...playback.events.map((item) => item.timeSeconds));
    if (isPlaying) {
      playbackTimer = window.setTimeout(() => {
        playbackTimer = null;
        isPlaying = false;
        soundStatus = "Playback complete.";
        updateWorkspace();
      }, playbackEndSeconds * 1000 + 100);
    }
    soundStatus = playback.diagnostics.length
      ? `Playing supported events; ${playback.diagnostics.length} Sound Engine limitation${playback.diagnostics.length === 1 ? "" : "s"} reported below.`
      : "Playing through the Sound Engine.";
    if (!isPlaying) soundStatus = "No playable pitched note events were found in this score.";
  } catch (error) {
    if (playbackTimer !== null) window.clearTimeout(playbackTimer);
    playbackTimer = null;
    isPlaying = false;
    soundStatus = `Playback failed: ${error instanceof Error ? error.message : String(error)}`;
    diagnostics = [...diagnostics, { severity: "error", code: "SOUND_PLAYBACK_FAILED", message: soundStatus }];
  }
  updateWorkspace();
}

function stopPlayback() {
  if (!soundEngine) return;
  if (playbackTimer !== null) window.clearTimeout(playbackTimer);
  playbackTimer = null;
  isPlaying = false;
  try {
    soundEngine.stop();
    soundStatus = "Playback stopped.";
  } catch (error) {
    soundStatus = `Could not stop playback: ${error instanceof Error ? error.message : String(error)}`;
  }
  updateWorkspace();
}

function readSessionValue(key) {
  try {
    const value = sessionStorage.getItem(key);
    sessionStorage.removeItem(key);
    return value;
  } catch {
    return null;
  }
}

function consumePendingFile() {
  return new Promise((resolve) => {
    if (!window.indexedDB) return resolve(null);
    const request = indexedDB.open(HANDOFF_DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore("handoff");
    request.onerror = () => resolve(null);
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction("handoff", "readwrite");
      const store = transaction.objectStore("handoff");
      const getRequest = store.get("pending-file");
      let file = null;
      getRequest.onsuccess = () => {
        file = getRequest.result || null;
        if (file) store.delete("pending-file");
      };
      transaction.oncomplete = () => { database.close(); resolve(file); };
      transaction.onerror = () => { database.close(); resolve(null); };
      transaction.onabort = () => { database.close(); resolve(null); };
    };
  });
}

function restoreDraft() {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return false;
    const saved = JSON.parse(raw);
    if (saved.version !== 1 || !saved.document || validateScore(saved.document).some((item) => item.severity === "error")) return false;
    documentModel = saved.document;
    history = createHistory(documentModel);
    selectedMeasureId = null;
    selectedVoiceId = null;
    composer = String(saved.composer || "");
    sourceLabel = saved.sourceLabel || "Restored local draft";
    status = "Restored the latest valid draft saved only in this browser.";
    return true;
  } catch {
    return false;
  }
}

const pendingFile = await consumePendingFile();
const pendingSetup = readSessionValue(PENDING_SETUP_KEY);
if (pendingFile) {
  await openLocalFile(pendingFile);
} else if (pendingSetup) {
  try { setScoreFromSetup(JSON.parse(pendingSetup)); }
  catch { setScoreFromSetup({}); status = "Saved setup could not be restored, so the default score was opened."; }
} else if (restoreDraft()) {
  render();
} else {
  setScoreFromSetup({});
}
