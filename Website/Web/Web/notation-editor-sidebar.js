(() => {
  const sidebar = document.querySelector('[data-notation-sidebar]');
  const toggle = document.querySelector('[data-sidebar-toggle]');
  const openButton = document.querySelector('[data-sidebar-open]');
  const backdrop = document.querySelector('[data-sidebar-backdrop]');
  if (!sidebar || !toggle || !openButton || !backdrop) return;

  const STORAGE_KEY = 'msharing.notationEditor.sidebar.v1';
  const isPhone = () => window.matchMedia('(max-width: 680px)').matches;
  const isExpanded = () => sidebar.dataset.state === 'expanded';

  const setOpenButton = () => {
    openButton.hidden = !isPhone() || isExpanded();
    backdrop.hidden = !isPhone() || !isExpanded();
  };

  const setState = (next, { focus = false, persist = true } = {}) => {
    const expanded = next === 'expanded';
    sidebar.dataset.state = expanded ? 'expanded' : 'collapsed';
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.setAttribute('aria-label', expanded ? 'Collapse notation editor side bar' : 'Expand notation editor side bar');
    setOpenButton();
    if (persist) {
      try { localStorage.setItem(STORAGE_KEY, expanded ? 'expanded' : 'collapsed'); } catch {}
    }
    if (focus) (expanded ? toggle : openButton).focus();
  };

  const saved = (() => {
    try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
  })();
  setState(saved === 'expanded' || (!saved && !isPhone()) ? 'expanded' : 'collapsed', { persist: false });

  toggle.addEventListener('click', () => setState(isExpanded() ? 'collapsed' : 'expanded', { focus: true }));
  openButton.addEventListener('click', () => setState('expanded', { focus: true }));
  backdrop.addEventListener('click', () => setState('collapsed', { focus: true }));
  window.addEventListener('resize', setOpenButton, { passive: true });
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !isExpanded()) return;
    if (!isPhone() && document.activeElement !== toggle && !sidebar.contains(document.activeElement)) return;
    event.preventDefault();
    setState('collapsed', { focus: true });
  });
})();
