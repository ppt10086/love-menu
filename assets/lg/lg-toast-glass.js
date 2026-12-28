/*
 * lg-toast-glass.js — Native iOS 26 Dynamic Island Liquid Toast (LGCrystal Edition)
 * Applies backdrop-filter directly on the pill so Backdrop Root never traps refraction.
 */
(function (global) {
  'use strict';

  let region = null, activeTimer = 0, currentEl = null, currentSurface = null;

  function injectStyles() {
    if (document.getElementById('lg-toast-glass-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-toast-glass-styles';
    s.textContent = `
      .lg-toast-region {
        position: fixed; top: 18px; left: 0; right: 0;
        z-index: 200; pointer-events: none; display: flex; flex-direction: column; align-items: center;
      }
      .lg-toast-pill {
        pointer-events: auto; position: relative; box-sizing: border-box; overflow: hidden;
        display: flex; flex-direction: column; gap: 0;
        min-width: 180px; max-width: min(390px, calc(100vw - 32px));
        padding: 12px 18px; border-radius: 26px;
        background: var(--lg-overlay-bg, rgba(255, 255, 255, 0.72));
        color: var(--ink, #1d1d1f);
        box-shadow:
          0 12px 34px rgba(15, 23, 42, 0.14),
          0 2px 6px rgba(15, 23, 42, 0.06),
          inset 0 0.75px 0 rgba(255, 255, 255, 0.44);
        transition: border-radius 0.28s cubic-bezier(0.22, 1, 0.36, 1), padding 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .lg-toast-pill[data-expanded="true"] { border-radius: 22px; padding: 14px 18px 15px; gap: 6px; }
      .lg-toast-top, .lg-toast-detail { position: relative; z-index: 2; }
      .lg-toast-top { display: flex; align-items: center; gap: 9px; width: 100%; min-width: 0; font-size: 14px; font-weight: 560; }
      .lg-toast-title { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .lg-toast-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--lg-accent, #0071e3); flex: none; }
      .lg-toast-pill[data-tone="success"] .lg-toast-dot { background: #34c759; }
      .lg-toast-action {
        margin-left: auto; flex: none; white-space: nowrap; border: 0; background: transparent; color: var(--lg-accent, #0071e3);
        font: inherit; font-size: 13.5px; font-weight: 600; cursor: pointer; padding: 0 2px 0 12px;
      }
      .lg-toast-detail {
        width: 100%; font-size: 12.5px; color: var(--ink-muted, #6e6e73); line-height: 1.45;
        word-break: break-word; overflow-wrap: anywhere;
        max-height: 0; opacity: 0; overflow: hidden;
        transition: max-height 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease;
      }
      .lg-toast-pill[data-expanded="true"] .lg-toast-detail { max-height: 180px; opacity: 1; }
    `;
    document.head.appendChild(s);
  }

  function ensureRegion() {
    if (region?.isConnected) return region;
    injectStyles();
    region = document.createElement('div');
    region.className = 'lg-toast-region';
    document.body.appendChild(region);
    return region;
  }

  function dismiss() {
    if (!currentEl) return;
    const el = currentEl, surf = currentSurface;
    currentEl = null; currentSurface = null; clearTimeout(activeTimer);
    let y = 0, vy = 0, op = 1, last = performance.now();
    function out(now) {
      const dt = Math.min(0.03, (now - last) / 1000 || 1 / 60); last = now;
      vy += -620 * dt; y += vy * dt; op -= dt * 4.5;
      el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${Math.max(0.86, 0.9 + op * 0.1).toFixed(3)})`;
      el.style.opacity = Math.max(0, op).toFixed(3);
      if (op <= 0) { surf?.destroy(); el.remove(); return; }
      requestAnimationFrame(out);
    }
    requestAnimationFrame(out);
  }

  function show({ title = '已完成', detail = '', tone = 'info', actionLabel = '', onAction = null, expandable = false, duration = 2800 } = {}) {
    const C = global.LGCrystal;
    const root = ensureRegion();
    clearTimeout(activeTimer);
    if (currentEl) { currentSurface?.destroy(); currentEl.remove(); }

    const el = document.createElement('div');
    el.className = 'lg-toast-pill lg-crystal-rim';
    el.dataset.tone = tone;
    el.dataset.expanded = 'false';

    const top = document.createElement('div');
    top.className = 'lg-toast-top';
    const dot = document.createElement('span'); dot.className = 'lg-toast-dot';
    const txt = document.createElement('span'); txt.className = 'lg-toast-title'; txt.textContent = title;
    top.append(dot, txt);

    if (actionLabel) {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'lg-toast-action'; btn.textContent = actionLabel;
      btn.addEventListener('click', (e) => { e.stopPropagation(); if (typeof onAction === 'function') onAction(); dismiss(); });
      top.appendChild(btn);
    }
    el.appendChild(top);

    if (detail) {
      const d = document.createElement('div');
      d.className = 'lg-toast-detail'; d.textContent = detail;
      el.appendChild(d);
      if (expandable) {
        el.style.cursor = 'pointer';
        el.addEventListener('click', () => { el.dataset.expanded = el.dataset.expanded === 'true' ? 'false' : 'true'; });
      }
    }

    root.appendChild(el);
    currentEl = el;
    currentSurface = C ? C.attachGlassSurface(el, { bezel: 11, pxStrength: 6.5, pxCa: 1.7, blur: 10, fallbackBlur: 20 }) : null;

    let y = -56, vy = 0, last = performance.now();
    function step(now) {
      let rem = Math.min(0.08, (now - last) / 1000 || 1 / 60); last = now;
      while (rem > 1e-6) { const dt = Math.min(1 / 120, rem); vy += (-360 * y - 20 * vy) * dt; y += vy * dt; rem -= dt; }
      const st = Math.min(0.18, Math.abs(vy) * 0.00022);
      el.style.transform = `translate3d(0, ${y.toFixed(2)}px, 0) scale(${(1 - st * 0.45).toFixed(4)}, ${(1 + st).toFixed(4)})`;
      el.style.opacity = Math.max(0, Math.min(1, 1 + y / 44)).toFixed(3);
      if (Math.abs(y) < 0.08 && Math.abs(vy) < 0.5) { el.style.transform = 'translate3d(0,0,0)'; el.style.opacity = '1'; return; }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
    activeTimer = setTimeout(dismiss, duration);
    return el;
  }

  global.LGToast = { show, dismiss };
})(window);
