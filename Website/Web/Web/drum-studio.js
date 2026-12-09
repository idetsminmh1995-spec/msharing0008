import { renderMusicXmlPreview } from "./notation-preview.js?v=2026-12-07w";
import { createNotationVideoSource, createNotationVideoTimeline } from "./notation-video-adapter.js?v=aa30ef9afa28";
import { R2SoundFontLoader, SoundEngine, SpessaSynthBrowserBackend, buildPlaybackEvents } from "./sound-engine.js?v=af88e12a21ef";
import { DRUM_PADS, activeDrumPads, drumHitsFromEvents } from "./drum-visuals.js?v=169521697db9";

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
    titleOne: page.querySelector("[data-preview-title-one]"),
    titleTwo: page.querySelector("[data-preview-title-two]"),
    meter: page.querySelector("[data-preview-meter]"),
    bpm: page.querySelector("[data-preview-bpm]"),
    counts: page.querySelector("[data-preview-counts]"),
    play: page.querySelector("[data-preview-play]"),
    progress: page.querySelector("[data-preview-progress]"),
    time: page.querySelector("[data-preview-time]"),
    fullscreen: page.querySelector("[data-preview-fullscreen]"),
    notation: page.querySelector("[data-notation-preview]"),
    drumPads: [...page.querySelectorAll("[data-drum-pad]")]
  };
  const musicXmlName = page.querySelector("[data-musicxml-name]");
  const logoInput = page.querySelector("[data-logo-input]");
  const logoBox = page.querySelector(".preview-logo-placeholder");
  const logoMark = logoBox?.querySelector(".preview-drum-mark");
  const logoName = logoInput?.closest(".file-control")?.querySelector("strong");
  const musicXmlInput = page.querySelector("[data-musicxml-input]");
  const status = page.querySelector("[data-studio-status]");
  const download = page.querySelector("[data-download-video]");
  const colorValue = page.querySelector("[data-color-value]");
  const diagnosticDetails = page.querySelector("[data-notation-diagnostics]");
  const diagnosticSummary = page.querySelector("[data-notation-diagnostics-summary]");
  const diagnosticList = page.querySelector("[data-notation-diagnostics-list]");
  let currentLogoUrl = null;
  let currentMeter = null;
  let currentBpm = null;
  let currentMusicXmlSource = null;
  let currentNotationDocument = null;
  let currentNotationSvg = null;
  let currentNotationPages = null;
  let currentDrumHits = [];
  let generatedVideoUrl = null;
  let musicXmlRequest = 0;
  let soundAudioContext = null;
  let exportAudioDestination = null;
  let soundEngine = null;
  let soundLoadPromise = null;

  const ratios = {
    "16:9": { width: 1920, height: 1080 },
    "9:16": { width: 1080, height: 1920 },
    "1:1": { width: 1080, height: 1080 }
  };

  const setText = (target, value, fallback = "—") => {
    if (target) target.textContent = value || fallback;
  };

  const syncTitle = (target, textField, sizeField, colorField, fallback) => {
    setText(target, textField?.value, fallback);
    if (!target) return;
    const size = Number(sizeField?.value);
    if (Number.isFinite(size) && size > 0) target.style.fontSize = `${size}px`;
    if (colorField?.value) target.style.color = colorField.value;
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

  const xmlElements = (root, localName) => {
    if (!root) return [];
    const namespaceMatches = root.getElementsByTagNameNS ? Array.from(root.getElementsByTagNameNS("*", localName)) : [];
    return namespaceMatches.length ? namespaceMatches : Array.from(root.getElementsByTagName(localName));
  };

  const directChildText = (parent, localName) => {
    const child = Array.from(parent.children || []).find((node) => (node.localName || node.nodeName.split(":").pop()) === localName);
    return child?.textContent?.trim() || "";
  };

  const numericValue = (value) => {
    const number = Number(value);
    return Number.isFinite(number) && number > 0 ? number : null;
  };

  const displayNumber = (number) => Number.isInteger(number) ? String(number) : String(Number(number.toFixed(2)));

  const parseMusicXmlMetadata = (source) => {
    const documentXml = new DOMParser().parseFromString(source, "application/xml");
    const rootName = documentXml.documentElement?.localName || documentXml.documentElement?.nodeName.split(":").pop();
    if (xmlElements(documentXml, "parsererror").length || !["score-partwise", "score-timewise"].includes(rootName)) {
      throw new Error("The selected file is not valid MusicXML.");
    }

    const timeSignature = xmlElements(documentXml, "time").map((node) => {
      const beatsText = directChildText(node, "beats");
      const beatType = directChildText(node, "beat-type");
      if (!beatsText || !beatType) {
        const symbol = node.getAttribute("symbol");
        if (symbol === "common") return { display: "4/4", beatCount: 4 };
        if (symbol === "cut") return { display: "2/2", beatCount: 2 };
        return null;
      }
      const beatGroups = beatsText.split(/[+\s]+/).filter(Boolean).map(Number);
      const beatCount = beatGroups.reduce((sum, value) => sum + value, 0);
      if (!Number.isInteger(beatCount) || beatCount < 1 || beatCount > 32 || !/^\d+$/.test(beatType)) return null;
      return { display: `${beatGroups.join("+")}/${beatType}`, beatCount };
    }).find(Boolean) || null;

    const soundTempo = xmlElements(documentXml, "sound")
      .map((node) => numericValue(node.getAttribute("tempo")))
      .find((value) => value !== null);
    const metronomeTempo = xmlElements(documentXml, "metronome")
      .map((node) => numericValue(directChildText(node, "per-minute")))
      .find((value) => value !== null);
    const bpm = soundTempo ?? metronomeTempo;

    return { timeSignature, bpm: bpm === null || bpm === undefined ? null : displayNumber(bpm) };
  };

  const metadataStatusMessage = () => {
    const available = [currentMeter && `Time ${currentMeter.display}`, currentBpm && `BPM ${currentBpm}`].filter(Boolean);
    return available.length ? `MusicXML metadata read: ${available.join(", ")}.` : "MusicXML loaded; no Time signature or BPM was found.";
  };

  const setNotationDiagnostics = (diagnostics = []) => {
    if (!diagnosticDetails || !diagnosticSummary || !diagnosticList) return;
    diagnosticList.replaceChildren();
    diagnosticDetails.hidden = diagnostics.length === 0;
    if (diagnostics.length === 0) return;

    const errorCount = diagnostics.filter((item) => item.severity === "error").length;
    const warningCount = diagnostics.filter((item) => item.severity === "warning").length;
    diagnosticSummary.textContent = `Notation Engine diagnostics — ${errorCount} error(s), ${warningCount} warning(s)`;
    for (const diagnostic of diagnostics.slice(0, 40)) {
      const item = document.createElement("li");
      item.dataset.severity = diagnostic.severity;
      const location = diagnostic.line ? ` (line ${diagnostic.line}${diagnostic.column ? `, column ${diagnostic.column}` : ""})` : "";
      item.textContent = `${diagnostic.code}: ${diagnostic.message}${location}`;
      diagnosticList.append(item);
    }
    if (diagnostics.length > 40) {
      const item = document.createElement("li");
      item.textContent = `${diagnostics.length - 40} additional diagnostic(s) not shown.`;
      diagnosticList.append(item);
    }
  };

  const clearNotationPreview = () => {
    currentNotationDocument = null;
    currentNotationSvg = null;
    currentNotationPages = null;
    currentDrumHits = [];
    preview.notation?.replaceChildren();
    if (preview.notation) preview.notation.hidden = true;
    setNotationDiagnostics();
  };

  const renderCurrentNotation = async () => {
    if (!preview.notation || !currentMusicXmlSource) {
      clearNotationPreview();
      return;
    }

    const view = fields.notationView?.value === "page" ? "page" : "horizontal";
    preview.notation.dataset.layout = view;
    try {
      const ink = fields.color?.value === "white" ? "#202020" : "#FFFFFF";
      const result = await renderMusicXmlPreview(currentMusicXmlSource, view, { ink, includeHeader: false });
      setNotationDiagnostics(result.diagnostics);
      preview.notation.replaceChildren();
      if (!result.document) {
        preview.notation.hidden = true;
        const reason = result.diagnostics.find((item) => item.severity === "error")?.message || "The Notation Engine could not parse this MusicXML file.";
        if (status) status.textContent = `${metadataStatusMessage()} Notation preview unavailable: ${reason}`;
        return;
      }
      if (result.pages.length === 0) {
        preview.notation.hidden = true;
        if (status) status.textContent = `${metadataStatusMessage()} No notation measures were found to display.`;
        return;
      }

      currentNotationDocument = result.document;
      currentNotationPages = result.pages;
      currentNotationSvg = result.pages[0]?.svg ?? null;
      try {
        currentDrumHits = drumHitsFromEvents(buildPlaybackEvents(result.document, { defaultTempoBpm: Number(currentBpm) || undefined }).events);
      } catch {
        currentDrumHits = [];
      }

      const fragment = document.createDocumentFragment();
      for (const pageResult of result.pages) {
        const svgDocument = new DOMParser().parseFromString(pageResult.svg, "image/svg+xml");
        const svgElement = svgDocument.documentElement;
        if (svgElement?.localName !== "svg" || svgDocument.getElementsByTagName("parsererror").length > 0) {
          throw new Error("The Notation Engine returned an invalid SVG preview.");
        }
        const pageElement = document.createElement("div");
        pageElement.className = "preview-notation-page";
        pageElement.setAttribute("role", "group");
        pageElement.setAttribute("aria-label", `Page ${pageResult.pageIndex + 1} of ${result.pages.length}`);
        pageElement.append(document.importNode(svgElement, true));
        fragment.append(pageElement);
      }
      preview.notation.replaceChildren(fragment);
      preview.notation.hidden = false;
      preview.notation.setAttribute("aria-label", `MusicXML notation preview, ${view} layout`);

      const errorCount = result.diagnostics.filter((item) => item.severity === "error").length;
      const warningCount = result.diagnostics.filter((item) => item.severity === "warning").length;
      const layoutName = view === "page" ? "Page" : "Horizontal";
      const pageCount = result.pages.length > 1 ? `, ${result.pages.length} pages` : "";
      const diagnosticNote = result.diagnostics.length > 0 ? ` ${errorCount} error(s), ${warningCount} warning(s) are listed below.` : "";
      if (status) status.textContent = `${metadataStatusMessage()} Notation preview rendered (${layoutName}${pageCount}).${diagnosticNote}`;
    } catch (error) {
      const diagnostic = {
        severity: "error",
        code: "WEB_NOTATION_PREVIEW_RENDER_FAILED",
        message: error?.message || "The notation preview could not be rendered.",
      };
      setNotationDiagnostics([diagnostic]);
      preview.notation.replaceChildren();
      preview.notation.hidden = true;
      if (status) status.textContent = `${metadataStatusMessage()} Notation preview unavailable: ${diagnostic.message}`;
    }
  };

  const syncPreview = () => {
    const ratio = ratios[fields.ratio?.value] || ratios["16:9"];
    setText(preview.ratioLabel, fields.ratio?.value || "16:9");
    syncTitle(preview.titleOne, fields.titleOne, fields.titleOneSize, fields.titleOneColor, "Title 1");
    syncTitle(preview.titleTwo, fields.titleTwo, fields.titleTwoSize, fields.titleTwoColor, "Title 2");
    setText(preview.meter, currentMeter?.display);
    setText(preview.bpm, currentBpm);
    updatePreviewTime();
    if (preview.stage && fields.color?.value) {
      const isWhite = fields.color.value === "white";
      preview.stage.style.setProperty("--preview-color", isWhite ? "#FFFFFF" : "#000000");
      preview.stage.style.setProperty("--preview-foreground", isWhite ? "#202020" : "#FFFFFF");
    }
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

  const drawDrumPads = (context, width, height, timeSeconds) => {
    const intensities = activeDrumPads(currentDrumHits, timeSeconds);
    const gap = width * 0.012;
    const diameter = Math.min((width - width * 0.09 - gap * (DRUM_PADS.length - 1)) / DRUM_PADS.length, height * 0.11);
    const radius = diameter / 2;
    const rowY = height * 0.86;
    let x = (width - (diameter * DRUM_PADS.length + gap * (DRUM_PADS.length - 1))) / 2 + radius;
    for (let index = 0; index < DRUM_PADS.length; index += 1) {
      const intensity = intensities[index];
      context.save();
      context.beginPath();
      context.arc(x, rowY, radius * (1 + 0.16 * intensity), 0, Math.PI * 2);
      context.globalAlpha = 0.16 + 0.7 * intensity;
      context.fillStyle = intensity > 0.01 ? "#FF0006" : videoInk();
      context.fill();
      context.globalAlpha = 0.5 + 0.5 * intensity;
      context.lineWidth = Math.max(1, height * 0.002);
      context.strokeStyle = videoInk();
      context.stroke();
      context.globalAlpha = 1;
      context.fillStyle = videoInk();
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.font = `700 ${Math.round(Math.max(9, height * 0.018))}px system-ui, sans-serif`;
      context.fillText(DRUM_PADS[index].label, x, rowY);
      context.restore();
      x += diameter + gap;
    }
  };

  const drawVideoFrame = (context, width, height, notationImage, pageNumber, pageCount, timeSeconds = 0) => {
    context.fillStyle = videoBackground();
    context.fillRect(0, 0, width, height);
    context.fillStyle = videoInk();
    const pad = width * 0.045;
    context.textAlign = "left";
    context.textBaseline = "top";
    context.font = `700 ${Math.round(height * 0.065)}px system-ui, sans-serif`;
    context.fillText(fields.titleOne?.value || "Drum Performance", pad, pad);
    context.font = `600 ${Math.round(height * 0.03)}px system-ui, sans-serif`;
    context.fillText(fields.titleTwo?.value || "M Sharing", pad, pad + height * 0.085);
    context.textAlign = "right";
    context.font = `600 ${Math.round(height * 0.028)}px system-ui, sans-serif`;
    const metadata = [currentMeter?.display, currentBpm ? `${currentBpm} BPM` : ""].filter(Boolean).join("  ·  ");
    context.fillText(metadata || "—", width - pad, pad);
    if (notationImage) {
      const box = { x: pad, y: height * 0.23, width: width - pad * 2, height: height * 0.5 };
      const scale = Math.min(box.width / notationImage.width, box.height / notationImage.height);
      const drawWidth = notationImage.width * scale;
      const drawHeight = notationImage.height * scale;
      context.drawImage(notationImage, box.x + (box.width - drawWidth) / 2, box.y + (box.height - drawHeight) / 2, drawWidth, drawHeight);
    }
    drawDrumPads(context, width, height, timeSeconds);
    if (pageNumber !== undefined && pageCount > 1) {
      context.textAlign = "right";
      context.textBaseline = "bottom";
      context.font = `600 ${Math.round(height * 0.022)}px system-ui, sans-serif`;
      context.fillText(`${pageNumber} / ${pageCount}`, width - pad, height - pad);
    }
  };

  const generateVideo = async () => {
    if (!currentNotationSvg) {
      if (status) status.textContent = "Choose a MusicXML file before generating a video.";
      return;
    }
    if (typeof MediaRecorder === "undefined") {
      if (status) status.textContent = "This browser cannot record video. Use a browser with MediaRecorder support.";
      return;
    }
    const ratio = ratios[fields.ratio?.value] || ratios["16:9"];
    if (status) status.textContent = "Rendering the video preview...";
    const generate = page.querySelector("[data-generate-video]");
    if (generate) generate.disabled = true;
    try {
      const pages = currentNotationPages?.length ? currentNotationPages : [{ pageIndex: 0, svg: currentNotationSvg }];
      const sources = pages.map((page) => createNotationVideoSource({ render: { svg: page.svg } }));
      const timeline = createNotationVideoTimeline({ pages: sources }, { durationSeconds: Math.min(30, Math.max(2.5, pages.length * 2)) });
      const images = await Promise.all(pages.map((page) => loadSvgImage(page.svg)));
      const canvas = document.createElement("canvas");
      canvas.width = ratio.width;
      canvas.height = ratio.height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("A 2D canvas is unavailable.");
      const drawAt = (seconds) => {
        const frame = timeline.frames.find((candidate) => seconds >= candidate.startSeconds && seconds < candidate.endSeconds) ?? timeline.frames[timeline.frames.length - 1];
        const pageIndex = frame?.pageIndex ?? 0;
        drawVideoFrame(context, canvas.width, canvas.height, images[pageIndex], pageIndex + 1, images.length, seconds);
      };
      drawAt(0);
      let exportEngine = null;
      try {
        exportEngine = await ensureSoundEngine();
        exportAudioDestination ??= soundAudioContext.createMediaStreamDestination();
        exportEngine.connectOutput(exportAudioDestination);
      } catch (audioError) {
        if (status) status.textContent = `Video export will be silent: ${audioError?.message || "Sound Engine could not be prepared."}`;
      }
      const stream = canvas.captureStream(30);
      if (exportAudioDestination) {
        for (const track of exportAudioDestination.stream.getAudioTracks()) stream.addTrack(track);
      }
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9") ? "video/webm;codecs=vp9" : "video/webm";
      const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 6_000_000 });
      const chunks = [];
      recorder.ondataavailable = (event) => { if (event.data.size > 0) chunks.push(event.data); };
      const stopped = new Promise((resolve) => { recorder.onstop = resolve; });
      recorder.start(250);
      if (exportEngine && currentNotationDocument) {
        exportEngine.play(currentNotationDocument, { defaultTempoBpm: Number(currentBpm) || undefined });
      }
      const started = performance.now();
      await new Promise((resolve) => {
        const drawNext = () => {
          const elapsed = (performance.now() - started) / 1000;
          drawAt(Math.min(elapsed, timeline.durationSeconds));
          if (elapsed < timeline.durationSeconds) requestAnimationFrame(drawNext);
          else resolve();
        };
        requestAnimationFrame(drawNext);
      });
      recorder.stop();
      await stopped;
      exportEngine?.stop();
      if (generatedVideoUrl) URL.revokeObjectURL(generatedVideoUrl);
      generatedVideoUrl = URL.createObjectURL(new Blob(chunks, { type: mimeType }));
      if (download) {
        download.disabled = false;
        download.dataset.videoUrl = generatedVideoUrl;
        download.dataset.videoName = `msharing-drum-${(fields.ratio?.value || "16:9").replace(":", "x")}.webm`;
      }
      if (status) status.textContent = exportEngine ? "Video ready with audio. Download video is enabled." : "Video ready without audio. Download video is enabled.";
    } catch (error) {
      if (status) status.textContent = `Video export failed: ${error?.message || "unknown error"}`;
    } finally {
      if (generate) generate.disabled = false;
    }
  };

  const soundModelIds = {
    "Studio Natural": "muse-score-general",
    "Live Room": "fluid-r3-gm",
    Electronic: "ms-basic",
  };

  const selectedSoundModel = () => soundModelIds[fields.soundModel?.value] || "ms-basic";

  const ensureSoundEngine = async () => {
    if (!currentNotationDocument) throw new Error("NOTATION_SCORE_NOT_READY");
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) throw new Error("BROWSER_AUDIO_UNAVAILABLE");
    soundAudioContext ??= new AudioContextConstructor();
    await soundAudioContext.resume();

    const model = selectedSoundModel();
    if (soundEngine?.model !== model) {
      soundEngine?.unload();
      soundEngine = new SoundEngine(
        new R2SoundFontLoader(),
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
  };

  const showRoute = () => {
    const active = window.location.hash === "#drum";
    if (chooser) chooser.hidden = active;
    if (studio) studio.hidden = !active;
    page.classList.toggle("is-drum-route", active);
  };

  page.querySelectorAll("[data-live-field]:not([type='range'])").forEach((field) => field.addEventListener("input", syncPreview));
  fields.notationView?.addEventListener("change", () => { void renderCurrentNotation(); });
  fields.color?.addEventListener("change", () => { void renderCurrentNotation(); });
  fields.titleOneSizeRange?.addEventListener("input", () => { if (fields.titleOneSize) fields.titleOneSize.value = fields.titleOneSizeRange.value; syncPreview(); });
  fields.titleTwoSizeRange?.addEventListener("input", () => { if (fields.titleTwoSize) fields.titleTwoSize.value = fields.titleTwoSizeRange.value; syncPreview(); });
  fields.countVoiceVolumeRange?.addEventListener("input", () => { if (fields.countVoiceVolume) fields.countVoiceVolume.value = fields.countVoiceVolumeRange.value; syncPreview(); });
  fields.soundModelVolumeRange?.addEventListener("input", () => { if (fields.soundModelVolume) fields.soundModelVolume.value = fields.soundModelVolumeRange.value; syncPreview(); });
  fields.countVoiceVolume?.addEventListener("input", () => { if (fields.countVoiceVolumeRange) fields.countVoiceVolumeRange.value = fields.countVoiceVolume.value; syncPreview(); });
  fields.soundModelVolume?.addEventListener("input", () => { if (fields.soundModelVolumeRange) fields.soundModelVolumeRange.value = fields.soundModelVolume.value; syncPreview(); });
  window.addEventListener("hashchange", showRoute);

  musicXmlInput?.addEventListener("change", async () => {
    const file = musicXmlInput.files?.[0];
    if (musicXmlName) musicXmlName.textContent = file ? file.name : "Choose a MusicXML file";
    const request = ++musicXmlRequest;
    currentMusicXmlSource = null;
    currentNotationDocument = null;
    currentMeter = null;
    currentBpm = null;
    soundEngine?.stop();
    updateCountOptions(4);
    syncPreview();
    clearNotationPreview();
    if (!file) return;
    if (status) status.textContent = "Reading MusicXML metadata...";

    try {
      const source = await file.text();
      if (request !== musicXmlRequest) return;
      const metadata = parseMusicXmlMetadata(source);
      currentMeter = metadata.timeSignature;
      currentBpm = metadata.bpm;
      currentMusicXmlSource = source;
      updateCountOptions(currentMeter?.beatCount || 4);
      syncPreview();
      await renderCurrentNotation();
    } catch (error) {
      if (request !== musicXmlRequest) return;
      currentMusicXmlSource = null;
      updateCountOptions(4);
      syncPreview();
      clearNotationPreview();
      if (status) status.textContent = error.message || "Could not read MusicXML metadata.";
    }
  });

  logoInput?.addEventListener("change", () => {
    const file = logoInput.files?.[0];
    if (!file || !logoBox) return;

    const nextLogoUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      let logoPreview = logoBox.querySelector("[data-preview-logo]");
      if (!logoPreview) {
        logoPreview = document.createElement("img");
        logoPreview.className = "preview-logo-image";
        logoPreview.dataset.previewLogo = "";
        logoBox.prepend(logoPreview);
      }

      const previousLogoUrl = currentLogoUrl;
      logoPreview.src = nextLogoUrl;
      logoPreview.alt = file.name;
      currentLogoUrl = nextLogoUrl;
      if (previousLogoUrl) URL.revokeObjectURL(previousLogoUrl);
      logoMark?.remove();
      logoBox.classList.add("has-custom-logo");
      logoBox.setAttribute("aria-label", `Uploaded logo: ${file.name}`);
      if (logoName) logoName.textContent = file.name;
      if (status) status.textContent = "Logo shown in preview. Final video export is not connected yet.";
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
    soundEngine?.unload();
    soundAudioContext?.close();
  });


  const previewDurationSeconds = 60;
  let previewTimer;
  let playbackElapsedSeconds = 0;
  let playbackStartedAt = null;

  const getPlaybackElapsedSeconds = () => {
    const elapsed = playbackElapsedSeconds + (playbackStartedAt === null ? 0 : (performance.now() - playbackStartedAt) / 1000);
    return elapsed % previewDurationSeconds;
  };

  const currentCountLabel = (elapsedSeconds) => {
    const bpm = Number(currentBpm);
    if (!currentMeter || !Number.isFinite(bpm) || bpm <= 0) return "—";

    const mode = fields.count?.value || "quarter";
    const subdivisionLabels = { quarter: [], eighth: ["&"], sixteenth: ["e", "&", "a"] };
    const labels = subdivisionLabels[mode] || subdivisionLabels.quarter;
    const subdivisionsPerBeat = labels.length + 1;
    const pulseDuration = 60 / bpm / subdivisionsPerBeat;
    const pulseIndex = Math.floor(Math.max(0, elapsedSeconds) / pulseDuration + 1e-9);
    const beatNumber = Math.floor(pulseIndex / subdivisionsPerBeat) % currentMeter.beatCount + 1;
    const subdivisionIndex = pulseIndex % subdivisionsPerBeat;
    return subdivisionIndex === 0 ? String(beatNumber) : labels[subdivisionIndex - 1];
  };

  const updateDrumPads = (elapsedSeconds) => {
    const intensities = activeDrumPads(currentDrumHits, elapsedSeconds);
    preview.drumPads.forEach((pad, index) => pad.classList.toggle("is-hit", (intensities[index] ?? 0) > 0.01));
  };

  const updatePreviewTime = (elapsedSeconds = getPlaybackElapsedSeconds()) => {
    const seconds = Math.floor(elapsedSeconds);
    if (preview.time) preview.time.textContent = `0:${String(seconds).padStart(2, "0")}`;
    setText(preview.counts, currentCountLabel(elapsedSeconds));
    updateDrumPads(elapsedSeconds);
  };

  preview.progress?.addEventListener("input", () => {
    playbackElapsedSeconds = Number(preview.progress.value || 0) * 0.6;
    if (playbackStartedAt !== null) playbackStartedAt = performance.now();
    if (soundEngine && currentNotationDocument) {
      try { soundEngine.seek(playbackElapsedSeconds); } catch { /* Audio may still be loading. */ }
    }
    updatePreviewTime(playbackElapsedSeconds);
  });
  preview.play?.addEventListener("click", async () => {
    const currentlyPlaying = preview.stage?.classList.contains("is-playing");
    if (currentlyPlaying) {
      playbackElapsedSeconds = getPlaybackElapsedSeconds();
      playbackStartedAt = null;
      soundEngine?.pause();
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
      if (status) status.textContent = "Choose a valid MusicXML file before starting audio preview.";
      return;
    }

    if (preview.play) preview.play.disabled = true;
    if (status) status.textContent = "Loading the selected Sound Engine model...";
    try {
      const engine = await ensureSoundEngine();
      if (engine.status === "paused") engine.resume();
      else {
        engine.play(currentNotationDocument, { defaultTempoBpm: Number(currentBpm) || undefined });
        if (playbackElapsedSeconds > 0) engine.seek(playbackElapsedSeconds);
      }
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
        preview.progress.value = String(Math.floor(elapsed / 0.6));
        updatePreviewTime(elapsed);
      }, 40);
    } catch (error) {
      preview.stage?.classList.remove("is-playing");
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
})();
