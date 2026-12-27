(() => {
  const install = () => {
    const bar = document.querySelector('[data-editor-bottom-bar]');
    if (!bar || bar.dataset.enhanced === 'true') return Boolean(bar);
    bar.dataset.enhanced = 'true';
    const transport = bar.querySelector('.writer-editor-transport');
    const sound = bar.querySelector('[data-editor-sound-status]');
    if (!transport || !sound) return false;
    const tools = document.createElement('span');
    tools.className = 'notation-editor-bottom-tools';
    tools.setAttribute('role', 'group');
    tools.setAttribute('aria-label', 'Score actions');
    tools.innerHTML = `
      <button type="button" data-editor-select-mode aria-label="Select notes" title="Select notes">Select</button>
      <button type="button" data-editor-selection="previous" aria-label="Select previous note" title="Select previous note">‹</button>
      <button type="button" data-editor-selection="next" aria-label="Select next note" title="Select next note">›</button>
      <button type="button" data-editor-save aria-label="Save score" title="Save score">Save</button>
      <button type="button" data-editor-export-open aria-label="Export score" title="Export score">Export</button>
      <button type="button" data-editor-mixer-open aria-label="Open mixer" title="Open mixer">Mixer</button>
    `;
    const time = document.createElement('span');
    time.className = 'notation-editor-play-time';
    time.dataset.editorPlayTime = '';
    time.setAttribute('role', 'timer');
    time.setAttribute('aria-label', 'Playback time');
    time.textContent = '0:00 / 0:00';
    transport.before(tools);
    transport.after(time);

    const dialog = document.createElement('dialog');
    dialog.className = 'notation-editor-mixer';
    dialog.dataset.editorMixer = '';
    dialog.setAttribute('aria-labelledby', 'notation-editor-mixer-title');
    dialog.innerHTML = `
      <form method="dialog">
        <div class="notation-editor-mixer__heading">
          <h2 id="notation-editor-mixer-title">Mixer</h2>
          <button type="submit" class="notation-editor-mixer__close" aria-label="Close mixer">×</button>
        </div>
        <div class="notation-editor-mixer__parts" data-mixer-parts>
          <p class="notation-editor-mixer__empty">Create or open a score to see its parts.</p>
        </div>
      </form>
    `;
    document.body.append(dialog);

    tools.querySelector('[data-editor-select-mode]').addEventListener('click', () => window.dispatchEvent(new CustomEvent('notation-editor-selection', { detail: { action: 'mode' } })));
    tools.querySelectorAll('[data-editor-selection]').forEach((button) => button.addEventListener('click', () => window.dispatchEvent(new CustomEvent('notation-editor-selection', { detail: { action: button.dataset.editorSelection } }))));
    tools.querySelector('[data-editor-save]').addEventListener('click', () => window.dispatchEvent(new CustomEvent('notation-editor-save')));
    tools.querySelector('[data-editor-export-open]').addEventListener('click', () => window.dispatchEvent(new CustomEvent('notation-editor-export')));
    tools.querySelector('[data-editor-mixer-open]').addEventListener('click', () => {
      if (!dialog.open) dialog.showModal();
      window.dispatchEvent(new CustomEvent('notation-editor-mixer-opened'));
    });
    window.addEventListener('notation-editor-state', (event) => {
      const detail = event.detail ?? {};
      time.textContent = `${detail.positionLabel ?? '0:00'} / ${detail.durationLabel ?? '0:00'}`;
      const parts = Array.isArray(detail.mixerParts) ? detail.mixerParts : [];
      const container = dialog.querySelector('[data-mixer-parts]');
      if (!parts.length) {
        container.innerHTML = '<p class="notation-editor-mixer__empty">Create or open a score to see its parts.</p>';
        return;
      }
      container.replaceChildren(...parts.map((part) => {
        const row = document.createElement('label');
        row.className = 'notation-editor-mixer__part';
        row.innerHTML = `<span>${part.name}</span><span class="notation-editor-mixer__actions"><button type="button" data-mixer-mute="${part.id}" aria-pressed="${part.muted === true}">${part.muted === true ? 'Unmute' : 'Mute'}</button><button type="button" data-mixer-solo="${part.id}" aria-pressed="${part.soloed === true}">${part.soloed === true ? 'Unsolo' : 'Solo'}</button></span>`;
        return row;
      }));
    });
    dialog.addEventListener('click', (event) => {
      const mute = event.target.closest('[data-mixer-mute]');
      const solo = event.target.closest('[data-mixer-solo]');
      if (mute) window.dispatchEvent(new CustomEvent('notation-editor-mixer-change', { detail: { kind: 'mute', partId: mute.dataset.mixerMute, value: mute.getAttribute('aria-pressed') !== 'true' } }));
      if (solo) window.dispatchEvent(new CustomEvent('notation-editor-mixer-change', { detail: { kind: 'solo', partId: solo.dataset.mixerSolo, value: solo.getAttribute('aria-pressed') !== 'true' } }));
    });
    return true;
  };
  if (!install()) {
    const observer = new MutationObserver(() => { if (install()) observer.disconnect(); });
    observer.observe(document.body, { childList: true, subtree: true });
  }
})();
