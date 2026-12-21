(() => {
  'use strict';

  const messages = {
    en: ['Copy transcript', 'Loading transcript…', 'Transcript copied', 'No transcript available', 'Couldn’t copy. Try again.', 'Clear transcript search first'],
    ru: ['Копировать расшифровку', 'Загрузка расшифровки…', 'Расшифровка скопирована', 'Расшифровка недоступна', 'Не удалось скопировать. Попробуйте ещё раз.', 'Сначала очистите поиск по расшифровке'],
    es: ['Copiar transcripción', 'Cargando transcripción…', 'Transcripción copiada', 'Transcripción no disponible', 'No se pudo copiar. Inténtalo de nuevo.', 'Borra la búsqueda en la transcripción'],
  };
  const labels = messages[document.documentElement.lang.split('-')[0]] || messages.en;
  const paths = [
    'M8 5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v12H10a2 2 0 0 1-2-2z M12 8h5m-5 4h4 M4 7v12a2 2 0 0 0 2 2h11',
    'M20 12a8 8 0 1 1-8-8',
    'M4 12l5 5L20 6',
    'M12 5v9m0 4v.5',
  ];

  const button = document.createElement('button');
  button.id = 'cyt-copy';
  button.type = 'button';
  button.ariaLabel = labels[0];
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const path = document.createElementNS(icon.namespaceURI, 'path');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('width', '24');
  icon.setAttribute('height', '24');
  icon.setAttribute('aria-hidden', 'true');
  path.setAttribute('fill', 'none');
  path.setAttribute('stroke', 'currentColor');
  path.setAttribute('stroke-width', '1.8');
  path.setAttribute('stroke-linecap', 'round');
  path.setAttribute('stroke-linejoin', 'round');
  icon.append(path);
  button.append(icon);

  const status = document.createElement('div');
  status.id = 'cyt-status';
  status.popover = 'manual';
  status.setAttribute('role', 'status');
  document.body.append(status);
  let resetTimer;
  let state = 0;

  function show(message) {
    status.textContent = labels[message];
    status.showPopover();
    const rect = button.getBoundingClientRect();
    const x = rect.left + (rect.width - status.offsetWidth) / 2;
    status.style.left = Math.max(8, Math.min(x, innerWidth - status.offsetWidth - 8)) + 'px';
    status.style.top = (rect.bottom + status.offsetHeight + 10 < innerHeight
      ? rect.bottom + 8 : rect.top - status.offsetHeight - 8) + 'px';
  }

  function display(next) {
    clearTimeout(resetTimer);
    state = next;
    button.setAttribute('aria-busy', String(state === 1));
    path.setAttribute('d', paths[state] || paths[3]);
    if (state === 0) status.hidePopover();
    else show(state);
    if (state > 1) resetTimer = setTimeout(() => display(0), state === 2 ? 1700 : 3200);
  }
  display(0);
  button.onmouseenter = button.onfocus = () => { if (!state) show(0); };
  button.onmouseleave = button.onblur = () => { if (!state) status.hidePopover(); };
  window.addEventListener('scroll', () => status.hidePopover(), { passive: true });

  const watchId = () => location.pathname === '/watch' && new URLSearchParams(location.search).get('v');
  const panelSelector = 'ytd-engagement-panel-section-list-renderer[visibility$="_EXPANDED"]';
  const segments = 'transcript-segment-view-model > span, ytd-transcript-segment-renderer .segment-text';
  const opener = 'ytd-video-description-transcript-section-renderer button';
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  let generation = 0;

  async function copy() {
    const id = watchId();
    const root = button.closest('ytd-watch-flexy');
    if (!id || !root || state === 1) return;
    const run = generation;
    const current = () => run === generation && id === watchId() && root.isConnected
      && (!root.getAttribute('video-id') || root.getAttribute('video-id') === id);
    const original = new Set(root.querySelectorAll(panelSelector));
    let opened = false;
    let panel;
    display(1);
    try {
      // The panel may be shared with Chapters. Only accept actual transcript rows.
      for (let attempt = 0; attempt < 48 && current(); attempt++) {
        panel = [...root.querySelectorAll(panelSelector)].find(p => p.querySelector(segments));
        if (panel) {
          if (panel.querySelector('input')?.value) return display(5);
          const rows = panel.querySelectorAll(segments);
          const text = Array.from(rows, row => row.textContent.trim()).join(' ').replace(/\s+/gu, ' ').trim();
          if (text) {
            await Promise.race([
              navigator.clipboard.writeText(text),
              sleep(3000).then(() => { throw Error('Clipboard timeout'); }),
            ]);
            if (current()) display(2);
            return;
          }
        }
        if (!opened) {
          const trigger = root.querySelector(opener);
          if (trigger) {
            trigger.click();
            opened = true;
          } else if (attempt >= 12) break;
        }
        await sleep(90);
      }
      if (run === generation) display(opened ? 4 : 3);
    } catch {
      if (run === generation) display(4);
    } finally {
      if (current() && opened && panel && !original.has(panel) && panel.matches(panelSelector)) {
        panel.querySelector('#visibility-button button')?.click();
      }
    }
  }

  button.addEventListener('click', event => {
    event.stopPropagation();
    if (event.isTrusted) copy();
  });

  // YouTube reuses the watch page and may recreate the menu on resize.
  const observer = new MutationObserver(mount);
  function mount() {
    observer.disconnect();
    const id = watchId();
    if (!id) {
      button.remove();
      return;
    }
    const root = document.querySelector('ytd-watch-flexy:not([hidden])');
    const metadata = root?.querySelector('ytd-watch-metadata');
    const group = metadata?.querySelector('#top-level-buttons-computed');
    if (group && group.nextElementSibling !== button) group.after(button);
    observer.observe(metadata || root || document.body, { childList: true, subtree: true });
  }
  document.addEventListener('yt-navigate-start', () => {
    generation++;
    display(0);
    observer.disconnect();
    button.remove();
  });
  document.addEventListener('yt-navigate-finish', mount);
  document.addEventListener('yt-page-data-updated', mount);
  window.addEventListener('pageshow', mount);
  mount();
})();
