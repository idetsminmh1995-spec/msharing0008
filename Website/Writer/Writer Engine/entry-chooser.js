(() => {
  'use strict';

  const choices = [
    { id: 'open', title: 'Open', description: 'Continue with an existing score' },
    { id: 'create', title: 'Create', description: 'Start a new notation document' },
    { id: 'scan', title: 'Scan', description: 'Camera and image scanning coming soon' },
  ];

  const installStyles = () => {
    if (document.querySelector('[data-writer-entry-chooser-styles]')) return;
    const style = document.createElement('style');
    style.dataset.writerEntryChooserStyles = '';
    style.textContent = `
      .writer-entry-chooser {
        width: min(680px, calc(100vw - 28px));
        max-width: 680px;
        max-height: calc(100vh - 28px);
        overflow-y: auto;
        padding: 52px 18px 18px;
        border: 1px solid var(--header-border, #e9eeeb);
        border-radius: 14px;
        color: var(--ink, #202a27);
        background: var(--surface, #fff);
        box-shadow: 0 18px 60px rgb(0 0 0 / 25%);
      }
      .writer-entry-chooser::backdrop { background: rgb(0 0 0 / 48%); backdrop-filter: blur(2px); }
      .writer-entry-chooser { position: relative; }
      .writer-entry-chooser__close { position: absolute; top: 10px; right: 10px; display: grid; width: 32px; height: 32px; place-items: center; border: 0; border-radius: 8px; color: var(--muted-ink, #59645f); background: var(--surface-muted, #f7eeee); font: inherit; font-size: 20px; cursor: pointer; }
      .writer-entry-chooser__choices { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
      .writer-entry-chooser__choices[hidden] { display: none; }
      .writer-entry-chooser__choice { display: grid; min-height: 94px; align-content: center; gap: 6px; padding: 14px; border: 1px solid var(--header-border, #e9eeeb); border-radius: 10px; color: var(--muted-ink, #59645f); background: var(--surface, #fff); text-align: left; cursor: pointer; transition: border-color 140ms ease, background-color 140ms ease, transform 140ms ease; }
      .writer-entry-chooser__choice:hover { border-color: var(--accent, #ff0006); background: var(--surface-muted, #f7eeee); transform: translateY(-1px); }
      .writer-entry-chooser__choice:focus-visible, .writer-entry-chooser__close:focus-visible { outline: 2px solid var(--accent, #ff0006); outline-offset: 3px; }
      .writer-entry-chooser__choice strong { color: var(--ink, #202a27); font-size: 13px; }
      .writer-entry-chooser__choice span { color: var(--muted-ink, #59645f); font-size: 10px; line-height: 1.4; }
      @media (max-width: 560px) {
        .writer-entry-chooser { padding: 50px 14px 14px; }
        .writer-entry-chooser__choices { grid-template-columns: 1fr; gap: 8px; }
        .writer-entry-chooser__choice { min-height: 68px; padding: 11px; }
      }
    `;
    document.head.append(style);
  };

  const openEntryChooser = ({ trigger, onOpen, onCreate, onScan } = {}) => {
    if (typeof document.createElement !== 'function' || typeof document.body.append !== 'function') {
      throw new Error('Writer Engine entry chooser requires a browser document.');
    }

    const previous = document.querySelector('[data-writer-entry-chooser]');
    if (previous?.open) previous.close();

    installStyles();
    const dialog = document.createElement('dialog');
    dialog.className = 'writer-entry-chooser';
    dialog.id = 'writer-entry-chooser';
    dialog.dataset.writerEntryChooser = '';
    dialog.setAttribute('aria-label', 'Open, Create, or Scan');
    dialog.innerHTML = `
      <button class="writer-entry-chooser__close" type="button" data-writer-chooser-close aria-label="Close chooser">×</button>
      <div class="writer-entry-chooser__choices" data-writer-entry-choices aria-label="Open, Create, or Scan">
        ${choices.map(({ id, title, description }) => `
          <button class="writer-entry-chooser__choice" type="button" data-writer-entry-action="${id}">
            <strong>${title}</strong><span>${description}</span>
          </button>
        `).join('')}
      </div>
    `;

    const close = () => {
      if (dialog.open) dialog.close();
    };
    const showCreateScreen = () => {
      dialog.dataset.writerEntryScreen = 'create';
      dialog.setAttribute('aria-label', 'Create score');
      dialog.querySelector('[data-writer-entry-choices]').hidden = true;
    };
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) close();
    });
    dialog.querySelector('[data-writer-chooser-close]').addEventListener('click', close);
    dialog.querySelectorAll('[data-writer-entry-action]').forEach((button) => {
      button.addEventListener('click', () => {
        const action = button.dataset.writerEntryAction;
        const callback = { open: onOpen, create: onCreate, scan: onScan }[action];
        if (action === 'create' && typeof callback === 'function') {
          callback({ dialog, close, showCreateScreen });
          return;
        }
        close();
        if (typeof callback === 'function') callback();
      });
    });
    dialog.addEventListener('close', () => {
      dialog.remove();
      trigger?.focus();
    }, { once: true });

    document.body.append(dialog);
    dialog.showModal();
    dialog.querySelector('[data-writer-entry-action="open"]').focus();
    return dialog;
  };

  window.WriterEngine = Object.assign(window.WriterEngine || {}, { openEntryChooser });
})();
