import {
  R2SoundFontLoader,
  SOUND_FONT_MODELS,
  SoundEngine,
  SpessaSynthBrowserBackend,
} from "./sound-engine.js?v=bfd90942fe43";
import { mountNotationWorkspace } from "./writer-notation-workspace.js?v=c1b3761a9753";
import { WriterHistory } from "./writer-history.js?v=4d81ca8c29d3";
import { toCanonicalScore, toWriterDocument, transposeWriterDocument } from "./writer-score-adapter.js?v=f0a662080e88";
import { buildPrintDocument, createExportPlan, exportFileName } from "./writer-output.js?v=a15a52ed52e3";
import { readNotationFile } from "./notation-file.js?v=ba0c97486f95";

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
let view = "page";
let swing = "straight";
let diagnostics = [];
let status = "Create a score or open a local MusicXML file.";
let soundStatus = "SoundFont not loaded.";
let soundLoading = false;
let isPlaying = false;
let isPaused = false;
let playbackTimer = null;
let playbackAnimation = null;
let playbackEvents = [];
let cursorEvents = [];
let cursorIndex = -1;
let lastCursorEventId = null;
let selectedSourceId = null;
let scoreSourceMap = [];
let soundContext = null;
let soundEngine = null;
let loadedSoundModel = null;
let selectedMeasureId = null;
let selectedVoiceId = null;
let selectedVoiceNumber = 1;
let selectedDuration = "1/4";
let pendingAlter = null;
let insertionRatio = null;
let insertionYRatio = null;
let insertionPitch = null;
let currentLayout = null;
let cursorMaps = [];
let editorMode = "note-entry";
let chordMode = false;
let lastEntry = null;
let pitchStep = "G";
let pitchOctave = 4;

const notationEngine = globalThis.MSharingNotationEngine;
const {
  addTimingPositions,
  createScore,
  duration,
  effectiveTimingDuration,
  timingPosition,
  validateScore,
} = notationEngine ?? {};
let glyphLibrary = null;
let glyphError = "";
try {
  if (!notationEngine) throw new Error("Notation Engine browser bundle is missing");
  const response = await fetch("Bravura.otf?v=2026-12-07c");
  if (!response.ok) throw new Error(`Bravura.otf returned ${response.status}`);
  glyphLibrary = notationEngine.createGlyphLibrary(await response.arrayBuffer());
} catch (error) {
  glyphError = error instanceof Error ? error.message : String(error);
}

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
  onBack: () => window.location.assign("notation-lab.html"),
  onSwingChange: ({ value }) => {
    swing = value === "swing" || value === "hard" ? value : "straight";
    status = swing === "straight" ? "Playback swing is off." : swing === "hard" ? "Playback uses hard 3:1 eighth swing." : "Playback uses 2:1 eighth swing.";
    updateWorkspace();
  },
  onPitchChange: ({ step, octave }) => {
    pitchStep = step;
    pitchOctave = octave;
    status = `Default note pitch set to ${pitchStep}${pitchOctave}.`;
    updateWorkspace();
  },
  onEditorControl: (id) => handleEditorControl(id),
  onExport: (format) => exportScore(format),
  onTransport: (action) => handleTransport(action),
  onSourceSelect: (sourceId) => selectSource(sourceId),
  onMeasureSelect: (selection) => selectMeasure(selection),
  onScoreHit: (point) => handleScoreHit(point),
});

function findEventLocation(sourceId) {
  if (!documentModel || !sourceId) return null;
  for (const part of documentModel.parts) for (const staff of part.staves) for (const measure of staff.measures) {
    for (const voice of measure.voices) {
      const event = voice.events.find((candidate) => candidate.id === sourceId
        || (candidate.kind === "chord" && Array.isArray(candidate.pitches)
          && candidate.pitches.some((_, index) => `${candidate.id}-${index + 1}` === sourceId)));
      if (event) {
        const toneIndex = event.kind === "chord" && event.id !== sourceId
          ? event.pitches?.findIndex((_, index) => `${event.id}-${index + 1}` === sourceId)
          : undefined;
        return { part, staff, measure, voice, event, ...(toneIndex === undefined || toneIndex < 0 ? {} : { toneIndex }) };
      }
    }
  }
  return null;
}

function findChordSymbolLocation(sourceId) {
  if (!documentModel || !sourceId) return null;
  for (const part of documentModel.parts) for (const staff of part.staves) for (const measure of staff.measures) {
    const symbol = measure.chordSymbols?.find((candidate) => candidate.id === sourceId);
    if (symbol) return { part, staff, measure, symbol };
  }
  return null;
}

function selectChordSymbol(sourceId) {
  const location = findChordSymbolLocation(sourceId);
  selectedSourceId = sourceId;
  insertionRatio = null;
  insertionYRatio = null;
  insertionPitch = null;
  if (location) {
    selectedMeasureId = location.measure.id;
    const voice = location.measure.voices[selectedVoiceNumber - 1] ?? location.measure.voices[0];
    selectedVoiceId = voice?.id ?? null;
    selectedVoiceNumber = voice?.number ?? 1;
    status = `Selected chord symbol ${location.symbol.value} in measure ${location.measure.number}.`;
  } else {
    status = `Selected score event ${sourceId}.`;
  }
  updateWorkspace();
}

function selectSource(sourceId, hit = {}) {
  const location = findEventLocation(sourceId);
  const hitPitch = hit.pitch ?? (location?.toneIndex === undefined ? undefined : location.event.pitches?.[location.toneIndex]);
  if (editorMode === "note-entry" && location) {
    const pitch = hitPitch ?? (location.event.kind === "note"
      ? location.event.pitch
      : location.event.kind === "chord" ? location.event.pitches?.[0] : null);
    if (pitch !== null && pitch !== undefined) {
      const onset = location.event.onsetPosition || timingPosition(0, 1);
      const next = addTimingPositions(onset, effectiveTimingDuration(location.event.duration, location.event.tuplet));
      selectedMeasureId = location.measure.id;
      selectedVoiceId = location.voice.id;
      selectedVoiceNumber = location.voice.number;
      selectedSourceId = null;
      insertionRatio = chordMode ? null : onsetRatio(next, location.measure);
      insertionYRatio = null;
      insertionPitch = pitch;
      insertEvent("note", {
        measureId: location.measure.id,
        voiceId: location.voice.id,
        duration: selectedDuration,
        ...(chordMode ? { onsetPosition: onset } : {}),
        step: pitch.step,
        octave: pitch.octave,
        alter: pitch.alter,
      });
      return;
    }
  }
  selectedSourceId = location?.event.id ?? sourceId;
  insertionRatio = null;
  insertionYRatio = null;
  insertionPitch = hitPitch ?? (location?.event.kind === "note" ? location.event.pitch : null);
  if (location) {
    selectedMeasureId = location.measure.id;
    selectedVoiceId = location.voice.id;
    selectedVoiceNumber = location.voice.number;
    status = `Selected ${location.event.kind} in measure ${location.measure.number}.`;
  } else {
    status = sourceId ? `Selected score event ${sourceId}.` : status;
  }
  updateWorkspace();
}

function selectMeasure({ measureId, ratio, verticalRatio }) {
  const location = findMeasureLocation(measureId);
  if (!location) return;
  const voice = location.measure.voices[selectedVoiceNumber - 1] ?? location.measure.voices[0];
  selectedMeasureId = location.measure.id;
  selectedVoiceId = voice?.id ?? null;
  selectedVoiceNumber = voice?.number ?? 1;
  selectedSourceId = null;
  insertionRatio = Number.isFinite(ratio) ? Math.min(1, Math.max(0, ratio)) : null;
  insertionYRatio = Number.isFinite(verticalRatio) ? Math.max(-3, Math.min(3, verticalRatio)) : null;
  insertionPitch = null;
  if (editorMode === "note-entry") {
    if (voice === undefined) return;
    const chord = chordMode && lastEntry !== null
      && lastEntry.measureId === location.measure.id
      && lastEntry.voiceId === voice.id;
    if (chord) insertionRatio = lastEntry.ratio;
    insertEvent("note", {
      measureId: location.measure.id,
      voiceId: voice.id,
      duration: selectedDuration,
      ...(chord ? { onsetPosition: lastEntry.onsetPosition } : {}),
    });
    return;
  }
  chordMode = false;
  status = `Measure ${location.measure.number} selected${insertionRatio === null ? "" : ` at ${Math.round(insertionRatio * 100)}%`}.`;
  updateWorkspace();
}

