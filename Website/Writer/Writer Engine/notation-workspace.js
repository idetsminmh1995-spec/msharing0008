const editorSvg = (content) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${content}</svg>`;
const editorStroke = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';

const editorGlyph = (name) => globalThis.WriterNotationGlyphs?.[name] ?? "";
const bravuraGlyph = (name) => ({ glyph: editorGlyph(name), glyphName: name });

const HEADER_CONTROLS = [
  { id: "mode-note-entry", label: "Note entry mode", glyph: editorSvg(`<path d="m4 17.8 10.9-11a2.1 2.1 0 0 1 3 3L6 21H3.5v-2.5Z" ${editorStroke}/><path d="m13.5 8.4 3 3" ${editorStroke}/>`), mode: "note-entry" },
  { id: "mode-select", label: "Select mode", glyph: editorSvg(`<path d="M12 3.2 18.6 10l-6.6 10.8L5.4 10Z" ${editorStroke}/><path d="M5.4 10h13.2M9.1 16h5.8M10 3.2h4" ${editorStroke}/>`), mode: "select" },
  { id: "mode-chord", label: "Chord mode: stack notes at the same position", glyph: editorSvg(`<ellipse cx="8" cy="9" rx="2.4" ry="1.8" ${editorStroke}/><ellipse cx="16" cy="7" rx="2.4" ry="1.8" ${editorStroke}/><path d="M10.4 9v8M18.4 7v8" ${editorStroke}/>`), toggle: "chord" },
  { id: "add-measure", label: "Add bar", glyph: editorSvg(`<path d="M12 5v14M5 12h14" ${editorStroke}/>`), action: "add-measure" },
  { id: "note-64th", label: "Insert 64th note", glyph: editorGlyph("note64thUp"), glyphName: "note64thUp", duration: "1/64" },
  { id: "note-32nd", label: "Insert 32nd note", glyph: editorGlyph("note32ndUp"), glyphName: "note32ndUp", duration: "1/32" },
  { id: "note-16th", label: "Insert 16th note", glyph: editorGlyph("note16thUp"), glyphName: "note16thUp", duration: "1/16" },
  { id: "note-eighth", label: "Insert eighth note", glyph: editorGlyph("note8thUp"), glyphName: "note8thUp", duration: "1/8" },
  { id: "note-quarter", label: "Insert quarter note", glyph: editorGlyph("noteQuarterUp"), glyphName: "noteQuarterUp", duration: "1/4" },
  { id: "note-half", label: "Insert half note", glyph: editorGlyph("noteHalfUp"), glyphName: "noteHalfUp", duration: "1/2" },
  { id: "note-whole", label: "Insert whole note", glyph: editorGlyph("noteWhole"), glyphName: "noteWhole", duration: "1/1" },
  { id: "note-dotted-quarter", label: "Insert dotted quarter note", glyph: editorGlyph("noteQuarterUp"), glyphName: "noteQuarterUp", duration: "3/8" },
  { id: "rest", label: "Insert rest using selected duration", ...bravuraGlyph("restQuarter"), action: "rest" },
  { id: "accidental-double-flat", label: "Set double-flat accidental", glyph: editorGlyph("accidentalDoubleFlat"), glyphName: "accidentalDoubleFlat", alter: -2 },
  { id: "accidental-flat", label: "Set flat accidental", glyph: editorGlyph("accidentalFlat"), glyphName: "accidentalFlat", alter: -1 },
  { id: "accidental-natural", label: "Set natural accidental", glyph: editorGlyph("accidentalNatural"), glyphName: "accidentalNatural", alter: 0 },
  { id: "accidental-sharp", label: "Set sharp accidental", glyph: editorGlyph("accidentalSharp"), glyphName: "accidentalSharp", alter: 1 },
  { id: "accidental-double-sharp", label: "Set double-sharp accidental", glyph: editorGlyph("accidentalDoubleSharp"), glyphName: "accidentalDoubleSharp", alter: 2 },
  { id: "tie", label: "Tie the latest matching notes", ...bravuraGlyph("textTie"), action: "tie" },
  { id: "beam", label: "Beam the latest eligible notes", glyph: editorGlyph("note8thUp"), glyphName: "note8thUp", action: "beam" },
  { id: "marcato", label: "Apply marcato articulation", ...bravuraGlyph("articMarcatoAbove"), articulation: "marcato" },
  { id: "accent", label: "Apply accent articulation", ...bravuraGlyph("articAccentAbove"), articulation: "accent" },
  { id: "tenuto", label: "Apply tenuto articulation", ...bravuraGlyph("articTenutoAbove"), articulation: "tenuto" },
  { id: "staccato", label: "Apply staccato articulation", ...bravuraGlyph("articStaccatoAbove"), articulation: "staccato" },
  { id: "tuplet-3-2", label: "Apply 3:2 tuplet to the latest three notes", ...bravuraGlyph("tuplet3"), action: "tuplet" },
  { id: "slur", label: "Slur the latest two notes", ...bravuraGlyph("textTie"), action: "slur" },
  { id: "voice-1", label: "Select voice 1", glyph: editorGlyph("note8thUp"), glyphName: "note8thUp", voice: 1 },
  { id: "voice-2", label: "Select voice 2", glyph: editorGlyph("note8thUp"), glyphName: "note8thUp", voice: 2 },
  { id: "settings", label: "Editor settings", glyph: editorSvg(`<path d="M12 3.5 14 4l.8 2 1.8.9 2-.7 1.3 1.8-.9 1.9.1 2.1 1.5 1.5-1 2-2.2-.1-1.5 1.4-.4 2.1h-2.4l-.8-2-1.9-.8-1.9.8-1.5-1.8.7-2-1-1.8-2-.7v-2.3l2.1-.6.9-1.9-.6-2 1.7-1.4 2 .7 1.8-.9.8-2.1Z" ${editorStroke}/><circle cx="12" cy="12" r="3" ${editorStroke}/>`), action: "settings" },
  { id: "transpose-down", label: "Transpose down one semitone", glyph: editorSvg(`<path d="M12 4v16m-5-5 5 5 5-5" ${editorStroke}/>`), action: "transpose-down" },
  { id: "transpose-up", label: "Transpose up one semitone", glyph: editorSvg(`<path d="M12 20V4m-5 5 5-5 5 5" ${editorStroke}/>`), action: "transpose-up" },
  { id: "export", label: "Export score", glyph: editorSvg(`<path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" ${editorStroke}/>`), action: "export" },
  { id: "undo", label: "Undo last edit", glyph: editorSvg(`<path d="M9.5 7 5 11.5 9.5 16" ${editorStroke}/><path d="M5 11.5h8.2a5.3 5.3 0 0 1 0 10.6H9" ${editorStroke}/>`), action: "undo" },
  { id: "redo", label: "Redo last edit", glyph: editorSvg(`<path d="m14.5 7 4.5 4.5-4.5 4.5" ${editorStroke}/><path d="M19 11.5h-8.2a5.3 5.3 0 0 0 0 10.6H15" ${editorStroke}/>`), action: "redo" },
  { id: "view-page", label: "Page view", glyph: editorSvg(`<path d="M6 3.5h8l4 4v13H6Z" ${editorStroke}/><path d="M14 3.5v4h4M9 12h6M9 15h6" ${editorStroke}/>`), view: "page" },
  { id: "view-continuous", label: "Continuous view", glyph: editorSvg(`<path d="M4 8h16M4 12h16M4 16h16" ${editorStroke}/>`), view: "continuous" },
];

