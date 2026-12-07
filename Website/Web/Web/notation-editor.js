import {
  addTimingPositions,
  applyHistoryCommand,
  applyHistoryTransaction,
  createHistory,
  createScore,
  duration,
  engraveScore,
  effectiveTimingDuration,
  layoutScore,
  redo,
  renderScoreLayoutSvg,
  timingPosition,
  undo,
  validateScore,
} from "./notation-engine.js?v=2026-12-06b";
import {
  R2SoundFontLoader,
  SOUND_FONT_MODELS,
  SoundEngine,
  SpessaSynthBrowserBackend,
} from "./sound-engine.js";
import { mountNotationWorkspace } from "./writer-notation-workspace.js?v=2026-12-07a";

const PENDING_SETUP_KEY = "msharing.notationEditor.pendingSetup.v1";
const HANDOFF_DB_NAME = "msharing-notation-editor-local";
const DRAFT_KEY = "msharing.notationEditor.localDraft.v1";
const workspaceRoot = document.querySelector("[data-writer-workspace]");
if (!workspaceRoot) throw new Error("Notation Editor workspace root is missing");

let editor = null;
let history = null;
let documentModel = null;
let standaloneNotation = null;
let standaloneEnginePromise = null;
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
let selectedVoiceNumber = 1;
let selectedDuration = "1/4";
let pendingAlter = null;
let editorMode = "note-entry";
let pitchStep = "G";
let pitchOctave = 4;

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

function loadStandaloneNotationEngine() {
  if (globalThis.MSharingNotationEngine) return Promise.resolve(globalThis.MSharingNotationEngine);
  if (!standaloneEnginePromise) {
    const script = document.createElement("script");
    script.src = new URL("./notation-engine-public.js?v=1.0.0", import.meta.url).href;
    script.async = true;
    standaloneEnginePromise = new Promise((resolve, reject) => {
      script.addEventListener("load", () => {
        const engine = globalThis.MSharingNotationEngine;
        if (engine) resolve(engine);
        else reject(new Error("Standalone Notation Engine bundle loaded without its public API."));
      }, { once: true });
      script.addEventListener("error", () => reject(new Error("Standalone Notation Engine browser bundle could not be loaded.")), { once: true });
      document.head.append(script);
    }).catch((error) => {
      standaloneEnginePromise = null;
      throw error;
    });
  }
  return standaloneEnginePromise;
}