function handleScoreHit({ pageIndex, x, y }) {
  if (currentLayout === null || typeof notationEngine?.hitTest !== "function") return false;
  const hit = notationEngine.hitTest(currentLayout, { pageIndex, x, y });
  if (hit === undefined) return false;
  if (hit.kind === "measure" || (hit.sourceId?.startsWith("measure-rest-") ?? false)) {
    if (!hit.measureId) return false;
    selectMeasure({
      measureId: hit.measureId,
      ratio: hit.measure.width > 0 ? (x - hit.measure.x) / hit.measure.width : 0,
      verticalRatio: hit.measure.height > 0 ? (y - hit.measure.y) / hit.measure.height : null,
    });
    return true;
  }
  if (hit.kind === "chord-symbol") {
    if (!hit.sourceId) return false;
    selectChordSymbol(hit.sourceId);
    return true;
  }
  const sourceId = hit.sourceId ?? hit.eventId;
  if (!sourceId) return false;
  const pitch = hit.event?.noteheads?.[hit.noteheadIndex ?? 0]?.pitch;
  selectSource(sourceId, { ...(pitch === undefined ? {} : { pitch }) });
  return true;
}

function createId(prefix) {
  const suffix = globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${suffix}`;
}

function staffPlanFor(instrumentKey, sheet, instrument) {
  if (instrumentKey === "piano" && sheet === "grand-staff") {
    return [
      { clef: { sign: "G", line: 2 }, lines: 5 },
      { clef: { sign: "F", line: 4 }, lines: 5 },
    ];
  }
  if (instrumentKey === "guitar" && sheet === "treble-tab") {
    return [
      { clef: { sign: "G", line: 2 }, lines: 5 },
      { clef: { sign: "TAB" }, lines: 6 },
    ];
  }
  if (instrumentKey === "guitar" && sheet === "tablature") {
    return [{ clef: { sign: "TAB" }, lines: 6 }];
  }
  return [{ clef: instrument.clef, lines: 5 }];
}

function setupToScore(setup = {}) {
  const instrumentKey = setup.instrument in instrumentSetup ? setup.instrument : "piano";
  const instrument = instrumentSetup[instrumentKey];
  const sheet = String(setup.sheet || "single-staff");
  const [beatsText, beatUnitText] = String(setup.timeSignature || "4/4").split("/");
  const beats = Number(beatsText);
  const beatUnit = Number(beatUnitText);
  const meter = Number.isInteger(beats) && beats > 0 && Number.isInteger(beatUnit) && beatUnit > 0
    ? { beats, beatUnit }
    : { beats: 4, beatUnit: 4 };
  const fifths = keyFifths[setup.key] ?? 0;
  const title = String(setup.title || "Untitled score").trim() || "Untitled score";
  const bpm = Math.max(20, Math.min(320, Number(setup.bpm) || 120));
  const staffPlan = staffPlanFor(instrumentKey, sheet, instrument);
  const sheetModeled = sheet === "single-staff" || sheet === "drum-staff"
    || (instrumentKey === "piano" && sheet === "grand-staff")
    || (instrumentKey === "guitar" && (sheet === "treble-tab" || sheet === "tablature"));
  const created = createScore({
    id: createId("score"),
    title,
    partName: instrument.name,
    meter,
    clef: staffPlan[0].clef,
    keySignature: { fifths, mode: "major" },
  });
  const baseMeasure = created.parts[0].staves[0].measures[0];
  const staves = staffPlan.map((plan, index) => ({
    id: createId("staff"),
    number: index + 1,
    lines: plan.lines,
    measures: [{
      ...baseMeasure,
      id: createId("measure"),
      clef: plan.clef,
      voices: baseMeasure.voices.map((voice, voiceIndex) => ({
        ...voice,
        id: createId("voice"),
        number: voiceIndex + 1,
        events: [],
      })),
      tempo: { beatsPerMinute: bpm, beatUnit: 4 },
    }],
  }));
  const part = {
    ...created.parts[0],
    instrument: { name: instrument.name, family: instrument.family },
    staves,
  };
  return {
    document: { ...created, parts: [part] },
    composer: String(setup.composer || "").trim(),
    sheet,
    sheetModeled,
    staffCount: staves.length,
  };
}

function setScoreFromSetup(setup) {
  const score = setupToScore(setup);
  documentModel = score.document;
  composer = score.composer;
  history = new WriterHistory(documentModel);
  diagnostics = [];
  sourceLabel = "New score";
  selectedMeasureId = null;
  selectedVoiceId = null;
  selectedSourceId = null;
  insertionRatio = null;
  insertionYRatio = null;
  insertionPitch = null;
  const layoutName = score.sheet === "grand-staff"
    ? "grand staff (treble + bass)"
    : score.sheet === "treble-tab"
      ? "treble + tab"
      : "single staff";
  status = !score.sheetModeled
    ? `Created a single-staff ${score.document.parts[0].name} score. The selected ${score.sheet.replaceAll("-", " ")} layout is not modeled in this Editor yet.`
    : score.staffCount > 1
      ? `Created a ${score.staffCount}-staff ${score.document.parts[0].name} score (${layoutName}).`
      : "Blank score created with the selected setup.";
  view = "page";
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

function findMeasureLocation(measureId) {
  if (!documentModel || !measureId) return null;
  for (const part of documentModel.parts) for (const staff of part.staves) {
    const measure = staff.measures.find((candidate) => candidate.id === measureId);
    if (measure) return { part, staff, measure };
  }
  return null;
}

function measureLengthOf(measure) {
  const time = measure?.attributes?.time;
  return duration(time?.beats ?? 4, time?.beatUnit ?? 4);
}

function isPercussionPart(part) {
  return part?.instrument?.family === "percussion" || /drum|percussion/i.test(part?.name ?? "");
}

function clickedPitchFor(target) {
  if (insertionYRatio === null || currentLayout === null) return insertionPitch;
  const measure = currentLayout.measures.find((candidate) => candidate.measureId === target.measure.id);
  if (measure === undefined) return insertionPitch;
  const y = measure.y + Math.max(-3, Math.min(3, insertionYRatio)) * measure.height;
  const key = target.measure.key ?? target.measure.attributes?.key;
  return notationEngine.pitchAtStaffY(y, target.measure.clef ?? target.measure.attributes?.clef, measure.y, measure.height, key?.fifths ?? 0);
}

function clickedDrumDisplay(target, pitch) {
  if (pitch === null || !isPercussionPart(target.part)) return undefined;
  const display = notationEngine.drumDisplayForPitch(pitch);
  if (display === undefined) return undefined;
  const key = notationEngine.drumKeyForPitch(pitch, display.notehead, display.stem);
  return key === undefined ? display : { ...display, key };
}

function insertionOnset(measure, ratio, eventDuration, events = []) {
  if (ratio === null || ratio === undefined) return null;
  const length = measureLengthOf(measure);
  const lengthValue = length.numerator / length.denominator;
  const durationValue = eventDuration.numerator / eventDuration.denominator;
  const value = lengthValue * ratio;
  const center = Math.max(0, Math.round(value / durationValue));
  const maxIndex = Math.floor((lengthValue - durationValue) / durationValue + 1e-9);
  for (let distance = 0; distance <= maxIndex; distance += 1) {
    const indexes = distance === 0 ? [center] : [center + distance, center - distance];
    for (const index of indexes) {
      if (index < 0 || index > maxIndex) continue;
      const onset = timingPosition(index * eventDuration.numerator, eventDuration.denominator);
      if (!occupiedBy(events, onset, eventDuration)) return onset;
    }
  }
  return null;
}

function onsetRatio(onset, measure) {
  const length = measureLengthOf(measure);
  const lengthValue = length.numerator / length.denominator;
  return lengthValue === 0 ? 0 : (onset.numerator / onset.denominator) / lengthValue;
}

function occupiedBy(events, onset, eventDuration) {
  const end = addTimingPositions(onset, eventDuration);
  return events.some((event) => {
    const eventStart = event.onsetPosition || timingPosition(0, 1);
    const eventEnd = addTimingPositions(eventStart, effectiveTimingDuration(event.duration, event.tuplet));
    return onset.numerator * eventEnd.denominator < eventEnd.numerator * onset.denominator
      && eventStart.numerator * end.denominator < end.numerator * eventStart.denominator;
  });
}

function render() {
  updateWorkspace();
  scheduleSoundPreload();
}

const A4_PAGE_WIDTH = 80;
const A4_PAGE_HEIGHT = (A4_PAGE_WIDTH * 297) / 210;

function entryCursorMarkup(layout, pageIndex) {
  if (editorMode !== "note-entry" || selectedMeasureId === null) return "";
  const measure = layout.measures.find((candidate) => candidate.measureId === selectedMeasureId && candidate.pageIndex === pageIndex);
  if (measure === undefined) return "";
  const ratio = insertionRatio === null ? 0 : Math.min(1, Math.max(0, insertionRatio));
  const x = measure.x + 1 + ratio * Math.max(1, measure.width - 2);
  const top = measure.y;
  const bottom = measure.y + measure.height;
  return `<g data-entry-cursor="true"><line x1="${x}" y1="${top}" x2="${x}" y2="${bottom}" stroke="#1d4ed8" stroke-width="0.18" stroke-linecap="round"/><path d="M${x - 0.22} ${top}h0.44" stroke="#1d4ed8" stroke-width="0.22" stroke-linecap="round"/></g>`;
}

function withEntryCursor(svg, layout, pageIndex) {
  const cursor = entryCursorMarkup(layout, pageIndex);
  return cursor === "" ? svg : svg.replace("</svg>", `${cursor}</svg>`);
}

function renderNotation() {
  if (!documentModel) return { title: "Untitled score", pages: [], sourceMap: [], state: "Waiting for a score" };
  if (glyphLibrary === null || notationEngine === null) {
    return { title: documentModel.title, pages: [], sourceMap: [], state: glyphError || "Bravura font is not available." };
  }
  try {
    const canonical = toCanonicalScore(documentModel, notationEngine, { composer });
    const rendered = notationEngine.renderScore(canonical, {
      glyphs: glyphLibrary,
      title: documentModel.title,
      layout: { pageWidth: A4_PAGE_WIDTH, pageHeight: A4_PAGE_HEIGHT, layoutMode: view },
      measureHitTargets: true,
    });
    scoreSourceMap = rendered.sourceMap;
    currentLayout = rendered.layout;
    cursorMaps = [];
    if (typeof notationEngine.buildCursorMap === "function" && typeof notationEngine.buildPlaybackTimeline === "function") {
      try {
        const timeline = notationEngine.buildPlaybackTimeline(canonical, playbackSwingOptions());
        cursorMaps = canonical.parts.flatMap((part) => part.staves.map((staff) => notationEngine.buildCursorMap(canonical, rendered.layout, timeline, { partId: part.id, staffNumber: staff.number })));
      } catch {
        cursorMaps = [];
      }
    }
    const eventCount = rendered.sourceMap.filter((entry) => !entry.sourceId.startsWith("measure-rest-")).length;
    const pages = view === "continuous"
      ? [{ label: "Continuous notation", svg: withEntryCursor(notationEngine.renderPageSvg(rendered.layout, 0, { glyphs: glyphLibrary, title: documentModel.title, measureHitTargets: true }), rendered.layout, 0) }]
      : rendered.layout.pages.map((page) => ({
        label: `Notation page ${page.index + 1} of ${rendered.layout.pages.length}`,
        svg: withEntryCursor(notationEngine.renderPageSvg(rendered.layout, page.index, { glyphs: glyphLibrary, title: documentModel.title, measureHitTargets: true }), rendered.layout, page.index),
      }));
    return {
      title: documentModel.title,
      pages,
      sourceMap: rendered.sourceMap,
      view,
      state: view === "continuous"
        ? `${eventCount} note${eventCount === 1 ? "" : "s"} rendered in one continuous system`
        : `${eventCount} note${eventCount === 1 ? "" : "s"} rendered on ${pages.length} A4 page${pages.length === 1 ? "" : "s"}`,
    };
  } catch (error) {
    return { title: documentModel.title, pages: [], sourceMap: [], state: error instanceof Error ? error.message : String(error) };
  }
}

function updateWorkspace() {
  selectedLocations();
  const playbackPosition = Math.max(0, Number(soundEngine?.positionSeconds ?? 0));
  const playbackDuration = Math.max(0, ...playbackEvents.map((item) => Number(item.timeSeconds) || 0));
  editor.setState({
    editorMode,
    chordMode,
    selectedDuration,
    pendingAlter,
    selectedVoiceNumber,
    pitchStep,
    pitchOctave,
    status,
    soundStatus,
    soundLoading,
    isPlaying,
    isPaused,
    view,
    swing,
    selectedMeasureId,
    selectedSourceId,
    canUndo: history?.canUndo === true,
    canRedo: history?.canRedo === true,
    undoLabel: history?.undoLabel ?? "",
    redoLabel: history?.redoLabel ?? "",
  });
  editor.setNotation(renderNotation());
  window.dispatchEvent(new CustomEvent("notation-editor-state", {
    detail: {
      positionLabel: formatPlaybackTime(playbackPosition),
      durationLabel: formatPlaybackTime(playbackDuration),
      mixerParts: (documentModel?.parts ?? []).map((part) => ({
        id: part.id,
        name: part.name || part.id || "Part",
        muted: soundEngine?.isMuted?.(part.id) === true,
        soloed: soundEngine?.isSoloed?.(part.id) === true,
      })),
    },
  }));
  if (isPlaying || isPaused) setPlaybackCursorAtTime(soundEngine?.positionSeconds ?? 0);
  else if (selectedSourceId !== null) setEditCursor(selectedSourceId);
  else setPlaybackCursor(null);
}

function formatPlaybackTime(seconds) {
  const safeSeconds = Math.max(0, Math.floor(Number(seconds) || 0));
  return `${Math.floor(safeSeconds / 60)}:${String(safeSeconds % 60).padStart(2, "0")}`;
}

function persistDraft() {
  if (!documentModel) return;
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ version: 1, document: documentModel, composer, sourceLabel, updatedAt: new Date().toISOString() }));
  } catch {
    status = "Score is open, but this browser could not save the local draft (storage may be full or blocked).";
  }
}

window.addEventListener("notation-editor-save", () => {
  persistDraft();
  status = "Score saved to this browser's local draft.";
  updateWorkspace();
});

window.addEventListener("notation-editor-export", () => {
  document.querySelector('[data-editor-control="export"]')?.click();
});

window.addEventListener("notation-editor-mixer-change", (event) => {
  const { kind, partId, value } = event.detail ?? {};
  if (!soundEngine || !partId) return;
  if (kind === "mute" && typeof soundEngine.setMuted === "function") soundEngine.setMuted(partId, value === true);
  if (kind === "solo" && typeof soundEngine.setSoloed === "function") soundEngine.setSoloed(partId, value === true);
  updateWorkspace();
});

function moveSelectedEvent(direction) {
  const target = selectedEditorTarget();
  const events = target?.voice.events ?? [];
  if (!target || events.length === 0) {
    status = "Select or add a note before moving the selection.";
    updateWorkspace();
    return;
  }
  const currentIndex = selectedSourceId === null ? (direction > 0 ? -1 : events.length) : events.findIndex((event) => event.id === selectedSourceId);
  const nextIndex = Math.min(events.length - 1, Math.max(0, currentIndex + direction));
  const next = events[nextIndex];
  selectedSourceId = next.id;
  selectedMeasureId = target.measure.id;
  selectedVoiceId = target.voice.id;
  selectedVoiceNumber = target.voice.number;
  status = `Selected ${next.kind === "rest" ? "rest" : "note"} ${nextIndex + 1} of ${events.length}.`;
  updateWorkspace();
}

window.addEventListener("notation-editor-selection", (event) => {
  const action = event.detail?.action;
  if (action === "mode") {
    editorMode = "select";
    chordMode = false;
    status = "Select mode is active; use the arrows to move between notes.";
    updateWorkspace();
  } else if (action === "previous") moveSelectedEvent(-1);
  else if (action === "next") moveSelectedEvent(1);
});

let historyDiagnostics = [];

function cloneEditorScore(score) {
  return typeof structuredClone === "function" ? structuredClone(score) : JSON.parse(JSON.stringify(score));
}

function replaceLegacyEvent(score, eventId, replacement) {
  for (const part of score.parts ?? []) for (const staff of part.staves ?? []) for (const measure of staff.measures ?? []) for (const voice of measure.voices ?? []) {
    const index = voice.events?.findIndex((event) => event.id === eventId) ?? -1;
    if (index >= 0) {
      voice.events[index] = replacement;
      return true;
    }
  }
  return false;
}

function canonicalCommandForEditorScore(score, command) {
  const candidate = cloneEditorScore(score);
  if (command.type === "insert-event") {
    const voice = candidate.parts?.find((part) => part.id === command.partId)?.staves?.find((staff) => staff.id === command.staffId)?.measures?.find((measure) => measure.id === command.measureId)?.voices?.find((item) => item.id === command.voiceId);
    if (!voice) return null;
    voice.events = [...(voice.events ?? []), command.event];
    const canonical = toCanonicalScore(candidate, notationEngine);
    const event = canonical.parts.flatMap((part) => part.staves.flatMap((staff) => staff.measures.flatMap((measure) => measure.voices.flatMap((item) => item.events)))).find((item) => item.id === command.event.id);
    return event ? { type: "insert-event", partId: command.partId, staffId: command.staffId, measureId: command.measureId, voiceId: command.voiceId, event } : null;
  }
  if (command.type === "replace-event") {
    if (!replaceLegacyEvent(candidate, command.eventId, command.event)) return null;
    const canonical = toCanonicalScore(candidate, notationEngine);
    const event = canonical.parts.flatMap((part) => part.staves.flatMap((staff) => staff.measures.flatMap((measure) => measure.voices.flatMap((item) => item.events)))).find((item) => item.id === command.eventId);
    return event ? { type: "replace-event", eventId: command.eventId, event } : null;
  }
  if (command.type === "add-measure") {
    const staff = candidate.parts?.flatMap((part) => part.staves ?? []).find((item) => item.id === command.staffId);
    if (!staff) return null;
    staff.measures.splice(command.index, 0, command.measure);
    const canonical = toCanonicalScore(candidate, notationEngine);
    const measure = canonical.parts.flatMap((part) => part.staves).find((item) => item.id === command.staffId)?.measures.find((item) => item.id === command.measure.id);
    return measure ? { type: "add-measure", staffId: command.staffId, index: command.index, measure } : null;
  }
  if (command.type === "add-voice") {
    const measure = candidate.parts?.flatMap((part) => part.staves ?? []).flatMap((staff) => staff.measures ?? []).find((item) => item.id === command.measureId);
    if (!measure) return null;
    measure.voices.splice(command.index, 0, command.voice);
    const canonical = toCanonicalScore(candidate, notationEngine);
    const voice = canonical.parts.flatMap((part) => part.staves).flatMap((staff) => staff.measures).find((item) => item.id === command.measureId)?.voices.find((item) => item.id === command.voice.id);
    return voice ? { type: "add-voice", measureId: command.measureId, index: command.index, voice } : null;
  }
  return null;
}

function applyCanonicalEditorCommand(score, command) {
  const canonical = toCanonicalScore(score, notationEngine);
  const canonicalCommand = canonicalCommandForEditorScore(score, command);
  if (!canonicalCommand) return { applied: false, score, diagnostics: [{ severity: "error", code: "EDITOR_COMMAND_TARGET_NOT_FOUND", message: "Editor command target could not be converted to the canonical score." }] };
  const result = notationEngine.applyCommand(canonical, canonicalCommand);
  return { applied: result.applied, score: result.applied ? toWriterDocument(result.score) : score, diagnostics: result.diagnostics };
}

function applyCanonicalEditorTransaction(score, commands) {
  let current = score;
  const diagnostics = [];
  for (const command of commands) {
    const result = applyCanonicalEditorCommand(current, command);
    diagnostics.push(...result.diagnostics);
    if (!result.applied) return { applied: false, score, diagnostics };
    current = result.score;
  }
  return { applied: true, score: current, diagnostics };
}

function executeHistoryCommand(command, label) {
  if (!history) return { applied: false, diagnostics: [] };
  const before = history.score;
  historyDiagnostics = [];
  history.execute({
    ...(label === undefined ? {} : { label }),
    apply: (score) => {
      const result = applyCanonicalEditorCommand(score, command);
      historyDiagnostics = result.diagnostics;
      return result.applied ? result.score : score;
    },
  });
  return { applied: history.score !== before, diagnostics: historyDiagnostics };
}

function executeHistoryTransaction(commands, label) {
  if (!history) return { applied: false, diagnostics: [] };
  const before = history.score;
  historyDiagnostics = [];
  history.execute({
    ...(label === undefined ? {} : { label }),
    apply: (score) => {
      const result = applyCanonicalEditorTransaction(score, commands);
      historyDiagnostics = result.diagnostics;
      return result.applied ? result.score : score;
    },
  });
  return { applied: history.score !== before, diagnostics: historyDiagnostics };
}

function changeHistory(operation) {
  if (!history) return;
  const label = operation === "undo" ? history.undoLabel : history.redoLabel;
  const next = operation === "undo" ? history.undo() : history.redo();
  if (next === undefined) return;
  documentModel = history.score;
  status = `${operation === "undo" ? "Undid" : "Redid"}${label === undefined ? " the last edit" : ` ${label}`}.`;
  persistDraft();
  render();
}

function transposeScore(semitones) {
  if (!history || !documentModel) {
    status = "Create or open a score before transposing.";
    updateWorkspace();
    return;
  }
  const before = history.score;
  let transposeDiagnostics = [];
  history.execute({
    label: `transpose ${semitones > 0 ? "up" : "down"} ${Math.abs(semitones)} semitone${Math.abs(semitones) === 1 ? "" : "s"}`,
    apply: (document) => {
      try {
        const result = transposeWriterDocument(document, notationEngine, { semitones }, { composer });
        transposeDiagnostics = result.diagnostics;
        return result.document;
      } catch (error) {
        transposeDiagnostics = [{ code: "TRANSPOSE_FAILED", severity: "error", message: error instanceof Error ? error.message : String(error) }];
        return document;
      }
    },
  });
  if (history.score === before) {
    diagnostics = transposeDiagnostics;
    status = transposeDiagnostics[0]?.message ?? "The Notation Engine could not transpose this score.";
    updateWorkspace();
    return;
  }
  documentModel = history.score;
  diagnostics = transposeDiagnostics;
  status = `Transposed ${semitones > 0 ? "up" : "down"} ${Math.abs(semitones)} semitone${Math.abs(semitones) === 1 ? "" : "s"} through the Notation Engine.`;
  persistDraft();
  render();
}

function exportStem() {
  return exportFileName(documentModel?.title ?? "Score", "pdf").replace(/\.pdf$/, "");
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.rel = "noopener";
  link.style.display = "none";
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadExportData(data, fileName, type) {
  downloadBlob(new Blob([data], { type }), fileName);
}

function exportCanonicalScore() {
  if (!documentModel) return null;
  return toCanonicalScore(documentModel, notationEngine, { composer });
}

function exportMusicXmlFile() {
  const canonical = exportCanonicalScore();
  if (canonical === null) return;
  const result = notationEngine.exportMusicXml(canonical);
  diagnostics = [...(result.diagnostics ?? [])];
  if (typeof result.text !== "string") {
    status = diagnostics.find((item) => item.severity === "error")?.message ?? "The Notation Engine could not write MusicXML.";
    updateWorkspace();
    return;
  }
  downloadExportData(result.text, `${exportStem()}.musicxml`, "application/vnd.recordare.musicxml+xml");
  status = "MusicXML downloaded through the Notation Engine.";
  updateWorkspace();
}

function exportMidiFile() {
  const canonical = exportCanonicalScore();
  if (canonical === null) return;
  const result = notationEngine.exportMidi(canonical);
  diagnostics = [...(result.diagnostics ?? [])];
  if (!(result.bytes instanceof Uint8Array)) {
    status = diagnostics.find((item) => item.severity === "error")?.message ?? "The Notation Engine could not write MIDI.";
    updateWorkspace();
    return;
  }
  downloadExportData(result.bytes, `${exportStem()}.mid`, "audio/midi");
  status = "MIDI downloaded through the Notation Engine.";
  updateWorkspace();
}

function exportRenderedPages() {
  const canonical = exportCanonicalScore();
  if (canonical === null) throw new Error("Create or open a score before exporting.");
  const rendered = notationEngine.renderScore(canonical, {
    glyphs: glyphLibrary,
    title: documentModel.title,
    layout: { pageWidth: A4_PAGE_WIDTH, pageHeight: A4_PAGE_HEIGHT, layoutMode: "page" },
    measureHitTargets: false,
  });
  return rendered.layout.pages.map((page) => ({
    index: page.index,
    width: page.width,
    height: page.height,
    svg: notationEngine.renderPageSvg(rendered.layout, page.index, { glyphs: glyphLibrary, title: documentModel.title, measureHitTargets: false }),
  }));
}

function printExportDocument(html) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = "position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0;";
  frame.srcdoc = html;
  frame.addEventListener("load", () => {
    try {
      frame.contentWindow?.focus();
      frame.contentWindow?.print();
    } finally {
      setTimeout(() => frame.remove(), 1500);
    }
  }, { once: true });
  document.body.append(frame);
}

function exportPdfFile() {
  const pages = exportRenderedPages();
  const plan = createExportPlan(pages, { format: "pdf", title: documentModel.title, pageWidthMm: 210, pageHeightMm: 297, scale: 2, background: "#ffffff" });
  printExportDocument(buildPrintDocument(plan));
  diagnostics = [];
  status = "PDF print dialog opened for the current score.";
  updateWorkspace();
}

function rasterizeExportPage(page, scale) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([page.svg], { type: "image/svg+xml" }));
    const image = new Image();
    image.onload = () => {
      URL.revokeObjectURL(url);
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(page.width * scale));
      canvas.height = Math.max(1, Math.round(page.height * scale));
      const context = canvas.getContext("2d");
      if (context === null) {
        reject(new Error("This browser could not create a PNG canvas."));
        return;
      }
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => {
        if (blob === null) {
          reject(new Error("This browser could not encode the PNG page."));
          return;
        }
        downloadBlob(blob, page.fileName);
        resolve();
      }, "image/png");
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("The rendered page could not be rasterized."));
    };
    image.src = url;
  });
}

async function exportPngFiles() {
  try {
    const pages = exportRenderedPages();
    const plan = createExportPlan(pages, { format: "png", title: documentModel.title, pageWidthMm: 210, pageHeightMm: 297, scale: 2, background: "#ffffff" });
    for (const page of plan.pages) await rasterizeExportPage(page, plan.scale);
    diagnostics = [];
    status = `Downloaded ${plan.pages.length} PNG page${plan.pages.length === 1 ? "" : "s"}.`;
  } catch (error) {
    diagnostics = [{ code: "PNG_EXPORT_FAILED", severity: "error", message: error instanceof Error ? error.message : String(error) }];
    status = diagnostics[0].message;
  }
  updateWorkspace();
}

function exportScore(format) {
  if (!documentModel) {
    status = "Create or open a score before exporting.";
    updateWorkspace();
    return;
  }
  try {
    if (format === "musicxml") return exportMusicXmlFile();
    if (format === "midi") return exportMidiFile();
    if (format === "pdf") return exportPdfFile();
    if (format === "png") return exportPngFiles();
  } catch (error) {
    diagnostics = [{ code: "EXPORT_FAILED", severity: "error", message: error instanceof Error ? error.message : String(error) }];
    status = diagnostics[0].message;
    updateWorkspace();
  }
}

function nextMeasureTarget(target) {
  const index = target.staff.measures.findIndex((measure) => measure.id === target.measure.id);
  const measure = target.staff.measures[index + 1];
  if (!measure) return null;
  const voice = measure.voices.find((candidate) => candidate.number === target.voice.number) ?? measure.voices[0];
  return voice === undefined ? null : { part: target.part, staff: target.staff, measure, voice };
}

function appendMeasureAfter(target) {
  const commands = [];
  const createdIds = new Map();
  for (const staff of target.part.staves) {
    const last = staff.measures.at(-1);
    if (!last) continue;
    const id = createId("measure");
    createdIds.set(staff.id, id);
    commands.push({
      type: "add-measure",
      staffId: staff.id,
      index: staff.measures.length,
      measure: {
        ...last,
        id,
        number: Math.max(...staff.measures.map((candidate) => candidate.number)) + 1,
        directions: [],
        navigationControls: [],
        hairpins: [],
        barlines: [],
        chordSymbols: [],
        voices: last.voices.map((voice) => ({ ...voice, id: createId("voice"), events: [] })),
      },
    });
  }
  if (commands.length === 0) return null;
  const result = commands.length === 1 ? executeHistoryCommand(commands[0], "add measure") : executeHistoryTransaction(commands, "add measure");
  if (!result.applied) return null;
  documentModel = history.score;
  const staff = documentModel.parts.flatMap((part) => part.staves).find((candidate) => candidate.id === target.staff.id);
  const created = staff?.measures.find((candidate) => candidate.id === createdIds.get(target.staff.id));
  const voice = created?.voices.find((candidate) => candidate.number === target.voice.number) ?? created?.voices[0];
  return created === undefined || voice === undefined ? null : { part: target.part, staff, measure: created, voice };
}

function insertEvent(kind, selection) {
  if (!history || !documentModel) return;
  const activeTarget = selectedEditorTarget();
  const measureId = selection.measureId || activeTarget?.measure.id;
  const voiceId = selection.voiceId || activeTarget?.voice.id;
  if (!measureId || !voiceId) return;
  let target = documentModel.parts.flatMap((part) => part.staves.flatMap((staff) => staff.measures
    .filter((measure) => measure.id === measureId)
    .flatMap((measure) => measure.voices.filter((voice) => voice.id === voiceId).map((voice) => ({ part, staff, measure, voice })))))[0];
  if (!target) return;
  const [numerator, denominator] = selection.duration.split("/").map(Number);
  const eventDuration = duration(numerator, denominator);
  let cursor = selection.onsetPosition || null;
  if (cursor === null && selectedSourceId !== null) {
    const selected = target.voice.events.find((event) => event.id === selectedSourceId);
    if (selected !== undefined) cursor = addTimingPositions(selected.onsetPosition || timingPosition(0, 1), effectiveTimingDuration(selected.duration, selected.tuplet));
  }
  if (cursor === null) {
    const clicked = insertionOnset(target.measure, insertionRatio, eventDuration, target.voice.events);
    if (clicked !== null) cursor = clicked;
  }
  if (cursor === null) {
    cursor = timingPosition(0, 1);
    for (const event of target.voice.events) {
      const onset = event.onsetPosition || cursor;
      const end = addTimingPositions(onset, effectiveTimingDuration(event.duration, event.tuplet));
      if (end.numerator * cursor.denominator > cursor.numerator * end.denominator) cursor = end;
    }
  }
  const measureLength = measureLengthOf(target.measure);
  if (cursor.numerator * measureLength.denominator >= measureLength.numerator * cursor.denominator) {
    const next = nextMeasureTarget(target) ?? appendMeasureAfter(target);
    if (!next) {
      status = "The selected bar is full and a new bar could not be added.";
      updateWorkspace();
      return;
    }
    target = next;
    cursor = timingPosition(0, 1);
  }
  const clickedPitch = kind === "note" ? clickedPitchFor(target) : null;
  const drum = clickedDrumDisplay(target, clickedPitch);
  const step = selection.step ?? drum?.step ?? clickedPitch?.step ?? pitchStep;
  const octaveText = String(selection.octave ?? drum?.octave ?? clickedPitch?.octave ?? pitchOctave);
  const alter = Number.isFinite(selection.alter) ? selection.alter : pendingAlter ?? clickedPitch?.alter ?? 0;
  const event = kind === "rest"
    ? { kind: "rest", id: createId("rest"), onsetPosition: cursor, duration: eventDuration }
    : {
      kind: "note", id: createId("note"), onsetPosition: cursor, duration: eventDuration,
      pitch: { step, alter, octave: Number(octaveText) },
      ...(drum?.notehead === undefined ? {} : { notehead: drum.notehead }),
      ...(drum?.stem === undefined ? {} : { stem: drum.stem }),
      ...(drum?.key === undefined ? {} : { soundingPitch: notationEngine.midiToPitch(drum.key) }),
    };
  const result = executeHistoryCommand({
    type: "insert-event",
    partId: target.part.id,
    staffId: target.staff.id,
    measureId: target.measure.id,
    voiceId: target.voice.id,
    event,
  }, `${kind === "rest" ? "rest" : "note"} inserted`);
  if (!result.applied) {
    diagnostics = result.diagnostics;
    status = "Notation Engine rejected the edit; see diagnostics.";
    updateWorkspace();
    return;
  }
  documentModel = history.score;
  diagnostics = [];
  selectedMeasureId = target.measure.id;
  selectedVoiceId = target.voice.id;
  selectedVoiceNumber = target.voice.number;
  const currentRatio = onsetRatio(cursor, target.measure);
  const nextRatio = onsetRatio(addTimingPositions(cursor, eventDuration), target.measure);
  lastEntry = { measureId: target.measure.id, voiceId: target.voice.id, onsetPosition: cursor, ratio: currentRatio };
  if (editorMode === "note-entry") {
    selectedSourceId = null;
    insertionRatio = chordMode ? currentRatio : (nextRatio <= 1 ? nextRatio : null);
  } else {
    selectedSourceId = event.id;
    insertionRatio = null;
  }
  const nextText = editorMode === "note-entry" && !chordMode && nextRatio <= 1
    ? ` Next note at ${Math.round(nextRatio * 100)}%.`
    : chordMode ? " Chord mode keeps the next note at this position." : "";
  status = `${kind === "rest" ? "Rest" : `Note ${step}${octaveText}`} inserted in measure ${target.measure.number} through the Notation Engine.${nextText}`;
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
    ? executeHistoryCommand(commands[0], successMessage)
    : executeHistoryTransaction(commands, successMessage);
  if (!result.applied) {
    diagnostics = [...result.diagnostics];
    status = `${result.diagnostics[0]?.message || "The Notation Engine rejected this edit."}`;
    updateWorkspace();
    return false;
  }
  documentModel = history.score;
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
  if (applyToolbarCommands(commands, "Bar added through the Notation Engine.")) {
    const firstStaff = documentModel.parts[0]?.staves[0];
    selectedMeasureId = firstStaff?.measures.at(-1)?.id ?? selectedMeasureId;
    selectedVoiceId = null;
    selectedSourceId = null;
    insertionRatio = 0;
    insertionYRatio = null;
    insertionPitch = null;
    lastEntry = null;
    render();
    requestAnimationFrame(() => {
      document.querySelector(`[data-measure-id="${selectedMeasureId}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
  }
}

