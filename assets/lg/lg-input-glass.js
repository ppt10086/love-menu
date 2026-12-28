/*
 * lg-input-glass.js — Native iOS 26 Liquid Glass Text Input & Stepper (LGCrystal Edition)
 * iOS HIG sizing (46px input / 44px stepper) + direct lazy glass surfaces.
 */
(function (global) {
  'use strict';

  function injectStyles() {
    if (document.getElementById('lg-input-glass-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-input-glass-styles';
    s.textContent = `
      [data-lg-input] {
        position: relative;
        display: flex; align-items: center; gap: 9px;
        height: 46px; padding: 0 12px 0 16px; border-radius: 999px;
        background: var(--lg-btn-bg, rgba(255, 255, 255, 0.58));
        box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.05), 0 2px 10px rgba(15, 23, 42, 0.04);
        transition: box-shadow 0.2s ease;
      }
      [data-lg-input]:focus-within {
        box-shadow: 0 0 0 2.5px rgba(0, 113, 227, 0.28), 0 4px 16px rgba(15, 23, 42, 0.08);
      }
      [data-lg-input] > * { position: relative; z-index: 2; }
      .lg-in__field {
        flex: 1; min-width: 0; height: 100%; border: 0; outline: none; background: transparent;
        color: var(--ink, #1d1d1f); font: inherit; font-size: 14.5px;
      }
      .lg-in__field::placeholder { color: var(--ink-muted, #6e6e73); }
      .lg-in__clear {
        width: 24px; height: 24px; border: 0; border-radius: 50%;
        background: var(--track-bg, rgba(0,0,0,0.08)); color: var(--ink-muted, #6e6e73);
        display: grid; place-items: center; flex: none; cursor: pointer; padding: 0;
        opacity: 0; pointer-events: none; transition: opacity 0.16s ease, transform 0.16s ease;
        transform: scale(0.8);
      }
      [data-lg-input][data-has-value="true"] .lg-in__clear { opacity: 1; pointer-events: auto; transform: scale(1); }
      .lg-in__clear svg { width: 13px; height: 13px; }

      [data-lg-stepper] {
        position: relative;
        display: inline-flex; align-items: center; height: 44px; padding: 3px; border-radius: 999px;
        background: var(--lg-btn-bg, rgba(255, 255, 255, 0.58));
        box-shadow: 0 3px 12px rgba(15, 23, 42, 0.07), inset 0 0.75px 0 rgba(255, 255, 255, 0.36);
        user-select: none;
      }
      [data-lg-stepper] > * { position: relative; z-index: 2; }
      .lg-stp__btn {
        width: 40px; height: 38px; border: 0; border-radius: 999px; background: transparent;
        color: var(--ink, #1d1d1f); font: inherit; font-size: 18px; font-weight: 500;
        cursor: pointer; display: grid; place-items: center; transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), background-color 0.14s ease;
      }
      .lg-stp__btn:hover { background: var(--track-bg, rgba(0, 0, 0, 0.06)); }
      .lg-stp__btn:active { transform: scale(0.88); }
      .lg-stp__btn:disabled { opacity: 0.34; cursor: default; }
      .lg-stp__val {
        min-width: 40px; text-align: center; font-size: 15px; font-weight: 600;
        font-variant-numeric: tabular-nums; color: var(--ink, #1d1d1f);
      }
      .lg-stp__sep { width: 1px; height: 16px; background: var(--line, rgba(0, 0, 0, 0.10)); }
    `;
    document.head.appendChild(s);
  }

  function mountInput(host) {
    const C = global.LGCrystal;
    if (!host || host.__lgInput || !C) return;
    injectStyles();
    host.classList.add('lg-crystal-rim');

    const field = document.createElement('input');
    field.type = host.dataset.type || 'text';
    field.className = 'lg-in__field';
    field.placeholder = host.dataset.placeholder || '输入内容...';
    field.value = host.dataset.value || '';

    const clear = document.createElement('button');
    clear.type = 'button'; clear.className = 'lg-in__clear'; clear.setAttribute('aria-label', '清空');
    clear.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M18 6L6 18M6 6l12 12"/></svg>';

    const existingIcon = host.querySelector('svg');
    host.replaceChildren(...(existingIcon ? [existingIcon, field, clear] : [field, clear]));
    C.attachGlassSurface(host, {
      bezel: 10, pxStrength: 5.2, pxCa: 1.6, blur: 2, fallbackBlur: 14, lazy: true, idleMode: 'frost', idleBlur: 10,
    });

    const sync = () => { host.dataset.hasValue = field.value.length > 0 ? 'true' : 'false'; };
    field.addEventListener('input', () => { sync(); host.dispatchEvent(new CustomEvent('lg-input', { bubbles: true, detail: { value: field.value } })); });
    clear.addEventListener('click', () => { field.value = ''; sync(); field.focus(); host.dispatchEvent(new CustomEvent('lg-input', { bubbles: true, detail: { value: '' } })); });
    sync();
    host.__lgInput = { field, get value() { return field.value; }, set value(v) { field.value = v; sync(); } };
  }

  function mountStepper(host) {
    const C = global.LGCrystal;
    if (!host || host.__lgStepper || !C) return;
    injectStyles();
    const min = parseFloat(host.dataset.min ?? '0');
    const max = parseFloat(host.dataset.max ?? '99');
    const step = parseFloat(host.dataset.step ?? '1');
    let val = C.clamp(parseFloat(host.dataset.value ?? String(min)), min, max);

    host.classList.add('lg-crystal-rim');
    const minus = document.createElement('button');
    minus.type = 'button'; minus.className = 'lg-stp__btn'; minus.textContent = '−'; minus.setAttribute('aria-label', '减少');
    const sep1 = document.createElement('span'); sep1.className = 'lg-stp__sep';
    const valEl = document.createElement('span'); valEl.className = 'lg-stp__val';
    const sep2 = document.createElement('span'); sep2.className = 'lg-stp__sep';
    const plus = document.createElement('button');
    plus.type = 'button'; plus.className = 'lg-stp__btn'; plus.textContent = '+'; plus.setAttribute('aria-label', '增加');

    host.replaceChildren(minus, sep1, valEl, sep2, plus);
    C.attachGlassSurface(host, {
      bezel: 9, pxStrength: 4.8, pxCa: 1.5, blur: 2, fallbackBlur: 14, lazy: true, idleMode: 'frost', idleBlur: 10,
    });

    function update(emit) {
      valEl.textContent = Number.isInteger(step) ? String(Math.round(val)) : val.toFixed(1);
      minus.disabled = val <= min; plus.disabled = val >= max;
      if (emit) host.dispatchEvent(new CustomEvent('lg-stepper-change', { bubbles: true, detail: { value: val } }));
    }
    minus.addEventListener('click', () => { val = C.clamp(val - step, min, max); update(true); });
    plus.addEventListener('click', () => { val = C.clamp(val + step, min, max); update(true); });
    update(false);
    host.__lgStepper = { get value() { return val; }, set value(v) { val = C.clamp(Number(v), min, max); update(false); } };
  }

  function mountAll(root = document) {
    Array.from(root.querySelectorAll('[data-lg-input]')).forEach(mountInput);
    Array.from(root.querySelectorAll('[data-lg-stepper]')).forEach(mountStepper);
  }
  global.LGInputGlass = { mountInput, mountStepper, mountAll };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => mountAll());
  else mountAll();
})(window);
