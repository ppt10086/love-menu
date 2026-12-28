/*
 * lg-tabbar-glass.js — Native iOS 26 Floating Bottom Glass Menu Bar (Single-Layer Zero-Flash Edition)
 * Keeps LGCrystal rainbow refraction on outer .lg-tb__bg; one real text layer (z-index: 2) over one
 * moving blue glass pill (z-index: 1). Zero duplicate mirrored text, zero data-lg-settled toggling.
 */
(function (global) {
  'use strict';

  function injectStyles() {
    if (document.getElementById('lg-tabbar-glass-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-tabbar-glass-styles';
    s.textContent = `
      [data-lg-tabbar] {
        --lg-bar-hx: 50%;
        --lg-bar-hy: 0%;
        position: relative;
        isolation: isolate;
        display: inline-flex;
        align-items: center;
        gap: 2px;
        padding: 6px;
        border-radius: 999px;
        background: transparent;
        overflow: visible;
        user-select: none;
        touch-action: pan-y;
        -webkit-tap-highlight-color: transparent;
        cursor: grab;
      }
      [data-lg-tabbar]:active { cursor: grabbing; }

      .lg-tb__bg {
        position: absolute;
        inset: 0;
        border-radius: 999px;
        pointer-events: none;
        z-index: 0;
        background: var(--lg-tb-tint, rgba(255, 255, 255, 0.18));
        box-shadow:
          0 14px 36px rgba(15, 23, 42, 0.14),
          0 2px 8px rgba(15, 23, 42, 0.06),
          inset 0 1px 0 var(--lg-tb-top-rim, rgba(255, 255, 255, 0.44)),
          inset 0 -0.5px 0 var(--lg-tb-bottom-rim, rgba(255, 255, 255, 0.18));
      }
      .lg-tb__bg::before {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        padding: 1px;
        background:
          radial-gradient(120px 60px at var(--lg-bar-hx) var(--lg-bar-hy), var(--lg-tb-glint, rgba(255,255,255,0.56)), transparent 72%),
          linear-gradient(180deg, var(--lg-tb-rim-top, rgba(255,255,255,0.54)) 0%, rgba(255,255,255,0.13) 38%, rgba(255,255,255,0.08) 66%, var(--lg-tb-rim-bot, rgba(255,255,255,0.28)) 100%);
        -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        -webkit-mask-composite: xor;
        mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        mask-composite: exclude;
        pointer-events: none;
      }

      .lg-tb__pill-shell {
        --lg-lift: 0;
        --lg-hx: 50%;
        --lg-hy: 0%;
        position: absolute;
        left: 0;
        top: 0;
        pointer-events: none;
        z-index: 1;
        border-radius: 999px;
        background: var(--lg-tb-pill-bg, rgba(0, 113, 227, 0.16));
        box-shadow:
          0 calc(3px + var(--lg-lift) * 7px) calc(12px + var(--lg-lift) * 16px) rgba(15, 23, 42, calc(0.10 + var(--lg-lift) * 0.12)),
          inset 0 0.75px 0 rgba(255, 255, 255, calc(0.38 + var(--lg-lift) * 0.18)),
          inset 0 -0.5px 0 rgba(255, 255, 255, calc(0.16 + var(--lg-lift) * 0.08));
      }
      .lg-tb__pill-shell::before {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        padding: 1px;
        background:
          radial-gradient(70px 44px at var(--lg-hx) var(--lg-hy), rgba(255,255,255,calc(0.46 + var(--lg-lift)*0.20)), transparent 76%),
          linear-gradient(180deg, rgba(255,255,255,0.48) 0%, rgba(255,255,255,0.12) 40%, rgba(255,255,255,0.08) 68%, rgba(255,255,255,0.28) 100%);
        -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        -webkit-mask-composite: xor;
        mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        mask-composite: exclude;
        opacity: var(--lg-rim-k, 1);
        pointer-events: none;
      }

      .lg-tb__pill-lens {
        --lg-pill-b: 1;
        --lg-pill-s: 1;
        position: absolute;
        left: 0;
        top: 0;
        box-sizing: border-box;
        padding: 9px;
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

      [data-lg-tabbar] > button {
        position: relative;
        z-index: 2;
        display: inline-flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 3px;
        height: 58px;
        min-width: 78px;
        padding: 0 15px;
        border: 0;
        border-radius: 999px;
        background: transparent;
        color: var(--lg-tb-ink, rgba(29, 29, 31, 0.84));
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: -0.01em;
        white-space: nowrap;
        cursor: inherit;
        text-shadow: var(--lg-tb-text-shadow, none);
        -webkit-font-smoothing: antialiased;
        backface-visibility: hidden;
        transform: translateZ(0);
        transition: color 0.16s ease;
      }
      [data-lg-tabbar] > button[data-lg-focused="true"] {
        color: var(--lg-tb-active, #0071e3) !important;
      }
      [data-lg-tabbar] > button svg { width: 22px; height: 22px; flex: none; }
      [data-lg-tabbar] > button:focus-visible { outline: 2px solid var(--lg-tb-active, #0071e3); outline-offset: -2px; }
    `;
    document.head.appendChild(s);
  }

  function mount(host) {
    const C = global.LGCrystal;
    if (!host || host.__lgTabbar || !C) return host && host.__lgTabbar;
    injectStyles();

    const items = Array.from(host.querySelectorAll(':scope > button'));
    if (!items.length) return null;

    const bgEl = document.createElement('span');
    bgEl.className = 'lg-tb__bg';
    bgEl.setAttribute('aria-hidden', 'true');

    const pillShellEl = document.createElement('span');
    pillShellEl.className = 'lg-tb__pill-shell';
    pillShellEl.setAttribute('aria-hidden', 'true');

    const pillLensEl = document.createElement('span');
    pillLensEl.className = 'lg-tb__pill-lens';
    pillLensEl.setAttribute('aria-hidden', 'true');

    host.prepend(bgEl, pillShellEl);
    host.append(pillLensEl);

    let cachedRect = null;
    let cachedMetrics = [];

    function syncMetrics() {
      const cr = host.getBoundingClientRect();
      cachedRect = cr;
      const ox = cr.left + host.clientLeft;
      const oy = cr.top + host.clientTop;
      cachedMetrics = items.map((btn) => {
        const ir = btn.getBoundingClientRect();
        return { x: ir.left - ox, y: ir.top - oy, w: ir.width, h: ir.height };
      });
    }
    syncMetrics();

    let activeIndex = items.findIndex((el) =>
      (el.hasAttribute('data-active') && el.dataset.active !== 'false') ||
      el.getAttribute('aria-current') === 'page'
    );
    if (activeIndex < 0) activeIndex = 0;

    const bgSurface = C.attachGlassSurface(bgEl, {
      bezel: 14, pxStrength: 8.5, pxCa: 2.2, blur: 1.8, brightVar: '--lg-tb-bright', satVar: '--lg-tb-sat', fallbackBlur: 18,
    });
    const pillSurface = C.attachGlassSurface(pillLensEl, {
      bezel: 9, pxStrength: 0, pxCa: 0, blur: 0, brightVar: '--lg-pill-b', satVar: '--lg-pill-s', fallbackBlur: 0, active: false, idleMode: 'none',
    });

    const state = {
      x: 0, y: 0, w: 0, h: 0, tx: 0, ty: 0, tw: 0, th: 0,
      vx: 0, vy: 0, vw: 0, vh: 0,
      lift: 0, tLift: 0, vLift: 0, squish: 0, vSquish: 0,
      hx: 50, hy: 0, barHx: 50, barHy: 0, lastStr: -1, lastCa: -1, raf: 0, lastTime: 0,
    };
    const drag = { active: false, moved: false, pointerId: -1, downIndex: -1, startX: 0, lastX: 0, lastT: 0, vx: 0, grabOffsetX: 0, suppressClick: false };

    function nearestByCenter(cx, metrics) {
      let best = activeIndex, bestD = Infinity;
      for (let i = 0; i < metrics.length; i++) {
        const d = Math.abs(cx - (metrics[i].x + metrics[i].w / 2));
        if (d < bestD) { bestD = d; best = i; }
      }
      return best;
    }
    function setFocused(idx) {
      items.forEach((el, i) => {
        el.dataset.lgFocused = i === idx ? 'true' : 'false';
        if (i === idx) el.setAttribute('aria-current', 'page');
        else el.removeAttribute('aria-current');
      });
    }

    function applyGeometry() {
      const flight = C.clamp(Math.abs(state.vx) / 950, 0, 1);
      const liftVisual = C.clamp(Math.max(state.lift, flight * 0.72), 0, 1);
      const stretchX = C.clamp(Math.abs(state.vx) * 0.020, 0, 18);
      const w = Math.max(40, state.w + stretchX + state.lift * 10 + state.squish * 3.6);
      const h = Math.max(36, state.h - stretchX * 0.22 + state.lift * 7 - state.squish * 2.2);
      const x = state.x - (w - state.w) / 2 + C.clamp(state.vx * 0.004, -3.5, 3.5);
      const y = state.y - (h - state.h) / 2;
      const r = h / 2;

      const tf = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`;
      pillShellEl.style.width = `${w.toFixed(2)}px`;
      pillShellEl.style.height = `${h.toFixed(2)}px`;
      pillShellEl.style.borderRadius = `${r.toFixed(2)}px`;
      pillShellEl.style.transform = tf;
      pillShellEl.style.setProperty('--lg-lift', liftVisual.toFixed(3));
      pillShellEl.style.setProperty('--lg-hx', `${state.hx.toFixed(1)}%`);
      pillShellEl.style.setProperty('--lg-hy', `${state.hy.toFixed(1)}%`);
      pillShellEl.style.setProperty('--lg-rim-k', C.sizeRimFactor(w, h).toFixed(3));
      host.style.setProperty('--lg-bar-hx', `${state.barHx.toFixed(1)}%`);
      host.style.setProperty('--lg-bar-hy', `${state.barHy.toFixed(1)}%`);

      pillLensEl.style.width = `${w.toFixed(2)}px`;
      pillLensEl.style.height = `${h.toFixed(2)}px`;
      pillLensEl.style.borderRadius = `${r.toFixed(2)}px`;
      pillLensEl.style.transform = tf;
      pillLensEl.style.opacity = C.smoothstep(0.03, 0.28, liftVisual).toFixed(3);
      if (pillSurface?.isActive()) {
        const strPx = Number((liftVisual * 8.2).toFixed(2));
        const caPx = Number((liftVisual * 3.2).toFixed(2));
        if (Math.abs(strPx - state.lastStr) >= 0.08 || Math.abs(caPx - state.lastCa) >= 0.04) {
          pillSurface.setScales(strPx, caPx);
          state.lastStr = strPx; state.lastCa = caPx;
        }
      }
    }

    function integrate(dt) {
      const kP = drag.active && drag.moved ? 780 : 340;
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
      if (Math.abs(state.x - state.tx) < 0.05 && Math.abs(state.y - state.ty) < 0.05 && Math.abs(state.vx) < 0.25 && Math.abs(state.lift - state.tLift) < 0.004 && Math.abs(state.vLift) < 0.02 && Math.abs(state.squish) < 0.004 && Math.abs(state.vSquish) < 0.02) {
        state.x = state.tx; state.y = state.ty; state.w = state.tw; state.h = state.th;
        state.vx = state.vy = state.vw = state.vh = state.vLift = state.squish = state.vSquish = 0;
        state.lift = state.tLift; state.raf = 0;
        applyGeometry();
        if (!drag.active) pillSurface?.setActive(false);
        return;
      }
      applyGeometry();
      state.raf = requestAnimationFrame(tick);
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
        state.vSquish += squishImpulse || (changed ? 0 : 2.2);
        wake();
      }
      if (emit && changed) {
        const el = items[idx];
        const label = el.querySelector('span')?.textContent.trim() || el.textContent.trim();
        host.dispatchEvent(new CustomEvent('lg-tabbar-change', { bubbles: true, detail: { index: idx, value: el.value || label, label, item: el } }));
      }
    }

    function updateSpotFromRect(clientX, clientY, cr) {
      if (!cr) return;
      state.barHx = C.clamp(((clientX - cr.left) / Math.max(1, cr.width)) * 100, 6, 94);
      state.barHy = C.clamp(((clientY - cr.top) / Math.max(1, cr.height)) * 100, 6, 94);
      state.hx = C.clamp(((clientX - (cr.left + host.clientLeft) - state.x) / Math.max(1, state.w)) * 100, 10, 90);
      state.hy = C.clamp(((clientY - (cr.top + host.clientTop) - state.y) / Math.max(1, state.h)) * 100, 10, 90);
    }

    host.addEventListener('pointermove', (e) => {
      if (!drag.active || e.pointerId !== drag.pointerId) return;
      const cr = cachedRect;
      if (!cr) return;
      updateSpotFromRect(e.clientX, e.clientY, cr);
      const px = e.clientX - (cr.left + host.clientLeft);
      const now = performance.now();
      drag.vx = C.lerp(drag.vx, (px - drag.lastX) / Math.max(0.004, (now - drag.lastT) / 1000), 0.35);
      drag.lastX = px; drag.lastT = now;
      if (!drag.moved && Math.abs(px - drag.startX) > 4) {
        drag.moved = true;
        try { host.setPointerCapture?.(e.pointerId); } catch (_) {}
      }
      if (drag.moved) {
        const metrics = cachedMetrics;
        let nextX = px - drag.grabOffsetX;
        const minX = metrics[0].x, maxX = metrics[metrics.length - 1].x;
        if (nextX < minX) nextX = minX + C.rubberBand(nextX - minX);
        else if (nextX > maxX) nextX = maxX + C.rubberBand(nextX - maxX);
        state.tx = nextX; state.tw = metrics[0].w; state.ty = metrics[0].y; state.th = metrics[0].h;
        setFocused(nearestByCenter(nextX + state.tw / 2, metrics));
        wake();
      }
    });

    host.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      syncMetrics();
      const cr = cachedRect;
      const px = e.clientX - (cr.left + host.clientLeft);
      const hitEl = e.target.closest('button');
      const hitIdx = hitEl && hitEl.parentElement === host ? items.indexOf(hitEl) : -1;
      drag.active = true; drag.moved = false; drag.pointerId = e.pointerId;
      drag.downIndex = hitIdx >= 0 ? hitIdx : nearestByCenter(px, cachedMetrics);
      drag.startX = px; drag.lastX = px; drag.lastT = performance.now(); drag.vx = 0; drag.suppressClick = false;
      drag.grabOffsetX = (px >= state.x && px <= state.x + state.w) ? px - state.x : cachedMetrics[drag.downIndex].w / 2;
      updateSpotFromRect(e.clientX, e.clientY, cr);
      state.tLift = 1; state.vSquish += 1.6; wake();
    });

    host.addEventListener('pointerup', (e) => {
      if (!drag.active || e.pointerId !== drag.pointerId) return;
      const wasMoved = drag.moved, downIdx = drag.downIndex;
      const releaseVx = C.clamp(drag.vx * 0.35, -800, 800);
      drag.active = false; drag.moved = false; drag.pointerId = -1; drag.downIndex = -1;
      if (wasMoved) { try { host.releasePointerCapture?.(e.pointerId); } catch (_) {} }
      state.tLift = 0; drag.suppressClick = true; setTimeout(() => { drag.suppressClick = false; }, 80);
      if (wasMoved) {
        select(nearestByCenter(state.tx + state.tw / 2 + drag.vx * 0.08, cachedMetrics), { emit: true, impulseX: releaseVx, squishImpulse: 1.8 });
      } else if (downIdx >= 0) {
        const dir = downIdx > activeIndex ? 1 : downIdx < activeIndex ? -1 : 0;
        select(downIdx, { emit: true, impulseX: dir * 140, squishImpulse: dir ? 1.2 : 2.2 });
      } else wake();
    });

    host.addEventListener('pointercancel', () => { drag.active = false; drag.moved = false; drag.pointerId = -1; state.tLift = 0; select(activeIndex); });
    host.addEventListener('click', (e) => { if (drag.suppressClick) { e.preventDefault(); e.stopPropagation(); drag.suppressClick = false; } }, true);
    items.forEach((btn, idx) => btn.addEventListener('click', () => { if (!drag.suppressClick) select(idx, { emit: true }); }));
    host.addEventListener('keydown', (e) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = (activeIndex + step + items.length) % items.length;
      select(next, { emit: true }); items[next].focus();
    });

    const ro = new ResizeObserver(() => { syncMetrics(); select(activeIndex, { immediate: true }); });
    ro.observe(host);
    document.fonts?.ready.then(() => { syncMetrics(); select(activeIndex, { immediate: true }); });

    select(activeIndex, { immediate: true });
    host.__lgTabbar = { select, syncMirror: syncMetrics, refreshTheme: () => { bgSurface?.refresh(); pillSurface?.refresh(); }, destroy() { if (state.raf) cancelAnimationFrame(state.raf); ro.disconnect(); bgSurface?.destroy(); pillSurface?.destroy(); } };
    return host.__lgTabbar;
  }

  global.LGTabbarGlass = { mount, mountAll: (root = document) => Array.from(root.querySelectorAll('[data-lg-tabbar]')).forEach(mount) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => global.LGTabbarGlass.mountAll());
  else global.LGTabbarGlass.mountAll();
})(window);