function editLatestEvents(action) {
  const target = selectedEditorTarget();
  if (!target) {
    status = "Create or open a score before applying notation marks.";
    updateWorkspace();
    return;
  }
  const events = target.voice.events;
  const selectedIndex = selectedSourceId === null ? -1 : events.findIndex((event) => event.id === selectedSourceId);
  const selected = selectedIndex >= 0 ? events[selectedIndex] : null;
  const eligible = (event) => event !== undefined && (event.kind === "note" || event.kind === "chord");
  const scope = selected === null ? "measure" : "selected note";
  let commands = [];
  let message = "Notation mark applied through the Notation Engine.";
  if (["marcato", "accent", "tenuto", "staccato"].includes(action)) {
    const chosen = selected === null ? events.filter(eligible) : (eligible(selected) ? [selected] : []);
    if (chosen.length === 0) {
      status = "Select a note or add notes before applying articulations.";
      updateWorkspace();
      return;
    }
    commands = chosen.map((event) => ({ type: "replace-event", eventId: event.id, event: { ...event, articulations: [...new Set([...(event.articulations ?? []), action])] } }));
    message = `${action} articulation applied to the ${scope}.`;
  } else if (action === "slur" || action === "tuplet" || action === "beam") {
    const pool = (selected === null ? events : events.slice(selectedIndex)).filter(eligible);
    const count = action === "tuplet" ? 3 : 2;
    if (pool.length < count) {
      status = `Select or add ${count} eligible notes to apply ${action}.`;
      updateWorkspace();
      return;
    }
    const picked = action === "tuplet" ? pool.slice(0, 3) : pool;
    if (action === "slur") {
      commands = picked.map((event, index) => ({ type: "replace-event", eventId: event.id, event: { ...event, ...(index === 0 ? { slurStart: true } : index === picked.length - 1 ? { slurStop: true } : {}) } }));
      message = `Slur applied across the ${scope}.`;
    } else if (action === "tuplet") {
      commands = picked.map((event) => ({ type: "replace-event", eventId: event.id, event: { ...event, tuplet: { actual: 3, normal: 2 } } }));
      message = `3:2 tuplet applied to the ${scope}.`;
    } else {
      commands = picked.map((event, index) => ({ type: "replace-event", eventId: event.id, event: { ...event, beamMarkers: [{ number: 1, value: index === 0 ? "begin" : index === picked.length - 1 ? "end" : "continue" }] } }));
      message = `Beam joined across the ${scope}.`;
    }
  } else if (action === "tie") {
    const pairs = [];
    if (selected !== null && selectedIndex + 1 < events.length) pairs.push([selected, events[selectedIndex + 1]]);
    else for (let index = 0; index + 1 < events.length; index += 2) pairs.push([events[index], events[index + 1]]);
    const matching = pairs.filter(([left, right]) => left?.kind === "note" && right?.kind === "note"
      && left.pitch.step === right.pitch.step && left.pitch.alter === right.pitch.alter && left.pitch.octave === right.pitch.octave);
    if (matching.length === 0) {
      status = "Tie needs two adjacent matching-pitch notes in the selected voice.";
      updateWorkspace();
      return;
    }
    commands = matching.flatMap(([left, right]) => [
      { type: "replace-event", eventId: left.id, event: { ...left, tieStart: true } },
      { type: "replace-event", eventId: right.id, event: { ...right, tieStop: true } },
    ]);
    message = `Matching notes tied across the ${scope}.`;
  }
  applyToolbarCommands(commands, message);
}

