import { composeVideoFrame } from "./video-composition.js";
import { drawThankYouFrame } from "./thank-you.js";
import { composeMetronomeFrame } from "./metronome-animation.js";

const DEFAULT_WIDTH = 1920;
const DEFAULT_HEIGHT = 1080;

function isPlainRecord(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function positive(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function finite(value, fallback = 0) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function clonePlain(value, seen = new WeakMap()) {
  if (Array.isArray(value)) {
    if (seen.has(value)) return seen.get(value);
    const copy = [];
    seen.set(value, copy);
    for (const item of value) copy.push(clonePlain(item, seen));
    return copy;
  }
  if (isPlainRecord(value)) {
    if (seen.has(value)) return seen.get(value);
    const copy = {};
    seen.set(value, copy);
    for (const [key, item] of Object.entries(value)) copy[key] = clonePlain(item, seen);
    return copy;
  }
  return value;
}

function deepFreeze(value, seen = new WeakSet()) {
  if (Array.isArray(value)) {
    if (seen.has(value)) return value;
    seen.add(value);
    for (const item of value) deepFreeze(item, seen);
    return Object.freeze(value);
  }
  if (isPlainRecord(value)) {
    if (seen.has(value)) return value;
    seen.add(value);
    for (const item of Object.values(value)) deepFreeze(item, seen);
    return Object.freeze(value);
  }
  return value;
}

function sanitizedTimeline(timeline) {
  if (!timeline || typeof timeline !== "object") return null;
  const pages = Array.isArray(timeline.pages)
    ? timeline.pages.map((page, index) => ({
      index: Number.isInteger(page?.index) ? page.index : index,
      startSeconds: finite(page?.startSeconds),
      endSeconds: finite(page?.endSeconds),
      width: positive(page?.width, DEFAULT_WIDTH),
      height: positive(page?.height, DEFAULT_HEIGHT),
      sourceIds: Array.isArray(page?.sourceIds) ? [...page.sourceIds] : [],
    }))
    : [];
  const frames = Array.isArray(timeline.frames)
    ? timeline.frames.map((frame, index) => ({
      index: Number.isInteger(frame?.index) ? frame.index : index,
      pageIndex: Number.isInteger(frame?.pageIndex) ? frame.pageIndex : index,
      startSeconds: finite(frame?.startSeconds),
      endSeconds: finite(frame?.endSeconds),
      sourceIds: Array.isArray(frame?.sourceIds) ? [...frame.sourceIds] : [],
    }))
    : [];
  return {
    durationSeconds: finite(timeline.durationSeconds),
    secondsPerPage: finite(timeline.secondsPerPage),
    timingSource: timeline.timingSource === "score" ? "score" : "equal-pages",
    pages,
    frames,
  };
}

function sanitizedDrumKit(kit) {
  if (!kit || typeof kit !== "object") return null;
  return {
    brand: String(kit.brand ?? ""),
    model: String(kit.model ?? ""),
    ratio: String(kit.ratio ?? ""),
    requestedRatio: String(kit.requestedRatio ?? kit.ratio ?? ""),
    source: String(kit.source ?? ""),
    bodyImage: kit.bodyImage ?? null,
    highlights: Array.isArray(kit.highlights)
      ? kit.highlights.map((highlight) => ({
        midi: finite(highlight?.midi),
        hand: highlight?.hand === "L" || highlight?.hand === "R" ? highlight.hand : null,
        limb: highlight?.limb === "foot" ? "foot" : "hand",
        name: String(highlight?.name ?? ""),
        image: highlight?.image ?? null,
      }))
      : [],
    diagnostics: Array.isArray(kit.diagnostics) ? [...kit.diagnostics] : [],
  };
}

function sanitizedThankYou(clip) {
  if (!clip || typeof clip !== "object") return null;
  return {
    url: String(clip.url ?? ""),
    color: String(clip.color ?? ""),
    ratio: String(clip.ratio ?? ""),
    durationSeconds: Math.max(0, finite(clip.durationSeconds)),
    width: positive(clip.width, DEFAULT_WIDTH),
    height: positive(clip.height, DEFAULT_HEIGHT),
    video: clip.video ?? null,
  };
}

function sanitizedDrumHits(hits) {
  return Array.isArray(hits)
    ? hits.filter((hit) => !hit?.type || hit.type === "note-on").map((hit) => ({
      timeSeconds: finite(hit?.timeSeconds),
      midiNote: finite(hit?.midiNote ?? hit?.noteNumber),
      velocity: finite(hit?.velocity, 0.8),
      hand: hit?.hand === "L" || hit?.hand === "R" ? hit.hand : null,
    }))
    : [];
}

function sanitizedPages(pages) {
  return Array.isArray(pages)
    ? pages.map((page, index) => ({
      index: Number.isInteger(page?.index) ? page.index : index,
      pageIndex: Number.isInteger(page?.pageIndex) ? page.pageIndex : index,
      width: positive(page?.width, DEFAULT_WIDTH),
      height: positive(page?.height, DEFAULT_HEIGHT),
      sourceIds: Array.isArray(page?.sourceIds) ? [...page.sourceIds] : [],
      svg: typeof page?.svg === "string" ? page.svg : undefined,
      }))
    : [];
}

function sanitizedMetronome(metronome) {
  if (!metronome || typeof metronome !== "object") return null;
  const ratio = metronome.ratio === "1:1" || metronome.ratio === "9:16" ? metronome.ratio : "16:9";
  const design = Math.min(10, Math.max(1, Math.floor(Number(metronome.design) || 1)));
  const beatCount = Math.min(32, Math.max(1, Math.floor(Number(metronome.beatCount) || 4)));
  return { design, ratio, beatCount };
}

export function createExportSnapshot(input = {}) {
  const width = positive(input.width ?? input.ratio?.width, DEFAULT_WIDTH);
  const height = positive(input.height ?? input.ratio?.height, DEFAULT_HEIGHT);
  const durationSeconds = Math.max(0, finite(input.durationSeconds));
  const countInSeconds = Math.max(0, finite(input.countInSeconds));
  const timeline = sanitizedTimeline(input.timeline);
  const thankYou = sanitizedThankYou(input.thankYou);
  const tailSeconds = Math.max(0, finite(input.tailSeconds, thankYou ? 1 : 0));
  const musicDurationSeconds = Math.max(0, finite(
    input.musicDurationSeconds,
    timeline?.durationSeconds ?? Math.max(0, durationSeconds - countInSeconds - tailSeconds),
  ));
  const snapshot = {
    version: 1,
    width,
    height,
    ratio: input.ratioName ?? input.ratio?.name ?? null,
    background: input.background ?? "#080d16",
    ink: input.ink ?? "#ffffff",
    accent: input.accent ?? "#FF0006",
    titleOne: String(input.titleOne ?? "Drum Performance"),
    titleTwo: String(input.titleTwo ?? "M Sharing"),
    titleOneSize: finite(input.titleOneSize, 24),
    titleTwoSize: finite(input.titleTwoSize, 11),
    titleOneColor: input.titleOneColor ?? null,
    titleTwoColor: input.titleTwoColor ?? null,
    meter: input.meter
      ? {
        display: String(input.meter.display ?? ""),
        beatCount: positive(input.meter.beatCount, 4),
        beatUnit: positive(input.meter.beatUnit, 4),
      }
      : null,
    bpm: finite(input.bpm, 0),
    countMode: input.countMode === "eighth" || input.countMode === "sixteenth" ? input.countMode : "quarter",
    countPattern: input.countPattern === undefined ? null : String(input.countPattern),
    durationSeconds,
    countInSeconds,
    musicDurationSeconds,
    tailSeconds,
    thankYou,
    capped: input.capped === true,
    audioMode: input.audioMode === "required" ? "required" : "optional",
    soundModel: input.soundModel === undefined ? null : String(input.soundModel),
    soundVolume: finite(input.soundVolume, 80),
    notationImages: Array.isArray(input.notationImages) ? [...input.notationImages] : [],
    notationFit: input.notationFit === "width" ? "width" : "fit",
    logoImage: input.logoImage ?? null,
    metronome: sanitizedMetronome(input.metronome),
    drumKit: sanitizedDrumKit(input.drumKit),
    drumHits: sanitizedDrumHits(input.drumHits),
    pages: sanitizedPages(input.pages),
    timeline,
    cursorEvents: Array.isArray(input.cursorEvents)
      ? input.cursorEvents.map((event) => ({
        time: finite(event?.time),
        pageIndex: Number.isInteger(event?.pageIndex) ? event.pageIndex : 0,
        pageWidth: positive(event?.pageWidth, width),
        x: finite(event?.x),
        top: finite(event?.top),
        bottom: finite(event?.bottom),
        width: positive(event?.width, 3),
      }))
      : [],
  };
  return deepFreeze(clonePlain(snapshot));
}

export function cursorAtTime(snapshot, seconds) {
  const events = snapshot?.cursorEvents ?? [];
  if (events.length === 0) return null;
  let current = events[0];
  for (const event of events) {
    if (event.time > seconds + 1e-6) break;
    current = event;
  }
  return current;
}

export function pageIndexAtTime(snapshot, seconds) {
  const frames = snapshot?.timeline?.frames ?? [];
  if (frames.length === 0) return 0;
  const time = Math.max(0, finite(seconds));
  const frame = frames.find((candidate) => time >= candidate.startSeconds && time < candidate.endSeconds)
    ?? frames[frames.length - 1];
  return Math.max(0, Math.min(snapshot.notationImages.length - 1, frame.pageIndex));
}

export function countLabelAtTime(snapshot, seconds) {
  const meter = snapshot?.meter;
  const bpm = Number(snapshot?.bpm);
  if (!meter || !Number.isFinite(bpm) || bpm <= 0 || !Number.isInteger(meter.beatCount) || meter.beatCount < 1) return "—";
  const subdivisionLabels = { quarter: [], eighth: ["&"], sixteenth: ["e", "&", "a"] };
  const labels = subdivisionLabels[snapshot.countMode] ?? subdivisionLabels.quarter;
  const subdivisionsPerBeat = labels.length + 1;
  const pulseDuration = 60 / bpm / subdivisionsPerBeat;
  const countIn = Math.max(0, finite(snapshot.countInSeconds));
  const countSeconds = Math.max(0, seconds) < countIn ? Math.max(0, seconds) : Math.max(0, seconds) - countIn;
  const pulseIndex = Math.floor(countSeconds / pulseDuration + 1e-9);
  const beatNumber = Math.floor(pulseIndex / subdivisionsPerBeat) % meter.beatCount + 1;
  const subdivisionIndex = pulseIndex % subdivisionsPerBeat;
  return subdivisionIndex === 0 ? String(beatNumber) : labels[subdivisionIndex - 1];
}

export function composeSnapshotFrame(context, snapshot, seconds) {
  if (!snapshot) throw new TypeError("composeSnapshotFrame requires an export snapshot");
  const time = Math.max(0, Math.min(snapshot.durationSeconds, finite(seconds)));
  const countIn = Math.max(0, finite(snapshot.countInSeconds));
  const musicDuration = Math.max(0, finite(snapshot.musicDurationSeconds, snapshot.timeline?.durationSeconds ?? 0));
  const musicEnd = countIn + musicDuration;
  const tailEnd = musicEnd + Math.max(0, finite(snapshot.tailSeconds));
  if (snapshot.thankYou && time >= tailEnd - 1e-6) {
    drawThankYouFrame(context, snapshot.thankYou, { width: snapshot.width, height: snapshot.height });
    return {
      phase: "thank-you",
      pageIndex: Math.max(0, snapshot.notationImages.length - 1),
      cursor: null,
      countLabel: "—",
      thankYouTime: time - tailEnd,
    };
  }
  const musicTime = Math.max(0, Math.min(musicDuration, time - countIn));
  if (snapshot.metronome) {
    const state = composeMetronomeFrame(context, {
      width: snapshot.width,
      height: snapshot.height,
      design: snapshot.metronome.design,
      ratio: snapshot.metronome.ratio,
      bpm: snapshot.bpm,
      beatCount: snapshot.metronome.beatCount,
      timeSeconds: musicTime,
      durationSeconds: musicDuration,
      background: snapshot.background,
      ink: snapshot.ink,
      accent: snapshot.accent,
      logoImage: snapshot.logoImage,
    });
    return {
      phase: time < countIn ? "count-in" : "metronome",
      pageIndex: 0,
      cursor: null,
      countLabel: state.beat ? String(state.beat) : "—",
      metronome: state,
    };
  }
  const cursor = cursorAtTime(snapshot, musicTime);
  const pageIndex = cursor?.pageIndex ?? pageIndexAtTime(snapshot, musicTime);
  const notationImage = snapshot.notationImages[pageIndex] ?? null;
  const countLabel = countLabelAtTime(snapshot, time);
  composeVideoFrame(context, {
    width: snapshot.width,
    height: snapshot.height,
    background: snapshot.background,
    ink: snapshot.ink,
    accent: snapshot.accent,
    titleOne: snapshot.titleOne,
    titleTwo: snapshot.titleTwo,
    titleOneSize: snapshot.titleOneSize,
    titleTwoSize: snapshot.titleTwoSize,
    titleOneColor: snapshot.titleOneColor ?? undefined,
    titleTwoColor: snapshot.titleTwoColor ?? undefined,
    meter: snapshot.meter?.display,
    bpm: snapshot.bpm,
    countLabel,
    notationImage,
    notationFit: snapshot.notationFit,
    cursor,
    logoImage: snapshot.logoImage,
    drumKit: snapshot.drumKit,
    drumHits: snapshot.drumHits,
    timeSeconds: musicTime,
  });
  return {
    phase: time < countIn ? "count-in" : "performance",
    pageIndex,
    cursor,
    countLabel,
  };
}
