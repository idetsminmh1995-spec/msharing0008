(() => {
  const openCard = document.querySelector('[data-open-score]');
  const changeButton = document.querySelector('[data-change-score]');
  const fileInput = document.querySelector('[data-score-file-input]');
  const status = document.querySelector('[data-open-status]');
  const fileName = document.querySelector('[data-open-file-name]');
  const fileMeta = document.querySelector('[data-open-file-meta]');

  if (!openCard || !changeButton || !fileInput || !status || !fileName || !fileMeta) return;

  const supportedExtensions = /\.(musicxml|xml|mxl|mid|midi)$/i;
  const formatFor = (file) => {
    const extension = file.name.split('.').pop().toLowerCase();
    if (extension === 'mid' || extension === 'midi') return 'MIDI';
    if (extension === 'mxl') return 'Compressed MusicXML';
    return 'MusicXML';
  };
  const sizeFor = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const chooseFile = () => fileInput.click();

  openCard.addEventListener('click', chooseFile);
  changeButton.addEventListener('click', chooseFile);
  fileInput.addEventListener('change', () => {
    const [file] = fileInput.files;
    if (!file) return;

    if (!supportedExtensions.test(file.name)) {
      fileInput.value = '';
      status.hidden = false;
      fileName.textContent = 'Unsupported file type';
      fileMeta.textContent = 'Choose a MusicXML (.musicxml, .xml, .mxl) or MIDI (.mid, .midi) file.';
      status.dataset.state = 'error';
      return;
    }

    fileName.textContent = file.name;
    fileMeta.textContent = `${formatFor(file)} · ${sizeFor(file.size)} · Ready to open in Notation Lab`;
    status.hidden = false;
    status.dataset.state = 'ready';
  });
})();
