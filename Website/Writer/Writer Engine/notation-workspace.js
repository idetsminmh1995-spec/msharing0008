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

const HEADER_CONTROLS = [
  { id: "mode-note-entry", label: "Note entry mode", glyph: editorSvg(`<path d="m4 17.8 10.9-11a2.1 2.1 0 0 1 3 3L6 21H3.5v-2.5Z" ${editorStroke}/><path d="m13.5 8.4 3 3" ${editorStroke}/>`), mode: "note-entry" },
  { id: "mode-select", label: "Select mode", glyph: editorSvg(`<path d="M12 3.2 18.6 10l-6.6 10.8L5.4 10Z" ${editorStroke}/><path d="M5.4 10h13.2M9.1 16h5.8M10 3.2h4" ${editorStroke}/>`), mode: "select" },
  { id: "note-64th", label: "Insert 64th note", glyph: editorNoteGlyph({ flags: 4 }), duration: "1/64" },
  { id: "note-32nd", label: "Insert 32nd note", glyph: editorNoteGlyph({ flags: 3 }), duration: "1/32" },
  { id: "note-16th", label: "Insert 16th note", glyph: editorNoteGlyph({ flags: 2 }), duration: "1/16" },
  { id: "note-eighth", label: "Insert eighth note", glyph: editorNoteGlyph({ flags: 1 }), duration: "1/8" },
  { id: "note-quarter", label: "Insert quarter note", glyph: editorNoteGlyph(), duration: "1/4" },
  { id: "note-half", label: "Insert half note", glyph: editorNoteGlyph({ open: true }), duration: "1/2" },
  { id: "note-whole", label: "Insert whole note", glyph: editorNoteGlyph({ open: true, stem: false }), duration: "1/1" },
  { id: "note-dotted-quarter", label: "Insert dotted quarter note", glyph: editorNoteGlyph({ dotted: true }), duration: "3/8" },
  { id: "rest", label: "Insert rest using selected duration", glyph: editorSvg(`<path d="m13 3.8-5.4 6 5.2 2.1-5.2 5.8 5.7 2.5" ${editorStroke}/><path d="M13.2 4v15.6" ${editorStroke}/>`), action: "rest" },
  { id: "accidental-double-flat", label: "Set double-flat accidental", glyph: editorDoubleFlatGlyph, alter: -2 },
  { id: "accidental-flat", label: "Set flat accidental", glyph: editorSvg(editorFlatGlyph()), alter: -1 },
  { id: "accidental-natural", label: "Set natural accidental", glyph: editorNaturalGlyph, alter: 0 },
  { id: "accidental-sharp", label: "Set sharp accidental", glyph: editorSharpGlyph, alter: 1 },
  { id: "accidental-double-sharp", label: "Set double-sharp accidental", glyph: editorDoubleSharpGlyph, alter: 2 },
  { id: "tie", label: "Tie the latest matching notes", glyph: editorSvg(`<path d="M4 8.5c1.3 7 14.7 7 16 0" ${editorStroke}/><ellipse cx="4" cy="7" rx="2.2" ry="1.5" transform="rotate(-25 4 7)" fill="currentColor"/><ellipse cx="20" cy="7" rx="2.2" ry="1.5" transform="rotate(-25 20 7)" fill="currentColor"/>`), action: "tie" },
  { id: "beam", label: "Beam the latest eligible notes", glyph: editorBeamGlyph, action: "beam" },
  { id: "marcato", label: "Apply marcato articulation", glyph: editorSvg(`<path d="m6 7 6 10 6-10" ${editorStroke}/>`), articulation: "marcato" },
  { id: "accent", label: "Apply accent articulation", glyph: editorSvg(`<path d="m6 6 12 6-12 6" ${editorStroke}/>`), articulation: "accent" },
  { id: "tenuto", label: "Apply tenuto articulation", glyph: editorSvg(`<path d="M5 12h14" ${editorStroke}/>`), articulation: "tenuto" },
  { id: "staccato", label: "Apply staccato articulation", glyph: editorSvg('<circle cx="12" cy="12" r="2" fill="currentColor"/>'), articulation: "staccato" },
  { id: "tuplet-3-2", label: "Apply 3:2 tuplet to the latest three notes", glyph: editorSvg(`<text x="12" y="8" text-anchor="middle" fill="currentColor" font-size="8" font-family="Arial, sans-serif">3</text><path d="M5 11h14M7 11v6M12 11v6M17 11v6" ${editorStroke}/><ellipse cx="6" cy="18" rx="2" ry="1.4" transform="rotate(-25 6 18)" fill="currentColor"/><ellipse cx="11" cy="18" rx="2" ry="1.4" transform="rotate(-25 11 18)" fill="currentColor"/><ellipse cx="16" cy="18" rx="2" ry="1.4" transform="rotate(-25 16 18)" fill="currentColor"`), action: "tuplet" },
  { id: "slur", label: "Slur the latest two notes", glyph: editorSvg(`<path d="M3 15c4-9 14-9 18 0" ${editorStroke}/>`), action: "slur" },
  { id: "voice-1", label: "Select voice 1", glyph: editorSvg(`${editorNoteGlyph({ flags: 1 }).replace(/^<svg[^>]*>|<\/svg>$/g, "")}<text x="19" y="8" fill="currentColor" font-size="7" font-family="Arial, sans-serif">1</text>`), voice: 1 },
  { id: "voice-2", label: "Select voice 2", glyph: editorSvg(`${editorNoteGlyph({ flags: 1 }).replace(/^<svg[^>]*>|<\/svg>$/g, "")}<text x="19" y="8" fill="currentColor" font-size="7" font-family="Arial, sans-serif">2</text>`), voice: 2 },
  { id: "add-measure", label: "Add measure", glyph: editorSvg(`<path d="M12 5v14M5 12h14" ${editorStroke}/>`), action: "add-measure" },
  { id: "settings", label: "Editor settings", glyph: editorSvg(`<path d="M12 3.5 14 4l.8 2 1.8.9 2-.7 1.3 1.8-.9 1.9.1 2.1 1.5 1.5-1 2-2.2-.1-1.5 1.4-.4 2.1h-2.4l-.8-2-1.9-.8-1.9.8-1.5-1.8.7-2-1-1.8-2-.7v-2.3l2.1-.6.9-1.9-.6-2 1.7-1.4 2 .7 1.8-.9.8-2.1Z" ${editorStroke}/><circle cx="12" cy="12" r="3" ${editorStroke}/>`), action: "settings" },
];

