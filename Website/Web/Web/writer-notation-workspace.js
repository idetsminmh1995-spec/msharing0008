export function createNotationWorkspaceMarkup() {
  return `
    <section class="writer-workspace" aria-label="Notation Editor workspace">
      <div class="writer-workspace__topbar">
        <div class="writer-workspace__brand">
          <p class="writer-workspace__eyebrow">Writer Engine</p>
          <h1 data-score-title>Untitled score</h1>
          <p class="writer-workspace__subline" data-score-subtitle>Local score workspace</p>
        </div>
        <div class="writer-workspace__actions" role="toolbar" aria-label="Score actions">
          <button class="writer-action writer-action--primary" type="button" data-action="new">New score</button>
          <button class="writer-action" type="button" data-action="open">Open MusicXML</button>
          <input class="writer-visually-hidden" type="file" accept=".xml,.musicxml,.mxl,.mid,.midi,application/vnd.recordare.musicxml+xml,application/vnd.recordare.musicxml" data-file-input aria-label="Choose a local score file" />
          <span class="writer-action-divider" aria-hidden="true"></span>
          <button class="writer-action writer-action--icon" type="button" data-action="undo" aria-label="Undo" title="Undo" disabled>↶</button>
          <button class="writer-action writer-action--icon" type="button" data-action="redo" aria-label="Redo" title="Redo" disabled>↷</button>
          <label class="writer-view-control">View
            <select data-view aria-label="Score layout">
              <option value="page">Page</option>
              <option value="continuous" selected>Continuous</option>
            </select>
          </label>
        </div>
      </div>

      <div class="writer-workspace__body">
        <section class="writer-score-panel" aria-label="Rendered score">
          <div class="writer-score-panel__heading">
            <div><span class="writer-score-panel__kicker" data-score-source>New score</span><span class="writer-score-panel__dot" aria-hidden="true">·</span><span data-score-meta>Single-staff draft</span></div>
            <span class="writer-score-panel__local">Saved only in this browser</span>
          </div>
          <div class="writer-score-viewport" data-viewport data-layout="continuous" tabindex="0" aria-label="Score pages">
            <div class="writer-score-canvas" data-score-canvas>
              <div class="writer-score-empty"><strong>Your score is ready</strong><span>Add a note or rest to begin writing.</span></div>
            </div>
          </div>
          <div class="writer-score-panel__footer">
            <p class="writer-status" data-status role="status" aria-live="polite">Create a score or open a local MusicXML file.</p>
            <details class="writer-diagnostics" data-diagnostics hidden>
              <summary>Engine diagnostics <span data-diagnostic-count>0</span></summary>
              <ul data-diagnostic-list></ul>
            </details>
          </div>
        </section>

        <aside class="writer-inspector" aria-label="Score tools">
          <section class="writer-tool-card" aria-labelledby="writer-entry-title">
            <div class="writer-tool-card__heading"><span class="writer-tool-icon" aria-hidden="true">♫</span><div><h2 id="writer-entry-title">Note entry</h2><p>Insert into the selected voice.</p></div></div>
            <label class="writer-field">Measure
              <select data-measure aria-label="Target measure"><option value="">No score loaded</option></select>
            </label>
            <label class="writer-field">Voice
              <select data-voice aria-label="Target voice"><option value="">No score loaded</option></select>
            </label>
            <div class="writer-field-row">
              <label class="writer-field">Pitch
                <select data-pitch aria-label="Note pitch">
                  <option value="C4">C4 · middle C</option><option value="D4">D4</option><option value="E4">E4</option><option value="F4">F4</option><option value="G4" selected>G4</option><option value="A4">A4</option><option value="B4">B4</option>
                  <option value="C5">C5</option><option value="D5">D5</option><option value="E5">E5</option><option value="F5">F5</option><option value="G5">G5</option><option value="A5">A5</option><option value="B5">B5</option>
                </select>
              </label>
              <label class="writer-field">Duration
                <select data-duration aria-label="Note or rest duration">
                  <option value="1/1">Whole</option><option value="1/2">Half</option><option value="1/4" selected>Quarter</option><option value="1/8">Eighth</option><option value="1/16">16th</option>
                </select>
              </label>
            </div>
            <div class="writer-tool-actions">
              <button class="writer-action writer-action--primary" type="button" data-action="insert-note">Add note</button>
              <button class="writer-action" type="button" data-action="insert-rest">Add rest</button>
            </div>
            <p class="writer-tool-hint">Edits use Notation Engine commands and can be undone.</p>
          </section>

          <section class="writer-tool-card writer-sound-card" aria-labelledby="writer-sound-title">
            <div class="writer-tool-card__heading"><span class="writer-tool-icon writer-tool-icon--sound" aria-hidden="true">◖</span><div><h2 id="writer-sound-title">Sound</h2><p>Playback is optional and user-triggered.</p></div></div>
            <label class="writer-field">SoundFont model
              <select data-sound-model aria-label="SoundFont model">
                <option value="muse-score-general">MuseScore General SF2 · 215.6 MB</option>
                <option value="fluid-r3-gm">FluidR3 GM · 148.4 MB</option>
                <option value="ms-basic">MuseScore MS Basic SF3 · 51.3 MB</option>
              </select>
            </label>
            <p class="writer-sound-disclosure">Loading downloads the selected SoundFont from the public Sound Engine asset host. MuseScore General is 215,614,036 bytes (about 215 MB); nothing downloads until you choose Load Sound.</p>
            <div class="writer-tool-actions">
              <button class="writer-action" type="button" data-action="load-sound">Load Sound</button>
              <button class="writer-action writer-action--primary" type="button" data-action="play" disabled>Play</button>
              <button class="writer-action" type="button" data-action="stop" disabled>Stop</button>
            </div>
            <p class="writer-sound-status" data-sound-status role="status" aria-live="polite">SoundFont not loaded.</p>
          </section>
        </aside>
      </div>
    </section>`;
}

