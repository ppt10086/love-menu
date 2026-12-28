/*
 * lg-search-glass.js — Native iOS 26 Standalone Morphing Liquid Glass Search (LGCrystal Edition)
 * 44px orb target (matches capsule height) + overflow: hidden prevents close-button spill.
 */
(function (global) {
  'use strict';

  function injectStyles() {
    if (document.getElementById('lg-search-glass-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-search-glass-styles';
    s.textContent = `
      [data-lg-search] {
        --lg-search-w: 240px;
        position: relative;
        display: inline-flex;
        align-items: center;
        width: 44px;
        height: 44px;
        border-radius: 999px;
        overflow: hidden;
        background: var(--lg-btn-bg, rgba(255, 255, 255, 0.58));
        box-shadow: 0 4px 16px rgba(15, 23, 42, 0.08), inset 0 0.75px 0 rgba(255, 255, 255, 0.36);
        transition: width 0.36s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.24s ease;
      }
      [data-lg-search][data-open="true"] {
        width: var(--lg-search-w);
        box-shadow: 0 8px 26px rgba(15, 23, 42, 0.12), inset 0 0.75px 0 rgba(255, 255, 255, 0.40);
      }
      .lg-sr__orb, .lg-sr__input, .lg-sr__close { position: relative; z-index: 2; }
      .lg-sr__orb {
        width: 44px; height: 44px; border: 0; background: transparent; color: var(--ink, #1d1d1f);
        display: grid; place-items: center; flex: none; cursor: pointer; padding: 0;
      }
      .lg-sr__orb svg, .lg-sr__close svg { width: 18px; height: 18px; }
      .lg-sr__input {
        flex: 1; min-width: 0; height: 100%; border: 0; outline: none; background: transparent;
        color: var(--ink, #1d1d1f); font: inherit; font-size: 14.5px;
        opacity: 0; pointer-events: none; transition: opacity 0.2s ease;
      }
      .lg-sr__input::placeholder { color: var(--ink-muted, #6e6e73); }
      [data-lg-search][data-open="true"] .lg-sr__input { opacity: 1; pointer-events: auto; }
      .lg-sr__close {
        width: 32px; height: 32px; margin-right: 5px; border: 0; border-radius: 50%;
        background: transparent; color: var(--ink-muted, #6e6e73); display: grid; place-items: center;
        flex: none; cursor: pointer; opacity: 0; pointer-events: none; transition: opacity 0.18s ease;
      }
      [data-lg-search][data-open="true"] .lg-sr__close { opacity: 1; pointer-events: auto; }
    `;
    document.head.appendChild(s);
  }

  function svgIcon(inner) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24'); svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor'); svg.setAttribute('stroke-width', '2.1');
    svg.setAttribute('stroke-linecap', 'round'); svg.innerHTML = inner;
    return svg;
  }

  function mount(host) {
    const C = global.LGCrystal;
    if (!host || host.__lgSearch || !C) return;
    injectStyles();

    const expandedW = parseInt(host.dataset.expandedWidth || '240', 10);
    if (Number.isFinite(expandedW) && expandedW > 80) host.style.setProperty('--lg-search-w', `${expandedW}px`);
    const placeholder = host.dataset.placeholder || '搜索...';

    host.classList.add('lg-crystal-rim');

    const orb = document.createElement('button');
    orb.type = 'button'; orb.className = 'lg-sr__orb'; orb.setAttribute('aria-label', '搜索');
    orb.appendChild(svgIcon('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>'));

    const input = document.createElement('input');
    input.type = 'text'; input.className = 'lg-sr__input'; input.placeholder = placeholder; input.setAttribute('aria-label', placeholder);

    const close = document.createElement('button');
    close.type = 'button'; close.className = 'lg-sr__close'; close.setAttribute('aria-label', '收起搜索');
    close.appendChild(svgIcon('<path d="M18 6L6 18M6 6l12 12"/>'));

    host.replaceChildren(orb, input, close);
    host.dataset.open = host.dataset.open === 'true' ? 'true' : 'false';
    const surface = C.attachGlassSurface(host, {
      bezel: 9, pxStrength: 5.2, pxCa: 1.6, blur: 2, fallbackBlur: 16, lazy: true, idleMode: 'frost', idleBlur: 10,
    });

    function setOpen(next, { focus = false } = {}) {
      const open = Boolean(next);
      host.dataset.open = open ? 'true' : 'false';
      if (open) surface?.setActive(true);
      host.dispatchEvent(new CustomEvent('lg-search-toggle', { bubbles: true, detail: { open } }));
      if (open && focus) setTimeout(() => input.focus(), 120);
      else if (!open) {
        input.value = ''; input.blur();
        if (!host.matches(':hover')) surface?.setActive(false);
        host.dispatchEvent(new CustomEvent('lg-search-input', { bubbles: true, detail: { query: '' } }));
      }
    }
    orb.addEventListener('click', () => { if (host.dataset.open !== 'true') setOpen(true, { focus: true }); else input.focus(); });
    close.addEventListener('click', () => setOpen(false));
    input.addEventListener('input', () => host.dispatchEvent(new CustomEvent('lg-search-input', { bubbles: true, detail: { query: input.value } })));
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setOpen(false);
      else if (e.key === 'Enter') host.dispatchEvent(new CustomEvent('lg-search-submit', { bubbles: true, detail: { query: input.value } }));
    });
    host.__lgSearch = { setOpen, input };
  }

  global.LGSearchGlass = { mount, mountAll: (root = document) => Array.from(root.querySelectorAll('[data-lg-search]')).forEach(mount) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => global.LGSearchGlass.mountAll());
  else global.LGSearchGlass.mountAll();
})(window);