const HEADER_GROUP_SIZES = [2, 9, 5, 2, 4, 4, 2];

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
        const voiceAttribute = control.voice ? ` data-editor-voice="${control.voice}"` : "";
        return `<button class="writer-editor-header__control${referenceHighlight}" type="button" data-editor-control="${control.id}"${durationAttribute}${alterAttribute}${modeAttribute}${voiceAttribute} aria-label="${control.label}" title="${control.label}" aria-pressed="false">${control.glyph}</button>`;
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
            <button class="writer-editor-header__settings-close" type="submit">Done</button>
          </form>
        </dialog>
      </header>
      <section class="writer-editor-score-surface" data-editor-score-surface aria-label="Notation Engine score display">
        <div class="writer-editor-score-heading">
          <div>
            <p class="writer-editor-score-kicker">Notation Engine</p>
            <h1 data-editor-score-title>Untitled score</h1>
          </div>
          <div>
            <button type="button" class="writer-editor-score-open" data-editor-open-file>Open local music file</button>
            <input type="file" data-editor-file-input accept=".xml,.musicxml,.mxl,.mid,.midi,.json,audio/midi,application/xml,text/xml" hidden />
            <span class="writer-editor-score-state" data-editor-score-state role="status" aria-live="polite">Waiting for a score</span>
          </div>
        </div>
        <div class="writer-editor-score-pages" data-editor-score-pages></div>
        <p class="writer-editor-score-empty" data-editor-score-empty>Start a score or open a local MusicXML file to display notation here.</p>
      </section>
    </section>`;
}

export function mountNotationWorkspace(root, handlers = {}) {
  if (!root) throw new TypeError("A workspace root element is required");
  root.innerHTML = createNotationWorkspaceMarkup();
  const query = (selector) => root.querySelector(selector);
  const settings = query("[data-editor-settings]");
  const scorePages = query("[data-editor-score-pages]");
  const scoreEmpty = query("[data-editor-score-empty]");
  const fileInput = query("[data-editor-file-input]");

  root.addEventListener("click", (event) => {
    const back = event.target.closest("[data-editor-header-back]");
    if (back && root.contains(back)) {
      handlers.onBack?.();
      return;
    }
    const openFile = event.target.closest("[data-editor-open-file]");
    if (openFile && root.contains(openFile)) {
      fileInput.click();
      return;
    }
    const button = event.target.closest("[data-editor-control]");
    if (!button || !root.contains(button)) return;
    if (button.dataset.editorControl === "settings") settings.showModal();
    handlers.onEditorControl?.(button.dataset.editorControl);
  });
  root.addEventListener("change", (event) => {
    if (event.target.matches("[data-editor-file-input]")) {
      const file = event.target.files?.[0];
      if (file) handlers.onOpenFile?.(file);
      event.target.value = "";
      return;
    }
    if (event.target.matches("[data-editor-pitch], [data-editor-octave]")) {
      handlers.onPitchChange?.({ step: query("[data-editor-pitch]").value, octave: Number(query("[data-editor-octave]").value) });
    }
  });

  const setState = (state = {}) => {
    for (const button of root.querySelectorAll("[data-editor-control]")) {
      const isActive = button.dataset.editorMode
        ? button.dataset.editorMode === state.editorMode
        : button.dataset.editorDuration
          ? button.dataset.editorDuration === state.selectedDuration
          : button.dataset.editorAlter !== undefined
            ? state.pendingAlter !== null && state.pendingAlter !== undefined && Number(button.dataset.editorAlter) === state.pendingAlter
            : button.dataset.editorVoice
              ? Number(button.dataset.editorVoice) === state.selectedVoiceNumber
              : button.dataset.editorControl === state.activeControl;
      button.setAttribute("aria-pressed", String(Boolean(isActive)));
    }
    if (state.pitchStep) query("[data-editor-pitch]").value = state.pitchStep;
    if (state.pitchOctave) query("[data-editor-octave]").value = String(state.pitchOctave);
    const status = query("[data-editor-status]");
    status.textContent = state.status || "";
    status.title = state.status || "";
  };

  return {
    setState,
    setNotation: ({ title = "Untitled score", pages = [], state = "Waiting for a score" } = {}) => {
      query("[data-editor-score-title]").textContent = title;
      query("[data-editor-score-state]").textContent = state;
      scorePages.replaceChildren();
      for (const [index, page] of pages.entries()) {
        const container = document.createElement("article");
        container.className = "writer-editor-score-page";
        container.setAttribute("aria-label", `Notation page ${index + 1}`);
        container.innerHTML = page.svg;
        scorePages.append(container);
      }
      scoreEmpty.hidden = pages.length > 0;
    },
    showPages: () => {},
    setSoundEnabled: () => {},
  };
}
