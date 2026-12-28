/*
 * lg-navbar-glass.js — Native iOS 26 Floating Top Navigation Bar (LGCrystal Edition)
 * Uses a dedicated sibling glass background layer so child controls (#topSearch, #themeCapsule)
 * are never trapped inside a Backdrop Root. Concentric 8px right/top/bottom padding around 44px controls.
 */
(function (global) {
  'use strict';

  function injectStyles() {
    if (document.getElementById('lg-navbar-glass-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-navbar-glass-styles';
    s.textContent = `
      [data-lg-navbar] {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        min-height: 60px;
        padding: 8px 8px 8px 22px;
        border-radius: 999px;
        background: transparent;
      }
      .lg-nav__bg {
        position: absolute;
        inset: 0;
        border-radius: inherit;
        pointer-events: none;
        z-index: 0;
        background: var(--lg-tb-tint, rgba(255, 255, 255, 0.18));
        box-shadow:
          0 10px 28px rgba(15, 23, 42, 0.08),
          0 1px 4px rgba(15, 23, 42, 0.04),
          inset 0 0.75px 0 var(--lg-tb-top-rim, rgba(255, 255, 255, 0.44)),
          inset 0 -0.5px 0 var(--lg-tb-bottom-rim, rgba(255, 255, 255, 0.18));
      }
      [data-lg-navbar] > :not(.lg-nav__bg) {
        position: relative;
        z-index: 2;
      }
    `;
    document.head.appendChild(s);
  }

  function mount(host) {
    const C = global.LGCrystal;
    if (!host || host.__lgNavbar || !C) return;
    injectStyles();

    const bgEl = document.createElement('span');
    bgEl.className = 'lg-nav__bg lg-crystal-rim';
    bgEl.setAttribute('aria-hidden', 'true');
    host.prepend(bgEl);

    host.__lgNavbar = C.attachGlassSurface(bgEl, {
      bezel: 13, pxStrength: 8.5, pxCa: 2.2, blur: 1.8, brightVar: '--lg-tb-bright', satVar: '--lg-tb-sat', fallbackBlur: 18,
    });
  }

  global.LGNavbarGlass = { mount, mountAll: (root = document) => Array.from(root.querySelectorAll('[data-lg-navbar]')).forEach(mount) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => global.LGNavbarGlass.mountAll());
  else global.LGNavbarGlass.mountAll();
})(window);
