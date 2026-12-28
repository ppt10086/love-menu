/*
 * lg-rating-glass.js — Native iOS 26 Interactive Star Rating & Status Badges (LGCrystal Edition)
 * Usage:
 *   <div data-lg-rating data-value="4" data-max="5"></div>
 *   <span data-lg-badge data-tone="success" data-dot="true">运行中</span>
 */
(function (global) {
  'use strict';

  function injectStyles() {
    if (document.getElementById('lg-rating-glass-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-rating-glass-styles';
    s.textContent = `
      [data-lg-rating] {
        position: relative;
        display: inline-flex; align-items: center; gap: 4px;
        height: 44px; padding: 0 12px; border-radius: 999px;
        background: var(--lg-btn-bg, rgba(255, 255, 255, 0.58));
        box-shadow: 0 3px 12px rgba(15, 23, 42, 0.06), inset 0 0.75px 0 rgba(255, 255, 255, 0.36);
        user-select: none; touch-action: none; cursor: pointer;
      }
      .lg-rt__star {
        position: relative; z-index: 2;
        width: 28px; height: 28px; border: 0; background: transparent; padding: 0;
        display: grid; place-items: center; cursor: pointer;
        color: var(--track-bg, rgba(0, 0, 0, 0.16));
        transition: color 0.16s ease, transform 0.2s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .lg-rt__star svg { width: 20px; height: 20px; }
      .lg-rt__star[data-filled="true"] { color: #ff9f0a; }
      .lg-rt__star[data-pop="true"] { transform: scale(1.22); }

      [data-lg-badge] {
        display: inline-flex; align-items: center; gap: 6px;
        height: 28px; padding: 0 11px; border-radius: 999px;
        font-size: 12.5px; font-weight: 560; white-space: nowrap;
        background: var(--track-bg, rgba(0, 0, 0, 0.06));
        color: var(--ink, #1d1d1f);
        box-shadow: inset 0 0.75px 0 rgba(255, 255, 255, 0.24);
      }
      [data-lg-badge][data-tone="accent"] { background: rgba(0, 113, 227, 0.14); color: var(--lg-accent, #0071e3); }
      [data-lg-badge][data-tone="success"] { background: rgba(52, 199, 89, 0.15); color: #248a3d; }
      [data-lg-badge][data-tone="warning"] { background: rgba(255, 159, 10, 0.16); color: #b25000; }
      [data-lg-badge][data-tone="danger"] { background: rgba(255, 59, 48, 0.14); color: #d70015; }
      body[data-theme="dark"] [data-lg-badge][data-tone="success"] { color: #30d158; }
      body[data-theme="dark"] [data-lg-badge][data-tone="warning"] { color: #ff9f0a; }
      body[data-theme="dark"] [data-lg-badge][data-tone="danger"] { color: #ff453a; }
      .lg-bdg__dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; flex: none; }
    `;
    document.head.appendChild(s);
  }

  function mountRating(host) {
    const C = global.LGCrystal;
    if (!host || host.__lgRating || !C) return host && host.__lgRating;
    injectStyles();

    const max = Math.max(3, parseInt(host.dataset.max || '5', 10));
    let val = C.clamp(parseInt(host.dataset.value || '0', 10) || 0, 0, max);
    let dragging = false;

    host.classList.add('lg-crystal-rim');
    host.setAttribute('role', 'radiogroup');

    const stars = [];
    for (let i = 1; i <= max; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'lg-rt__star';
      btn.setAttribute('aria-label', `${i} 星`);
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.4l2.92 5.92 6.53.95-4.72 4.6 1.11 6.5L12 17.3l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.4z"/></svg>';
      stars.push(btn);
    }
    host.replaceChildren(...stars);

    const surface = C.attachGlassSurface(host, {
      bezel: 8, pxStrength: 4.8, pxCa: 1.5, blur: 2, fallbackBlur: 14, lazy: true, idleMode: 'frost', idleBlur: 10,
    });

    function sync(popIdx = 0) {
      stars.forEach((btn, i) => {
        const n = i + 1;
        btn.dataset.filled = n <= val ? 'true' : 'false';
        btn.setAttribute('aria-checked', n === val ? 'true' : 'false');
        if (n === popIdx) {
          btn.dataset.pop = 'true';
          setTimeout(() => { btn.dataset.pop = 'false'; }, 180);
        }
      });
    }

    function setVal(next, emit = false) {
      const clamped = C.clamp(next, 1, max);
      const changed = clamped !== val;
      val = clamped;
      sync(clamped);
      if (emit && changed) {
        host.dispatchEvent(new CustomEvent('lg-rating-change', { bubbles: true, detail: { value: val } }));
      }
    }

    const indexAt = (clientX) => {
      const r = host.getBoundingClientRect();
      return C.clamp(Math.ceil(((clientX - r.left - 12) / Math.max(1, r.width - 24)) * max), 1, max);
    };

    host.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true;
      try { host.setPointerCapture?.(e.pointerId); } catch (_) {}
      setVal(indexAt(e.clientX), true);
    });
    host.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      setVal(indexAt(e.clientX), true);
    });
    const end = (e) => {
      if (!dragging) return;
      dragging = false;
      try { host.releasePointerCapture?.(e.pointerId); } catch (_) {}
    };
    host.addEventListener('pointerup', end);
    host.addEventListener('pointercancel', end);

    sync();
    host.__lgRating = { get value() { return val; }, set: (v) => setVal(v, false), destroy() { surface?.destroy(); } };
    return host.__lgRating;
  }

  function mountBadge(el) {
    if (!el || el.__lgBadge) return;
    injectStyles();
    if (el.dataset.dot === 'true' && !el.querySelector('.lg-bdg__dot')) {
      const dot = document.createElement('span');
      dot.className = 'lg-bdg__dot';
      el.prepend(dot);
    }
    el.__lgBadge = true;
  }

  function mountAll(root = document) {
    Array.from(root.querySelectorAll('[data-lg-rating]')).forEach(mountRating);
    Array.from(root.querySelectorAll('[data-lg-badge]')).forEach(mountBadge);
  }

  global.LGRatingGlass = { mountRating, mountBadge, mountAll };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => mountAll());
  else mountAll();
})(window);
