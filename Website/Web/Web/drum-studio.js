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

  const syncPreview = () => {
    const ratio = ratios[fields.ratio?.value] || ratios["16:9"];
    setText(preview.ratioLabel, fields.ratio?.value || "16:9");
    syncTitle(preview.titleOne, fields.titleOne, fields.titleOneSize, fields.titleOneColor, "Title 1");
    syncTitle(preview.titleTwo, fields.titleTwo, fields.titleTwoSize, fields.titleTwoColor, "Title 2");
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
    if (status) status.textContent = "The preview is ready, but final video rendering is not connected yet.";
  });

  download?.addEventListener("click", () => {
    if (status) status.textContent = "Download will be enabled when the video renderer is connected.";
  });

  showRoute();
  syncPreview();
})();
