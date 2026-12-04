(() => {
  const openCard = document.querySelector('[data-open-score]');
  const fileInput = document.querySelector('[data-score-file-input]');
  const createCard = document.querySelector('[data-create-score]');
  const scanCard = document.querySelector('[data-scan-score]');
  const scanStatus = document.querySelector('[data-scan-status]');
  const createPanel = document.querySelector('[data-create-panel]');
  const createForm = document.querySelector('[data-create-form]');
  const editorEntry = document.querySelector('[data-editor-entry]');
  const editorSummary = document.querySelector('[data-editor-summary]');

  if (!openCard || !fileInput || !createCard || !scanCard || !scanStatus || !createPanel || !createForm || !editorEntry || !editorSummary) return;

  const supportedExtensions = /\.(musicxml|xml|mxl|mid|midi)$/i;
  const chooseFile = () => fileInput.click();

  openCard.addEventListener('click', chooseFile);
  scanCard.addEventListener('click', () => {
    scanStatus.hidden = false;
  });
  fileInput.addEventListener('change', () => {
    const [file] = fileInput.files;
    if (!file) return;

    if (!supportedExtensions.test(file.name)) {
      fileInput.value = '';
    }
  });

  const steps = [...createPanel.querySelectorAll('[data-create-step]')];
  const indicators = [...createPanel.querySelectorAll('[data-step-indicator]')];
  const showCreateStep = (step) => {
    steps.forEach((panel) => { panel.hidden = panel.dataset.createStep !== String(step); });
    indicators.forEach((indicator) => indicator.classList.toggle('notation-step--active', indicator.dataset.stepIndicator === String(step)));
  };
  let createPanelPlaceholder = null;
  let activeCreateDialog = null;
  const restoreCreatePanel = () => {
    createPanel.hidden = true;
    if (createPanelPlaceholder?.parentNode) {
      createPanelPlaceholder.before(createPanel);
      createPanelPlaceholder.remove();
    }
    createPanelPlaceholder = null;
    createPanel.classList.remove('notation-create-panel--dialog');
    activeCreateDialog = null;
  };
  const openCreatePanel = ({ dialog, showCreateScreen }) => {
    showCreateScreen();
    activeCreateDialog = dialog;
    if (!createPanelPlaceholder) {
      createPanelPlaceholder = document.createComment('Create form return point');
      createPanel.before(createPanelPlaceholder);
    }
    createPanel.classList.add('notation-create-panel--dialog');
    createPanel.hidden = false;
    editorEntry.hidden = true;
    showCreateStep(1);
    dialog.append(createPanel);
    dialog.addEventListener('close', restoreCreatePanel, { once: true });
    createForm.elements.instrument.focus();
  };

  createCard.addEventListener('click', () => {
    window.WriterEngine.openEntryChooser({
      trigger: createCard,
      onOpen: chooseFile,
      onCreate: openCreatePanel,
      onScan: () => { scanStatus.hidden = false; },
    });
  });
  createPanel.querySelector('[data-close-create]').addEventListener('click', () => activeCreateDialog?.close());
  createPanel.querySelector('[data-create-next]').addEventListener('click', () => {
    const instrument = createForm.elements.instrument;
    const sheet = createForm.elements.sheet;
    if (!instrument.reportValidity() || !sheet.reportValidity()) return;
    showCreateStep(2);
  });
  createPanel.querySelector('[data-create-back]').addEventListener('click', () => showCreateStep(1));
  createForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!createForm.reportValidity()) return;
    const values = new FormData(createForm);
    const instrument = values.get('instrument');
    const sheet = values.get('sheet');
    const title = values.get('title');
    const composer = values.get('composer');
    const bpm = values.get('bpm');
    const timeSignature = values.get('timeSignature');
    editorSummary.textContent = `${title} · ${instrument} · ${sheet.replaceAll('-', ' ')} · ${timeSignature} · ${bpm} BPM · ${composer}`;
    createPanel.hidden = true;
    editorEntry.hidden = false;
    activeCreateDialog?.close();
    editorEntry.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  editorEntry.querySelector('[data-edit-score]').addEventListener('click', () => createCard.click());
})();
