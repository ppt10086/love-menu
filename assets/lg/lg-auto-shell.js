/*
 * lg-auto-shell.js v5 — iOS 26 Draggable Liquid Glass Capsule (Single-Layer Zero-Flash Edition)
 * One real text layer (z-index: 2) over one moving blue glass pill (z-index: 1).
 * Zero duplicate mirrored text, zero data-lg-settled toggling, zero SVG filter flash.
 */
(function (global) {
  'use strict';

  const ITEM_SELECTOR = ':scope > button, :scope > label, :scope > a, :scope > [data-lg-item]';

  function injectStyles() {
    if (document.getElementById('lg-auto-shell-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-auto-shell-styles';
    s.textContent = `
      [data-lg-shell] {
        position: relative;
        touch-action: pan-y;
        -webkit-tap-highlight-color: transparent;
        user-select: none;
        overflow: visible;
      }
      [data-lg-shell] > :not(.lg-sh__shell):not(.lg-sh__lens) {
        position: relative;
        z-index: 2;
        -webkit-font-smoothing: antialiased;
        backface-visibility: hidden;
        transform: translateZ(0);
        transition: color 0.16s ease;
      }
      [data-lg-shell] > [data-lg-focused="true"] {
        color: var(--lg-shell-ink, #0071e3) !important;
      }
      .lg-sh__lens {
        --lg-pill-b: 1;
        --lg-pill-s: 1;
        position: absolute;
        left: 0;
        top: 0;
        box-sizing: border-box;
        padding: 8px;
        border-radius: 999px;
        pointer-events: none;
        z-index: 3;
        background: transparent;
        opacity: 0;
        -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        -webkit-mask-composite: xor;
        mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        mask-composite: exclude;
      }
      .lg-sh__shell {
        --lg-lift: 0;
        --lg-hx: 50%;
        --lg-hy: 0%;
        position: absolute;
        left: 0;
        top: 0;
        pointer-events: none;
        z-index: 1;
        border-radius: 999px;
        background: var(--lg-sh-pill-bg, rgba(0, 113, 227, 0.14));
        box-shadow:
          0 calc(2px + var(--lg-lift) * 6px) calc(8px + var(--lg-lift) * 14px) rgba(15, 23, 42, calc(0.08 + var(--lg-lift) * 0.10)),
          inset 0 0.75px 0 rgba(255, 255, 255, calc(0.38 + var(--lg-lift) * 0.18)),
          inset 0 -0.5px 0 rgba(255, 255, 255, calc(0.15 + var(--lg-lift) * 0.08));
      }
      .lg-sh__shell::before {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        padding: 1px;
        background:
          radial-gradient(64px 36px at var(--lg-hx) var(--lg-hy), rgba(255,255,255,calc(0.44 + var(--lg-lift)*0.20)), transparent 78%),
          linear-gradient(180deg, rgba(255,255,255,0.46) 0%, rgba(255,255,255,0.12) 42%, rgba(255,255,255,0.08) 68%, rgba(255,255,255,0.26) 100%);
        -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        -webkit-mask-composite: xor;
        mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        mask-composite: exclude;
        opacity: var(--lg-rim-k, 1);
        pointer-events: none;
      }
    `;
    document.head.appendChild(s);
  }

  function mount(container) {
    const C = global.LGCrystal;
    if (!container || container.__lgAutoShell || !C) return container && container.__lgAutoShell;
    injectStyles();

    const items = Array.from(container.querySelectorAll(ITEM_SELECTOR));
    if (!items.length) return null;

    const shellEl = document.createElement('span');
    shellEl.className = 'lg-sh__shell';
    shellEl.setAttribute('aria-hidden', 'true');

    const lensEl = document.createElement('span');
    lensEl.className = 'lg-sh__lens';
    lensEl.setAttribute('aria-hidden', 'true');

    container.prepend(shellEl);
    container.append(lensEl);

    let cachedRect = null;
    let cachedMetrics = [];

    function syncMetrics() {
      const cr = container.getBoundingClientRect();
      cachedRect = cr;
      const ox = cr.left + container.clientLeft;
      const oy = cr.top + container.clientTop;
      cachedMetrics = items.map((item) => {
        const ir = item.getBoundingClientRect();
        return { x: ir.left - ox, y: ir.top - oy, w: ir.width, h: ir.height };
      });
    }
    syncMetrics();

    let activeIndex = items.findIndex((el) =>
      el.getAttribute('aria-checked') === 'true' || el.getAttribute('aria-current') === 'page' ||
      (el.hasAttribute('data-active') && el.dataset.active !== 'false')
    );
    if (activeIndex < 0) activeIndex = 0;

    const pillSurface = C.attachGlassSurface(lensEl, {
      bezel: 8, pxStrength: 0, pxCa: 0, blur: 0, brightVar: '--lg-pill-b', satVar: '--lg-pill-s', fallbackBlur: 0, active: false, idleMode: 'none',
    });

    const state = {
      x: 0, y: 0, w: 0, h: 0, tx: 0, ty: 0, tw: 0, th: 0,
      vx: 0, vy: 0, vw: 0, vh: 0, lift: 0, tLift: 0, vLift: 0,
      squish: 0, vSquish: 0, hx: 50, hy: 0, lastStr: -1, lastCa: -1, raf: 0, lastTime: 0,
    };
    const drag = { active: false, moved: false, pointerId: -1, downIndex: -1, startX: 0, lastX: 0, lastT: 0, vx: 0, grabOffsetX: 0, suppressClick: false };

    function widthAt(pos, metrics) {
      if (metrics.length < 2) return metrics[0].w;
      if (pos <= metrics[0].x) return metrics[0].w;
      if (pos >= metrics[metrics.length - 1].x) return metrics[metrics.length - 1].w;
      let i = 0;
      while (i < metrics.length - 2 && pos > metrics[i + 1].x) i++;
      return C.lerp(metrics[i].w, metrics[i + 1].w, C.clamp((pos - metrics[i].x) / (metrics[i + 1].x - metrics[i].x || 1), 0, 1));
    }
    function nearestByCenter(cx, metrics) {
      let best = activeIndex, bestD = Infinity;
      for (let i = 0; i < metrics.length; i++) {
        const d = Math.abs(cx - (metrics[i].x + metrics[i].w / 2));
        if (d < bestD) { bestD = d; best = i; }
      }
      return best;
    }
    const setFocused = (idx) => items.forEach((el, i) => { el.dataset.lgFocused = i === idx ? 'true' : 'false'; });

    function applyGeometry() {
      const flight = C.clamp(Math.abs(state.vx) / 900, 0, 1);
      const liftV = C.clamp(Math.max(state.lift, flight * 0.72), 0, 1);
      const stretchX = C.clamp(Math.abs(state.vx) * 0.018, 0, 16);
      const w = Math.max(24, state.w + stretchX + state.lift * 8 + state.squish * 3.0);
      const h = Math.max(22, state.h - stretchX * 0.20 + state.lift * 5 - state.squish * 1.8);
      const x = state.x - (w - state.w) / 2 + C.clamp(state.vx * 0.004, -3, 3);
      const y = state.y - (h - state.h) / 2;
      const r = h / 2;

      const tf = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      shellEl.style.width = `${w.toFixed(2)}px`;
      shellEl.style.height = `${h.toFixed(2)}px`;
      shellEl.style.borderRadius = `${r.toFixed(2)}px`;
      shellEl.style.transform = tf;
      shellEl.style.setProperty('--lg-lift', liftV.toFixed(3));
      shellEl.style.setProperty('--lg-hx', `${state.hx.toFixed(1)}%`);
      shellEl.style.setProperty('--lg-hy', `${state.hy.toFixed(1)}%`);
      shellEl.style.setProperty('--lg-rim-k', C.sizeRimFactor(w, h).toFixed(3));

      lensEl.style.width = `${w.toFixed(2)}px`;
      lensEl.style.height = `${h.toFixed(2)}px`;
      lensEl.style.borderRadius = `${r.toFixed(2)}px`;
      lensEl.style.transform = tf;
      lensEl.style.opacity = C.smoothstep(0.03, 0.28, liftV).toFixed(3);
      if (pillSurface?.isActive()) {
        const strPx = Number((liftV * 7.2).toFixed(2));
        const caPx = Number((liftV * 2.8).toFixed(2));
        if (Math.abs(strPx - state.lastStr) >= 0.08 || Math.abs(caPx - state.lastCa) >= 0.04) {
          pillSurface.setScales(strPx, caPx);
          state.lastStr = strPx; state.lastCa = caPx;
        }
      }
    }

    function integrate(dt) {
      const kP = drag.active && drag.moved ? 760 : 340;
      const cP = drag.active && drag.moved ? 48 : 23;
      const kS = drag.active && drag.moved ? 640 : 380;
      const cS = drag.active && drag.moved ? 42 : 26;
      state.vx += (-kP * (state.x - state.tx) - cP * state.vx) * dt;
      state.vy += (-kP * (state.y - state.ty) - cP * state.vy) * dt;
      state.x += state.vx * dt; state.y += state.vy * dt;
      state.vw += (-kS * (state.w - state.tw) - cS * state.vw) * dt;
      state.vh += (-kS * (state.h - state.th) - cS * state.vh) * dt;
      state.w += state.vw * dt; state.h += state.vh * dt;
      state.vLift += (-480 * (state.lift - state.tLift) - 26 * state.vLift) * dt;
      state.lift += state.vLift * dt;
      state.vSquish += (-520 * state.squish - 19 * state.vSquish) * dt;
      state.squish += state.vSquish * dt;
    }

    function tick(now) {
      let rem = Math.min(0.08, (now - state.lastTime) / 1000 || 1 / 60);
      state.lastTime = now;
      while (rem > 1e-6) { const dt = Math.min(1 / 120, rem); integrate(dt); rem -= dt; }
      if (Math.abs(state.x - state.tx) < 0.05 && Math.abs(state.vx) < 0.25 && Math.abs(state.lift - state.tLift) < 0.004 && Math.abs(state.vLift) < 0.02 && Math.abs(state.squish) < 0.004 && Math.abs(state.vSquish) < 0.02) {
        state.x = state.tx; state.y = state.ty; state.w = state.tw; state.h = state.th;
        state.vx = state.vy = state.vw = state.vh = state.vLift = state.squish = state.vSquish = 0;
        state.lift = state.tLift; state.raf = 0;
        applyGeometry();
        if (!drag.active) pillSurface?.setActive(false);
        return;
      }
      applyGeometry(); state.raf = requestAnimationFrame(tick);
    }
    const wake = () => {
      pillSurface?.setActive(true);
      if (!state.raf) { state.lastTime = performance.now(); state.raf = requestAnimationFrame(tick); }
    };

    function select(idx, { immediate = false, emit = false, impulseX = 0, squishImpulse = 0 } = {}) {
      if (idx < 0 || idx >= items.length) return;
      const changed = idx !== activeIndex;
      activeIndex = idx; setFocused(idx);
      const m = cachedMetrics[idx] || (syncMetrics(), cachedMetrics[idx]);
      state.tx = m.x; state.ty = m.y; state.tw = m.w; state.th = m.h;
      if (immediate || C.isReducedMotion()) {
        if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
        state.x = m.x; state.y = m.y; state.w = m.w; state.h = m.h;
        state.vx = state.vy = state.vw = state.vh = state.vLift = state.squish = state.vSquish = 0;
        state.lift = state.tLift; applyGeometry();
        if (!drag.active) pillSurface?.setActive(false);
      } else {
        if (impulseX) state.vx += impulseX;
        state.vSquish += squishImpulse || (changed ? 0 : 2.0);
        wake();
      }
      if (emit && changed) {
        const el = items[idx];
        container.dispatchEvent(new CustomEvent('lg-change', { bubbles: true, detail: { index: idx, value: el.value || el.dataset.value || el.textContent.trim(), item: el } }));
      }
    }

    function updateSpotFromRect(clientX, clientY, cr) {
      if (!cr) return;
      state.hx = C.clamp(((clientX - (cr.left + container.clientLeft) - state.x) / Math.max(1, state.w)) * 100, 10, 90);
      state.hy = C.clamp(((clientY - (cr.top + container.clientTop) - state.y) / Math.max(1, state.h)) * 100, 10, 90);
    }

    container.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      syncMetrics();
      const cr = cachedRect;
      const px = e.clientX - (cr.left + container.clientLeft);
      const hitEl = e.target.closest(ITEM_SELECTOR);
      const hitIdx = hitEl && hitEl.parentElement === container ? items.indexOf(hitEl) : -1;
      drag.active = true; drag.moved = false; drag.pointerId = e.pointerId;
      drag.downIndex = hitIdx >= 0 ? hitIdx : nearestByCenter(px, cachedMetrics);
      drag.startX = px; drag.lastX = px; drag.lastT = performance.now(); drag.vx = 0; drag.suppressClick = false;
      drag.grabOffsetX = (px >= state.x && px <= state.x + state.w) ? px - state.x : cachedMetrics[drag.downIndex].w / 2;
      updateSpotFromRect(e.clientX, e.clientY, cr);
      state.tLift = 1; state.vSquish += 1.5; wake();
    });

    container.addEventListener('pointermove', (e) => {
      if (!drag.active || e.pointerId !== drag.pointerId) return;
      const cr = cachedRect;
      if (!cr) return;
      updateSpotFromRect(e.clientX, e.clientY, cr);
      const px = e.clientX - (cr.left + container.clientLeft);
      const now = performance.now();
      drag.vx = C.lerp(drag.vx, (px - drag.lastX) / Math.max(0.004, (now - drag.lastT) / 1000), 0.35);
      drag.lastX = px; drag.lastT = now;
      if (!drag.moved && Math.abs(px - drag.startX) > 4) {
        drag.moved = true;
        try { container.setPointerCapture?.(e.pointerId); } catch (_) {}
      }
      if (drag.moved) {
        const metrics = cachedMetrics;
        let nextX = px - drag.grabOffsetX;
        const minX = metrics[0].x, maxX = metrics[metrics.length - 1].x;
        if (nextX < minX) nextX = minX + C.rubberBand(nextX - minX);
        else if (nextX > maxX) nextX = maxX + C.rubberBand(nextX - maxX);
        state.tx = nextX; state.tw = widthAt(nextX, metrics); state.ty = metrics[0].y; state.th = metrics[0].h;
        setFocused(nearestByCenter(nextX + state.tw / 2, metrics));
        wake();
      }
    });

    container.addEventListener('pointerup', (e) => {
      if (!drag.active || e.pointerId !== drag.pointerId) return;
      const wasMoved = drag.moved, downIdx = drag.downIndex;
      const releaseVx = C.clamp(drag.vx * 0.35, -800, 800);
      drag.active = false; drag.moved = false; drag.pointerId = -1; drag.downIndex = -1;
      if (wasMoved) { try { container.releasePointerCapture?.(e.pointerId); } catch (_) {} }
      state.tLift = 0; drag.suppressClick = true; setTimeout(() => { drag.suppressClick = false; }, 80);
      if (wasMoved) {
        select(nearestByCenter(state.tx + state.tw / 2 + drag.vx * 0.08, cachedMetrics), { emit: true, impulseX: releaseVx, squishImpulse: 1.6 });
      } else if (downIdx >= 0) {
        const dir = downIdx > activeIndex ? 1 : downIdx < activeIndex ? -1 : 0;
        select(downIdx, { emit: true, impulseX: dir * 130, squishImpulse: dir ? 1.1 : 2.0 });
      } else wake();
    });

    container.addEventListener('pointercancel', () => { drag.active = false; drag.moved = false; drag.pointerId = -1; state.tLift = 0; select(activeIndex); });
    container.addEventListener('click', (e) => { if (drag.suppressClick) { e.preventDefault(); e.stopPropagation(); drag.suppressClick = false; } }, true);
    items.forEach((el, idx) => el.addEventListener('click', () => { if (!drag.suppressClick) select(idx, { emit: true }); }));
    container.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = (activeIndex + step + items.length) % items.length;
      select(next, { emit: true }); items[next].focus();
    });

    const ro = new ResizeObserver(() => { syncMetrics(); select(activeIndex, { immediate: true }); });
    ro.observe(container);
    document.fonts?.ready.then(() => { syncMetrics(); select(activeIndex, { immediate: true }); });

    select(activeIndex, { immediate: true });
    container.__lgAutoShell = { select, refresh: () => { syncMetrics(); applyGeometry(); }, destroy() { if (state.raf) cancelAnimationFrame(state.raf); ro.disconnect(); pillSurface?.destroy(); } };
    return container.__lgAutoShell;
  }

  global.LGAutoShell = { mount, mountAll: (root = document) => Array.from(root.querySelectorAll('[data-lg-shell]')).forEach(mount), refreshAll: () => {} };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => global.LGAutoShell.mountAll());
  else global.LGAutoShell.mountAll();
})(window);
