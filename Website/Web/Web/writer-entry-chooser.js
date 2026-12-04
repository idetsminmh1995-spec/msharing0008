(() => {
  'use strict';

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
      .writer-entry-chooser__close:focus-visible { outline: 2px solid var(--accent, #ff0006); outline-offset: 3px; }
      @media (max-width: 560px) {
        .writer-entry-chooser { padding: 50px 14px 14px; }
      }
    `;
    document.head.append(style);
  };

  const openCreateDialog = ({ trigger, onReady } = {}) => {
    if (typeof document.createElement !== 'function' || typeof document.body.append !== 'function') {
      throw new Error('Writer Engine create dialog requires a browser document.');
    }

    const previous = document.querySelector('[data-writer-entry-chooser]');
    if (previous?.open) previous.close();

    installStyles();
    const dialog = document.createElement('dialog');
    dialog.className = 'writer-entry-chooser';
    dialog.id = 'writer-create-dialog';
    dialog.dataset.writerEntryChooser = '';
    dialog.setAttribute('aria-label', 'Create score setup');
    dialog.innerHTML = `
      <button class="writer-entry-chooser__close" type="button" data-writer-chooser-close aria-label="Close score setup">×</button>
    `;

    const close = () => {
      if (dialog.open) dialog.close();
    };
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) close();
    });
    dialog.querySelector('[data-writer-chooser-close]').addEventListener('click', close);
    dialog.addEventListener('close', () => {
      dialog.remove();
      trigger?.focus();
    }, { once: true });

    document.body.append(dialog);
    dialog.showModal();
    if (typeof onReady === 'function') onReady({ dialog, close });
    return dialog;
  };

  window.WriterEngine = Object.assign(window.WriterEngine || {}, { openCreateDialog });
})();
