export function createNotationWorkspaceMarkup() {
  return `
    <section class="writer-workspace" aria-label="Notation Editor workspace">
      ${renderEditorHeader()}
      <div class="writer-workspace__topbar">
        <div class="writer-workspace__brand">
          <p class="writer-workspace__eyebrow">Writer Engine</p>
          <h1 data-score-title>Untitled score</h1>
          <p class="writer-workspace__subline" data-score-subtitle>Local score workspace</p>
        </div>
        <div class="writer-workspace__actions" role="toolbar" aria-label="Score actions">
          <button class="writer-action writer-action--primary" type="button" data-action="new">New score</button>
          <button class="writer-action" type="button" data-action="open">Open MusicXML</button>
          <input class="writer-visually-hidden" type="file" accept=".xml,.musicxml,application/vnd.recordare.musicxml+xml,application/vnd.recordare.musicxml" data-file-input aria-label="Choose a local score file" />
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


const editorSvg = (content) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${content}</svg>`;
const editorStroke = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';

function editorNoteGlyph({ flags = 0, open = false, stem = true, dotted = false } = {}) {
  const head = `<ellipse cx="8.5" cy="18" rx="3.2" ry="2.15" transform="rotate(-25 8.5 18)" fill="${open ? "none" : "currentColor"}" stroke="currentColor" stroke-width="1.5"/>`;
  const stemPath = stem ? `<path d="M11.4 17.2V4.1" ${editorStroke}/>` : "";
  const flagPaths = Array.from({ length: flags }, (_, index) => {
    const y = 4.2 + index * 2.6;
    return `<path d="M11.5 ${y}c5.2.8 6.8 3.2 4.2 6.1" ${editorStroke}/>`;
  }).join("");
  const dot = dotted ? '<circle cx="19.2" cy="16.3" r="1.05" fill="currentColor"/>' : "";
  return editorSvg(`${stemPath}${flagPaths}${head}${dot}`);
}

const editorFlatGlyph = (offset = 0) => `<path d="M${8 + offset} 3.5v16c4-1 6-3 6-6s-3-4-6-1" ${editorStroke}/>`;
const editorDoubleFlatGlyph = editorSvg(editorFlatGlyph(-2) + editorFlatGlyph(4));
const editorSharpGlyph = editorSvg(`<path d="M9 4v16M15 3v16M5.5 9.5h13M5 14.8h13" ${editorStroke}/>`);
const editorDoubleSharpGlyph = editorSvg(`<path d="m7 6 10 12M17 6 7 18M5.5 12h13" ${editorStroke}/>`);
const editorNaturalGlyph = editorSvg(`<path d="M8 4v13l8-3V4M8 11l8-3v12" ${editorStroke}/>`);
const editorBeamGlyph = editorSvg(`<g ${editorStroke}><path d="M6 17V8M12 17V5M18 17V7M6 8h12M6 11h12"/></g><ellipse cx="4.5" cy="17.8" rx="2.4" ry="1.7" transform="rotate(-25 4.5 17.8)" fill="currentColor"/><ellipse cx="10.5" cy="17.8" rx="2.4" ry="1.7" transform="rotate(-25 10.5 17.8)" fill="currentColor"/><ellipse cx="16.5" cy="17.8" rx="2.4" ry="1.7" transform="rotate(-25 16.5 17.8)" fill="currentColor"/>`);

const EDITOR_HEADER_GLYPHS = {
  pencil: editorSvg(`<path d="m4 17.8 10.9-11a2.1 2.1 0 0 1 3 3L6 21H3.5v-2.5Z" ${editorStroke}/><path d="m13.5 8.4 3 3" ${editorStroke}/>`),
  marker: editorSvg(`<path d="M12 3.2 18.6 10l-6.6 10.8L5.4 10Z" ${editorStroke}/><path d="M5.4 10h13.2M9.1 16h5.8" ${editorStroke}/><path d="M10 3.2h4" ${editorStroke}/>`),
  noteFourFlags: editorNoteGlyph({ flags: 4 }),
  noteThreeFlags: editorNoteGlyph({ flags: 3 }),
  noteTwoFlags: editorNoteGlyph({ flags: 2 }),
  noteOneFlag: editorNoteGlyph({ flags: 1 }),
  noteQuarter: editorNoteGlyph(),
  noteHalf: editorNoteGlyph({ open: true }),
  noteWhole: editorNoteGlyph({ open: true, stem: false }),
  noteDotted: editorNoteGlyph({ dotted: true }),
  quarterRest: editorSvg(`<path d="m13 3.8-5.4 6 5.2 2.1-5.2 5.8 5.7 2.5" ${editorStroke}/><path d="M13.2 4v15.6" ${editorStroke}/>`),
  doubleFlat: editorDoubleFlatGlyph,
  flat: editorSvg(editorFlatGlyph()),
  natural: editorNaturalGlyph,
  sharp: editorSharpGlyph,
  doubleSharp: editorDoubleSharpGlyph,
  tie: editorSvg(`<path d="M4 8.5c1.3 7 14.7 7 16 0" ${editorStroke}/><ellipse cx="4" cy="7" rx="2.2" ry="1.5" transform="rotate(-25 4 7)" fill="currentColor"/><ellipse cx="20" cy="7" rx="2.2" ry="1.5" transform="rotate(-25 20 7)" fill="currentColor"/>`),
  beam: editorBeamGlyph,
  marcato: editorSvg(`<path d="m6 7 6 10 6-10" ${editorStroke}/>`),
  accent: editorSvg(`<path d="m6 6 12 6-12 6" ${editorStroke}/>`),
  tenuto: editorSvg(`<path d="M5 12h14" ${editorStroke}/>`),
  staccato: editorSvg('<circle cx="12" cy="12" r="2" fill="currentColor"/>'),
  tuplet: editorSvg(`<text x="12" y="8" text-anchor="middle" fill="currentColor" font-size="8" font-family="Arial, sans-serif">3</text><path d="M5 11h14M7 11v6M12 11v6M17 11v6" ${editorStroke}/><ellipse cx="6" cy="18" rx="2" ry="1.4" transform="rotate(-25 6 18)" fill="currentColor"/><ellipse cx="11" cy="18" rx="2" ry="1.4" transform="rotate(-25 11 18)" fill="currentColor"/><ellipse cx="16" cy="18" rx="2" ry="1.4" transform="rotate(-25 16 18)" fill="currentColor"/>`),
  slur: editorSvg(`<path d="M3 15c4-9 14-9 18 0" ${editorStroke}/>`),
  noteOne: editorSvg(`${editorNoteGlyph({ flags: 1 }).replace(/^<svg[^>]*>|<\/svg>$/g, "")}<text x="19" y="8" fill="currentColor" font-size="7" font-family="Arial, sans-serif">1</text>`),
  noteTwo: editorSvg(`${editorNoteGlyph({ flags: 1 }).replace(/^<svg[^>]*>|<\/svg>$/g, "")}<text x="19" y="8" fill="currentColor" font-size="7" font-family="Arial, sans-serif">2</text>`),
  plus: editorSvg(`<path d="M12 5v14M5 12h14" ${editorStroke}/>`),
  settings: editorSvg(`<path d="M12 3.5 14 4l.8 2 1.8.9 2-.7 1.3 1.8-.9 1.9.1 2.1 1.5 1.5-1 2-2.2-.1-1.5 1.4-.4 2.1h-2.4l-.8-2-1.9-.8-1.9.8-1.5-1.8.7-2-1-1.8-2-.7v-2.3l2.1-.6.9-1.9-.6-2 1.7-1.4 2 .7 1.8-.9.8-2.1Z" ${editorStroke}/><circle cx="12" cy="12" r="3" ${editorStroke}/>`),
};

const EDITOR_HEADER_CONTROL_GLYPHS = Object.values(EDITOR_HEADER_GLYPHS);
const EDITOR_HEADER_GROUP_SIZES = [2, 9, 5, 2, 4, 4, 2];

function renderEditorHeader() {
  let controlNumber = 0;
  const groups = EDITOR_HEADER_GROUP_SIZES.map((groupSize, groupIndex) => `
    <span class="writer-editor-header__group" role="group" aria-label="Editor control group ${groupIndex + 1}">
      ${Array.from({ length: groupSize }, () => {
        controlNumber += 1;
        const sequence = String(controlNumber).padStart(2, "0");
        const referenceState = controlNumber === 2 ? " writer-editor-header__control--reference-highlight" : "";
        return `<button class="writer-editor-header__control${referenceState}" type="button" data-editor-control="control-${sequence}" aria-label="Editor control ${sequence}; meaning and action not confirmed" title="Meaning and action to be confirmed" disabled>${EDITOR_HEADER_CONTROL_GLYPHS[controlNumber - 1]}</button>`;
      }).join("")}
    </span>`).join("");
  return `
    <header class="writer-editor-header" data-editor-header aria-label="Writer Editor Header">
      <button class="writer-editor-header__back" type="button" data-editor-header-back aria-label="Back; destination not assigned" title="Back destination to be confirmed" disabled>
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M19 12H5m0 0 6-6m-6 6 6 6"/></svg>
        <span>Back</span>
      </button>
      <div class="writer-editor-header__items" role="toolbar" aria-label="Editor pictograms; actions not assigned">
        ${groups}
      </div>
    </header>`;
}
