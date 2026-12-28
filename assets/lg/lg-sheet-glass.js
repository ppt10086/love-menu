/*
 * lg-sheet-glass.js — Native iOS 26 Draggable Liquid Glass Action Sheet (LGCrystal Edition)
 * Applies backdrop-filter directly on the panel with a sibling scrim so Backdrop Root never traps refraction.
 */
(function (global) {
  'use strict';

  function injectStyles() {
    if (document.getElementById('lg-sheet-glass-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-sheet-glass-styles';
    s.textContent = `
      .lg-sheet-backdrop {
        position: fixed; inset: 0; z-index: 150;
        display: flex; align-items: flex-end; justify-content: center; padding: 16px;
        pointer-events: none; visibility: hidden;
      }
      .lg-sheet-backdrop[data-open="true"] { pointer-events: auto; }
      .lg-sheet-scrim {
        position: absolute; inset: 0;
        background: var(--lg-scrim-bg, rgba(0, 0, 0, 0.16));
        opacity: 0; transition: opacity 0.24s ease;
      }
      .lg-sheet-backdrop[data-open="true"] .lg-sheet-scrim { opacity: 1; }
      .lg-sheet-panel {
        position: relative; z-index: 1; width: min(420px, 100%); border-radius: 28px;
        background: var(--lg-overlay-bg, rgba(255, 255, 255, 0.72));
        box-shadow:
          0 -4px 40px rgba(0, 0, 0, 0.12),
          0 10px 30px rgba(0, 0, 0, 0.08),
          inset 0 0.75px 0 rgba(255, 255, 255, 0.46);
        padding: 10px 18px 20px; touch-action: none;
      }
      .lg-sheet-panel > * { position: relative; z-index: 2; }
      .lg-sheet-grab { width: 38px; height: 4.5px; border-radius: 999px; background: rgba(120, 120, 128, 0.36); margin: 2px auto 14px; cursor: grab; }
    `;
    document.head.appendChild(s);
  }

  function setup(panel) {
    const C = global.LGCrystal;
    if (!panel || panel.__lgSheet || !C) return panel && panel.__lgSheet;
    injectStyles();

    const backdrop = document.createElement('div');
    backdrop.className = 'lg-sheet-backdrop';
    backdrop.dataset.open = 'false';

    const scrim = document.createElement('div');
    scrim.className = 'lg-sheet-scrim';
    scrim.setAttribute('aria-hidden', 'true');

    const grab = document.createElement('div');
    grab.className = 'lg-sheet-grab';

    panel.classList.add('lg-sheet-panel', 'lg-crystal-rim');
    panel.prepend(grab);
    if (panel.parentElement !== backdrop) {
      backdrop.append(scrim, panel);
      document.body.appendChild(backdrop);
    }
    const surface = C.attachGlassSurface(panel, {
      bezel: 16, pxStrength: 7.5, pxCa: 1.9, blur: 10, fallbackBlur: 24, active: false, idleMode: 'none',
    });

    let open = false, y = 420, ty = 420, vy = 0, raf = 0, last = 0;
    let dragging = false, startY = 0, lastY = 0, lastT = 0, dragVy = 0, pid = -1;

    const render = () => { panel.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0)`; };
    function tick(now) {
      let rem = Math.min(0.08, (now - last) / 1000 || 1 / 60); last = now;
      while (rem > 1e-6) {
        const dt = Math.min(1 / 120, rem);
        vy += (-(dragging ? 900 : 340) * (y - ty) - (dragging ? 52 : 25) * vy) * dt;
        y += vy * dt; rem -= dt;
      }
      if (!dragging && Math.abs(y - ty) < 0.2 && Math.abs(vy) < 0.5) {
        y = ty; vy = 0; raf = 0; render();
        if (!open) { backdrop.style.visibility = 'hidden'; surface?.setActive(false); }
        return;
      }
      render(); raf = requestAnimationFrame(tick);
    }
    const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

    function setOpen(next) {
      open = Boolean(next); backdrop.dataset.open = open ? 'true' : 'false';
      ty = open ? 0 : Math.max(360, panel.offsetHeight + 48);
      if (open) {
        if (y > ty + 20) y = Math.max(360, panel.offsetHeight + 48);
        backdrop.style.visibility = 'visible';
        surface?.setActive(true);
        surface?.sync();
      }
      wake();
    }

    panel.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, input, a')) return;
      dragging = true; pid = e.pointerId; startY = e.clientY; lastY = e.clientY; lastT = performance.now(); dragVy = 0;
      try { panel.setPointerCapture?.(e.pointerId); } catch (_) {}
    });
    panel.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pid) return;
      const now = performance.now();
      dragVy = dragVy * 0.65 + ((e.clientY - lastY) / Math.max(0.004, (now - lastT) / 1000)) * 0.35;
      lastY = e.clientY; lastT = now;
      const dy = e.clientY - startY;
      ty = dy < 0 ? C.rubberBand(dy, 60) : dy;
      wake();
    });
    const end = (e) => {
      if (!dragging || e.pointerId !== pid) return;
      dragging = false; pid = -1;
      if (ty > 90 || dragVy > 520) setOpen(false);
      else { ty = 0; wake(); }
    };
    panel.addEventListener('pointerup', end); panel.addEventListener('pointercancel', end);
    backdrop.addEventListener('pointerdown', (e) => { if (e.target === backdrop || e.target === scrim) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (open && e.key === 'Escape') setOpen(false); });

    render();
    panel.__lgSheet = { open: () => setOpen(true), close: () => setOpen(false) };
    return panel.__lgSheet;
  }

  global.LGSheet = { setup, open: (el) => setup(el)?.open(), close: (el) => setup(el)?.close() };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => Array.from(document.querySelectorAll('[data-lg-sheet]')).forEach(setup));
  else Array.from(document.querySelectorAll('[data-lg-sheet]')).forEach(setup);
})(window);