const HEADER_GROUP_SIZES = [4, 9, 5, 2, 4, 4, 4, 2, 2];

export function createNotationWorkspaceMarkup() {
  let controlIndex = 0;
  const groups = HEADER_GROUP_SIZES.map((size, groupIndex) => `
    <span class="writer-editor-header__group" role="group" aria-label="Editor control group ${groupIndex + 1}">
      ${Array.from({ length: size }, () => {
        const control = HEADER_CONTROLS[controlIndex++];
        const referenceHighlight = controlIndex === 2 ? " writer-editor-header__control--reference-highlight" : "";
        const durationAttribute = control.duration ? ` data-editor-duration="${control.duration}"` : "";
        const alterAttribute = Number.isInteger(control.alter) ? ` data-editor-alter="${control.alter}"` : "";
        const modeAttribute = control.mode ? ` data-editor-mode="${control.mode}"` : "";
        const toggleAttribute = control.toggle ? ` data-editor-toggle="${control.toggle}"` : "";
        const voiceAttribute = control.voice ? ` data-editor-voice="${control.voice}"` : "";
        const viewAttribute = control.view ? ` data-editor-view="${control.view}"` : "";
        const glyphAttribute = control.glyphName ? ` data-glyph="${control.glyphName}"` : "";
        return `<button class="writer-editor-header__control${referenceHighlight}" type="button" data-editor-control="${control.id}"${durationAttribute}${alterAttribute}${modeAttribute}${toggleAttribute}${voiceAttribute}${viewAttribute}${glyphAttribute} aria-label="${control.label}" title="${control.label}" aria-pressed="false">${control.glyph}</button>`;
      }).join("")}
    </span>`).join("");
  return `
    <section class="writer-workspace" aria-label="Notation Editor">
      <header class="writer-editor-header" data-editor-header aria-label="Writer Editor Header">
        <button class="writer-editor-header__back" type="button" data-editor-header-back aria-label="Back to Notation Lab" title="Back to Notation Lab">
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M19 12H5m0 0 6-6m-6 6 6 6"/></svg>
          <span>Back</span>
        </button>
        <div class="writer-editor-header__items" role="toolbar" aria-label="Notation editing controls">
          ${groups}
        </div>
        <span class="writer-editor-header__status" data-editor-status role="status" aria-live="polite"></span>
        <dialog class="writer-editor-header__settings" data-editor-settings aria-labelledby="writer-editor-settings-title">
          <form method="dialog">
            <h2 id="writer-editor-settings-title">Editor settings</h2>
            <label>Default pitch
              <select data-editor-pitch aria-label="Default note pitch">
                ${["C", "D", "E", "F", "G", "A", "B"].map((step) => `<option value="${step}"${step === "G" ? " selected" : ""}>${step}</option>`).join("")}
              </select>
            </label>
            <label>Octave
              <select data-editor-octave aria-label="Default note octave">
                ${[2, 3, 4, 5, 6].map((octave) => `<option value="${octave}"${octave === 4 ? " selected" : ""}>${octave}</option>`).join("")}
              </select>
            </label>
            <label>Swing
              <select data-editor-swing aria-label="Playback swing">
                <option value="straight" selected>Straight</option>
                <option value="swing">Eighth swing (2:1)</option>
                <option value="hard">Hard swing (3:1)</option>
              </select>
            </label>
            <button class="writer-editor-header__settings-close" type="submit">Done</button>
          </form>
        </dialog>
        <dialog class="writer-editor-header__settings writer-editor-export" data-editor-export aria-labelledby="writer-editor-export-title">
          <form method="dialog">
            <h2 id="writer-editor-export-title">Export score</h2>
            <div class="writer-editor-export__actions">
              <button type="button" data-editor-export-format="musicxml">MusicXML</button>
              <button type="button" data-editor-export-format="midi">MIDI</button>
              <button type="button" data-editor-export-format="pdf">PDF</button>
              <button type="button" data-editor-export-format="png">PNG</button>
            </div>
            <button class="writer-editor-header__settings-close" type="submit">Close</button>
          </form>
        </dialog>
      </header>
      <section class="writer-editor-score-surface" data-editor-score-surface aria-label="Notation Engine score display">
        <div class="writer-editor-score-pages" data-editor-score-pages></div>
      </section>
      <footer class="writer-editor-bottom-bar" data-editor-bottom-bar aria-label="Notation Editor bottom bar">
        <span class="writer-editor-bottom-bar__label">Notation Editor</span>
        <span class="writer-editor-transport" role="group" aria-label="Playback controls">
          <button class="writer-editor-transport__button" type="button" data-editor-transport="play" aria-label="Play" title="Play" aria-pressed="false">
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5.5v13l10-6.5Z" fill="currentColor"/></svg>
          </button>
          <button class="writer-editor-transport__button" type="button" data-editor-transport="pause" aria-label="Pause" title="Pause" aria-pressed="false" disabled>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5h3v14H8Zm5 0h3v14h-3Z" fill="currentColor"/></svg>
          </button>
          <button class="writer-editor-transport__button" type="button" data-editor-transport="stop" aria-label="Stop" title="Stop" disabled>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="7" y="7" width="10" height="10" rx="1" fill="currentColor"/></svg>
          </button>
        </span>
        <span class="writer-editor-bottom-bar__sound" data-editor-sound-status role="status" aria-live="polite"></span>
      </footer>
    </section>`;
}

