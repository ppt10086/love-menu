/*
 * lg-picker-glass.js — Native iOS 26 3D Wheel Picker with Liquid Glass Selection Lens (LGCrystal Edition)
 * Usage:
 *   <div data-lg-picker data-items="08:00,08:30,09:00,09:30,10:00,10:30,11:00" data-value="2"></div>
 */
(function (global) {
  'use strict';

  const ROW_H = 36;

  function injectStyles() {
    if (document.getElementById('lg-picker-glass-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-picker-glass-styles';
    s.textContent = `
      [data-lg-picker] {
        position: relative;
        width: 100%;
        height: ${ROW_H * 5}px;
        border-radius: 20px;
        overflow: hidden;
        background: var(--track-bg, rgba(0, 0, 0, 0.04));
        border: 1px solid var(--track-border, rgba(0, 0, 0, 0.04));
        user-select: none;
        touch-action: none;
        cursor: grab;
        outline: none;
        perspective: 620px;
      }
      [data-lg-picker]:active { cursor: grabbing; }
      [data-lg-picker]:focus-visible { outline: 2px solid var(--lg-accent, #0071e3); outline-offset: 2px; }
      .lg-pk__lens {
        position: absolute;
        left: 8px;
        right: 8px;
        top: 50%;
        height: 38px;
        transform: translateY(-50%);
        border-radius: 12px;
        background: var(--lg-sh-pill-bg, rgba(0, 113, 227, 0.14));
        box-shadow: inset 0 0.75px 0 rgba(255, 255, 255, 0.24);
        pointer-events: none;
        z-index: 1;
      }
      .lg-pk__items {
        position: relative;
        height: 100%;
        z-index: 2;
        transform-style: preserve-3d;
      }
      .lg-pk__item {
        position: absolute;
        left: 0;
        right: 0;
        top: 50%;
        height: ${ROW_H}px;
        margin-top: ${-ROW_H / 2}px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 16px;
        font-weight: 500;
        font-variant-numeric: tabular-nums;
        color: var(--ink, #1d1d1f);
        cursor: pointer;
        backface-visibility: hidden;
        -webkit-font-smoothing: antialiased;
        will-change: transform, opacity;
      }
      .lg-pk__item[data-active="true"] {
        font-weight: 600;
        color: var(--lg-accent, #0071e3);
      }
    `;
    document.head.appendChild(s);
  }

  function mount(host) {
    const C = global.LGCrystal;
    if (!host || host.__lgPicker || !C) return host && host.__lgPicker;
    injectStyles();

    const items = (host.dataset.items || '08:00,08:30,09:00,09:30,10:00,10:30,11:00')
      .split(',').map((t) => t.trim()).filter(Boolean);
    if (!items.length) return null;

    let activeIdx = C.clamp(parseInt(host.dataset.value || '0', 10) || 0, 0, items.length - 1);
    let pos = activeIdx;
    let tPos = activeIdx;
    let vPos = 0;
    let raf = 0;
    let lastTime = 0;
    let dragging = false;
    let moved = false;
    let pointerId = -1;
    let startY = 0;
    let startPos = activeIdx;
    let lastY = 0;
    let lastT = 0;
    let dragVel = 0;
    let hovered = false;

    host.setAttribute('role', 'listbox');
    host.setAttribute('tabindex', '0');

    const lens = document.createElement('span');
    lens.className = 'lg-pk__lens lg-crystal-rim';
    lens.setAttribute('aria-hidden', 'true');

    const list = document.createElement('div');
    list.className = 'lg-pk__items';
    const rowEls = items.map((label, i) => {
      const el = document.createElement('div');
      el.className = 'lg-pk__item';
      el.setAttribute('role', 'option');
      el.textContent = label;
      el.addEventListener('click', () => { if (!moved) select(i, true); });
      list.appendChild(el);
      return el;
    });

    host.replaceChildren(lens, list);
    const lensSurface = C.attachGlassSurface(lens, {
      bezel: 7, pxStrength: 3.5, pxCa: 1.0, blur: 0, fallbackBlur: 0, active: false, idleMode: 'none',
    });

    function render() {
      const nearest = C.clamp(Math.round(pos), 0, items.length - 1);
      for (let i = 0; i < rowEls.length; i++) {
        const d = i - pos;
        const absD = Math.abs(d);
        const el = rowEls[i];
        if (absD > 3.2) {
          el.style.visibility = 'hidden';
          continue;
        }
        el.style.visibility = 'visible';
        const angle = C.clamp(d * 22, -72, 72);
        const ty = d * ROW_H;
        const scale = C.clamp(1 - absD * 0.08, 0.72, 1);
        const opacity = C.clamp(1 - absD * 0.28, 0.14, 1);
        el.style.transform = `translate3d(0, ${ty.toFixed(2)}px, 0) rotateX(${(-angle).toFixed(1)}deg) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        el.dataset.active = i === nearest ? 'true' : 'false';
        el.setAttribute('aria-selected', i === nearest ? 'true' : 'false');
      }
    }

    function tick(now) {
      let rem = Math.min(0.08, (now - lastTime) / 1000 || 1 / 60);
      lastTime = now;
      while (rem > 1e-6) {
        const dt = Math.min(1 / 120, rem);
        const k = dragging ? 620 : 280;
        const c = dragging ? 42 : 24;
        vPos += (-k * (pos - tPos) - c * vPos) * dt;
        pos += vPos * dt;
        rem -= dt;
      }
      if (!dragging && Math.abs(pos - tPos) < 0.002 && Math.abs(vPos) < 0.01) {
        pos = tPos; vPos = 0; raf = 0; render();
        if (!hovered) lensSurface?.setActive(false);
        return;
      }
      render();
      raf = requestAnimationFrame(tick);
    }

    const wake = () => {
      lensSurface?.setActive(true);
      if (C.isReducedMotion()) { pos = tPos; vPos = 0; render(); return; }
      if (!raf) { lastTime = performance.now(); raf = requestAnimationFrame(tick); }
    };

    function select(idx, emit = false) {
      const next = C.clamp(idx, 0, items.length - 1);
      const changed = next !== activeIdx;
      activeIdx = next;
      tPos = next;
      wake();
      if (emit && changed) {
        host.dispatchEvent(new CustomEvent('lg-picker-change', {
          bubbles: true,
          detail: { index: activeIdx, value: items[activeIdx] },
        }));
      }
    }

    host.addEventListener('pointerenter', () => { hovered = true; lensSurface?.setActive(true); }, { passive: true });
    host.addEventListener('pointerleave', () => { hovered = false; if (!dragging && !raf) lensSurface?.setActive(false); }, { passive: true });

    host.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      dragging = true; moved = false; pointerId = e.pointerId;
      startY = lastY = e.clientY; startPos = pos; lastT = performance.now(); dragVel = 0;
      host.focus({ preventScroll: true });
    });

    host.addEventListener('pointermove', (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const now = performance.now();
      const dy = e.clientY - startY;
      if (!moved && Math.abs(dy) > 4) {
        moved = true;
        try { host.setPointerCapture?.(e.pointerId); } catch (_) {}
      }
      if (moved) {
        const dt = Math.max(0.008, (now - lastT) / 1000);
        dragVel = C.lerp(dragVel, -(e.clientY - lastY) / dt / ROW_H, 0.35);
        lastY = e.clientY; lastT = now;
        let next = startPos - dy / ROW_H;
        if (next < 0) next = C.rubberBand(next * ROW_H, 24) / ROW_H;
        else if (next > items.length - 1) next = items.length - 1 + C.rubberBand((next - (items.length - 1)) * ROW_H, 24) / ROW_H;
        tPos = next;
        wake();
      }
    });

    const end = (e) => {
      if (!dragging || e.pointerId !== pointerId) return;
      const wasMoved = moved;
      dragging = false; pointerId = -1;
      if (wasMoved) {
        try { host.releasePointerCapture?.(e.pointerId); } catch (_) {}
        const target = Math.round(tPos + C.clamp(dragVel * 0.16, -2.5, 2.5));
        select(target, true);
        setTimeout(() => { moved = false; }, 60);
      }
    };
    host.addEventListener('pointerup', end);
    host.addEventListener('pointercancel', end);

    host.addEventListener('wheel', (e) => {
      e.preventDefault();
      select(activeIdx + (e.deltaY > 0 ? 1 : -1), true);
    }, { passive: false });

    host.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); select(activeIdx + 1, true); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); select(activeIdx - 1, true); }
    });

    render();
    const api = {
      get index() { return activeIdx; },
      get value() { return items[activeIdx]; },
      select,
      destroy() { if (raf) cancelAnimationFrame(raf); lensSurface?.destroy(); },
    };
    host.__lgPicker = api;
    return api;
  }

  global.LGPickerGlass = { mount, mountAll: (root = document) => Array.from(root.querySelectorAll('[data-lg-picker]')).forEach(mount) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => global.LGPickerGlass.mountAll());
  else global.LGPickerGlass.mountAll();
})(window);
