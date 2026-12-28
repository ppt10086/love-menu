/*
 * lg-button-glass.js — Native iOS 26 Liquid Glass Button & Icon Orb (LGCrystal Edition)
 * iOS HIG sizing (44px) + direct lazy surface attachment (0 idle SVG filter readbacks).
 */
(function (global) {
  'use strict';

  function injectStyles() {
    if (document.getElementById('lg-button-glass-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-button-glass-styles';
    s.textContent = `
      [data-lg-button] {
        --lg-press: 0;
        position: relative;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        height: 44px;
        padding: 0 22px;
        border: 0;
        border-radius: 999px;
        background: var(--lg-btn-bg, rgba(255, 255, 255, 0.58));
        color: var(--ink, #1d1d1f);
        font: inherit;
        font-size: 15px;
        font-weight: 560;
        letter-spacing: -0.01em;
        white-space: nowrap;
        cursor: pointer;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        box-shadow:
          0 calc(2px + var(--lg-press) * 6px) calc(10px + var(--lg-press) * 14px) rgba(15, 23, 42, calc(0.08 + var(--lg-press) * 0.08)),
          0 1px 2px rgba(15, 23, 42, 0.04),
          inset 0 0.75px 0 rgba(255, 255, 255, 0.36),
          inset 0 -0.5px 0 rgba(255, 255, 255, 0.14);
      }
      [data-lg-button]:focus-visible { outline: 2px solid var(--lg-accent, #0071e3); outline-offset: 2px; }
      [data-lg-button]:disabled { opacity: 0.46; cursor: default; }
      [data-lg-button][data-shape="orb"] { width: 44px; height: 44px; padding: 0; }
      [data-lg-button] svg { width: 18px; height: 18px; flex: none; }
      [data-lg-button] > * { position: relative; z-index: 2; }

      [data-lg-button][data-tone="tinted"] {
        background: var(--lg-accent, #0071e3);
        color: #ffffff;
        box-shadow:
          0 calc(3px + var(--lg-press) * 6px) calc(12px + var(--lg-press) * 14px) rgba(0, 113, 227, calc(0.24 + var(--lg-press) * 0.14)),
          inset 0 0.75px 0 rgba(255, 255, 255, 0.34);
      }
      [data-lg-button][data-tone="destructive"] {
        background: #ff3b30;
        color: #ffffff;
        box-shadow:
          0 calc(3px + var(--lg-press) * 6px) calc(12px + var(--lg-press) * 14px) rgba(255, 59, 48, calc(0.22 + var(--lg-press) * 0.12)),
          inset 0 0.75px 0 rgba(255, 255, 255, 0.30);
      }
    `;
    document.head.appendChild(s);
  }

  function mount(el) {
    const C = global.LGCrystal;
    if (!el || el.__lgButton || !C) return;
    injectStyles();

    const tone = el.dataset.tone || 'glass';
    let surface = null;
    if (tone === 'glass') {
      el.classList.add('lg-crystal-rim');
      const inner = document.createElement('span');
      inner.style.cssText = 'position:relative;z-index:2;display:inline-flex;align-items:center;justify-content:center;gap:8px;';
      while (el.firstChild) inner.appendChild(el.firstChild);
      el.appendChild(inner);
      surface = C.attachGlassSurface(el, {
        bezel: 8, pxStrength: 4.8, pxCa: 1.6, blur: 2, fallbackBlur: 14, lazy: true, idleMode: 'frost', idleBlur: 10,
      });
    }

    let p = 0, tp = 0, vp = 0, raf = 0, last = 0;
    function render() {
      const c = C.clamp(p, 0, 1.3);
      el.style.setProperty('--lg-press', c.toFixed(3));
      el.style.transform = `scale(${(1 + p * 0.06).toFixed(4)}, ${(1 + p * 0.045).toFixed(4)})`;
      if (surface) surface.setScales(C.lerp(4.8, 7.5, c), C.lerp(1.6, 2.4, c));
    }
    function tick(now) {
      let rem = Math.min(0.08, (now - last) / 1000 || 1 / 60);
      last = now;
      while (rem > 1e-6) { const dt = Math.min(1 / 120, rem); vp += (-460 * (p - tp) - 21 * vp) * dt; p += vp * dt; rem -= dt; }
      if (Math.abs(p - tp) < 0.002 && Math.abs(vp) < 0.01) { p = tp; vp = 0; raf = 0; render(); return; }
      render(); raf = requestAnimationFrame(tick);
    }
    const wake = () => { if (C.isReducedMotion()) { p = tp; render(); return; } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

    el.addEventListener('pointerdown', (e) => { if (el.disabled || (e.button !== 0 && e.pointerType === 'mouse')) return; tp = 1; vp += 2.2; wake(); });
    const up = () => { if (tp === 0) return; tp = 0; vp -= 1.4; wake(); };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    el.__lgButton = true;
  }

  global.LGButtonGlass = { mount, mountAll: (root = document) => Array.from(root.querySelectorAll('[data-lg-button]')).forEach(mount) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => global.LGButtonGlass.mountAll());
  else global.LGButtonGlass.mountAll();
})(window);
