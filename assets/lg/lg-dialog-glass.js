/*
 * lg-dialog-glass.js — Native iOS 26 Centered Liquid Glass Alert / Confirm Modal (LGCrystal Edition)
 * Applies backdrop-filter directly on the panel with a sibling scrim so Backdrop Root never traps refraction.
 */
(function (global) {
  'use strict';

  function injectStyles() {
    if (document.getElementById('lg-dialog-glass-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-dialog-glass-styles';
    s.textContent = `
      .lg-dlg-backdrop {
        position: fixed; inset: 0; z-index: 160;
        display: flex; align-items: center; justify-content: center; padding: 20px;
        pointer-events: none; visibility: hidden;
      }
      .lg-dlg-backdrop[data-open="true"] { pointer-events: auto; }
      .lg-dlg-scrim {
        position: absolute; inset: 0;
        background: var(--lg-scrim-bg, rgba(0, 0, 0, 0.16));
        opacity: 0; transition: opacity 0.22s ease;
      }
      .lg-dlg-backdrop[data-open="true"] .lg-dlg-scrim { opacity: 1; }
      .lg-dlg-panel {
        position: relative; z-index: 1; width: min(340px, 100%);
        border-radius: 28px; padding: 24px 22px 20px;
        background: var(--lg-overlay-bg, rgba(255, 255, 255, 0.72));
        box-shadow:
          0 22px 54px rgba(0, 0, 0, 0.16),
          0 4px 12px rgba(0, 0, 0, 0.06),
          inset 0 0.75px 0 rgba(255, 255, 255, 0.46);
        text-align: center;
      }
      .lg-dlg-panel > * { position: relative; z-index: 2; }
    `;
    document.head.appendChild(s);
  }

  function setup(panel) {
    const C = global.LGCrystal;
    if (!panel || panel.__lgDialog || !C) return panel && panel.__lgDialog;
    injectStyles();

    const backdrop = document.createElement('div');
    backdrop.className = 'lg-dlg-backdrop';
    backdrop.dataset.open = 'false';

    const scrim = document.createElement('div');
    scrim.className = 'lg-dlg-scrim';
    scrim.setAttribute('aria-hidden', 'true');

    panel.classList.add('lg-dlg-panel', 'lg-crystal-rim');
    if (panel.parentElement !== backdrop) {
      backdrop.append(scrim, panel);
      document.body.appendChild(backdrop);
    }
    const surface = C.attachGlassSurface(panel, {
      bezel: 15, pxStrength: 7.5, pxCa: 1.9, blur: 10, fallbackBlur: 24, active: false, idleMode: 'none',
    });

    let open = false, p = 0, tp = 0, vp = 0, raf = 0, last = 0;
    function render() {
      panel.style.opacity = C.clamp(p, 0, 1).toFixed(3);
      panel.style.transform = `scale(${(0.88 + p * 0.12).toFixed(4)})`;
    }
    function tick(now) {
      let rem = Math.min(0.08, (now - last) / 1000 || 1 / 60); last = now;
      while (rem > 1e-6) { const dt = Math.min(1 / 120, rem); vp += (-440 * (p - tp) - 24 * vp) * dt; p += vp * dt; rem -= dt; }
      if (Math.abs(p - tp) < 0.002 && Math.abs(vp) < 0.01) {
        p = tp; vp = 0; raf = 0; render();
        if (!open) { backdrop.style.visibility = 'hidden'; surface?.setActive(false); }
        return;
      }
      render(); raf = requestAnimationFrame(tick);
    }
    const wake = () => {
      if (C.isReducedMotion()) {
        p = tp; render();
        if (!open) { backdrop.style.visibility = 'hidden'; surface?.setActive(false); }
        return;
      }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };

    function setOpen(next) {
      open = Boolean(next); tp = open ? 1 : 0;
      backdrop.dataset.open = open ? 'true' : 'false';
      if (open) {
        backdrop.style.visibility = 'visible';
        surface?.setActive(true);
        surface?.sync();
      }
      wake();
    }
    backdrop.addEventListener('pointerdown', (e) => { if (e.target === backdrop || e.target === scrim) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (open && e.key === 'Escape') setOpen(false); });
    render();
    panel.__lgDialog = { open: () => setOpen(true), close: () => setOpen(false) };
    return panel.__lgDialog;
  }

  global.LGDialog = { setup, open: (el) => setup(el)?.open(), close: (el) => setup(el)?.close() };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => Array.from(document.querySelectorAll('[data-lg-dialog]')).forEach(setup));
  else Array.from(document.querySelectorAll('[data-lg-dialog]')).forEach(setup);
})(window);
