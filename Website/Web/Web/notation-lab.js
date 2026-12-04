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
  const openCreatePanel = () => {
    createPanel.hidden = false;
    editorEntry.hidden = true;
    showCreateStep(1);
    createPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  createCard.addEventListener('click', () => {
    window.WriterEngine.openEntryChooser({
      trigger: createCard,
      onOpen: chooseFile,
      onCreate: openCreatePanel,
      onScan: () => { scanStatus.hidden = false; },
    });
  });
  createPanel.querySelector('[data-close-create]').addEventListener('click', () => {
    createPanel.hidden = true;
  });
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
    const composer = values.get('composer') || 'Composer not set';
    const bpm = values.get('bpm');
    const key = values.get('key');
    const timeSignature = values.get('timeSignature');
    editorSummary.textContent = `${title} · ${instrument} · ${sheet.replaceAll('-', ' ')} · ${key} · ${timeSignature} · ${bpm} BPM · ${composer}`;
    createPanel.hidden = true;
    editorEntry.hidden = false;
    editorEntry.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  editorEntry.querySelector('[data-edit-score]').addEventListener('click', openCreatePanel);
})();
