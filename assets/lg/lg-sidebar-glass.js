/*
 * lg-sidebar-glass.js — Native iOS 26 Floating Glass Sidebar Drawer (LGCrystal Edition)
 * Applies backdrop-filter directly on panel with sibling scrim (zero Backdrop Root trap, 0 closed GPU cost).
 * Usage:
 *   <aside id="demoSidebar" data-lg-sidebar>
 *     <button data-sb-item data-active="true" value="home">首页</button>
 *   </aside>
 *   LGSidebar.open(document.getElementById('demoSidebar'));
 */
(function (global) {
  'use strict';

  function injectStyles() {
    if (document.getElementById('lg-sidebar-glass-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-sidebar-glass-styles';
    s.textContent = `
      .lg-sb-backdrop {
        position: fixed; inset: 0; z-index: 155;
        display: flex; align-items: stretch; justify-content: flex-start; padding: 14px;
        pointer-events: none; visibility: hidden;
      }
      .lg-sb-backdrop[data-open="true"] { pointer-events: auto; }
      .lg-sb-scrim {
        position: absolute; inset: 0;
        background: var(--lg-scrim-bg, rgba(0, 0, 0, 0.16));
        opacity: 0; transition: opacity 0.24s ease;
      }
      .lg-sb-backdrop[data-open="true"] .lg-sb-scrim { opacity: 1; }
      .lg-sb-panel {
        position: relative; z-index: 1;
        width: min(296px, calc(100vw - 40px));
        border-radius: 26px; padding: 16px 12px;
        background: var(--lg-overlay-bg, rgba(255, 255, 255, 0.72));
        color: var(--ink, #1d1d1f);
        box-shadow:
          10px 0 38px rgba(0, 0, 0, 0.14),
          0 4px 12px rgba(0, 0, 0, 0.06),
          inset 0 0.75px 0 rgba(255, 255, 255, 0.46);
        display: flex; flex-direction: column; gap: 4px;
        touch-action: pan-y;
      }
      .lg-sb-panel > * { position: relative; z-index: 2; }
      .lg-sb-panel [data-sb-item] {
        display: flex; align-items: center; gap: 10px;
        width: 100%; height: 42px; padding: 0 12px;
        border: 0; border-radius: 12px;
        background: transparent; color: var(--ink, #1d1d1f);
        font: inherit; font-size: 14.5px; font-weight: 500;
        text-align: left; cursor: pointer;
        transition: background-color 0.16s ease, color 0.16s ease;
      }
      .lg-sb-panel [data-sb-item]:hover { background: var(--lg-menu-hover, rgba(0, 0, 0, 0.06)); }
      .lg-sb-panel [data-sb-item][data-active="true"] {
        background: var(--lg-sh-pill-bg, rgba(0, 113, 227, 0.14));
        color: var(--lg-accent, #0071e3);
        font-weight: 600;
      }
      .lg-sb-panel [data-sb-item] svg { width: 18px; height: 18px; flex: none; opacity: 0.85; }
    `;
    document.head.appendChild(s);
  }

  function setup(panel) {
    const C = global.LGCrystal;
    if (!panel || panel.__lgSidebar || !C) return panel && panel.__lgSidebar;
    injectStyles();

    const backdrop = document.createElement('div');
    backdrop.className = 'lg-sb-backdrop';
    backdrop.dataset.open = 'false';

    const scrim = document.createElement('div');
    scrim.className = 'lg-sb-scrim';
    scrim.setAttribute('aria-hidden', 'true');

    panel.classList.add('lg-sb-panel', 'lg-crystal-rim');
    if (panel.parentElement !== backdrop) {
      backdrop.append(scrim, panel);
      document.body.appendChild(backdrop);
    }

    const surface = C.attachGlassSurface(panel, {
      bezel: 15, pxStrength: 7.5, pxCa: 1.9, blur: 10, fallbackBlur: 24, active: false, idleMode: 'none',
    });

    panel.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sb-item]');
      if (!btn || !panel.contains(btn)) return;
      const group = btn.dataset.sbGroup || '';
      const allItems = Array.from(panel.querySelectorAll('[data-sb-item]'));
      if (btn.dataset.sbToggle !== 'action') {
        allItems.forEach((b) => {
          if ((b.dataset.sbGroup || '') === group) {
            b.dataset.active = b === btn ? 'true' : 'false';
          }
        });
      }
      panel.dispatchEvent(new CustomEvent('lg-sidebar-select', {
        bubbles: true,
        detail: {
          index: allItems.indexOf(btn),
          value: btn.value || btn.dataset.value || btn.textContent.trim(),
          group,
          action: btn.dataset.sbAction || '',
          label: btn.textContent.trim(),
        },
      }));
      if (btn.dataset.sbKeepOpen !== 'true') setOpen(false);
    });

    let open = false, x = -340, tx = -340, vx = 0, raf = 0, last = 0;
    let dragging = false, pid = -1, startX = 0, lastX = 0, lastT = 0, dragVx = 0;

    const render = () => { panel.style.transform = `translate3d(${x.toFixed(2)}px, 0, 0)`; };
    function tick(now) {
      let rem = Math.min(0.08, (now - last) / 1000 || 1 / 60); last = now;
      while (rem > 1e-6) {
        const dt = Math.min(1 / 120, rem);
        const k = dragging ? 820 : 340;
        const c = dragging ? 50 : 26;
        vx += (-k * (x - tx) - c * vx) * dt;
        x += vx * dt; rem -= dt;
      }
      if (!dragging && Math.abs(x - tx) < 0.2 && Math.abs(vx) < 0.5) {
        x = tx; vx = 0; raf = 0; render();
        if (!open) { backdrop.style.visibility = 'hidden'; surface?.setActive(false); }
        return;
      }
      render(); raf = requestAnimationFrame(tick);
    }
    const wake = () => {
      if (C.isReducedMotion()) {
        x = tx; vx = 0; render();
        if (!open) { backdrop.style.visibility = 'hidden'; surface?.setActive(false); }
        return;
      }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };

    function setOpen(next) {
      open = Boolean(next);
      backdrop.dataset.open = open ? 'true' : 'false';
      const off = -Math.max(320, panel.offsetWidth + 36);
      tx = open ? 0 : off;
      if (open) {
        if (x < off - 10) x = off;
        backdrop.style.visibility = 'visible';
        surface?.setActive(true);
        surface?.sync();
      }
      wake();
    }

    panel.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button, a, input')) return;
      dragging = true; pid = e.pointerId; startX = lastX = e.clientX; lastT = performance.now(); dragVx = 0;
      try { panel.setPointerCapture?.(e.pointerId); } catch (_) {}
    });
    panel.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pid) return;
      const now = performance.now();
      dragVx = dragVx * 0.65 + ((e.clientX - lastX) / Math.max(0.004, (now - lastT) / 1000)) * 0.35;
      lastX = e.clientX; lastT = now;
      const dx = e.clientX - startX;
      tx = dx > 0 ? C.rubberBand(dx, 50) : dx;
      wake();
    });
    const end = (e) => {
      if (!dragging || e.pointerId !== pid) return;
      dragging = false; pid = -1;
      if (tx < -80 || dragVx < -520) setOpen(false);
      else { tx = 0; wake(); }
    };
    panel.addEventListener('pointerup', end);
    panel.addEventListener('pointercancel', end);

    backdrop.addEventListener('pointerdown', (e) => { if (e.target === backdrop || e.target === scrim) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (open && e.key === 'Escape') setOpen(false); });

    render();
    panel.__lgSidebar = { open: () => setOpen(true), close: () => setOpen(false) };
    return panel.__lgSidebar;
  }

  global.LGSidebar = { setup, open: (el) => setup(el)?.open(), close: (el) => setup(el)?.close() };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => Array.from(document.querySelectorAll('[data-lg-sidebar]')).forEach(setup));
  else Array.from(document.querySelectorAll('[data-lg-sidebar]')).forEach(setup);
})(window);
