import { renderMusicXmlPreview } from "./notation-preview.js?v=7a314fd99a48";
import { createNotationVideoSource, createNotationVideoTimeline, resolveVideoDuration } from "./notation-video-adapter.js?v=74e59b7a3b70";
import { RepoSoundFontLoader, SoundEngine, SpessaSynthBrowserBackend, buildPlaybackEvents } from "./sound-engine.js?v=bfd90942fe43";
import { VIDEO_QUALITY_PRESETS, recordCanvasVideo, supportedVideoMimeType } from "./video-encoder.js?v=2e9248399a25";
import { composeSnapshotFrame, createExportSnapshot } from "./video-session.js?v=d1812174b267";
import { loadDrumKit } from "./drum-kit.js?v=3cc29c0a53a1";
import { countInSecondsFor, loadCountVoiceBuffers, scheduleCountVoice } from "./count-voice.js?v=f2053d724250";
import { connectThankYouAudio, loadThankYouClip, startThankYouClip } from "./thank-you.js?v=fbae8c8ce645";

(() => {
  const page = document.querySelector("[data-drum-page]");
  if (!page) return;

  const chooser = page.querySelector("[data-drum-chooser]");
  const studio = page.querySelector("[data-drum-studio]");
  const hash = window.location.hash;
  const isDrumRoute = hash === "#drum";
  const fields = {
    titleOne: page.querySelector("[data-field='title-one']"),
    titleTwo: page.querySelector("[data-field='title-two']"),
    titleOneSize: page.querySelector("[data-field='title-one-size']"),
    titleOneSizeRange: page.querySelector("[data-field='title-one-size-range']"),
    titleOneColor: page.querySelector("[data-field='title-one-color']"),
    titleTwoSize: page.querySelector("[data-field='title-two-size']"),
    titleTwoSizeRange: page.querySelector("[data-field='title-two-size-range']"),
    titleTwoColor: page.querySelector("[data-field='title-two-color']"),
    brand: page.querySelector("[data-field='brand']"),
    model: page.querySelector("[data-field='model']"),
    countVoice: page.querySelector("[data-field='count-voice']"),
    countVoiceEnabled: page.querySelector("[data-field='count-voice-enabled']"),
    countVoiceVolume: page.querySelector("[data-field='count-voice-volume']"),
    countVoiceVolumeRange: page.querySelector("[data-field='count-voice-volume-range']"),
    soundModel: page.querySelector("[data-field='sound-model']"),
    soundModelVolume: page.querySelector("[data-field='sound-model-volume']"),
    soundModelVolumeRange: page.querySelector("[data-field='sound-model-volume-range']"),
    count: page.querySelector("[data-field='count']"),
    ratio: page.querySelector("[data-field='ratio']"),
    color: page.querySelector("[data-field='color']"),
    notationView: page.querySelector("[data-field='notation-view']")
  };
  const preview = {
    stage: page.querySelector("[data-preview-stage]"),
    ratioLabel: page.querySelector("[data-preview-ratio]"),
    canvas: page.querySelector("[data-preview-canvas]"),
    play: page.querySelector("[data-preview-play]"),
    progress: page.querySelector("[data-preview-progress]"),
    time: page.querySelector("[data-preview-time]"),
    fullscreen: page.querySelector("[data-preview-fullscreen]"),
  };
  const previewContext = preview.canvas?.getContext("2d");
  const musicXmlName = page.querySelector("[data-musicxml-name]");
  const logoInput = page.querySelector("[data-logo-input]");
  const logoName = logoInput?.closest(".file-control")?.querySelector("strong");
  const musicXmlInput = page.querySelector("[data-musicxml-input]");
  const status = page.querySelector("[data-studio-status]");
  const download = page.querySelector("[data-download-video]");
  const exportProgress = page.querySelector("[data-export-progress]");
  const exportProgressBar = page.querySelector("[data-export-progress-bar]");
  const exportPercent = page.querySelector("[data-export-percent]");
  const colorValue = page.querySelector("[data-color-value]");
  const diagnosticDetails = page.querySelector("[data-notation-diagnostics]");
  const diagnosticSummary = page.querySelector("[data-notation-diagnostics-summary]");
  const diagnosticList = page.querySelector("[data-notation-diagnostics-list]");
  let currentLogoUrl = null;
  let currentLogoImage = null;
  let currentMeter = null;
  let currentBpm = null;
  let currentMusicXmlSource = null;
  let currentMusicFileName = "studio.musicxml";
  let currentNotationDocument = null;
  let currentNotationSvg = null;
  let currentNotationPages = null;
  let currentNotationImages = [];
  let currentCursorEvents = [];
  let currentPlaybackEvents = [];
  let currentDrumKit = null;
  let currentThankYouClip = null;
  let thankYouClipKey = "";
  let thankYouClipPromise = null;
  let thankYouPlayback = null;
  let drumKitPromise = null;
  let drumKitPromiseKey = "";
  let drumKitKey = "";
  let currentScoreDurationSeconds = 0;
  let countVoiceBuffers = null;
  let countVoicePromise = null;
  let countVoiceKey = "";
  let countVoiceSources = [];
  let countVoiceSource = null;
  let countVoiceDiagnostics = [];
  let generatedVideoUrl = null;
  let musicXmlRequest = 0;
  let soundAudioContext = null;
  let exportAudioDestination = null;
  let exportController = null;
  let exportEngine = null;
  let soundEngine = null;
  let soundEnginePromise = null;
  let soundLoadPromise = null;
  let previewRunToken = 0;

  const ratios = {
    "16:9": { width: 1920, height: 1080 },
    "9:16": { width: 1080, height: 1920 },
    "1:1": { width: 1080, height: 1080 }
  };

  const setText = (target, value, fallback = "—") => {
    if (target) target.textContent = value || fallback;
  };

  const countPattern = (beatCount, mode) => {
    if (!Number.isInteger(beatCount) || beatCount < 1 || beatCount > 32) return "—";
    return Array.from({ length: beatCount }, (_, index) => {
      const beat = index + 1;
      if (mode === "eighth") return `${beat} &`;
      if (mode === "sixteenth") return `${beat} e & a`;
      return String(beat);
    }).join(" ");
  };

  const updateCountOptions = (beatCount) => {
    if (!fields.count) return;
    const selectedMode = fields.count.value || "quarter";
    Array.from(fields.count.options).forEach((option) => {
      option.textContent = countPattern(beatCount, option.value);
    });
    fields.count.value = selectedMode;
  };

  const scoreMetadata = (score) => {
    const measures = score?.parts?.flatMap((part) => part.staves?.flatMap((staff) => staff.measures ?? []) ?? []) ?? [];
    const attributes = measures.find((measure) => measure.attributes?.time || measure.attributes?.tempo)?.attributes;
    const time = attributes?.time;
    const tempo = attributes?.tempo;
    return {
      timeSignature: time ? { display: `${time.beats}/${time.beatUnit}`, beatCount: time.beats, beatUnit: time.beatUnit } : null,
      bpm: tempo?.beatsPerMinute ?? null,
    };
  };

  const metadataStatusMessage = () => {
    const available = [currentMeter && `Time ${currentMeter.display}`, currentBpm && `BPM ${currentBpm}`].filter(Boolean);
    return available.length ? `MusicXML metadata read: ${available.join(", ")}.` : "MusicXML loaded; no Time signature or BPM was found.";
  };

  const visibleNotationDiagnostics = (diagnostics = []) => diagnostics.filter((item) => item.code !== "MIDI_NOTATION_PREVIEW");

  const setNotationDiagnostics = (diagnostics = []) => {
    if (!diagnosticDetails || !diagnosticSummary || !diagnosticList) return;
    const visibleDiagnostics = visibleNotationDiagnostics(diagnostics);
    diagnosticList.replaceChildren();
    diagnosticDetails.hidden = visibleDiagnostics.length === 0;
    if (visibleDiagnostics.length === 0) return;

    const errorCount = visibleDiagnostics.filter((item) => item.severity === "error").length;
    const warningCount = visibleDiagnostics.filter((item) => item.severity === "warning").length;
    diagnosticSummary.textContent = `Notation Engine diagnostics — ${errorCount} error(s), ${warningCount} warning(s)`;
    for (const diagnostic of visibleDiagnostics.slice(0, 40)) {
      const item = document.createElement("li");
      item.dataset.severity = diagnostic.severity;
      const location = diagnostic.line ? ` (line ${diagnostic.line}${diagnostic.column ? `, column ${diagnostic.column}` : ""})` : "";
      item.textContent = `${diagnostic.code}: ${diagnostic.message}${location}`;
      diagnosticList.append(item);
    }
    if (visibleDiagnostics.length > 40) {
      const item = document.createElement("li");
      item.textContent = `${visibleDiagnostics.length - 40} additional diagnostic(s) not shown.`;
      diagnosticList.append(item);
    }
  };

  const clearNotationPreview = () => {
    currentNotationDocument = null;
    currentNotationSvg = null;
    currentNotationPages = null;
    currentNotationImages = [];
    currentCursorEvents = [];
    currentPlaybackEvents = [];
    currentScoreDurationSeconds = 0;
    if (preview.canvas) preview.canvas.dataset.pageCount = "0";
    drawPreviewFrame(0);
    setNotationDiagnostics();
  };

  const buildCursorEvents = (layout, playbackEvents) => {
    if (!layout || !Array.isArray(playbackEvents)) return [];
    const layoutEvents = new Map(layout.events.map((event) => [event.eventId, event]));
    const stavesBySystem = new Map();
    for (const staff of layout.staves) {
      const list = stavesBySystem.get(staff.systemIndex) ?? [];
      list.push(staff);
      stavesBySystem.set(staff.systemIndex, list);
    }
    const pages = new Map(layout.pages.map((page) => [page.index, page]));
    const events = [];
    const seen = new Set();
    for (const event of playbackEvents) {
      if (event.type !== "note-on") continue;
      const layoutEvent = layoutEvents.get(event.eventId);
      if (!layoutEvent) continue;
      const page = pages.get(layoutEvent.pageIndex);
      const staves = stavesBySystem.get(layoutEvent.systemIndex) ?? [];
      if (!page || staves.length === 0) continue;
      const staffTop = Math.min(...staves.map((staff) => staff.y));
      const staffBottom = Math.max(...staves.map((staff) => staff.y + staff.height));
      const key = `${layoutEvent.pageIndex}:${layoutEvent.x.toFixed(3)}:${event.timeSeconds.toFixed(3)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      events.push({
        time: event.timeSeconds,
        pageIndex: layoutEvent.pageIndex,
        pageWidth: page.width,
        x: layoutEvent.x,
        top: staffTop - 2.5,
        bottom: staffBottom + 1,
        width: 3,
      });
    }
    events.sort((left, right) => left.time - right.time || left.x - right.x);
    return events;
  };

  const cursorAt = (elapsedSeconds) => {
    if (currentCursorEvents.length === 0) return null;
    let current = currentCursorEvents[0];
    for (const event of currentCursorEvents) {
      if (event.time > elapsedSeconds + 1e-6) break;
      current = event;
    }
    return current;
  };

  const renderCurrentNotation = async () => {
    if (!currentMusicXmlSource) {
      clearNotationPreview();
      return;
    }

    const view = fields.notationView?.value === "page" ? "page" : "horizontal";
    try {
      const ink = fields.color?.value === "white" ? "#202020" : "#FFFFFF";
      const result = await renderMusicXmlPreview(currentMusicXmlSource, view, {
        filename: currentMusicFileName,
        ink,
        trimPage: true,
        includeHeader: false,
        ignoreFileLayout: true,
        pageWidth: 160,
        staffHeight: 5,
        ...(view === "page" ? { maxSystemsPerPage: 2, systemGap: 2 } : {}),
      });
      setNotationDiagnostics(result.diagnostics);
      if (!result.score) {
        const reason = result.diagnostics.find((item) => item.severity === "error")?.message || "The Notation Engine could not parse this MusicXML file.";
        if (status) status.textContent = `${metadataStatusMessage()} Notation preview unavailable: ${reason}`;
        return;
      }
      if (result.pages.length === 0) {
        if (status) status.textContent = `${metadataStatusMessage()} No notation measures were found to display.`;
        return;
      }

      currentNotationDocument = result.score;
      currentNotationPages = result.pages;
      currentNotationSvg = result.pages[0]?.svg ?? null;
      currentNotationImages = await Promise.all(result.pages.map((pageResult) => loadSvgImage(pageResult.svg)));
      const metadata = scoreMetadata(result.score);
      currentMeter = metadata.timeSignature;
      currentBpm = metadata.bpm;
      updateCountOptions(currentMeter?.beatCount || 4);
      let playback = null;
      try {
        playback = buildPlaybackEvents(result.score, { defaultTempoBpm: Number(currentBpm) || undefined });
        currentScoreDurationSeconds = playback.events.reduce((maximum, event) => Math.max(maximum, event.timeSeconds), 0);
      } catch {
        currentScoreDurationSeconds = 0;
      }
      currentPlaybackEvents = playback?.events ?? [];
      currentCursorEvents = buildCursorEvents(result.layout, playback?.events);
      syncPreviewDuration();
      playbackElapsedSeconds = 0;
      syncPreview();

      const visibleDiagnostics = visibleNotationDiagnostics(result.diagnostics);
      const errorCount = visibleDiagnostics.filter((item) => item.severity === "error").length;
      const warningCount = visibleDiagnostics.filter((item) => item.severity === "warning").length;
      const layoutName = view === "page" ? "Page" : "Horizontal";
      const pageCount = result.pages.length > 1 ? `, ${result.pages.length} pages` : "";
      const diagnosticNote = visibleDiagnostics.length > 0 ? ` ${errorCount} error(s), ${warningCount} warning(s) are listed below.` : "";
      if (status) status.textContent = `${metadataStatusMessage()} Notation preview rendered (${layoutName}${pageCount}).${diagnosticNote}`;
      warmPreviewAudio();
    } catch (error) {
      const diagnostic = {
        severity: "error",
        code: "WEB_NOTATION_PREVIEW_RENDER_FAILED",
        message: error?.message || "The notation preview could not be rendered.",
      };
      setNotationDiagnostics([diagnostic]);
      if (status) status.textContent = `${metadataStatusMessage()} Notation preview unavailable: ${diagnostic.message}`;
    }
  };

  const syncPreview = () => {
    const ratio = ratios[fields.ratio?.value] || ratios["16:9"];
    setText(preview.ratioLabel, fields.ratio?.value || "16:9");
    if (preview.stage) {
      const isWhite = fields.color?.value === "white";
      preview.stage.style.setProperty("--preview-color", isWhite ? "#FFFFFF" : "#000000");
      preview.stage.style.setProperty("--preview-foreground", isWhite ? "#202020" : "#FFFFFF");
      preview.stage.dataset.videoRatio = fields.ratio?.value || "16:9";
      preview.stage.style.aspectRatio = "16 / 9";
    }
    if (preview.canvas && (preview.canvas.width !== ratio.width || preview.canvas.height !== ratio.height)) {
      preview.canvas.width = ratio.width;
      preview.canvas.height = ratio.height;
    }
    updatePreviewTime();
  };

  const videoBackground = () => (fields.color?.value === "white" ? "#FFFFFF" : "#000000");
  const videoInk = () => (fields.color?.value === "white" ? "#202020" : "#FFFFFF");

  const loadSvgImage = (svg) => new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const image = new Image();
    image.onload = () => { URL.revokeObjectURL(url); resolve(image); };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error("The notation SVG could not be loaded for video export.")); };
    image.src = url;
  });

  const selectedDrumKit = () => ({
    brand: fields.brand?.value || "msdrums",
    model: fields.model?.value || "ms1",
    ratio: fields.ratio?.value || "16:9",
  });

  const ensureDrumKit = async () => {
    const selection = selectedDrumKit();
    const key = `${selection.brand}/${selection.model}/${selection.ratio}`;
    if (currentDrumKit && drumKitKey === key) return currentDrumKit;
    if (drumKitPromise && drumKitPromiseKey === key) return drumKitPromise;
    drumKitPromiseKey = key;
    drumKitPromise = loadDrumKit(selection).then((kit) => {
      currentDrumKit = kit;
      drumKitKey = key;
      if (preview.canvas) preview.canvas.dataset.drumKit = "true";
      return kit;
    }).catch((error) => {
      currentDrumKit = null;
      drumKitKey = "";
      if (preview.canvas) preview.canvas.dataset.drumKit = "false";
      throw error;
    }).finally(() => {
      drumKitPromise = null;
      drumKitPromiseKey = "";
    });
    return drumKitPromise;
  };

  const selectedThankYou = () => ({
    ratio: fields.ratio?.value || "16:9",
    color: fields.color?.value || "black",
  });

  const ensureThankYouClip = async () => {
    const selection = selectedThankYou();
    const key = `${selection.ratio}/${selection.color}`;
    if (currentThankYouClip && thankYouClipKey === key) return currentThankYouClip;
    if (thankYouClipPromise && thankYouClipKey === key) return thankYouClipPromise;
    thankYouClipKey = key;
    thankYouClipPromise = loadThankYouClip(selection).then((clip) => {
      currentThankYouClip = clip;
      return clip;
    }).catch((error) => {
      currentThankYouClip = null;
      thankYouClipKey = "";
      throw error;
    }).finally(() => {
      thankYouClipPromise = null;
    });
    return thankYouClipPromise;
  };

  const buildPreviewSnapshot = (width, height) => {
    const pages = currentNotationPages?.length
      ? currentNotationPages.map((page) => createNotationVideoSource({ render: { svg: page.svg } }))
      : [];
    const timeline = pages.length
      ? createNotationVideoTimeline({ pages, events: currentPlaybackEvents }, { durationSeconds: currentScoreDurationSeconds })
      : null;
    return createExportSnapshot({
    width,
    height,
    ratioName: fields.ratio?.value || "16:9",
    background: videoBackground(),
    ink: videoInk(),
    titleOne: fields.titleOne?.value || "Drum Performance",
    titleTwo: fields.titleTwo?.value || "M Sharing",
    titleOneSize: Number(fields.titleOneSize?.value) || 24,
    titleTwoSize: Number(fields.titleTwoSize?.value) || 11,
    titleOneColor: fields.titleOneColor?.value,
    titleTwoColor: fields.titleTwoColor?.value,
    meter: currentMeter,
    bpm: currentBpm,
    countMode: fields.count?.value,
    durationSeconds: previewDurationSeconds,
    countInSeconds: currentCountInSeconds(),
    musicDurationSeconds: currentScoreDurationSeconds,
    tailSeconds: previewTailSeconds,
    thankYou: currentThankYouClip,
    notationImages: currentNotationImages,
    pages,
    timeline,
    notationFit: fields.notationView?.value === "page" ? "width" : "fit",
    logoImage: currentLogoImage,
    drumKit: currentDrumKit,
    drumHits: currentPlaybackEvents,
    cursorEvents: currentCursorEvents,
    });
  };

  const blobTypeLabel = (mimeType) => mimeType?.includes("mp4")
    ? (mimeType?.includes("avc1") ? "MP4 H.264" : "MP4")
    : mimeType?.includes("vp9") ? "VP9 WebM" : mimeType?.includes("vp8") ? "VP8 WebM" : "WebM";

  const videoExtension = (mimeType) => mimeType?.includes("mp4") ? "mp4" : "webm";

  const setExportProgress = (progress) => {
    const value = Math.round(Math.min(1, Math.max(0, Number(progress) || 0)) * 100);
    if (exportProgress) exportProgress.hidden = false;
    if (exportProgressBar) exportProgressBar.value = value;
    if (exportPercent) exportPercent.textContent = `${value}%`;
  };

  const resetExportProgress = () => {
    if (exportProgress) exportProgress.hidden = true;
    if (exportProgressBar) exportProgressBar.value = 0;
    if (exportPercent) exportPercent.textContent = "0%";
  };

  const generateVideo = async () => {
    if (!currentNotationSvg) {
      if (status) status.textContent = "Choose a score file before generating a video.";
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      if (status) status.textContent = "This browser cannot record video. Use a browser with MediaRecorder support.";
      return;
    }
    if (!supportedVideoMimeType(MediaRecorder, "mp4")?.startsWith("video/mp4")) {
      if (status) status.textContent = "This browser cannot record MP4 video. Use Chrome or Edge.";
      return;
    }
    const ratio = ratios[fields.ratio?.value] || ratios["16:9"];
    if (status) status.textContent = "Rendering the video preview...";
    const generate = page.querySelector("[data-generate-video]");
    if (generate) generate.disabled = true;
    const qualityPreset = VIDEO_QUALITY_PRESETS.best;
    const mimePreference = "mp4";
    resetExportProgress();
    setExportProgress(0);
    try {
      const pages = currentNotationPages?.length ? currentNotationPages : [{ pageIndex: 0, svg: currentNotationSvg }];
      const sources = pages.map((page) => createNotationVideoSource({ render: { svg: page.svg } }));
      const countIn = currentCountInSeconds();
      const duration = resolveVideoDuration(currentScoreDurationSeconds, { maxSeconds: 3600 });
      const timeline = createNotationVideoTimeline({ pages: sources, events: currentPlaybackEvents }, { durationSeconds: duration.durationSeconds });
      const images = currentNotationImages.length === pages.length
        ? currentNotationImages
        : await Promise.all(pages.map((page) => loadSvgImage(page.svg)));
      const drumKit = await ensureDrumKit();
      const thankYou = await ensureThankYouClip();
      const tailSeconds = 1;
      const musicDurationSeconds = timeline.durationSeconds;
      const totalDurationSeconds = countIn + musicDurationSeconds + tailSeconds + thankYou.durationSeconds;
      let countVoice = { buffers: new Map(), source: null, diagnostics: [] };
      const canvas = document.createElement("canvas");
      canvas.width = ratio.width;
      canvas.height = ratio.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("A 2D canvas is unavailable.");
      const snapshot = createExportSnapshot({
        width: canvas.width,
        height: canvas.height,
        ratioName: fields.ratio?.value || "16:9",
        background: videoBackground(),
        ink: videoInk(),
        titleOne: fields.titleOne?.value || "Drum Performance",
        titleTwo: fields.titleTwo?.value || "M Sharing",
        titleOneSize: Number(fields.titleOneSize?.value) || 24,
        titleTwoSize: Number(fields.titleTwoSize?.value) || 11,
        titleOneColor: fields.titleOneColor?.value,
        titleTwoColor: fields.titleTwoColor?.value,
        meter: currentMeter,
        bpm: currentBpm,
        countMode: fields.count?.value,
        durationSeconds: totalDurationSeconds,
        countInSeconds: countIn,
        musicDurationSeconds,
        tailSeconds,
        thankYou,
        capped: duration.capped,
        soundModel: selectedSoundModel(),
        soundVolume: Number(fields.soundModelVolume?.value) || 80,
        audioMode: "required",
        pages: sources,
        notationImages: images,
        notationFit: fields.notationView?.value === "page" ? "width" : "fit",
        logoImage: currentLogoImage,
        drumKit,
        drumHits: currentPlaybackEvents,
        timeline,
        cursorEvents: currentCursorEvents,
      });
      const drawAt = (seconds) => composeSnapshotFrame(context, snapshot, seconds);
      drawAt(0);
      try {
        exportEngine = await ensureSoundEngine({ resume: true });
        countVoice = await ensureCountVoice();
        exportAudioDestination ??= soundAudioContext.createMediaStreamDestination();
        exportEngine.connectOutput(exportAudioDestination);
      } catch (audioError) {
        throw new Error(`AUDIO_REQUIRED_UNAVAILABLE: ${audioError?.message || "Sound Engine could not be prepared."}`);
      }
      const audioTrack = exportAudioDestination?.stream.getAudioTracks()[0] ?? null;
      if (!audioTrack) throw new Error("AUDIO_REQUIRED_UNAVAILABLE: The Sound Engine produced no audio track.");
      exportController = new AbortController();
      const blob = await recordCanvasVideo({
        canvas,
        durationSeconds: snapshot.durationSeconds,
        drawAt,
        audioTrack,
        audioMode: "required",
        audioContext: soundAudioContext,
        quality: "best",
        mimePreference,
        signal: exportController.signal,
        onProgress: ({ progress }) => setExportProgress(progress),
        onStart: ({ audioContextTime, mimeType }) => {
          if (exportEngine && currentNotationDocument) {
            const startTime = Number.isFinite(audioContextTime) ? audioContextTime : soundAudioContext.currentTime;
            playCountIn(exportAudioDestination, startTime + 0.05, countIn);
            connectThankYouAudio(soundAudioContext, thankYou, exportAudioDestination);
            thankYouPlayback?.cancel();
            thankYouPlayback = startThankYouClip(thankYou, {
              context: soundAudioContext,
              startTime: startTime + 0.05 + countIn + musicDurationSeconds + tailSeconds,
            });
            exportEngine.play(currentNotationDocument, {
              defaultTempoBpm: Number(currentBpm) || undefined,
              startDelaySeconds: countIn + 0.05,
            });
            if (status) status.textContent = `Recording ${snapshot.durationSeconds.toFixed(1)}s at ${blobTypeLabel(mimeType)} · ${qualityPreset.label}${audioContextTime === null ? "" : " with a shared audio clock"}.`;
          }
        },
      });
      exportEngine?.stop();
      if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
      generatedVideoUrl = URL.createObjectURL(blob);
      if (download) {
        download.disabled = false;
        download.dataset.videoUrl = generatedVideoUrl;
        download.dataset.videoName = `msharing-drum-${(fields.ratio?.value || "16:9").replace(":", "x")}.${videoExtension(blob.videoMimeType)}`;
        download.dataset.videoDuration = snapshot.durationSeconds.toFixed(3);
        download.dataset.videoType = blob.videoMimeType || "video/webm";
        download.dataset.videoSize = String(blob.size);
        download.dataset.videoFrameRate = String(blob.videoFrameRate || qualityPreset.frameRate);
        download.dataset.thankYouUrl = thankYou.url;
        download.dataset.thankYouDuration = thankYou.durationSeconds.toFixed(3);
        download.dataset.videoTail = String(tailSeconds);
      }
      setExportProgress(1);
      const sizeMb = (blob.size / (1024 * 1024)).toFixed(1);
      const capNote = snapshot.capped ? ` Video is capped at ${duration.durationSeconds}s of a ${duration.scoreDurationSeconds.toFixed(1)}s score.` : "";
      const countNote = countVoice.source ? "" : " Count Voice R2 is unavailable; a click was used.";
      if (status) status.textContent = `Video ready with audio (${blobTypeLabel(blob.videoMimeType)} · ${qualityPreset.label} · ${sizeMb} MB). Download video is enabled.${capNote}${countNote}`;
    } catch (error) {
      resetExportProgress();
      if (error?.name === "AbortError") {
        if (status) status.textContent = "Video export cancelled. No download was created.";
      } else if (status) {
        status.textContent = `Video export failed: ${error?.message || "unknown error"}`;
      }
    } finally {
      exportController = null;
      exportEngine?.stop();
      thankYouPlayback?.cancel();
      thankYouPlayback = null;
      if (generate) generate.disabled = false;
    }
  };

  const soundModelIds = {
    "Studio Natural": "muse-score-general",
    "Live Room": "fluid-r3-gm",
    Electronic: "muse-score-general",
  };

  const selectedSoundModel = () => soundModelIds[fields.soundModel?.value] || "muse-score-general";
  const selectedCountVoice = () => fields.countVoice?.value || "Count Voice 1";
  const countVoiceOn = () => selectedCountVoice() !== "None" && fields.countVoiceEnabled?.value !== "off";
  const countVoiceVolume = () => {
    const raw = Number(fields.countVoiceVolume?.value);
    return Math.min(1, Math.max(0, (Number.isFinite(raw) ? raw : 80) / 100));
  };
  const currentCountInSeconds = () => countVoiceOn() ? countInSecondsFor(currentMeter, currentBpm) : 0;

  const resetCountVoice = () => {
    for (const source of countVoiceSources) {
      try { source.stop(); } catch { /* A finished source needs no stop. */ }
    }
    countVoiceSources = [];
    countVoiceBuffers = null;
    countVoicePromise = null;
    countVoiceKey = "";
    countVoiceSource = null;
    countVoiceDiagnostics = [];
  };

  const ensureCountVoice = async () => {
    const voice = selectedCountVoice();
    const beats = Math.max(0, Math.floor(Number(currentMeter?.beatCount) || 0));
    if (!countVoiceOn() || beats === 0 || !soundAudioContext) {
      return { buffers: new Map(), source: null, diagnostics: [] };
    }
    const key = `${voice}:${beats}`;
    if (countVoiceBuffers && countVoiceKey === key) {
      return { buffers: countVoiceBuffers, source: countVoiceSource, diagnostics: countVoiceDiagnostics };
    }
    if (countVoicePromise && countVoiceKey === key) return countVoicePromise;
    countVoiceKey = key;
    countVoicePromise = loadCountVoiceBuffers(soundAudioContext, { voice, beats }).then((result) => {
      countVoiceBuffers = result.buffers;
      countVoiceSource = result.source;
      countVoiceDiagnostics = result.diagnostics;
      return result;
    }).finally(() => { countVoicePromise = null; });
    return countVoicePromise;
  };

  const playCountIn = (destination, startTime, countIn) => {
    const beats = Math.max(0, Math.floor(Number(currentMeter?.beatCount) || 0));
    for (const source of countVoiceSources) {
      try { source.stop(); } catch { /* A finished source needs no stop. */ }
    }
    countVoiceSources = [];
    if (!(countIn > 0) || beats === 0 || !soundAudioContext) return [];
    const result = scheduleCountVoice(soundAudioContext, destination, countVoiceBuffers ?? new Map(), {
      beats,
      startTime,
      beatDuration: countIn / beats,
      volume: countVoiceVolume(),
    });
    countVoiceSources = result.sources;
    return result.missing;
  };

  const ensureSoundEngine = async (options = {}) => {
    if (!currentNotationDocument) throw new Error("NOTATION_SCORE_NOT_READY");
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) throw new Error("BROWSER_AUDIO_UNAVAILABLE");
    soundAudioContext ??= new AudioContextConstructor();
    if (options.resume && soundAudioContext.state !== "running") await soundAudioContext.resume();

    soundEnginePromise ??= (async () => {
      const model = selectedSoundModel();
      if (soundEngine?.model !== model) {
        soundEngine?.unload();
        soundEngine = new SoundEngine(
          new RepoSoundFontLoader(),
          new SpessaSynthBrowserBackend(soundAudioContext, {
            workletUrl: new URL("./spessasynth_processor.min.js", import.meta.url),
          }),
          {
            onEnded: () => {
              preview.stage?.classList.remove("is-playing");
              if (preview.play) {
                preview.play.textContent = "Play";
                preview.play.setAttribute("aria-label", "Play preview");
              }
              window.clearInterval(previewTimer);
              playbackElapsedSeconds = 0;
              playbackStartedAt = null;
              updatePreviewTime(0);
              if (status) status.textContent = "Audio preview finished.";
            },
          },
        );
      }
      if (soundEngine.model !== model) {
        soundLoadPromise ??= soundEngine.load(model).finally(() => { soundLoadPromise = null; });
        await soundLoadPromise;
      }
      return soundEngine;
    })().finally(() => { soundEnginePromise = null; });
    return soundEnginePromise;
  };

  const warmPreviewAudio = () => {
    if (!currentNotationDocument) return;
    const soundReady = ensureSoundEngine();
    void ensureCountVoice();
    void soundReady.catch((error) => {
      if (status && !preview.stage?.classList.contains("is-playing")) {
        status.textContent = `Audio preview is not ready: ${error?.message || "Sound Engine could not be loaded."}`;
      }
    });
  };

  const showRoute = () => {
    const active = window.location.hash === "#drum";
    const metronome = window.location.hash === "#metronome";
    if (chooser) chooser.hidden = active || metronome;
    if (studio) studio.hidden = !active;
    page.classList.toggle("is-drum-route", active || metronome);
  };

  page.querySelectorAll("[data-live-field]:not([type='range'])").forEach((field) => field.addEventListener("input", syncPreview));
  fields.notationView?.addEventListener("change", () => { void renderCurrentNotation(); });
  fields.color?.addEventListener("change", () => { void renderCurrentNotation(); });
  const reloadDrumKit = () => {
    currentDrumKit = null;
    drumKitKey = "";
    drumKitPromise = null;
    drumKitPromiseKey = "";
    void ensureDrumKit().then(syncPreview).catch((error) => {
      if (status) status.textContent = `R2 drum photos unavailable: ${error?.message || "the kit could not be loaded."}`;
    });
    void ensureThankYouClip().then(() => { syncPreviewDuration(); updatePreviewTime(); }).catch(() => { syncPreviewDuration(); updatePreviewTime(); });
  };
  fields.ratio?.addEventListener("change", reloadDrumKit);
  fields.brand?.addEventListener("change", reloadDrumKit);
  fields.model?.addEventListener("change", reloadDrumKit);
  fields.titleOneSizeRange?.addEventListener("input", () => { if (fields.titleOneSize) fields.titleOneSize.value = fields.titleOneSizeRange.value; syncPreview(); });
  fields.titleTwoSizeRange?.addEventListener("input", () => { if (fields.titleTwoSize) fields.titleTwoSize.value = fields.titleTwoSizeRange.value; syncPreview(); });
  const syncCountVoiceSettings = () => {
    resetCountVoice();
    syncPreviewDuration();
    playbackElapsedSeconds = 0;
    playbackStartedAt = null;
    updatePreviewTime(0);
    syncPreview();
  };
  fields.countVoice?.addEventListener("change", syncCountVoiceSettings);
  fields.countVoiceEnabled?.addEventListener("change", syncCountVoiceSettings);
  fields.countVoiceVolumeRange?.addEventListener("input", () => {
    if (fields.countVoiceVolume) fields.countVoiceVolume.value = fields.countVoiceVolumeRange.value;
  });
  fields.countVoiceVolume?.addEventListener("input", () => {
    if (fields.countVoiceVolumeRange) fields.countVoiceVolumeRange.value = fields.countVoiceVolume.value;
  });
  fields.soundModelVolumeRange?.addEventListener("input", () => { if (fields.soundModelVolume) fields.soundModelVolume.value = fields.soundModelVolumeRange.value; syncPreview(); });
  fields.soundModelVolume?.addEventListener("input", () => { if (fields.soundModelVolumeRange) fields.soundModelVolumeRange.value = fields.soundModelVolume.value; syncPreview(); });
  window.addEventListener("hashchange", showRoute);

  musicXmlInput?.addEventListener("change", async () => {
    const file = musicXmlInput.files?.[0];
    if (musicXmlName) musicXmlName.textContent = file ? file.name : "Choose a score file";
    const request = ++musicXmlRequest;
    currentMusicXmlSource = null;
    currentNotationDocument = null;
    currentMeter = null;
    currentBpm = null;
    currentScoreDurationSeconds = 0;
    soundEngine?.stop();
    resetCountVoice();
    updateCountOptions(4);
    syncPreview();
    clearNotationPreview();
    if (!file) return;
    if (status) status.textContent = "Reading score metadata...";

    try {
      const source = new Uint8Array(await file.arrayBuffer());
      if (request !== musicXmlRequest) return;
      currentMusicXmlSource = source;
      currentMusicFileName = file.name;
      await renderCurrentNotation();
      await ensureThankYouClip().catch(() => null);
      syncPreviewDuration();
      updatePreviewTime(0);
    } catch (error) {
      if (request !== musicXmlRequest) return;
      currentMusicXmlSource = null;
      updateCountOptions(4);
      syncPreview();
      clearNotationPreview();
      if (status) status.textContent = error.message || "Could not read the score file.";
    }
  });

  logoInput?.addEventListener("change", () => {
    const file = logoInput.files?.[0];
    if (!file) return;

    const nextLogoUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const previousLogoUrl = currentLogoUrl;
      currentLogoImage = image;
      currentLogoUrl = nextLogoUrl;
      if (previousLogoUrl) URL.revokeObjectURL(previousLogoUrl);
      if (logoName) logoName.textContent = file.name;
      syncPreview();
      if (status) status.textContent = "Logo shown in the preview and video export.";
    };
    image.onerror = () => {
      URL.revokeObjectURL(nextLogoUrl);
      if (status) status.textContent = "That logo file could not be loaded as an image.";
    };
    image.src = nextLogoUrl;
  });

  window.addEventListener("beforeunload", () => {
    if (currentLogoUrl) URL.revokeObjectURL(currentLogoUrl);
    if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
    for (const source of countVoiceSources) {
      try { source.stop(); } catch { /* A finished source needs no stop. */ }
    }
    countVoiceSources = [];
    soundEngine?.unload();
    soundAudioContext?.close();
  });


  let previewDurationSeconds = 60;
  const previewTailSeconds = 1;
  let previewTimer;
  let playbackElapsedSeconds = 0;
  let playbackStartedAt = null;

  const syncPreviewDuration = () => {
    previewDurationSeconds = Math.max(
      0.01,
      currentCountInSeconds()
        + currentScoreDurationSeconds
        + previewTailSeconds
        + (currentThankYouClip?.durationSeconds || 0),
    );
    playbackElapsedSeconds = Math.min(playbackElapsedSeconds, previewDurationSeconds);
    if (preview.progress) preview.progress.value = String(Math.round(playbackElapsedSeconds / previewDurationSeconds * 100));
  };

  const getPlaybackElapsedSeconds = () => Math.min(
    previewDurationSeconds,
    playbackElapsedSeconds + (playbackStartedAt === null ? 0 : (performance.now() - playbackStartedAt) / 1000),
  );

  const currentCountLabel = (elapsedSeconds) => {
    const bpm = Number(currentBpm);
    if (!currentMeter || !Number.isFinite(bpm) || bpm <= 0) return "—";

    const mode = fields.count?.value || "quarter";
    const subdivisionLabels = { quarter: [], eighth: ["&"], sixteenth: ["e", "&", "a"] };
    const labels = subdivisionLabels[mode] || subdivisionLabels.quarter;
    const subdivisionsPerBeat = labels.length + 1;
    const pulseDuration = 60 / bpm / subdivisionsPerBeat;
    const countIn = currentCountInSeconds();
    const countSeconds = Math.max(0, elapsedSeconds) < countIn ? Math.max(0, elapsedSeconds) : Math.max(0, elapsedSeconds) - countIn;
    const pulseIndex = Math.floor(countSeconds / pulseDuration + 1e-9);
    const beatNumber = Math.floor(pulseIndex / subdivisionsPerBeat) % currentMeter.beatCount + 1;
    const subdivisionIndex = pulseIndex % subdivisionsPerBeat;
    return subdivisionIndex === 0 ? String(beatNumber) : labels[subdivisionIndex - 1];
  };

  const drawPreviewFrame = (elapsedSeconds = 0) => {
    if (!preview.canvas || !previewContext) return;
    const ratio = ratios[fields.ratio?.value] || ratios["16:9"];
    if (preview.canvas.width !== ratio.width || preview.canvas.height !== ratio.height) {
      preview.canvas.width = ratio.width;
      preview.canvas.height = ratio.height;
    }
    const frame = composeSnapshotFrame(previewContext, buildPreviewSnapshot(ratio.width, ratio.height), elapsedSeconds);
    const pageCount = currentNotationImages.length;
    const pageIndex = frame.pageIndex ?? 0;
    preview.canvas.dataset.hasLogo = currentLogoImage ? "true" : "false";
    preview.canvas.dataset.pageCount = String(pageCount);
    preview.canvas.dataset.pageIndex = String(pageIndex);
    preview.canvas.dataset.cursorX = frame.cursor ? String(frame.cursor.x) : "";
    preview.canvas.dataset.phase = frame.phase || "";
  };

  const updatePreviewTime = (elapsedSeconds = getPlaybackElapsedSeconds()) => {
    const seconds = Math.floor(elapsedSeconds);
    if (preview.time) preview.time.textContent = `0:${String(seconds).padStart(2, "0")}`;
    drawPreviewFrame(elapsedSeconds);
  };

  preview.progress?.addEventListener("input", () => {
    playbackElapsedSeconds = Number(preview.progress.value || 0) / 100 * previewDurationSeconds;
    if (playbackStartedAt !== null) playbackStartedAt = performance.now();
    if (soundEngine && currentNotationDocument) {
      try { soundEngine.seek(Math.max(0, playbackElapsedSeconds - currentCountInSeconds())); } catch { /* Audio may still be loading. */ }
    }
    updatePreviewTime(playbackElapsedSeconds);
  });
  const startPreviewClock = () => {
    preview.stage?.classList.add("is-playing");
    if (preview.play) {
      preview.play.textContent = "Pause";
      preview.play.setAttribute("aria-label", "Pause preview");
    }
    if (status) status.textContent = "Notation preview and Sound Engine audio are playing.";
    playbackStartedAt = performance.now();
    window.clearInterval(previewTimer);
    previewTimer = window.setInterval(() => {
      if (!preview.progress) return;
      const elapsed = getPlaybackElapsedSeconds();
      preview.progress.value = String(Math.min(100, Math.round(elapsed / previewDurationSeconds * 100)));
      if (elapsed >= previewDurationSeconds) {
        playbackElapsedSeconds = previewDurationSeconds;
        playbackStartedAt = null;
        soundEngine?.pause();
        for (const source of countVoiceSources) {
          try { source.stop(); } catch { /* A finished source needs no stop. */ }
        }
        countVoiceSources = [];
        preview.stage?.classList.remove("is-playing");
        if (preview.play) {
          preview.play.textContent = "Play";
          preview.play.setAttribute("aria-label", "Play preview");
        }
        window.clearInterval(previewTimer);
      }
      updatePreviewTime(elapsed);
    }, 40);
  };

  preview.play?.addEventListener("click", async () => {
    const currentlyPlaying = preview.stage?.classList.contains("is-playing");
    if (currentlyPlaying) {
      previewRunToken += 1;
      playbackElapsedSeconds = getPlaybackElapsedSeconds();
      playbackStartedAt = null;
      soundEngine?.pause();
      for (const source of countVoiceSources) {
        try { source.stop(); } catch { /* A finished source needs no stop. */ }
      }
      countVoiceSources = [];
      preview.stage?.classList.remove("is-playing");
      if (preview.play) {
        preview.play.textContent = "Play";
        preview.play.setAttribute("aria-label", "Play preview");
      }
      window.clearInterval(previewTimer);
      updatePreviewTime(playbackElapsedSeconds);
      return;
    }

    if (!currentNotationDocument) {
      if (status) status.textContent = "Choose a valid score file before starting audio preview.";
      return;
    }

    if (playbackElapsedSeconds >= previewDurationSeconds - 0.05) playbackElapsedSeconds = 0;
    if (preview.play) preview.play.disabled = true;
    const runToken = ++previewRunToken;
    try {
      const countIn = currentCountInSeconds();
      const pausedInsideCountIn = soundEngine?.status === "paused" && countIn > 0 && playbackElapsedSeconds < countIn;
      const fromBeginning = playbackElapsedSeconds < 0.01 || pausedInsideCountIn;
      if (!fromBeginning) {
        const engine = await ensureSoundEngine({ resume: true });
        if (runToken !== previewRunToken) return;
        if (engine.status === "paused") engine.resume();
        else {
          engine.play(currentNotationDocument, { defaultTempoBpm: Number(currentBpm) || undefined });
          engine.seek(Math.max(0, playbackElapsedSeconds - countIn));
        }
        startPreviewClock();
      } else {
        playbackElapsedSeconds = 0;
        const enginePromise = ensureSoundEngine({ resume: true });
        let startTime = null;
        if (soundAudioContext) {
          startTime = soundAudioContext.currentTime + 0.05;
          await Promise.race([ensureCountVoice(), new Promise((resolve) => window.setTimeout(resolve, 200))]);
          if (runToken !== previewRunToken) return;
          playCountIn(soundAudioContext.destination, startTime, countIn);
        }
        if (runToken !== previewRunToken) return;
        startPreviewClock();
        const engine = await enginePromise;
        if (runToken !== previewRunToken) return;
        if (!soundAudioContext) throw new Error("BROWSER_AUDIO_UNAVAILABLE");
        const elapsed = startTime === null ? 0 : Math.max(0, soundAudioContext.currentTime - startTime);
        engine.play(currentNotationDocument, {
          defaultTempoBpm: Number(currentBpm) || undefined,
          startDelaySeconds: Math.max(0, countIn - elapsed),
        });
      }
    } catch (error) {
      if (runToken !== previewRunToken) return;
      window.clearInterval(previewTimer);
      soundEngine?.pause();
      for (const source of countVoiceSources) {
        try { source.stop(); } catch { /* A finished source needs no stop. */ }
      }
      countVoiceSources = [];
      preview.stage?.classList.remove("is-playing");
      if (preview.play) {
        preview.play.textContent = "Play";
        preview.play.setAttribute("aria-label", "Play preview");
      }
      if (status) status.textContent = `Audio preview unavailable: ${error?.message || "Sound Engine could not start."}`;
    } finally {
      if (preview.play) preview.play.disabled = false;
    }
  });

  preview.fullscreen?.addEventListener("click", async () => {
    if (!preview.stage) return;
    if (document.fullscreenElement) {
      await document.exitFullscreen?.();
      return;
    }
    await preview.stage.requestFullscreen?.();
  });

  page.querySelector("[data-cancel-studio]")?.addEventListener("click", () => {
    if (exportController) {
      exportController.abort();
      if (status) status.textContent = "Cancelling video export...";
      return;
    }
    window.location.hash = "";
    showRoute();
  });

  page.querySelector("[data-generate-video]")?.addEventListener("click", () => { void generateVideo(); });

  download?.addEventListener("click", () => {
    const url = download.dataset.videoUrl;
    if (!url) {
      if (status) status.textContent = "Generate a video first.";
      return;
    }
    const link = document.createElement("a");
    link.href = url;
    link.download = download.dataset.videoName || "msharing-drum.webm";
    link.click();
  });

  showRoute();
  syncPreview();
  void ensureDrumKit().then(syncPreview).catch((error) => {
    if (status) status.textContent = `R2 drum photos unavailable: ${error?.message || "the kit could not be loaded."}`;
  });
})();
