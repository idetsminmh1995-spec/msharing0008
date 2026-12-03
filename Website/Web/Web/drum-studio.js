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
    titleOne: page.querySelector("[data-preview-title-one]"),
    titleTwo: page.querySelector("[data-preview-title-two]"),
    brand: page.querySelector("[data-preview-brand]"),
    model: page.querySelector("[data-preview-model]"),
    countVoice: page.querySelector("[data-preview-count-voice]"),
    soundModel: page.querySelector("[data-preview-sound-model]"),
    count: page.querySelector("[data-preview-count]"),
    logo: page.querySelector("[data-preview-logo]"),
    ratioLabel: page.querySelector("[data-preview-ratio]"),
    play: page.querySelector("[data-preview-play]"),
    progress: page.querySelector("[data-preview-progress]"),
    time: page.querySelector("[data-preview-time]"),
    stage: page.querySelector("[data-preview-stage]"),
    fullscreen: page.querySelector("[data-preview-fullscreen]")
  };
  const musicXmlName = page.querySelector("[data-musicxml-name]");
  const logoInput = page.querySelector("[data-logo-input]");
  const musicXmlInput = page.querySelector("[data-musicxml-input]");
  const status = page.querySelector("[data-studio-status]");
  const download = page.querySelector("[data-download-video]");
  const colorValue = page.querySelector("[data-color-value]");

  const ratios = {
    "16:9": { width: 1920, height: 1080 },
    "9:16": { width: 1080, height: 1920 },
    "1:1": { width: 1080, height: 1080 }
  };

  const setText = (target, value, fallback = "—") => {
    if (target) target.textContent = value || fallback;
  };

  const syncPreview = () => {
    setText(preview.titleOne, fields.titleOne?.value, "Title 1");
    setText(preview.titleTwo, fields.titleTwo?.value, "Title 2");
    setText(preview.brand, fields.brand?.value, "Drum Brand");
    setText(preview.model, fields.model?.value, "Drum Model");
    const voice = fields.countVoice?.value || "Count Voice 1";
    const voiceEnabled = fields.countVoiceEnabled?.value || "On";
    setText(preview.countVoice, voice === "None" ? "None" : `${voice} · ${voiceEnabled}`);
    setText(preview.soundModel, fields.soundModel?.value, "Sound Model");
    setText(preview.count, fields.count?.value, "1  2  3  4");

    if (preview.titleOne) {
      preview.titleOne.style.fontSize = `${fields.titleOneSize?.value || 24}px`;
      if (fields.titleOneSizeRange && fields.titleOneSizeRange.value !== fields.titleOneSize?.value) fields.titleOneSizeRange.value = fields.titleOneSize?.value || 24;
      preview.titleOne.style.color = fields.titleOneColor?.value || "#FFFFFF";
    }
    if (preview.titleTwo) {
      preview.titleTwo.style.fontSize = `${fields.titleTwoSize?.value || 11}px`;
      if (fields.titleTwoSizeRange && fields.titleTwoSizeRange.value !== fields.titleTwoSize?.value) fields.titleTwoSizeRange.value = fields.titleTwoSize?.value || 11;
      preview.titleTwo.style.color = fields.titleTwoColor?.value || "#FFFFFF";
    }

    const ratio = ratios[fields.ratio?.value] || ratios["16:9"];
    preview.stage?.style.setProperty("--preview-ratio", `${ratio.width} / ${ratio.height}`);
    setText(preview.ratioLabel, fields.ratio?.value || "16:9");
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

  musicXmlInput?.addEventListener("change", () => {
    const file = musicXmlInput.files?.[0];
    if (musicXmlName) musicXmlName.textContent = file ? file.name : "Choose a MusicXML file";
  });

  logoInput?.addEventListener("change", () => {
    const file = logoInput.files?.[0];
    if (!file || !preview.logo) return;
    const reader = new FileReader();
    reader.addEventListener("load", () => {
      preview.logo.src = reader.result;
      preview.logo.hidden = false;
    });
    reader.readAsDataURL(file);
  });


  let previewTimer;
  const updatePreviewTime = () => {
    const seconds = Math.round(Number(preview.progress?.value || 0) * 0.6);
    if (preview.time) preview.time.textContent = `0:${String(seconds).padStart(2, "0")}`;
  };

  preview.progress?.addEventListener("input", updatePreviewTime);
  preview.play?.addEventListener("click", () => {
    const playing = preview.stage?.classList.toggle("is-playing");
    if (preview.play) {
      preview.play.textContent = playing ? "Pause" : "Play";
      preview.play.setAttribute("aria-label", playing ? "Pause preview" : "Play preview");
    }
    window.clearInterval(previewTimer);
    if (playing) {
      previewTimer = window.setInterval(() => {
        if (!preview.progress) return;
        const next = Number(preview.progress.value) + 1;
        preview.progress.value = next > 100 ? 0 : next;
        updatePreviewTime();
      }, 600);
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
    if (status) status.textContent = "Preview settings ready. Video generation will be connected next.";
    if (download) download.disabled = false;
  });

  download?.addEventListener("click", () => {
    if (status) status.textContent = "Download will be enabled when the video renderer is connected.";
  });

  showRoute();
  syncPreview();
})();