export function mountNotationWorkspace(root, handlers = {}) {
  if (!root) throw new TypeError("A workspace root element is required");
  root.innerHTML = createNotationWorkspaceMarkup();
  const query = (selector) => root.querySelector(selector);
  const settings = query("[data-editor-settings]");
  const exportDialog = query("[data-editor-export]");
  const scorePages = query("[data-editor-score-pages]");
  const scorePointFromEvent = (event) => {
    if (!scorePages.contains(event.target)) return null;
    const page = event.target.closest(".writer-editor-score-page");
    const svg = page?.querySelector("svg");
    if (!page || !svg) return null;
    const pages = [...scorePages.querySelectorAll(".writer-editor-score-page")];
    const pageIndex = pages.indexOf(page);
    if (pageIndex < 0) return null;
    const matrix = svg.getScreenCTM?.();
    if (matrix !== null && matrix !== undefined) {
      const point = svg.createSVGPoint();
      point.x = event.clientX;
      point.y = event.clientY;
      const local = point.matrixTransform(matrix.inverse());
      return { pageIndex, x: local.x, y: local.y };
    }
    const bounds = svg.getBoundingClientRect();
    const viewBox = svg.viewBox?.baseVal;
    if (bounds.width <= 0 || bounds.height <= 0 || viewBox === undefined) return null;
    return {
      pageIndex,
      x: viewBox.x + ((event.clientX - bounds.left) / bounds.width) * viewBox.width,
      y: viewBox.y + ((event.clientY - bounds.top) / bounds.height) * viewBox.height,
    };
  };

  root.addEventListener("click", (event) => {
    const back = event.target.closest("[data-editor-header-back]");
    if (back && root.contains(back)) {
      handlers.onBack?.();
      return;
    }
    const exportFormat = event.target.closest("[data-editor-export-format]");
    if (exportFormat && root.contains(exportFormat)) {
      exportDialog.close();
      handlers.onExport?.(exportFormat.dataset.editorExportFormat);
      return;
    }
    const button = event.target.closest("[data-editor-control]");
    if (!button || !root.contains(button)) return;
    if (button.dataset.editorControl === "settings") settings.showModal();
    if (button.dataset.editorControl === "export") exportDialog.showModal();
    handlers.onEditorControl?.(button.dataset.editorControl);
  });
  root.addEventListener("click", (event) => {
    const transport = event.target.closest("[data-editor-transport]");
    if (transport && root.contains(transport)) {
      handlers.onTransport?.(transport.dataset.editorTransport);
      return;
    }
    const scorePoint = scorePointFromEvent(event);
    if (scorePoint !== null && handlers.onScoreHit?.(scorePoint) === true) return;
    const measure = event.target.closest("[data-measure-hit]");
    if (measure && scorePages.contains(measure)) {
      const bounds = measure.getBoundingClientRect();
      const ratio = bounds.width > 0 ? (event.clientX - bounds.left) / bounds.width : 0;
      const hitRatio = bounds.height > 0 ? (event.clientY - bounds.top) / bounds.height : null;
      const staffTopRatio = Number(measure.getAttribute("data-staff-ratio-top") ?? 0);
      const staffHeightRatio = Number(measure.getAttribute("data-staff-ratio-height") ?? 1);
      const verticalRatio = hitRatio === null || !(staffHeightRatio > 0) ? null : (hitRatio - staffTopRatio) / staffHeightRatio;
      handlers.onMeasureSelect?.({
        measureId: measure.getAttribute("data-measure-id"),
        partId: measure.getAttribute("data-part-id"),
        staffNumber: Number(measure.getAttribute("data-staff-number")),
        ratio,
        verticalRatio,
      });
      return;
    }
    const source = event.target.closest("[data-source-id]");
    if (source && scorePages.contains(source)) handlers.onSourceSelect?.(source.getAttribute("data-source-id"));
  });
  root.addEventListener("change", (event) => {
    if (event.target.matches("[data-editor-pitch], [data-editor-octave]")) {
      handlers.onPitchChange?.({ step: query("[data-editor-pitch]").value, octave: Number(query("[data-editor-octave]").value) });
    }
    if (event.target.matches("[data-editor-swing]")) handlers.onSwingChange?.({ value: event.target.value });
  });

  let currentState = {};
  const applySelection = () => {
    const measureId = currentState.selectedMeasureId;
    const sourceId = currentState.selectedSourceId;
    const barSelected = (sourceId === null || sourceId === undefined) && currentState.editorMode !== "note-entry";
    for (const element of scorePages.querySelectorAll("[data-measure-highlight]")) {
      if (barSelected && measureId !== null && measureId !== undefined && element.getAttribute("data-measure-id") === measureId) element.setAttribute("data-selected", "true");
      else element.removeAttribute("data-selected");
    }
    for (const element of scorePages.querySelectorAll("[data-measure-hit]")) element.removeAttribute("data-selected");
    for (const element of scorePages.querySelectorAll("[data-source-id]")) {
      if (sourceId !== null && sourceId !== undefined && element.getAttribute("data-source-id") === sourceId) element.setAttribute("data-selected", "true");
      else element.removeAttribute("data-selected");
    }
  };
  const setState = (state = {}) => {
    currentState = state;
    for (const button of root.querySelectorAll("[data-editor-control]")) {
      const isActive = button.dataset.editorMode
        ? button.dataset.editorMode === state.editorMode
        : button.dataset.editorToggle === "chord"
          ? state.chordMode === true && state.editorMode === "note-entry"
        : button.dataset.editorDuration
          ? state.editorMode === "note-entry" && button.dataset.editorDuration === state.selectedDuration
          : button.dataset.editorAlter !== undefined
            ? state.pendingAlter !== null && state.pendingAlter !== undefined && Number(button.dataset.editorAlter) === state.pendingAlter
            : button.dataset.editorVoice
              ? Number(button.dataset.editorVoice) === state.selectedVoiceNumber
              : button.dataset.editorView
                ? button.dataset.editorView === state.view
                : button.dataset.editorControl === state.activeControl;
      button.setAttribute("aria-pressed", String(Boolean(isActive)));
    }
    for (const button of root.querySelectorAll("[data-editor-control]")) {
      if (button.dataset.editorControl === "undo") {
        button.disabled = state.canUndo !== true;
        button.title = state.undoLabel ? `Undo ${state.undoLabel}` : "Undo last edit";
        button.setAttribute("aria-label", button.title);
      }
      if (button.dataset.editorControl === "redo") {
        button.disabled = state.canRedo !== true;
        button.title = state.redoLabel ? `Redo ${state.redoLabel}` : "Redo last edit";
        button.setAttribute("aria-label", button.title);
      }
    }
    if (state.pitchStep) query("[data-editor-pitch]").value = state.pitchStep;
    if (state.pitchOctave) query("[data-editor-octave]").value = String(state.pitchOctave);
    if (state.swing) query("[data-editor-swing]").value = state.swing;
    const play = query('[data-editor-transport="play"]');
    const pause = query('[data-editor-transport="pause"]');
    const stop = query('[data-editor-transport="stop"]');
    const playing = state.isPlaying === true;
    const paused = state.isPaused === true;
    play.setAttribute("aria-pressed", String(playing));
    play.disabled = false;
    play.setAttribute("aria-busy", String(state.soundLoading === true));
    pause.setAttribute("aria-pressed", String(paused));
    pause.disabled = !playing;
    stop.disabled = !playing && !paused;
    const sound = query("[data-editor-sound-status]");
    sound.textContent = state.soundStatus || "";
    sound.title = state.soundStatus || "";
    const status = query("[data-editor-status]");
    status.textContent = state.status || "";
    status.title = state.status || "";
    applySelection();
  };

  return {
    setState,
    setNotation: ({ title = "Untitled score", pages = [], sourceMap = [], state = "Waiting for a score", view = "page" } = {}) => {
      scorePages.replaceChildren();
      scorePages.dataset.sourceMap = JSON.stringify(sourceMap);
      scorePages.dataset.view = view;
      for (const [index, page] of pages.entries()) {
        const container = document.createElement("article");
        container.className = "writer-editor-score-page";
        container.setAttribute("aria-label", page.label || `Notation page ${index + 1}`);
        container.innerHTML = page.svg;
        scorePages.append(container);
      }
      applySelection();
    },
    showPages: () => {},
    setSoundEnabled: () => {},
  };
}
