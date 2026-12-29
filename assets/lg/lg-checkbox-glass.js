/*
 * lg-checkbox-glass.js — Native iOS 26 Liquid Glass Checkbox & Switch (LGCrystal Edition)
 * Zero runtime dependency on liquid-glass-bundle.js; zero per-frame PNG regeneration.
 *
 * Switch thumb stays permanently semi-transparent frosted glass at rest and upgrades
 * to full chromatic rim refraction while pressed/dragged.
 */
(function (global) {
  'use strict';

  function injectStyles() {
    if (document.getElementById('lg-checkbox-glass-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-checkbox-glass-styles';
    s.textContent = `
      /* ---------- [data-lg-checkbox] ---------- */
      [data-lg-checkbox] {
        display: inline-flex;
        align-items: center;
        gap: 11px;
        cursor: pointer;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
        position: relative;
      }
      [data-lg-checkbox][data-disabled="true"] {
        opacity: 0.46;
        cursor: default;
      }
      .lg-cb__input {
        position: absolute;
        opacity: 0;
        width: 0;
        height: 0;
        margin: 0;
        pointer-events: none;
      }
      .lg-cb__box {
        --size: 26px;
        position: relative;
        flex: none;
        width: var(--size);
        height: var(--size);
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .lg-cb__input:focus-visible + .lg-cb__box .lg-cb__shape {
        outline: 2px solid var(--lg-accent, #0071e3);
        outline-offset: 2px;
      }
      .lg-cb__shape {
        position: relative;
        z-index: 1;
        width: 100%;
        height: 100%;
        border-radius: 50%;
        border: 1.75px solid var(--lg-cb-border, rgba(0, 0, 0, 0.22));
        background: var(--lg-cb-bg, #ffffff);
        display: flex;
        align-items: center;
        justify-content: center;
        transition:
          background-color 0.20s cubic-bezier(0.22, 1, 0.36, 1),
          border-color 0.20s cubic-bezier(0.22, 1, 0.36, 1);
        box-shadow: inset 0 1px 1.5px rgba(15, 23, 42, 0.04);
      }
      [data-lg-checkbox][data-variant="square"] .lg-cb__shape,
      [data-lg-checkbox][data-variant="square"] .lg-cb__lens {
        border-radius: 8px;
      }
      [data-lg-checkbox][data-checked="true"] .lg-cb__shape,
      [data-lg-checkbox][data-indeterminate="true"] .lg-cb__shape {
        background: var(--lg-accent, #0071e3);
        border-color: var(--lg-accent, #0071e3);
        box-shadow: inset 0 0.5px 0 rgba(255, 255, 255, 0.28);
      }
      .lg-cb__mark {
        width: 15px;
        height: 15px;
        color: #ffffff;
        pointer-events: none;
      }
      .lg-cb__check-path {
        stroke-dasharray: 22;
        stroke-dashoffset: 22;
        transition: stroke-dashoffset 0.22s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .lg-cb__minus-path {
        stroke-dasharray: 12;
        stroke-dashoffset: 12;
        transition: stroke-dashoffset 0.18s cubic-bezier(0.22, 1, 0.36, 1);
      }
      [data-lg-checkbox][data-checked="true"] .lg-cb__check-path { stroke-dashoffset: 0; }
      [data-lg-checkbox][data-indeterminate="true"] .lg-cb__minus-path { stroke-dashoffset: 0; }
      [data-lg-checkbox][data-indeterminate="true"] .lg-cb__check-path { stroke-dashoffset: 22; }

      .lg-cb__lens {
        position: absolute;
        left: 0;
        top: 0;
        border-radius: 50%;
        pointer-events: none;
        z-index: 3;
        background: rgba(255, 255, 255, 0.14);
        box-shadow:
          0 6px 18px rgba(15, 23, 42, 0.16),
          0 1px 4px rgba(15, 23, 42, 0.08),
          inset 0 0.75px 0 rgba(255, 255, 255, 0.38);
        opacity: 0;
        visibility: hidden;
      }

      /* ---------- [data-lg-switch] ---------- */
      [data-lg-switch] {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        cursor: pointer;
        user-select: none;
        -webkit-tap-highlight-color: transparent;
      }
      [data-lg-switch][data-disabled="true"] {
        opacity: 0.46;
        cursor: default;
      }
      .lg-sw__input {
        position: absolute;
        opacity: 0;
        width: 0;
        height: 0;
        margin: 0;
        pointer-events: none;
      }
      .lg-sw__control {
        --p: 0;
        --lift: 0;
        position: relative;
        flex: none;
        width: 62px;
        height: 32px;
        touch-action: pan-y;
      }
      .lg-sw__input:focus-visible + .lg-sw__control .lg-sw__thumb {
        outline: 2px solid var(--lg-accent, #0071e3);
        outline-offset: 2px;
      }
      .lg-sw__track {
        position: absolute;
        inset: 0;
        border-radius: 999px;
        background: color-mix(
          in srgb,
          var(--lg-sw-off, rgba(0, 0, 0, 0.14)) calc((1 - var(--p)) * 100%),
          var(--lg-sw-on, #34c759)
        );
        box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.08);
        pointer-events: none;
      }
      .lg-sw__thumb {
        position: absolute;
        left: 0;
        top: 0;
        pointer-events: none;
        z-index: 4;
        border-radius: 999px;
        background: color-mix(
          in srgb,
          var(--lg-sw-thumb-bg, rgba(255, 255, 255, 0.48)) calc((1 - var(--lift)) * 100%),
          var(--lg-sw-thumb-drag-bg, rgba(255, 255, 255, 0.22))
        );
        box-shadow:
          0 calc(2px + var(--lift) * 5px) calc(8px + var(--lift) * 12px) rgba(15, 23, 42, calc(0.14 + var(--lift) * 0.08)),
          0 0.5px 1.5px rgba(15, 23, 42, 0.08),
          inset 0 0.75px 0 rgba(255, 255, 255, 0.44),
          inset 0 -0.5px 0 rgba(255, 255, 255, 0.16);
      }
    `;
    document.head.appendChild(s);
  }

  function createCheckSvg() {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('class', 'lg-cb__mark');
    svg.setAttribute('aria-hidden', 'true');

    const check = document.createElementNS(NS, 'path');
    check.setAttribute('d', 'M3.5 8.4L6.7 11.6L12.6 4.8');
    check.setAttribute('stroke', 'currentColor');
    check.setAttribute('stroke-width', '2.15');
    check.setAttribute('stroke-linecap', 'round');
    check.setAttribute('stroke-linejoin', 'round');
    check.setAttribute('class', 'lg-cb__check-path');

    const minus = document.createElementNS(NS, 'path');
    minus.setAttribute('d', 'M4 8H12');
    minus.setAttribute('stroke', 'currentColor');
    minus.setAttribute('stroke-width', '2.15');
    minus.setAttribute('stroke-linecap', 'round');
    minus.setAttribute('class', 'lg-cb__minus-path');

    svg.append(check, minus);
    return svg;
  }

  function mountCheckbox(host) {
    const C = global.LGCrystal;
    if (!host || host.__lgCheckbox || !C) return host && host.__lgCheckbox;
    const input = host.querySelector('input[type="checkbox"]');
    if (!input) return null;

    injectStyles();
    input.classList.add('lg-cb__input');

    const variant = host.dataset.variant === 'square' ? 'square' : 'circle';
    host.dataset.variant = variant;

    const box = document.createElement('span');
    box.className = 'lg-cb__box';

    const shape = document.createElement('span');
    shape.className = 'lg-cb__shape';
    shape.appendChild(createCheckSvg());

    const lensEl = document.createElement('span');
    lensEl.className = 'lg-cb__lens lg-crystal-rim';
    lensEl.setAttribute('aria-hidden', 'true');

    box.append(shape, lensEl);
    input.insertAdjacentElement('afterend', box);

    const lensSurface = C.attachGlassSurface(lensEl, {
      bezel: 7, pxStrength: 5.5, pxCa: 1.6, blur: 0, fallbackBlur: 8, active: false, idleMode: 'none',
    });

    const state = { lift: 0, tLift: 0, vLift: 0, squish: 0, vSquish: 0, raf: 0, lastTime: 0 };

    function syncAttrs() {
      host.dataset.checked = input.checked ? 'true' : 'false';
      host.dataset.indeterminate = input.indeterminate ? 'true' : 'false';
      host.dataset.disabled = input.disabled ? 'true' : 'false';
    }

    function applyGeometry() {
      const size = 26;
      const liftC = C.clamp(state.lift, 0, 1);
      const lensSize = C.lerp(size, 36, liftC) + state.squish * 3.0;
      const r = variant === 'square' ? C.lerp(8, 11.5, liftC) : lensSize / 2;
      const left = (size - lensSize) / 2;
      const top = (size - lensSize) / 2;
      const baseScale = 1 + state.squish * 0.14 - liftC * 0.04;

      shape.style.transform = `scale(${baseScale.toFixed(4)})`;
      lensEl.style.width = `${lensSize.toFixed(2)}px`;
      lensEl.style.height = `${lensSize.toFixed(2)}px`;
      lensEl.style.borderRadius = `${r.toFixed(2)}px`;
      lensEl.style.transform = `translate3d(${left.toFixed(2)}px, ${top.toFixed(2)}px, 0)`;
      lensEl.style.opacity = liftC.toFixed(3);

      const active = liftC > 0.05;
      lensEl.style.visibility = active ? 'visible' : 'hidden';
      lensSurface?.setActive(active);
      if (active) lensSurface?.setScales(C.lerp(4.0, 6.8, liftC), C.lerp(1.3, 2.2, liftC));
    }

    function tick(now) {
      let rem = Math.min(0.08, (now - state.lastTime) / 1000 || 1 / 60);
      state.lastTime = now;
      while (rem > 1e-6) {
        const dt = Math.min(1 / 120, rem);
        state.vLift += (-460 * (state.lift - state.tLift) - 25 * state.vLift) * dt;
        state.lift += state.vLift * dt;
        state.vSquish += (-520 * state.squish - 19 * state.vSquish) * dt;
        state.squish += state.vSquish * dt;
        rem -= dt;
      }
      if (Math.abs(state.lift - state.tLift) < 0.004 && Math.abs(state.vLift) < 0.02 && Math.abs(state.squish) < 0.004 && Math.abs(state.vSquish) < 0.02) {
        state.lift = state.tLift; state.vLift = 0; state.squish = 0; state.vSquish = 0; state.raf = 0;
        applyGeometry();
        return;
      }
      applyGeometry();
      state.raf = requestAnimationFrame(tick);
    }

    function wake() {
      if (C.isReducedMotion()) { state.lift = state.tLift; state.squish = 0; applyGeometry(); return; }
      if (!state.raf) { state.lastTime = performance.now(); state.raf = requestAnimationFrame(tick); }
    }

    host.addEventListener('pointerdown', (e) => {
      if (input.disabled || (e.button !== 0 && e.pointerType === 'mouse')) return;
      state.tLift = 1; state.vSquish += 1.0; wake();
    });
    const release = () => { if (state.tLift === 0) return; state.tLift = 0; wake(); };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    input.addEventListener('change', () => { syncAttrs(); state.vSquish += input.checked ? 2.4 : -1.2; wake(); });

    syncAttrs();
    applyGeometry();
    const api = {
      host, input, sync: syncAttrs,
      setIndeterminate(val) { input.indeterminate = Boolean(val); syncAttrs(); state.vSquish += 1.8; wake(); },
      destroy() {
        if (state.raf) cancelAnimationFrame(state.raf);
        window.removeEventListener('pointerup', release);
        window.removeEventListener('pointercancel', release);
        lensSurface?.destroy();
      },
    };
    host.__lgCheckbox = api;
    return api;
  }

  function mountSwitch(host) {
    const C = global.LGCrystal;
    if (!host || host.__lgSwitch || !C) return host && host.__lgSwitch;
    const input = host.querySelector('input[type="checkbox"]');
    if (!input) return null;

    injectStyles();
    input.classList.add('lg-sw__input');
    input.setAttribute('role', 'switch');

    const control = document.createElement('span');
    control.className = 'lg-sw__control';

    const trackEl = document.createElement('span');
    trackEl.className = 'lg-sw__track';

    const thumbEl = document.createElement('span');
    thumbEl.className = 'lg-sw__thumb lg-crystal-rim';
    thumbEl.setAttribute('aria-hidden', 'true');

    control.append(trackEl, thumbEl);
    input.insertAdjacentElement('afterend', control);

    const thumbSurface = C.attachGlassSurface(thumbEl, {
      bezel: 7, pxStrength: 6.0, pxCa: 1.9, blur: 1.8, idleMode: 'frost', idleBlur: 3, active: false, fallbackBlur: 6,
    });

    const state = {
      p: input.checked ? 1 : 0,
      tp: input.checked ? 1 : 0,
      vp: 0,
      lift: 0, tLift: 0, vLift: 0,
      overX: 0, tOverX: 0,
      raf: 0, lastTime: 0,
    };
    const drag = { active: false, moved: false, pointerId: -1, startX: 0, suppressClick: false, trackRect: null };

    function syncAttrs() {
      host.dataset.checked = input.checked ? 'true' : 'false';
      host.dataset.disabled = input.disabled ? 'true' : 'false';
    }

    function applyGeometry() {
      const trackW = 62;
      const trackH = 32;
      const liftC = C.clamp(state.lift, 0, 1);
      const speed = Math.abs(state.vp);
      const stretch = C.clamp(speed * 2.4, 0, 10) + Math.abs(state.overX) * 0.4;

      const w = C.lerp(34, 46, liftC) + stretch;
      const h = C.lerp(26, 36, liftC) - stretch * 0.2;
      const minC = 17;
      const maxC = trackW - 17;
      const cx = C.lerp(minC, maxC, state.p) + state.overX * 0.4;
      const left = cx - w / 2;
      const top = trackH / 2 - h / 2;
      const r = h / 2;

      control.style.setProperty('--p', C.clamp(state.p, 0, 1).toFixed(4));
      control.style.setProperty('--lift', liftC.toFixed(3));

      thumbEl.style.width = `${w.toFixed(2)}px`;
      thumbEl.style.height = `${h.toFixed(2)}px`;
      thumbEl.style.borderRadius = `${r.toFixed(2)}px`;
      thumbEl.style.transform = `translate3d(${left.toFixed(2)}px, ${top.toFixed(2)}px, 0)`;

      const refracting = liftC > 0.05;
      thumbSurface?.setActive(refracting);
      if (refracting) thumbSurface?.setScales(C.lerp(4.5, 7.2, liftC), C.lerp(1.4, 2.2, liftC));
    }

    function tick(now) {
      let rem = Math.min(0.08, (now - state.lastTime) / 1000 || 1 / 60);
      state.lastTime = now;
      while (rem > 1e-6) {
        const dt = Math.min(1 / 120, rem);
        const kP = drag.active && drag.moved ? 780 : 380;
        const cP = drag.active && drag.moved ? 48 : 26;
        state.vp += (-kP * (state.p - state.tp) - cP * state.vp) * dt;
        state.p += state.vp * dt;
        state.vLift += (-480 * (state.lift - state.tLift) - 26 * state.vLift) * dt;
        state.lift += state.vLift * dt;
        state.overX = C.lerp(state.overX, state.tOverX, Math.min(1, dt * 16));
        rem -= dt;
      }
      if (
        Math.abs(state.p - state.tp) < 0.002 && Math.abs(state.vp) < 0.01 &&
        Math.abs(state.lift - state.tLift) < 0.004 && Math.abs(state.vLift) < 0.02 &&
        Math.abs(state.overX - state.tOverX) < 0.05
      ) {
        state.p = state.tp; state.vp = 0; state.lift = state.tLift; state.vLift = 0; state.overX = state.tOverX; state.raf = 0;
        applyGeometry();
        return;
      }
      applyGeometry();
      state.raf = requestAnimationFrame(tick);
    }

    function wake() {
      if (C.isReducedMotion()) { state.p = state.tp; state.lift = state.tLift; state.overX = 0; applyGeometry(); return; }
      if (!state.raf) { state.lastTime = performance.now(); state.raf = requestAnimationFrame(tick); }
    }

    control.addEventListener('pointerdown', (e) => {
      if (input.disabled || (e.button !== 0 && e.pointerType === 'mouse')) return;
      drag.active = true; drag.moved = false; drag.pointerId = e.pointerId; drag.startX = e.clientX;
      drag.trackRect = control.getBoundingClientRect();
      state.tLift = 1; wake();
    });

    control.addEventListener('pointermove', (e) => {
      if (!drag.active || e.pointerId !== drag.pointerId) return;
      if (!drag.moved && Math.abs(e.clientX - drag.startX) > 4) {
        drag.moved = true;
        try { control.setPointerCapture?.(e.pointerId); } catch (_) {}
      }
      if (drag.moved) {
        const rect = drag.trackRect || control.getBoundingClientRect();
        const raw = (e.clientX - (rect.left + 17)) / 28;
        if (raw < 0) state.tOverX = C.rubberBand(raw * 28, 12);
        else if (raw > 1) state.tOverX = C.rubberBand((raw - 1) * 28, 12);
        else state.tOverX = 0;
        state.tp = C.clamp(raw, 0, 1);
        wake();
      }
    });

    control.addEventListener('pointerup', (e) => {
      if (!drag.active || e.pointerId !== drag.pointerId) return;
      const wasMoved = drag.moved;
      drag.active = false; drag.moved = false; drag.pointerId = -1; drag.trackRect = null;
      if (wasMoved) { try { control.releasePointerCapture?.(e.pointerId); } catch (_) {} }
      state.tLift = 0; state.tOverX = 0;
      drag.suppressClick = true; setTimeout(() => { drag.suppressClick = false; }, 80);

      const nextChecked = wasMoved ? state.tp >= 0.5 : !input.checked;
      const changed = nextChecked !== input.checked;
      input.checked = nextChecked;
      state.tp = nextChecked ? 1 : 0;
      syncAttrs();
      if (changed) input.dispatchEvent(new Event('change', { bubbles: true }));
      wake();
    });

    control.addEventListener('pointercancel', () => {
      drag.active = false; drag.moved = false; drag.pointerId = -1; drag.trackRect = null;
      state.tLift = 0; state.tOverX = 0; state.tp = input.checked ? 1 : 0; wake();
    });

    host.addEventListener('click', (e) => {
      if (drag.suppressClick) { e.preventDefault(); e.stopPropagation(); drag.suppressClick = false; }
    }, true);

    input.addEventListener('change', () => { state.tp = input.checked ? 1 : 0; syncAttrs(); wake(); });

    syncAttrs();
    applyGeometry();
    const api = {
      host, input,
      sync(immediate = true) {
        const next = input.checked ? 1 : 0;
        state.tp = next;
        syncAttrs();
        if (immediate) {
          if (state.raf) { cancelAnimationFrame(state.raf); state.raf = 0; }
          state.p = next; state.vp = 0; state.overX = 0; state.tOverX = 0; state.vOverX = 0;
          applyGeometry();
        } else {
          wake();
        }
      },
      destroy() { if (state.raf) cancelAnimationFrame(state.raf); thumbSurface?.destroy(); },
    };
    host.__lgSwitch = api;
    return api;
  }

  function mountAll(root = document) {
    Array.from(root.querySelectorAll('[data-lg-checkbox]')).forEach(mountCheckbox);
    Array.from(root.querySelectorAll('[data-lg-switch]')).forEach(mountSwitch);
  }

  global.LGCheckboxGlass = { mountCheckbox, mountSwitch, mountAll };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => mountAll());
  else mountAll();
})(window);
