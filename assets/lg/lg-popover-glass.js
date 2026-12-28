/*
 * lg-popover-glass.js — Native iOS 26 Liquid Glass Popover & Filter Chip (LGCrystal Edition)
 * Applies backdrop-filter directly on panels & chips (zero Backdrop Root trapping, lazy chip SVG).
 */
(function (global) {
  'use strict';

  function injectStyles() {
    if (document.getElementById('lg-popover-glass-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-popover-glass-styles';
    s.textContent = `
      [data-lg-popover] { position: relative; display: inline-block; }
      .lg-pop__panel {
        position: absolute; left: 0; bottom: calc(100% + 10px); z-index: 115;
        min-width: 224px; padding: 14px 16px; border-radius: 20px;
        background: var(--lg-overlay-bg, rgba(255, 255, 255, 0.72));
        color: var(--ink, #1d1d1f);
        box-shadow:
          0 16px 40px rgba(15, 23, 42, 0.14),
          0 2px 8px rgba(15, 23, 42, 0.06),
          inset 0 0.75px 0 rgba(255, 255, 255, 0.44);
        transform-origin: bottom left; opacity: 0; pointer-events: none; visibility: hidden;
      }
      .lg-pop__panel[data-placement="bottom"] {
        top: calc(100% + 10px);
        bottom: auto;
        transform-origin: top left;
      }
      .lg-pop__panel[data-align="right"] {
        left: auto;
        right: 0;
        transform-origin: bottom right;
      }
      .lg-pop__panel[data-placement="bottom"][data-align="right"] {
        transform-origin: top right;
      }
      .lg-pop__panel[data-open="true"] { pointer-events: auto; }
      .lg-pop__panel > * { position: relative; z-index: 2; }

      [data-lg-chip] {
        position: relative;
        display: inline-flex; align-items: center; gap: 6px;
        height: 38px; padding: 0 16px; border: 0; border-radius: 999px;
        background: var(--lg-btn-bg, rgba(255, 255, 255, 0.58));
        color: var(--ink-muted, #6e6e73);
        font: inherit; font-size: 14px; font-weight: 560;
        cursor: pointer; user-select: none;
        box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05), inset 0 0.75px 0 rgba(255, 255, 255, 0.34);
        transition: transform 0.16s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.2s ease, color 0.2s ease;
      }
      [data-lg-chip]:active { transform: scale(0.93); }
      [data-lg-chip][data-active="true"] {
        background: var(--lg-sh-pill-bg, rgba(0, 113, 227, 0.16));
        color: var(--lg-accent, #0071e3);
      }
      [data-lg-chip] > * { position: relative; z-index: 2; }
    `;
    document.head.appendChild(s);
  }

  function mountPopover(host) {
    const C = global.LGCrystal;
    if (!host || host.__lgPopover || !C) return;
    injectStyles();
    const trigger = host.querySelector('[data-lg-popover-trigger]');
    const panel = host.querySelector('[data-lg-popover-panel]');
    if (!trigger || !panel) return;

    panel.classList.add('lg-pop__panel', 'lg-crystal-rim');
    const surface = C.attachGlassSurface(panel, {
      bezel: 12, pxStrength: 6.5, pxCa: 1.7, blur: 10, fallbackBlur: 20, active: false, idleMode: 'none',
    });

    let open = false, p = 0, tp = 0, vp = 0, raf = 0, last = 0;
    function render() {
      const sign = panel.dataset.placement === 'bottom' ? -1 : 1;
      panel.style.opacity = C.clamp(p, 0, 1).toFixed(3);
      panel.style.transform = `translate3d(0, ${((1 - p) * 8 * sign).toFixed(2)}px, 0) scale(${(0.88 + p * 0.12).toFixed(4)})`;
    }
    function tick(now) {
      let rem = Math.min(0.08, (now - last) / 1000 || 1 / 60); last = now;
      while (rem > 1e-6) { const dt = Math.min(1 / 120, rem); vp += (-440 * (p - tp) - 24 * vp) * dt; p += vp * dt; rem -= dt; }
      if (Math.abs(p - tp) < 0.002 && Math.abs(vp) < 0.01) {
        p = tp; vp = 0; raf = 0; render();
        if (!open) { panel.style.visibility = 'hidden'; surface?.setActive(false); }
        return;
      }
      render(); raf = requestAnimationFrame(tick);
    }
    const wake = () => {
      if (C.isReducedMotion()) {
        p = tp; render();
        if (!open) { panel.style.visibility = 'hidden'; surface?.setActive(false); }
        return;
      }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
    };

    function setOpen(next) {
      open = Boolean(next); tp = open ? 1 : 0; panel.dataset.open = open ? 'true' : 'false';
      if (open) {
        const r = trigger.getBoundingClientRect();
        const winBox = host.closest('[data-lg-window]')?.getBoundingClientRect();
        const boundRight = winBox ? Math.min(window.innerWidth, winBox.right) : window.innerWidth;
        const estH = panel.offsetHeight || 120;
        const estW = panel.offsetWidth || 224;
        panel.dataset.placement = r.top < estH + 18 ? 'bottom' : 'top';
        panel.dataset.align = r.left + estW > boundRight - 12 ? 'right' : 'left';
        panel.style.visibility = 'visible';
        surface?.setActive(true);
        surface?.sync();
      }
      wake();
    }
    trigger.addEventListener('click', (e) => { e.stopPropagation(); setOpen(!open); });
    document.addEventListener('pointerdown', (e) => { if (open && !host.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (open && e.key === 'Escape') setOpen(false); });
    panel.dataset.open = 'false'; render();
    host.__lgPopover = { setOpen };
  }

  function mountChip(el) {
    const C = global.LGCrystal;
    if (!el || el.__lgChip || !C) return;
    injectStyles();
    el.classList.add('lg-crystal-rim');
    const inner = document.createElement('span');
    inner.style.cssText = 'position:relative;z-index:2;display:inline-flex;align-items:center;gap:6px;';
    while (el.firstChild) inner.appendChild(el.firstChild);
    el.appendChild(inner);
    C.attachGlassSurface(el, {
      bezel: 7, pxStrength: 4.5, pxCa: 1.5, blur: 4, fallbackBlur: 12, lazy: true, idleMode: 'frost', idleBlur: 10,
    });
    el.addEventListener('click', () => {
      const next = el.dataset.active !== 'true';
      el.dataset.active = next ? 'true' : 'false';
      el.dispatchEvent(new CustomEvent('lg-chip-change', { bubbles: true, detail: { active: next, label: el.textContent.trim() } }));
    });
    el.__lgChip = true;
  }

  function mountAll(root = document) {
    Array.from(root.querySelectorAll('[data-lg-popover]')).forEach(mountPopover);
    Array.from(root.querySelectorAll('[data-lg-chip]')).forEach(mountChip);
  }
  global.LGPopoverGlass = { mountPopover, mountChip, mountAll };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => mountAll());
  else mountAll();
})(window);