function handleEditorControl(id) {
  const durationByControl = {
    "note-64th": "1/64", "note-32nd": "1/32", "note-16th": "1/16", "note-eighth": "1/8",
    "note-quarter": "1/4", "note-half": "1/2", "note-whole": "1/1", "note-dotted-quarter": "3/8",
  };
  if (id in durationByControl) {
    selectedDuration = durationByControl[id];
    editorMode = "note-entry";
    status = `Note-entry duration is ${selectedDuration}; type A-G or click a staff position to write.`;
    updateWorkspace();
    return;
  }
  if (id === "mode-chord") {
    chordMode = !chordMode;
    if (chordMode) editorMode = "note-entry";
    status = chordMode ? "Chord mode is on; click the staff to stack notes at the current position." : "Chord mode is off; each note advances to the next position.";
    updateWorkspace();
    return;
  }
  if (id === "mode-note-entry" || id === "mode-select") {
    editorMode = id === "mode-note-entry" ? "note-entry" : "select";
    if (editorMode === "select") chordMode = false;
    status = editorMode === "select" ? "Select mode is active; click a bar to select the whole bar or a note to select it." : "Note-entry mode is active; type A-G or click a staff position, 1-7 change duration, R writes a rest, arrows move the cursor.";
    updateWorkspace();
    return;
  }
  if (id === "rest") {
    insertEvent("rest", { duration: selectedDuration });
    return;
  }
  const accidentalAlter = { "accidental-double-flat": -2, "accidental-flat": -1, "accidental-natural": 0, "accidental-sharp": 1, "accidental-double-sharp": 2 };
  if (id in accidentalAlter) {
    const alter = accidentalAlter[id];
    const target = selectedEditorTarget();
    const event = selectedSourceId === null ? undefined : target?.voice.events.find((candidate) => candidate.id === selectedSourceId);
    if (event !== undefined && (event.kind === "note" || event.kind === "chord")) {
      const updated = event.kind === "note"
        ? { ...event, pitch: { ...event.pitch, alter } }
        : { ...event, tones: event.tones.map((tone) => ({ ...tone, pitch: { ...tone.pitch, alter } })) };
      applyToolbarCommands([{ type: "replace-event", eventId: event.id, event: updated }], `Accidental alteration ${alter} applied to the selected ${event.kind}.`);
      return;
    }
    pendingAlter = alter;
    status = `Next inserted note uses accidental alteration ${pendingAlter}. Select a note to change it instead.`;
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
  if (id === "view-page" || id === "view-continuous") {
    view = id === "view-page" ? "page" : "continuous";
    status = view === "continuous" ? "Continuous view is active; the score scrolls sideways on one system." : "Page view is active; the score is split into A4 pages.";
    render();
    return;
  }
  if (id === "add-measure") return addScoreMeasure();
  if (id === "transpose-down") return transposeScore(-1);
  if (id === "transpose-up") return transposeScore(1);
  if (id === "undo") return changeHistory("undo");
  if (id === "redo") return changeHistory("redo");
  if (id === "settings") {
    status = "Editor settings opened.";
    updateWorkspace();
    return;
  }
  editLatestEvents(id === "tuplet-3-2" ? "tuplet" : id);
}

async function openLocalFile(file) {
  if (!file) return;
  try {
    const input = new Uint8Array(await file.arrayBuffer());
    const read = readNotationFile(input, { filename: file.name });
    diagnostics = [...read.diagnostics];
    if (read.document === null) {
      const reason = read.diagnostics.find((item) => item.severity === "error")?.message ?? "The Notation Engine reader did not produce a score.";
      return showFileFailure(`Could not read this local file: ${reason}`);
    }
    documentModel = read.document;
    history = new WriterHistory(documentModel);
    selectedMeasureId = null;
    selectedVoiceId = null;
    selectedSourceId = null;
    insertionRatio = null;
    insertionYRatio = null;
    insertionPitch = null;
    composer = read.score?.composer ?? read.sourceScore?.composer ?? "";
    sourceLabel = file.name;
    if (read.format === "midi") {
      status = "MIDI was read locally and converted to a notation preview. No file was uploaded.";
    } else {
      const errorCount = read.diagnostics.filter((item) => item.severity === "error").length;
      status = `${read.format} was read locally by the Notation Engine reader. No file was uploaded.${errorCount === 0 ? "" : ` ${errorCount} recoverable diagnostic${errorCount === 1 ? "" : "s"} kept in the panel.`}`;
    }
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

let soundLoadPromise = null;
let soundPreloadScheduled = false;

function ensureAudioContext() {
  if (typeof AudioContext === "undefined") return null;
  if (!soundContext || soundContext.state === "closed") soundContext = new AudioContext();
  if (soundContext.state === "suspended") void soundContext.resume();
  return soundContext;
}

function loadSound(modelId) {
  if (loadedSoundModel === modelId) return Promise.resolve(true);
  if (soundLoadPromise !== null) return soundLoadPromise;
  const model = SOUND_FONT_MODELS[modelId];
  if (!model) {
    soundStatus = "Sound Engine did not recognize this model.";
    updateWorkspace();
    return Promise.resolve(false);
  }
  soundLoading = true;
  soundStatus = `Loading ${model.displayName} (${model.bytes.toLocaleString()} bytes) from the public Sound Engine host…`;
  updateWorkspace();
  soundLoadPromise = (async () => {
    try {
      const context = ensureAudioContext();
      if (!context) throw new Error("Web Audio AudioContext is not available in this browser.");
      if (!soundEngine) {
        const backend = new SpessaSynthBrowserBackend(context, { workletUrl: new URL("./spessasynth_processor.min.js", import.meta.url) });
        soundEngine = new SoundEngine(new R2SoundFontLoader(), backend, { onEnded: finishPlayback });
      }
      await soundEngine.load(modelId);
      loadedSoundModel = modelId;
      soundStatus = `${model.displayName} loaded. Press Play to start playback.`;
      status = `Sound Engine loaded ${model.displayName}; model remains in this page's memory.`;
      return true;
    } catch (error) {
      loadedSoundModel = null;
      soundStatus = `Sound load failed: ${error instanceof Error ? error.message : String(error)}`;
      status = "SoundFont loading failed; your score remains available without audio.";
      diagnostics = [...diagnostics, { severity: "error", code: "SOUND_LOAD_FAILED", message: soundStatus }];
      return false;
    } finally {
      soundLoading = false;
      soundLoadPromise = null;
      updateWorkspace();
    }
  })();
  return soundLoadPromise;
}

function scoreHasNotes(score) {
  if (!score) return false;
  return score.parts.some((part) => part.staves.some((staff) => staff.measures.some((measure) => measure.voices.some((voice) => voice.events.some((event) => event.kind !== "rest")))));
}

function scheduleSoundPreload() {
  if (soundPreloadScheduled || loadedSoundModel !== null || soundLoadPromise !== null || !scoreHasNotes(documentModel)) return;
  const connection = navigator.connection;
  if (connection?.saveData === true) return;
  soundPreloadScheduled = true;
  window.setTimeout(() => {
    if (documentModel && loadedSoundModel === null && soundLoadPromise === null) void loadSound("ms-basic");
  }, 1200);
}

function playbackSwingOptions() {
  return swing === "straight" ? {} : { swing: { ratio: swing === "hard" ? 0.75 : 2 / 3, unit: 8 } };
}

async function playScore() {
  if (!documentModel || !soundEngine || !loadedSoundModel) return;
  try {
    if (playbackTimer !== null) window.clearTimeout(playbackTimer);
    playbackTimer = null;
    if (soundContext?.state === "suspended") {
      void soundContext.resume();
      window.setTimeout(() => {
        if (isPlaying && soundContext?.state === "suspended") {
          soundStatus = "Playback is moving, but the browser has not enabled audio. Press Play again or allow sound for this site.";
          updateWorkspace();
        }
      }, 700);
    }
    soundEngine.stop();
    const playback = soundEngine.play(documentModel, playbackSwingOptions());
    diagnostics = [...diagnostics.filter((item) => item.code !== "SOUND_PLAYBACK_DIAGNOSTIC"), ...playback.diagnostics.map((item) => ({ ...item, code: `SOUND_${item.code}` }))];
    playbackEvents = playback.events;
    cursorEvents = playback.events.filter((item) => item.type === "note-on").sort((left, right) => left.timeSeconds - right.timeSeconds);
    cursorIndex = -1;
    lastCursorEventId = null;
    isPlaying = playback.events.some((item) => item.type === "note-on");
    isPaused = false;
    const playbackEndSeconds = Math.max(0, ...playback.events.map((item) => item.timeSeconds));
    if (isPlaying) {
      playbackTimer = window.setTimeout(finishPlayback, playbackEndSeconds * 1000 + 100);
    }
    soundStatus = playback.diagnostics.length
      ? `Playing supported events; ${playback.diagnostics.length} Sound Engine limitation${playback.diagnostics.length === 1 ? "" : "s"} reported below.`
      : "Playing through the Sound Engine.";
    if (!isPlaying) soundStatus = "No playable pitched note events were found in this score.";
  } catch (error) {
    if (playbackTimer !== null) window.clearTimeout(playbackTimer);
    playbackTimer = null;
    isPlaying = false;
    isPaused = false;
    soundStatus = `Playback failed: ${error instanceof Error ? error.message : String(error)}`;
    diagnostics = [...diagnostics, { severity: "error", code: "SOUND_PLAYBACK_FAILED", message: soundStatus }];
  }
  updateWorkspace();
  if (isPlaying) startCursorLoop();
}

function finishPlayback() {
  if (playbackTimer !== null) window.clearTimeout(playbackTimer);
  playbackTimer = null;
  stopCursorLoop();
  isPlaying = false;
  isPaused = false;
  soundStatus = "Playback complete.";
  setPlaybackCursor(null);
  updateWorkspace();
}

function stopPlayback() {
  if (!soundEngine) return;
  if (playbackTimer !== null) window.clearTimeout(playbackTimer);
  playbackTimer = null;
  stopCursorLoop();
  isPlaying = false;
  isPaused = false;
  lastCursorEventId = null;
  try {
    soundEngine.stop();
    soundStatus = "Playback stopped.";
  } catch (error) {
    soundStatus = `Could not stop playback: ${error instanceof Error ? error.message : String(error)}`;
  }
  updateWorkspace();
}

function startCursorLoop() {
  stopCursorLoop();
  const tick = () => {
    if (!isPlaying || !soundEngine) return;
    const position = soundEngine.positionSeconds;
    const timeNode = document.querySelector("[data-editor-play-time]");
    if (timeNode) timeNode.textContent = `${formatPlaybackTime(position)} / ${formatPlaybackTime(Math.max(0, ...playbackEvents.map((item) => Number(item.timeSeconds) || 0)))}`;
    if (!isPlaying) return;
    while (cursorIndex + 1 < cursorEvents.length && cursorEvents[cursorIndex + 1].timeSeconds <= position) cursorIndex += 1;
    setPlaybackCursorAtTime(position, cursorEvents[cursorIndex]);
    if (isPlaying) playbackAnimation = window.requestAnimationFrame(tick);
  };
  playbackAnimation = window.requestAnimationFrame(tick);
}

function stopCursorLoop() {
  if (playbackAnimation !== null) window.cancelAnimationFrame(playbackAnimation);
  playbackAnimation = null;
}

function sourceMapEntryFor(sourceId) {
  const direct = scoreSourceMap.find((item) => item.sourceId === sourceId);
  if (direct !== undefined) return direct;
  const location = findEventLocation(sourceId);
  return location === null ? undefined : scoreSourceMap.find((item) => item.sourceId === location.event.id);
}

function cursorSvgs() {
  return [...document.querySelectorAll("[data-editor-score-pages] svg")];
}

function hideCursors(svgs) {
  for (const svg of svgs) svg.querySelector("[data-playback-cursor]")?.setAttribute("display", "none");
}

function drawCursorOn(svg, { x, staffTop, staffBottom, label }, color) {
  let cursor = svg.querySelector("[data-playback-cursor]");
  if (cursor === null) {
    cursor = document.createElementNS("http://www.w3.org/2000/svg", "g");
    cursor.setAttribute("data-playback-cursor", "");
    cursor.setAttribute("pointer-events", "none");
    svg.append(cursor);
  }
  cursor.replaceChildren();
  const shape = notationEngine.computeCursorShape({ x, staffTop, staffBottom, label });
  const outline = document.createElementNS("http://www.w3.org/2000/svg", "path");
  outline.setAttribute("data-cursor-outline", "");
  outline.setAttribute("d", shape.path);
  outline.setAttribute("fill", "none");
  outline.setAttribute("stroke", color);
  outline.setAttribute("stroke-width", "0.22");
  outline.setAttribute("stroke-linecap", "round");
  outline.setAttribute("stroke-linejoin", "round");
  cursor.append(outline);
  if (label !== "") {
    const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
    text.setAttribute("data-cursor-label", "");
    text.setAttribute("x", String(shape.labelX));
    text.setAttribute("y", String(shape.labelY));
    text.setAttribute("font-size", String(shape.labelFontSize));
    text.setAttribute("text-anchor", "middle");
    text.setAttribute("fill", color);
    text.setAttribute("fill-opacity", "0.7");
    text.textContent = label;
    cursor.append(text);
  }
  cursor.setAttribute("display", "inline");
}

function setCursor(eventId, color) {
  const svgs = cursorSvgs();
  if (eventId === null || eventId === undefined) {
    lastCursorEventId = null;
    hideCursors(svgs);
    return;
  }
  const entry = sourceMapEntryFor(eventId);
  if (entry === undefined) {
    hideCursors(svgs);
    return;
  }
  const svg = svgs[entry.pageIndex ?? 0] ?? svgs[0];
  if (!svg) return;
  for (const other of svgs) if (other !== svg) hideCursors([other]);
  drawCursorOn(svg, {
    x: entry.x,
    staffTop: entry.staffTop ?? entry.y - 4,
    staffBottom: entry.staffBottom ?? entry.y + 4,
    label: entry.measureNumber ?? "",
  }, color);
  lastCursorEventId = eventId;
}

function cursorMapForEvent(event) {
  const partId = event?.partId;
  const entry = event?.eventId === undefined ? undefined : sourceMapEntryFor(event.eventId);
  const staffNumber = event?.staffNumber ?? entry?.staffNumber;
  return cursorMaps.find((map) => map.partId === partId && map.staffNumber === staffNumber)
    ?? cursorMaps.find((map) => map.partId === partId)
    ?? cursorMaps[0];
}

function setCursorLocation(location, color) {
  const svgs = cursorSvgs();
  if (location === undefined) {
    hideCursors(svgs);
    return;
  }
  const svg = svgs[location.pageIndex ?? 0] ?? svgs[0];
  if (!svg) return;
  for (const other of svgs) if (other !== svg) hideCursors([other]);
  drawCursorOn(svg, {
    x: location.x,
    staffTop: location.staffTop,
    staffBottom: location.staffBottom,
    label: location.measureNumber ?? "",
  }, color);
}

function setPlaybackCursorAtTime(seconds, event) {
  if (cursorMaps.length === 0 || typeof notationEngine.cursorAtTime !== "function") {
    if (event?.eventId) setPlaybackCursor(event.eventId);
    return;
  }
  const map = cursorMapForEvent(event);
  setCursorLocation(map === undefined ? undefined : notationEngine.cursorAtTime(map, Math.max(0, seconds)), themeCursorColor());
}
function themeCursorColor() {
  const value = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  return value === "" ? "#FF0006" : value;
}

function setPlaybackCursor(eventId) {
  setCursor(eventId, themeCursorColor());
}

function setEditCursor(eventId) {
  setCursor(eventId, themeCursorColor());
}

async function ensurePlaybackSound() {
  if (loadedSoundModel !== null) return true;
  return loadSound("ms-basic");
}

async function handleTransport(action) {
  if (action === "stop") {
    stopPlayback();
    return;
  }
  if (!documentModel) {
    status = "Create or open a score before playing.";
    updateWorkspace();
    return;
  }
  if (action === "pause") {
    if (!isPlaying || !soundEngine) return;
    if (playbackTimer !== null) window.clearTimeout(playbackTimer);
    playbackTimer = null;
    stopCursorLoop();
    soundEngine.pause();
    isPlaying = false;
    isPaused = true;
    soundStatus = "Playback paused.";
    updateWorkspace();
    return;
  }
  if (action !== "play" || isPlaying) return;
  if (isPaused && soundEngine && loadedSoundModel !== null) {
    soundEngine.resume();
    isPlaying = true;
    isPaused = false;
    soundStatus = "Playing through the Sound Engine.";
    updateWorkspace();
    startCursorLoop();
    return;
  }
  if (action === "play") ensureAudioContext();
  if (!(await ensurePlaybackSound())) return;
  if (isPlaying) return;
  await playScore();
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
    history = new WriterHistory(documentModel);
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

const ENTRY_DURATION_KEYS = {
  "1": "1/64", "2": "1/32", "3": "1/16", "4": "1/8", "5": "1/4", "6": "1/2", "7": "1/1", "0": "3/8",
};

function moveEntryCursor(direction) {
  const target = selectedEditorTarget();
  if (!target) return;
  const length = measureLengthOf(target.measure);
  const lengthValue = length.numerator / length.denominator;
  const [numerator, denominator] = selectedDuration.split("/").map(Number);
  const stepValue = lengthValue === 0 ? 0 : (numerator / denominator) / lengthValue;
  insertionRatio = Math.min(1, Math.max(0, (insertionRatio ?? 0) + direction * stepValue));
  selectedSourceId = null;
  status = `Note-entry cursor at ${Math.round(insertionRatio * 100)}%. Type A-G to write, 1-7 to change duration, R for a rest.`;
  updateWorkspace();
}

function enterPitchStep(step) {
  const target = selectedEditorTarget();
  if (!target) return;
  const pitch = { step, alter: pendingAlter ?? 0, octave: pitchOctave };
  insertionPitch = pitch;
  const chord = chordMode && lastEntry !== null
    && lastEntry.measureId === target.measure.id
    && lastEntry.voiceId === target.voice.id;
  insertEvent("note", {
    duration: selectedDuration,
    step,
    octave: pitchOctave,
    alter: pitch.alter,
    ...(chord ? { onsetPosition: lastEntry.onsetPosition } : {}),
  });
}

window.addEventListener("keydown", (event) => {
  if (editorMode === "note-entry" && !event.ctrlKey && !event.metaKey && !event.altKey) {
    if (event.target instanceof HTMLElement && (event.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName))) return;
    if (event.key in ENTRY_DURATION_KEYS) {
      selectedDuration = ENTRY_DURATION_KEYS[event.key];
      status = `Note-entry duration is ${selectedDuration}; type A-G to write at the cursor.`;
      updateWorkspace();
      event.preventDefault();
      return;
    }
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      moveEntryCursor(event.key === "ArrowRight" ? 1 : -1);
      event.preventDefault();
      return;
    }
    if (event.key === "r" || event.key === "R") {
      insertEvent("rest", { duration: selectedDuration });
      event.preventDefault();
      return;
    }
    if (/^[a-gA-G]$/.test(event.key)) {
      enterPitchStep(event.key.toUpperCase());
      event.preventDefault();
      return;
    }
  }
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
  if (event.target instanceof HTMLElement && (event.target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(event.target.tagName))) return;
  if (event.key.toLowerCase() !== "z") return;
  event.preventDefault();
  changeHistory(event.shiftKey ? "redo" : "undo");
});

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
