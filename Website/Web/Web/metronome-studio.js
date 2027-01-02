import { createMetronomeTimeline } from "./metronome-animation.js?v=20261230a";
import { composeSnapshotFrame, createExportSnapshot } from "./video-session.js?v=20261230b";
import { VIDEO_QUALITY_PRESETS, recordCanvasVideo, supportedVideoMimeType } from "./video-encoder.js?v=20261230c";
import { renderMusicXmlPreview } from "./notation-preview.js?v=7a314fd99a48";
import { buildPlaybackEvents } from "./sound-engine.js?v=bfd90942fe43";
import { countInSecondsFor } from "./count-voice.js?v=f2053d724250";
import { loadThankYouClip } from "./thank-you.js?v=fbae8c8ce645";

(() => {
  const page = document.querySelector("[data-drum-page]");
  const studio = page?.querySelector("[data-metronome-studio]");
  if (!page || !studio) return;

  const chooser = page.querySelector("[data-drum-chooser]");
  const canvas = studio.querySelector("[data-metro-canvas]");
  const context = canvas?.getContext("2d");
  const stage = studio.querySelector("[data-metro-stage]");
  const play = studio.querySelector("[data-metro-play]");
  const progress = studio.querySelector("[data-metro-progress]");
  const timeLabel = studio.querySelector("[data-metro-time]");
  const status = studio.querySelector("[data-metro-status]");
  const ratioLabel = studio.querySelector("[data-metro-ratio]");
  const logoInput = studio.querySelector("[data-metro-logo]");
  const logoName = studio.querySelector("[data-metro-logo-name]");
  const scoreInput = studio.querySelector("[data-metro-score]");
  const scoreName = studio.querySelector("[data-metro-score-name]");
  const generate = studio.querySelector("[data-metro-generate]");
  const download = studio.querySelector("[data-metro-download]");
  const exportProgress = studio.querySelector("[data-metro-export-progress]");
  const exportProgressBar = studio.querySelector("[data-metro-export-progress-bar]");
  const exportPercent = studio.querySelector("[data-metro-export-percent]");
  const fields = {
    design: studio.querySelector("[data-metro-field='design']"),
    ratio: studio.querySelector("[data-metro-field='ratio']"),
    countVoice: studio.querySelector("[data-metro-field='count-voice']"),
    count: studio.querySelector("[data-metro-field='count']"),
    color: studio.querySelector("[data-metro-field='color']"),
  };
  const ratios = { "16:9": { width: 960, height: 540 }, "1:1": { width: 540, height: 540 }, "9:16": { width: 304, height: 540 } };
  let logoImage = null;
  let logoUrl = null;
  let elapsed = 0;
  let startedAt = null;
  let timer = null;
  let duration = 0;
  let scoreDuration = 0;
  let scoreBpm = 120;
  let scoreMeter = { display: "4/4", beatCount: 4, beatUnit: 4 };
  let thankYouClip = null;
  let thankYouPromise = null;
  let scoreRequest = 0;
  let generatedVideoUrl = null;
  let exportController = null;

  const countVoiceEnabled = () => fields.countVoice?.value !== "None";
  const countInDuration = () => countVoiceEnabled() ? countInSecondsFor(scoreMeter, scoreBpm) : 0;
  const totalDuration = () => countInDuration() + scoreDuration + (thankYouClip?.durationSeconds || 0);

  const updateDurationStatus = (prefix = "") => {
    duration = totalDuration();
    const parts = [
      countVoiceEnabled() && `Count Voice ${countInDuration().toFixed(1)}s`,
      scoreDuration > 0 && `Score ${scoreDuration.toFixed(1)}s`,
      thankYouClip?.durationSeconds > 0 && `Thank You ${thankYouClip.durationSeconds.toFixed(1)}s`,
    ].filter(Boolean);
    if (status) status.textContent = prefix || (parts.length ? `Video duration: ${duration.toFixed(1)}s (${parts.join(" + ")}).` : "Choose a score file to calculate the video duration.");
  };

  const loadThankYou = async () => {
    const ratio = fields.ratio?.value || "16:9";
    const color = fields.color?.value || "black";
    const key = `${ratio}/${color}`;
    if (thankYouClip?.key === key) return thankYouClip;
    if (thankYouPromise?.key === key) return thankYouPromise.promise;
    const promise = loadThankYouClip({ ratio, color }).then((clip) => {
      thankYouClip = { ...clip, key };
      updateDurationStatus();
      if (window.location.hash === "#metronome") draw(elapsed);
      return thankYouClip;
    }).catch((error) => {
      thankYouClip = null;
      updateDurationStatus(`Thank You Video unavailable: ${error?.message || "unknown error"}`);
      return null;
    }).finally(() => { if (thankYouPromise?.key === key) thankYouPromise = null; });
    thankYouPromise = { key, promise };
    return promise;
  };

  const settings = () => {
    const ratio = fields.ratio?.value || "16:9";
    const bpm = scoreBpm;
    const beatCount = scoreMeter.beatCount;
    const timeline = createMetronomeTimeline({ bpm, beatCount, durationSeconds: Math.max(scoreDuration, 0.01) });
    return { ratio, bpm, beatCount, timeline };
  };

  const buildSnapshot = () => {
    const current = settings();
    const size = ratios[current.ratio];
    if (canvas.width !== size.width || canvas.height !== size.height) {
      canvas.width = size.width;
      canvas.height = size.height;
    }
    stage?.style.setProperty("aspect-ratio", `${size.width} / ${size.height}`);
    if (ratioLabel) ratioLabel.textContent = current.ratio;
    const snapshot = createExportSnapshot({
      width: size.width,
      height: size.height,
      ratioName: current.ratio,
      durationSeconds: countInDuration() + current.timeline.durationSeconds + (thankYouClip?.durationSeconds || 0),
      musicDurationSeconds: current.timeline.durationSeconds,
      bpm: current.bpm,
      countInSeconds: countInDuration(),
      meter: scoreMeter,
      countMode: fields.count?.value,
      metronome: { design: fields.design?.value, ratio: current.ratio, beatCount: current.beatCount },
      background: fields.color?.value === "white" ? "#ffffff" : "#0a0d16",
      ink: fields.color?.value === "white" ? "#202020" : "#ffffff",
      logoImage,
      tailSeconds: 0,
      thankYou: thankYouClip,
    });
    return { current, snapshot };
  };

  const draw = (time = elapsed) => {
    if (!context || !canvas) return false;
    try {
      const { snapshot } = buildSnapshot();
      const frame = composeSnapshotFrame(context, snapshot, time);
      const seconds = Math.floor(Math.max(0, time));
      if (timeLabel) timeLabel.textContent = `0:${String(seconds).padStart(2, "0")}`;
      if (progress) progress.value = String(Math.round(Math.min(1, time / duration) * 100));
      canvas.dataset.beat = String(frame.metronome?.beat || "");
      canvas.dataset.accent = frame.metronome?.accent ? "true" : "false";
      delete canvas.dataset.renderError;
      return true;
    } catch (error) {
      canvas.dataset.renderError = error?.message || "unknown-render-error";
      if (status) status.textContent = `Metronome preview could not render: ${error?.message || "unknown error"}`;
      return false;
    }
  };

  const setExportProgress = (value) => {
    const percent = Math.round(Math.min(1, Math.max(0, Number(value) || 0)) * 100);
    if (exportProgress) exportProgress.hidden = false;
    if (exportProgressBar) exportProgressBar.value = percent;
    if (exportPercent) exportPercent.textContent = `${percent}%`;
  };

  const generateVideo = async () => {
    if (!canvas || !context) return;
    if (typeof MediaRecorder === "undefined") { status.textContent = "This browser cannot record video. Use a browser with MediaRecorder support."; return; }
    if (!supportedVideoMimeType(MediaRecorder, "mp4")) { status.textContent = "This browser cannot record MP4 or WebM video."; return; }
    if (scoreDuration <= 0) { status.textContent = "Choose a score file before generating a video."; return; }
    await loadThankYou();
    if (!thankYouClip) { status.textContent = "Thank You Video is unavailable for the selected ratio and color."; return; }
    stop();
    const { snapshot } = buildSnapshot();
    exportController = new AbortController();
    if (generate) generate.disabled = true;
    setExportProgress(0);
    status.textContent = "Rendering the Metronome video...";
    try {
      const blob = await recordCanvasVideo({
        canvas,
        durationSeconds: snapshot.durationSeconds,
        drawAt: (seconds) => { composeSnapshotFrame(context, snapshot, seconds); },
        quality: "best",
        mimePreference: "mp4",
        audioMode: "optional",
        signal: exportController.signal,
        onProgress: ({ progress }) => setExportProgress(progress),
        onStart: ({ mimeType }) => { status.textContent = `Recording Metronome video at ${mimeType.includes("mp4") ? "MP4" : "WebM"} · ${VIDEO_QUALITY_PRESETS.best.label}.`; },
      });
      if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
      generatedVideoUrl = URL.createObjectURL(blob);
      if (download) { download.disabled = false; download.dataset.videoUrl = generatedVideoUrl; download.dataset.videoName = `msharing-metronome-${snapshot.ratio.replace(":", "x")}.${blob.videoMimeType?.includes("mp4") ? "mp4" : "webm"}`; }
      setExportProgress(1);
      status.textContent = `Metronome video ready (${blob.videoMimeType?.includes("mp4") ? "MP4" : "WebM"}). Download video is enabled.`;
    } catch (error) {
      if (error?.name === "AbortError") status.textContent = "Metronome video export cancelled.";
      else status.textContent = `Metronome video export failed: ${error?.message || "unknown error"}`;
    } finally {
      exportController = null;
      if (generate) generate.disabled = false;
    }
  };

  const stop = () => { startedAt = null; window.clearInterval(timer); timer = null; stage?.classList.remove("is-playing"); if (play) play.textContent = "Play"; };
  const tick = () => { if (startedAt === null) return; elapsed = Math.min(duration, (performance.now() - startedAt) / 1000); draw(elapsed); if (elapsed >= duration) { stop(); status.textContent = "Metronome preview finished."; } };

  const showRoute = () => {
    const active = window.location.hash === "#metronome";
    if (chooser) chooser.hidden = active;
    studio.hidden = !active;
    page.classList.toggle("is-drum-route", active);
    if (active) window.requestAnimationFrame(() => draw(elapsed));
    else stop();
  };
  studio.querySelectorAll("[data-metro-field]").forEach((field) => field.addEventListener("input", () => { elapsed = 0; draw(); }));
  studio.querySelectorAll("[data-metro-field]").forEach((field) => field.addEventListener("change", () => { elapsed = 0; draw(); }));
  progress?.addEventListener("input", () => { elapsed = Number(progress.value || 0) / 100 * duration; if (startedAt !== null) startedAt = performance.now() - elapsed * 1000; draw(); });
  play?.addEventListener("click", () => { if (startedAt !== null) { elapsed = (performance.now() - startedAt) / 1000; stop(); draw(); return; } if (elapsed >= duration - 0.01) elapsed = 0; startedAt = performance.now() - elapsed * 1000; stage?.classList.add("is-playing"); play.textContent = "Pause"; status.textContent = "Metronome animation preview is playing."; window.clearInterval(timer); timer = window.setInterval(tick, 40); tick(); });
  studio.querySelector("[data-metro-fullscreen]")?.addEventListener("click", async () => { if (document.fullscreenElement) await document.exitFullscreen?.(); else await stage?.requestFullscreen?.(); });
  studio.querySelector("[data-metro-cancel]")?.addEventListener("click", () => { if (exportController) { exportController.abort(); status.textContent = "Cancelling video export..."; return; } stop(); window.location.hash = ""; showRoute(); });
  generate?.addEventListener("click", () => { void generateVideo(); });
  download?.addEventListener("click", () => { const url = download.dataset.videoUrl; if (!url) { status.textContent = "Generate a video first."; return; } const link = document.createElement("a"); link.href = url; link.download = download.dataset.videoName || "msharing-metronome.webm"; link.click(); });
  logoInput?.addEventListener("change", () => { const file = logoInput.files?.[0]; if (!file) return; const nextUrl = URL.createObjectURL(file); const image = new Image(); image.onload = () => { if (logoUrl) URL.revokeObjectURL(logoUrl); logoUrl = nextUrl; logoImage = image; logoName.textContent = file.name; draw(); status.textContent = "Logo is shown in the Metronome preview."; }; image.onerror = () => URL.revokeObjectURL(nextUrl); image.src = nextUrl; });
  scoreInput?.addEventListener("change", async () => {
    const file = scoreInput.files?.[0];
    const request = ++scoreRequest;
    scoreName.textContent = file?.name || "Choose a score file";
    scoreDuration = 0;
    if (!file) { updateDurationStatus(); draw(0); return; }
    status.textContent = "Reading score tempo, meter and duration...";
    try {
      const source = new Uint8Array(await file.arrayBuffer());
      const result = await renderMusicXmlPreview(source, "horizontal", { filename: file.name, includeHeader: false, pageWidth: 160, staffHeight: 5 });
      if (request !== scoreRequest) return;
      if (!result.score) throw new Error(result.diagnostics?.find((item) => item.severity === "error")?.message || "The score could not be parsed.");
      const measures = result.score.parts?.flatMap((part) => part.staves?.flatMap((staff) => staff.measures ?? []) ?? []) ?? [];
      const attributes = measures.find((measure) => measure.attributes?.time || measure.attributes?.tempo)?.attributes;
      scoreMeter = attributes?.time ? { display: `${attributes.time.beats}/${attributes.time.beatUnit}`, beatCount: attributes.time.beats, beatUnit: attributes.time.beatUnit } : { display: "4/4", beatCount: 4, beatUnit: 4 };
      scoreBpm = Number(attributes?.tempo?.beatsPerMinute) || 120;
      const playback = buildPlaybackEvents(result.score, { defaultTempoBpm: scoreBpm });
      scoreDuration = playback.events.reduce((maximum, event) => Math.max(maximum, Number(event.timeSeconds) || 0), 0);
      if (scoreDuration <= 0) throw new Error("The score has no timed music events.");
      await loadThankYou();
      updateDurationStatus(`Score loaded: ${scoreMeter.display} at ${scoreBpm} BPM. ${totalDuration().toFixed(1)}s total video duration.`);
      elapsed = 0;
      draw();
    } catch (error) {
      if (request !== scoreRequest) return;
      scoreDuration = 0;
      updateDurationStatus(`Score file could not be used: ${error?.message || "unknown error"}`);
    }
  });
  fields.countVoice?.addEventListener("change", () => { elapsed = 0; updateDurationStatus(); draw(); });
  fields.ratio?.addEventListener("change", () => { void loadThankYou(); elapsed = 0; draw(); });
  fields.color?.addEventListener("change", () => { void loadThankYou(); elapsed = 0; draw(); });
  window.addEventListener("hashchange", showRoute);
  window.addEventListener("beforeunload", () => { stop(); exportController?.abort(); if (logoUrl) URL.revokeObjectURL(logoUrl); if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl); });
  showRoute();
})();
