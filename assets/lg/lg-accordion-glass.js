/*
 * lg-accordion-glass.js — Native iOS 26 Liquid Glass Accordion / Settings Group (LGCrystal Edition)
 * Usage:
 *   <div data-lg-accordion data-single="true">
 *     <section data-acc-item data-open="true">
 *       <button type="button" data-acc-trigger>标题</button>
 *       <div data-acc-body>内容</div>
 *     </section>
 *   </div>
 */
(function (global) {
  'use strict';

  function injectStyles() {
    if (document.getElementById('lg-accordion-glass-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-accordion-glass-styles';
    s.textContent = `
      [data-lg-accordion] {
        border-radius: 18px;
        overflow: hidden;
        background: var(--track-bg, rgba(0, 0, 0, 0.045));
        border: 1px solid var(--track-border, rgba(0, 0, 0, 0.04));
        display: flex;
        flex-direction: column;
      }
      [data-lg-accordion] [data-acc-item] + [data-acc-item] {
        border-top: 1px solid var(--line, rgba(0, 0, 0, 0.075));
      }
      .lg-acc__trigger {
        width: 100%; height: 48px; padding: 0 16px;
        border: 0; background: transparent; color: var(--ink, #1d1d1f);
        font: inherit; font-size: 14px; font-weight: 560;
        display: flex; align-items: center; justify-content: space-between; gap: 12px;
        cursor: pointer; text-align: left;
        transition: background-color 0.16s ease;
      }
      .lg-acc__trigger:hover { background: var(--lg-menu-hover, rgba(0, 0, 0, 0.04)); }
      .lg-acc__chev {
        width: 16px; height: 16px; flex: none; color: var(--ink-muted, #6e6e73);
        transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
      }
      [data-acc-item][data-open="true"] .lg-acc__chev { transform: rotate(180deg); }
      .lg-acc__body {
        max-height: 0; opacity: 0; overflow: hidden;
        transition: max-height 0.30s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.22s ease;
      }
      .lg-acc__inner {
        padding: 0 16px 14px;
        font-size: 13px; line-height: 1.5; color: var(--ink-muted, #6e6e73);
      }
      [data-acc-item][data-open="true"] .lg-acc__body { opacity: 1; }
    `;
    document.head.appendChild(s);
  }

  function mount(host) {
    if (!host || host.__lgAccordion) return host && host.__lgAccordion;
    injectStyles();

    const single = host.dataset.single === 'true';
    const items = Array.from(host.querySelectorAll(':scope > [data-acc-item]'));
    const entries = items.map((item, idx) => {
      const trigger = item.querySelector('[data-acc-trigger]');
      const body = item.querySelector('[data-acc-body]');
      if (!trigger || !body) return null;

      trigger.classList.add('lg-acc__trigger');
      const chev = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      chev.setAttribute('viewBox', '0 0 24 24'); chev.setAttribute('fill', 'none');
      chev.setAttribute('stroke', 'currentColor'); chev.setAttribute('stroke-width', '2.1');
      chev.setAttribute('stroke-linecap', 'round'); chev.setAttribute('stroke-linejoin', 'round');
      chev.classList.add('lg-acc__chev');
      chev.innerHTML = '<path d="M6 9l6 6 6-6"/>';
      trigger.appendChild(chev);

      const inner = document.createElement('div');
      inner.className = 'lg-acc__inner';
      while (body.firstChild) inner.appendChild(body.firstChild);
      body.classList.add('lg-acc__body');
      body.appendChild(inner);

      return { item, trigger, body, inner, idx };
    }).filter(Boolean);

    function applyState(entry, open) {
      entry.item.dataset.open = open ? 'true' : 'false';
      entry.trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      entry.body.style.maxHeight = open ? `${entry.inner.scrollHeight + 4}px` : '0px';
    }

    entries.forEach((entry) => {
      applyState(entry, entry.item.dataset.open === 'true');
      entry.trigger.addEventListener('click', () => {
        const next = entry.item.dataset.open !== 'true';
        if (single && next) {
          entries.forEach((other) => { if (other !== entry) applyState(other, false); });
        }
        applyState(entry, next);
        host.dispatchEvent(new CustomEvent('lg-accordion-toggle', {
          bubbles: true,
          detail: { index: entry.idx, open: next, title: entry.trigger.textContent.trim() },
        }));
      });
    });

    const refresh = () => {
      entries.forEach((entry) => {
        if (entry.item.dataset.open === 'true') {
          entry.body.style.maxHeight = `${entry.inner.scrollHeight + 16}px`;
        }
      });
    };
    host.__lgAccordion = { entries, refresh };
    return host.__lgAccordion;
  }

  global.LGAccordionGlass = { mount, mountAll: (root = document) => Array.from(root.querySelectorAll('[data-lg-accordion]')).forEach(mount) };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => global.LGAccordionGlass.mountAll());
  else global.LGAccordionGlass.mountAll();
})(window);