export function mountNotationWorkspace(root, handlers = {}) {
  if (!root) throw new TypeError("A workspace root element is required");
  root.innerHTML = createNotationWorkspaceMarkup();
  const query = (selector) => root.querySelector(selector);
  const fileInput = query("[data-file-input]");
  const measureSelect = query("[data-measure]");
  const voiceSelect = query("[data-voice]");
  const durationSelect = query("[data-duration]");
  const pitchSelect = query("[data-pitch]");
  const modelSelect = query("[data-sound-model]");

  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button || !root.contains(button) || button.disabled) return;
    const action = button.dataset.action;
    if (action === "new") handlers.onNew?.();
    else if (action === "open") fileInput.click();
    else if (action === "undo") handlers.onUndo?.();
    else if (action === "redo") handlers.onRedo?.();
    else if (action === "insert-note" || action === "insert-rest") {
      handlers.onInsert?.(action === "insert-note" ? "note" : "rest", {
        measureId: measureSelect.value,
        voiceId: voiceSelect.value,
        pitch: pitchSelect.value,
        duration: durationSelect.value,
      });
    } else if (action === "load-sound") handlers.onLoadSound?.(modelSelect.value);
    else if (action === "play") handlers.onPlay?.();
    else if (action === "stop") handlers.onStop?.();
  });
  fileInput.addEventListener("change", () => {
    const [file] = fileInput.files ?? [];
    if (file) handlers.onFile?.(file);
    fileInput.value = "";
  });
  query("[data-view]").addEventListener("change", (event) => handlers.onView?.(event.target.value));
  measureSelect.addEventListener("change", () => handlers.onTargetChange?.({ measureId: measureSelect.value, voiceId: voiceSelect.value }));
  voiceSelect.addEventListener("change", () => handlers.onTargetChange?.({ measureId: measureSelect.value, voiceId: voiceSelect.value }));

  const setOptions = (select, items, emptyLabel, selectedValue) => {
    const choices = items.length ? items : [{ id: "", label: emptyLabel }];
    select.replaceChildren(...choices.map((item) => {
      const option = document.createElement("option");
      option.value = item.id;
      option.textContent = item.label;
      return option;
    }));
    if (items.some((item) => item.id === selectedValue)) select.value = selectedValue;
    select.disabled = items.length === 0;
  };

  const setState = (state = {}) => {
    query("[data-score-title]").textContent = state.title || "Untitled score";
    query("[data-score-subtitle]").textContent = state.subtitle || "Local score workspace";
    query("[data-score-source]").textContent = state.source || "New score";
    query("[data-score-meta]").textContent = state.meta || "Single-staff draft";
    query("[data-status]").textContent = state.status || "Create a score or open a local MusicXML file.";
    query("[data-view]").value = state.view === "page" ? "page" : "continuous";
    query("[data-viewport]").dataset.layout = state.view === "page" ? "page" : "continuous";
    query("[data-action=undo]").disabled = !state.canUndo;
    query("[data-action=redo]").disabled = !state.canRedo;
    query("[data-action=insert-note]").disabled = !state.hasScore;
    query("[data-action=insert-rest]").disabled = !state.hasScore;
    query("[data-action=load-sound]").disabled = !state.hasScore || Boolean(state.soundLoading);
    query("[data-action=play]").disabled = !state.soundLoaded || !state.hasScore;
    query("[data-action=stop]").disabled = !state.soundLoaded || !state.isPlaying;
    query("[data-sound-status]").textContent = state.soundStatus || "SoundFont not loaded.";
    setOptions(measureSelect, state.measures || [], "No score loaded", state.selectedMeasureId);
    setOptions(voiceSelect, state.voices || [], "No score loaded", state.selectedVoiceId);
    const diagnostics = state.diagnostics || [];
    const panel = query("[data-diagnostics]");
    const list = query("[data-diagnostic-list]");
    list.replaceChildren(...diagnostics.map((item) => {
      const entry = document.createElement("li");
      entry.dataset.severity = item.severity || "warning";
      const code = item.code ? `${item.code}: ` : "";
      entry.textContent = `${code}${item.message || String(item)}`;
      return entry;
    }));
    panel.hidden = diagnostics.length === 0;
    query("[data-diagnostic-count]").textContent = String(diagnostics.length);
  };

  const showPages = (pages) => {
    const canvas = query("[data-score-canvas]");
    if (!pages?.length) {
      canvas.innerHTML = '<div class="writer-score-empty"><strong>No score rendered</strong><span>Create a blank score or open supported score-partwise MusicXML.</span></div>';
      return;
    }
    canvas.replaceChildren(...pages.map((page) => {
      const wrapper = document.createElement("div");
      wrapper.className = "writer-score-page";
      wrapper.dataset.page = String(page.pageIndex + 1);
      const parsed = new DOMParser().parseFromString(page.svg, "image/svg+xml");
      if (parsed.querySelector("parsererror") || !parsed.documentElement || parsed.documentElement.localName !== "svg") {
        throw new Error("Notation Engine returned an invalid SVG page");
      }
      wrapper.append(document.importNode(parsed.documentElement, true));
      return wrapper;
    }));
  };

  const setSoundEnabled = (enabled) => {
    query("[data-action=play]").disabled = !enabled;
  };
  return { setState, showPages, setSoundEnabled };
}
