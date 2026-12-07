(() => {
  const openCard = document.querySelector('[data-open-score]');
  const fileInput = document.querySelector('[data-score-file-input]');
  const createCard = document.querySelector('[data-create-score]');
  const scanCard = document.querySelector('[data-scan-score]');
  const scanStatus = document.querySelector('[data-scan-status]');
  const createPanel = document.querySelector('[data-create-panel]');
  const createForm = document.querySelector('[data-create-form]');
  const instrumentSelect = createForm?.elements.instrument;
  const sheetSelect = createForm?.elements.sheet;
  const keyField = createForm?.querySelector('[data-key-field]');
  const keySelect = createForm?.elements.key;

  if (!openCard || !fileInput || !createCard || !scanCard || !scanStatus || !createPanel || !createForm || !instrumentSelect || !sheetSelect || !keyField || !keySelect) return;

  const supportedExtensions = /\.(musicxml|xml|mxl|mscx|mscz|abc|mei|mid|midi)$/i;
  const sheetChoices = {
    piano: [['grand-staff', 'Grand staff'], ['single-staff', 'Single staff']],
    guitar: [['tablature', 'Tablature'], ['single-staff', 'Standard staff']],
    bass: [['tablature', 'Tablature'], ['single-staff', 'Standard staff']],
    drums: [['drum-staff', 'Drum staff']],
    violin: [['single-staff', 'Single staff']],
    viola: [['single-staff', 'Single staff']],
    cello: [['single-staff', 'Single staff']],
    flute: [['single-staff', 'Single staff']],
    clarinet: [['single-staff', 'Single staff']],
  };
  const chooseFile = () => fileInput.click();
  const pendingSetupKey = 'msharing.notationEditor.pendingSetup.v1';
  const handoffDbName = 'msharing-notation-editor-local';

  const saveLocalFileHandoff = (file) => new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('IndexedDB is not available'));
    const request = indexedDB.open(handoffDbName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore('handoff');
    request.onerror = () => reject(request.error || new Error('Could not open local handoff storage'));
    request.onsuccess = () => {
      const database = request.result;
      const transaction = database.transaction('handoff', 'readwrite');
      transaction.objectStore('handoff').put(file, 'pending-file');
      transaction.oncomplete = () => { database.close(); resolve(); };
      transaction.onerror = () => { database.close(); reject(transaction.error || new Error('Could not save the local file handoff')); };
      transaction.onabort = () => { database.close(); reject(transaction.error || new Error('Local file handoff was cancelled')); };
    };
  });

  openCard.addEventListener('click', chooseFile);
  scanCard.addEventListener('click', () => {
    scanStatus.hidden = false;
  });
  fileInput.addEventListener('change', async () => {
    const [file] = fileInput.files;
    if (!file) return;
    if (!supportedExtensions.test(file.name)) {
      scanStatus.hidden = false;
      scanStatus.textContent = 'Choose MusicXML, compressed MusicXML (.mxl), MuseScore (.mscx/.mscz), ABC, MEI, or MIDI (.mid/.midi). MIDI is shown as a generated notation preview because it has no written notation.';
      fileInput.value = '';
      return;
    }
    try {
      await saveLocalFileHandoff(file);
      window.location.assign('notation-editor.html');
    } catch (error) {
      scanStatus.hidden = false;
      scanStatus.textContent = `This local file could not be handed to the Editor in this browser: ${error instanceof Error ? error.message : String(error)}. No file was uploaded.`;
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

  const refreshInstrumentChoices = () => {
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = instrumentSelect.value ? 'Choose a sheet' : 'Choose an instrument first';
    sheetSelect.replaceChildren(placeholder);
    const choices = sheetChoices[instrumentSelect.value] || [];
    choices.forEach(([value, label]) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = label;
      sheetSelect.append(option);
    });
    sheetSelect.disabled = choices.length === 0;

    const hasKey = Boolean(instrumentSelect.value) && instrumentSelect.value !== 'drums';
    keyField.hidden = !hasKey;
    keySelect.disabled = !hasKey;
    keySelect.required = hasKey;
  };
  instrumentSelect.addEventListener('change', refreshInstrumentChoices);
  refreshInstrumentChoices();

  const restoreCreatePanel = () => {
    createPanel.hidden = true;
    if (createPanelPlaceholder?.parentNode) {
      createPanelPlaceholder.before(createPanel);
      createPanelPlaceholder.remove();
    }
    createPanelPlaceholder = null;
    createPanel.classList.remove('notation-create-panel--dialog');
    activeCreateDialog = null;
    createCard.setAttribute('aria-expanded', 'false');
  };

  const openCreatePanel = ({ dialog }) => {
    activeCreateDialog = dialog;
    if (!createPanelPlaceholder) {
      createPanelPlaceholder = document.createComment('Create form return point');
      createPanel.before(createPanelPlaceholder);
    }
    createPanel.classList.add('notation-create-panel--dialog');
    createPanel.hidden = false;
    createCard.setAttribute('aria-expanded', 'true');
    showCreateStep(1);
    dialog.append(createPanel);
    dialog.addEventListener('close', restoreCreatePanel, { once: true });
    instrumentSelect.focus();
  };

  createCard.addEventListener('click', () => {
    window.WriterEngine.openCreateDialog({ trigger: createCard, onReady: openCreatePanel });
  });
  createPanel.querySelector('[data-create-next]').addEventListener('click', () => {
    if (!instrumentSelect.reportValidity() || !sheetSelect.reportValidity()) return;
    showCreateStep(2);
  });
  createPanel.querySelector('[data-create-back]').addEventListener('click', () => showCreateStep(1));
  createForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!createForm.reportValidity()) return;
    const setup = Object.fromEntries(new FormData(createForm).entries());
    try {
      sessionStorage.setItem(pendingSetupKey, JSON.stringify(setup));
    } catch {
      scanStatus.hidden = false;
      scanStatus.textContent = 'The score setup could not be passed to the Editor in this browser. Please try again after allowing session storage.';
      return;
    }
    activeCreateDialog?.close();
    window.location.assign('notation-editor.html');
  });
})();
