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
    color: page.querySelector("[data-field='color']")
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
    fullscreen: page.querySelector("[data-preview-fullscreen]")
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
  let currentLogoUrl = null;
  let currentMeter = null;
  let currentBpm = null;
  let musicXmlRequest = 0;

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

  const showRoute = () => {
    const active = window.location.hash === "#drum";
    if (chooser) chooser.hidden = active;
    if (studio) studio.hidden = !active;
    page.classList.toggle("is-drum-route", active);
  };

  page.querySelectorAll("[data-live-field]:not([type='range'])").forEach((field) => field.addEventListener("input", syncPreview));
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
    currentMeter = null;
    currentBpm = null;
    updateCountOptions(4);
    syncPreview();
    if (!file) return;
    if (status) status.textContent = "Reading MusicXML metadata...";

    try {
      const metadata = parseMusicXmlMetadata(await file.text());
      if (request !== musicXmlRequest) return;
      currentMeter = metadata.timeSignature;
      currentBpm = metadata.bpm;
      updateCountOptions(currentMeter?.beatCount || 4);
      syncPreview();
      if (status) {
        const available = [currentMeter && `Time ${currentMeter.display}`, currentBpm && `BPM ${currentBpm}`].filter(Boolean);
        status.textContent = available.length ? `MusicXML metadata read: ${available.join(", ")}.` : "MusicXML loaded; no Time signature or BPM was found.";
      }
    } catch (error) {
      if (request !== musicXmlRequest) return;
      updateCountOptions(4);
      syncPreview();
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

  const updatePreviewTime = (elapsedSeconds = getPlaybackElapsedSeconds()) => {
    const seconds = Math.floor(elapsedSeconds);
    if (preview.time) preview.time.textContent = `0:${String(seconds).padStart(2, "0")}`;
    setText(preview.counts, currentCountLabel(elapsedSeconds));
  };

  preview.progress?.addEventListener("input", () => {
    playbackElapsedSeconds = Number(preview.progress.value || 0) * 0.6;
    if (playbackStartedAt !== null) playbackStartedAt = performance.now();
    updatePreviewTime(playbackElapsedSeconds);
  });
  preview.play?.addEventListener("click", () => {
    const playing = preview.stage?.classList.toggle("is-playing");
    if (preview.play) {
      preview.play.textContent = playing ? "Pause" : "Play";
      preview.play.setAttribute("aria-label", playing ? "Pause preview" : "Play preview");
    }
    window.clearInterval(previewTimer);
    if (playing) {
      playbackStartedAt = performance.now();
      previewTimer = window.setInterval(() => {
        if (!preview.progress) return;
        const elapsed = getPlaybackElapsedSeconds();
        preview.progress.value = String(Math.floor(elapsed / 0.6));
        updatePreviewTime(elapsed);
      }, 40);
    } else {
      playbackElapsedSeconds = getPlaybackElapsedSeconds();
      playbackStartedAt = null;
      updatePreviewTime(playbackElapsedSeconds);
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

  page.querySelector("[data-generate-video]")?.addEventListener("click", () => {
    if (status) status.textContent = "The preview is ready, but final video rendering is not connected yet.";
  });

  download?.addEventListener("click", () => {
    if (status) status.textContent = "Download will be enabled when the video renderer is connected.";
  });

  showRoute();
  syncPreview();
})();