editor = mountNotationWorkspace(workspaceRoot, {
  onBack: () => window.location.assign("notation-lab.html"),
  onPitchChange: ({ step, octave }) => {
    pitchStep = step;
    pitchOctave = octave;
    status = `Default note pitch set to ${pitchStep}${pitchOctave}.`;
    updateWorkspace();
  },
  onEditorControl: (id) => handleEditorControl(id),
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
  standaloneNotation = null;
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
  selectedVoiceId = voices[selectedVoiceNumber - 1]?.id ?? voices[0]?.id ?? null;
  return { measures, selectedMeasureId, voices, selectedVoiceId };
}

function render() {
  updateWorkspace();
}

function renderNotation() {
  if (standaloneNotation) {
    return {
      title: standaloneNotation.title,
      pages: [{ svg: standaloneNotation.svg, label: `Imported score: ${sourceLabel}` }],
      state: standaloneNotation.state,
    };
  }
  if (!documentModel) return { title: "Untitled score", pages: [], state: "Waiting for a score" };
  const engraved = engraveScore(documentModel);
  const measureCount = Math.max(0, ...engraved.geometry.staves.map((staff) => staff.measures.length));
  const largestStaffWidth = Math.max(0, ...engraved.geometry.staves.map((staff) => staff.measures.reduce((width, measure) => width + measure.bounds.width, 0)));
  const systemWidth = Math.max(720, largestStaffWidth + Math.max(0, measureCount - 1) * 8 + 1);
  const laidOut = layoutScore(engraved.geometry, {
    mode: "continuous",
    systemWidth,
    pageWidth: systemWidth + 80,
    pageHeight: Math.max(1000, engraved.geometry.bounds.height + 80),
    systemGap: 0,
  });
  const rendered = renderScoreLayoutSvg(engraved.geometry, laidOut.layout, {
    document: documentModel,
    title: documentModel.title,
    description: "Notation rendered by the M Sharing Notation Engine",
  });
  const renderingDiagnostics = [...engraved.diagnostics, ...laidOut.diagnostics, ...rendered.diagnostics];
  const errorCount = renderingDiagnostics.filter((item) => item.severity === "error").length;
  return { title: documentModel.title, pages: rendered.pages, state: errorCount > 0 ? `${errorCount} rendering issue${errorCount === 1 ? "" : "s"} reported` : `${rendered.pages.length} notation view${rendered.pages.length === 1 ? "" : "s"} rendered` };
}

function updateWorkspace() {
  selectedLocations();
  editor.setState({
    editorMode,
    selectedDuration,
    pendingAlter,
    selectedVoiceNumber,
    pitchStep,
    pitchOctave,
    status,
  });
  editor.setNotation(renderNotation());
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
  if (!history || !documentModel) return;
  const activeTarget = selectedEditorTarget();
  const measureId = selection.measureId || activeTarget?.measure.id;
  const voiceId = selection.voiceId || activeTarget?.voice.id;
  if (!measureId || !voiceId) return;
  const target = documentModel.parts.flatMap((part) => part.staves.flatMap((staff) => staff.measures
    .filter((measure) => measure.id === measureId)
    .flatMap((measure) => measure.voices.filter((voice) => voice.id === voiceId).map((voice) => ({ part, staff, measure, voice })))))[0];
  if (!target) return;
  const [numerator, denominator] = selection.duration.split("/").map(Number);
  const eventDuration = duration(numerator, denominator);
  let cursor = timingPosition(0, 1);
  for (const event of target.voice.events) {
    const onset = event.onsetPosition || cursor;
    const end = addTimingPositions(onset, effectiveTimingDuration(event.duration, event.tuplet));
    if (end.numerator * cursor.denominator > cursor.numerator * end.denominator) cursor = end;
  }
  const step = selection.step || pitchStep;
  const octaveText = String(selection.octave || pitchOctave);
  const event = kind === "rest"
    ? { kind: "rest", id: createId("rest"), onsetPosition: cursor, duration: eventDuration }
    : { kind: "note", id: createId("note"), onsetPosition: cursor, duration: eventDuration, pitch: { step, alter: Number.isFinite(selection.alter) ? selection.alter : pendingAlter, octave: Number(octaveText) } };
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
  pendingAlter = null;
  persistDraft();
  render();
}


function selectedEditorTarget() {
  if (!documentModel) return null;
  const locations = selectedLocations();
  for (const part of documentModel.parts) for (const staff of part.staves) {
    const measure = staff.measures.find((item) => item.id === locations.selectedMeasureId);
    const voice = measure?.voices.find((item) => item.id === locations.selectedVoiceId);
    if (measure && voice) return { part, staff, measure, voice };
  }
  return null;
}

function applyToolbarCommands(commands, successMessage) {
  if (!history || !documentModel) {
    status = "Create or open a score before using notation controls.";
    updateWorkspace();
    return false;
  }
  const result = commands.length === 1
    ? applyHistoryCommand(history, commands[0])
    : applyHistoryTransaction(history, commands);
  if (!result.applied) {
    diagnostics = [...result.diagnostics];
    status = `${result.diagnostics[0]?.message || "The Notation Engine rejected this edit."}`;
    updateWorkspace();
    return false;
  }
  history = result.history;
  documentModel = history.present;
  diagnostics = [];
  status = successMessage;
  persistDraft();
  render();
  return true;
}

function latestEvents(target, count = 1) {
  return target?.voice.events.slice(-count) ?? [];
}

function addSecondaryVoice() {
  if (!documentModel) return false;
  const commands = [];
  for (const part of documentModel.parts) for (const staff of part.staves) for (const measure of staff.measures) {
    if (measure.voices.length < 2) commands.push({
      type: "add-voice",
      measureId: measure.id,
      index: 1,
      voice: { id: createId("voice"), label: "Voice 2", events: [] },
    });
  }
  if (!commands.length) return true;
  return applyToolbarCommands(commands, "Voice 2 added across the score through the Notation Engine.");
}

function addScoreMeasure() {
  if (!documentModel) {
    status = "Create or open a score before adding a measure.";
    updateWorkspace();
    return;
  }
  const commands = [];
  for (const part of documentModel.parts) for (const staff of part.staves) {
    const last = staff.measures.at(-1);
    if (!last) continue;
    commands.push({
      type: "add-measure",
      staffId: staff.id,
      index: staff.measures.length,
      measure: {
        ...last,
        id: createId("measure"),
        number: Math.max(...staff.measures.map((measure) => measure.number)) + 1,
        directions: [],
        navigationControls: [],
        hairpins: [],
        barlines: [],
        chordSymbols: [],
        voices: last.voices.map((voice) => ({ ...voice, id: createId("voice"), events: [] })),
      },
    });
  }
  if (applyToolbarCommands(commands, "Measure added through the Notation Engine.")) {
    const firstStaff = documentModel.parts[0]?.staves[0];
    selectedMeasureId = firstStaff?.measures.at(-1)?.id ?? selectedMeasureId;
    render();
  }
}

function editLatestEvents(action) {
  const target = selectedEditorTarget();
  if (!target) {
    status = "Create or open a score before applying notation marks.";
    updateWorkspace();
    return;
  }
  let commands = [];
  let message = "Notation mark applied through the Notation Engine.";
  if (["marcato", "accent", "tenuto", "staccato"].includes(action)) {
    const event = latestEvents(target)[0];
    if (!event || event.kind === "rest") {
      status = "Add a note first; articulations apply to the latest note.";
      updateWorkspace();
      return;
    }
    commands = [{ type: "replace-event", eventId: event.id, event: { ...event, articulations: [...new Set([...(event.articulations ?? []), action])] } }];
    message = `${action} articulation applied to the latest note.`;
  } else if (action === "slur" || action === "tuplet" || action === "beam") {
    const count = action === "tuplet" ? 3 : 2;
    const events = latestEvents(target, count);
    if (events.length !== count || events.some((event) => event.kind !== "note" && event.kind !== "chord")) {
      status = `Add ${count} eligible notes first to apply ${action}.`;
      updateWorkspace();
      return;
    }
    if (action === "slur") {
      commands = events.map((event, index) => ({ type: "replace-event", eventId: event.id, event: { ...event, ...(index === 0 ? { slurStart: true } : { slurStop: true }) } }));
      message = "Slur applied to the latest two notes.";
    } else if (action === "tuplet") {
      commands = events.map((event) => ({ type: "replace-event", eventId: event.id, event: { ...event, tuplet: { actual: 3, normal: 2 } } }));
      message = "3:2 tuplet applied to the latest three notes.";
    } else {
      commands = events.map((event, index) => ({ type: "replace-event", eventId: event.id, event: { ...event, beamMarkers: [{ number: 1, value: index === 0 ? "begin" : "end" }] } }));
      message = "Beam joined across the latest two notes.";
    }
  } else if (action === "tie") {
    const [previous, last] = target.voice.events.slice(-2);
    if (!last || !previous || previous.kind !== "note" || last.kind !== "note" || previous.pitch.step !== last.pitch.step || previous.pitch.alter !== last.pitch.alter || previous.pitch.octave !== last.pitch.octave) {
      status = "Tie needs two matching-pitch notes in the current voice.";
      updateWorkspace();
      return;
    }
    commands = [
      { type: "replace-event", eventId: previous.id, event: { ...previous, tieStart: true } },
      { type: "replace-event", eventId: last.id, event: { ...last, tieStop: true } },
    ];
    message = "Matching notes tied through the Notation Engine.";
  }
  applyToolbarCommands(commands, message);
}

function handleEditorControl(id) {
  if (standaloneNotation) {
    status = "This imported score is display-only in this flow; Editor edit commands are not connected to the standalone Engine yet.";
    updateWorkspace();
    return;
  }
  const durationByControl = {
    "note-64th": "1/64", "note-32nd": "1/32", "note-16th": "1/16", "note-eighth": "1/8",
    "note-quarter": "1/4", "note-half": "1/2", "note-whole": "1/1", "note-dotted-quarter": "3/8",
  };
  if (id in durationByControl) {
    selectedDuration = durationByControl[id];
    editorMode = "note-entry";
    insertEvent("note", { duration: selectedDuration, step: pitchStep, octave: pitchOctave, alter: pendingAlter ?? 0 });
    return;
  }
  if (id === "mode-note-entry" || id === "mode-select") {
    editorMode = id === "mode-note-entry" ? "note-entry" : "select";
    status = editorMode === "select" ? "Select mode is active; this Header-only Editor has no score surface to select from." : "Note-entry mode is active; duration controls insert at the current voice cursor.";
    updateWorkspace();
    return;
  }
  if (id === "rest") {
    insertEvent("rest", { duration: selectedDuration });
    return;
  }
  const accidentalAlter = { "accidental-double-flat": -2, "accidental-flat": -1, "accidental-natural": 0, "accidental-sharp": 1, "accidental-double-sharp": 2 };
  if (id in accidentalAlter) {
    pendingAlter = accidentalAlter[id];
    status = `Next inserted note uses accidental alteration ${pendingAlter}.`;
    updateWorkspace();
    return;
  }
  if (id === "voice-1" || id === "voice-2") {
    const desired = Number(id.at(-1));
    if (desired === 2 && documentModel?.parts.some((part) => part.staves.some((staff) => staff.measures.some((measure) => measure.voices.length < 2)))) {
      if (!addSecondaryVoice()) return;
    }
    selectedVoiceNumber = desired;
    const locations = selectedLocations();
    selectedVoiceId = locations.voices[desired - 1]?.id ?? locations.voices[0]?.id ?? null;
    status = `Voice ${desired} selected.`;
    updateWorkspace();
    return;
  }
  if (id === "add-measure") return addScoreMeasure();
  if (id === "settings") {
    status = "Editor settings opened.";
    updateWorkspace();
    return;
  }
  editLatestEvents(id);
}

async function openLocalFile(file) {
  try {
    const engine = await loadStandaloneNotationEngine();
    const bytes = new Uint8Array(await file.arrayBuffer());
    const parsed = engine.readMusicFile(bytes, { filename: file.name });
    const readDiagnostics = Array.isArray(parsed.diagnostics) ? parsed.diagnostics : [];
    if (parsed.format === "midi") {
      return showFileFailure("MIDI carries performance events, not a notation score. Open MusicXML (.xml, .musicxml, .mxl), MuseScore (.mscx, .mscz), ABC (.abc), or MEI (.mei) instead.", readDiagnostics);
    }
    if (!parsed.score) {
      const detail = readDiagnostics.find((item) => item.severity === "error")?.message;
      return showFileFailure(detail || "The current Notation Engine could not read this file as a supported notation format.", readDiagnostics);
    }
    const validationDiagnostics = engine.validateScore(parsed.score);
    const invalidScore = [...readDiagnostics, ...validationDiagnostics].find((item) => item.severity === "error");
    if (invalidScore) return showFileFailure(invalidScore.message, [...readDiagnostics, ...validationDiagnostics]);
    const rendered = engine.renderSvg(parsed.score, { pageWidth: 80, pageHeight: 110 });
    if (!rendered.svg) {
      return showFileFailure("The current Notation Engine read this score but did not produce an SVG for the Editor Canvas.", [...readDiagnostics, ...validationDiagnostics, ...(rendered.diagnostics || [])]);
    }
    const consistency = engine.checkDisplaySoundConsistency(parsed.score);
    diagnostics = [
      ...readDiagnostics,
      ...validationDiagnostics,
      ...(rendered.diagnostics || []),
      ...(consistency.diagnostics || []),
    ];
    standaloneNotation = {
      title: parsed.score.title || file.name,
      svg: rendered.svg,
      state: consistency.ok ? "Rendered by the standalone Notation Engine" : "Rendered with a display/sound consistency diagnostic",
    };
    documentModel = null;
    history = null;
    selectedMeasureId = null;
    selectedVoiceId = null;
    composer = "";
    sourceLabel = file.name;
    status = consistency.ok
      ? `${file.name} was read and rendered by the current Notation Engine. The file stayed in this browser.`
      : `${file.name} was rendered by the current Notation Engine, which reported a display/sound consistency issue.`;
    render();
  } catch (error) {
    showFileFailure(`Could not read this local file: ${error instanceof Error ? error.message : String(error)}`);
  }
}

function showFileFailure(message, details = []) {
  documentModel = null;
  standaloneNotation = null;
  history = null;
  sourceLabel = "Import not completed";
  status = message;
  diagnostics = details.length ? details : [{ severity: "error", code: "UNSUPPORTED_LOCAL_FILE", message }];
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
    standaloneNotation = null;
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
