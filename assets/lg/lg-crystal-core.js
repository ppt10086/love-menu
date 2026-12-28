/*
 * lg-crystal-core.js — Shared Blown-Crystal Rim-Only Rainbow Refraction Engine
 *
 * Open-source reuse & attribution:
 *   - 3-channel RGB feDisplacementMap + feBlend screen dispersion adapted from
 *     nikdelvin/liquid-glass (MIT License, Copyright (c) 2025 Nikita Stadnik)
 *     License: ./nikdelvin-LICENSE
 *   - objectBoundingBox Blink scaling & SDF bezel geometry inspired by
 *     gentpan/liquidglass (MIT License, Copyright (c) 2026 gentpan)
 *     License: ./LICENSE
 *
 * Performance & optical pipeline:
 *   - Loads authentic Apple PingFang SC (400 / 500 / 600 .woff2) once.
 *   - 4-quadrant symmetric SDF rim map capped at <= 18,000 px with analytic normals
 *     away from the corner diagonal and central-difference fallback within |qx-qy| <= 2.
 *   - LRU data-URL cache (max 48) so same-size controls share one map with 0ms rebuild.
 *   - Lazy & toggleable SVG filters: inactive/idle controls use cheap native blur or none.
 *   - Pure solid Apple gray friendly (light #f5f5f7 / dark #1c1c1e smoked clear glass).
 */
(function (global) {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const XLINK = 'http://www.w3.org/1999/xlink';
  const MAP_CACHE_MAX = 48;
  const MAP_PIXEL_BUDGET = 18000;

  let svgHost = null;
  let filterSeq = 0;
  const surfaces = new Set();
  const mapCache = new Map();

  function clamp(v, min, max) { return v < min ? min : v > max ? max : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0 || 1e-6), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function rubberBand(offset, limit = 24) {
    if (Math.abs(offset) < 0.01) return 0;
    const abs = Math.abs(offset);
    return Math.sign(offset) * ((abs * 0.28) / (1 + abs / (limit * 2.2)));
  }
  function sizeRimFactor(w, h) {
    const geom = Math.sqrt(Math.max(1, w * h));
    return clamp(0.38 + smoothstep(36, 220, geom) * 0.62, 0.38, 1.0);
  }
  function isReducedMotion() {
    return Boolean(
      global.LiquidGlass?.reducedMotion?.matches ||
      (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
    );
  }

  const supportsBackdropFilterUrl = (() => {
    try {
      const d = document.createElement('div');
      d.style.cssText = 'backdrop-filter: url(#lg-c-test)';
      return d.style.backdropFilter === 'url(#lg-c-test)' || d.style.backdropFilter === 'url("#lg-c-test")';
    } catch (_) {
      return false;
    }
  })();

  function injectCoreStyles() {
    if (document.getElementById('lg-crystal-core-styles')) return;
    const s = document.createElement('style');
    s.id = 'lg-crystal-core-styles';
    s.textContent = `
      @font-face {
        font-family: "PingFang SC";
        src: url("https://cdn.jsdelivr.net/npm/font-pingfang-sc@1.0.5/PingFangSC-Regular.woff2") format("woff2");
        font-weight: 400;
        font-style: normal;
        font-display: swap;
      }
      @font-face {
        font-family: "PingFang SC";
        src: url("https://cdn.jsdelivr.net/npm/font-pingfang-sc@1.0.5/PingFangSC-Medium.woff2") format("woff2");
        font-weight: 500;
        font-style: normal;
        font-display: swap;
      }
      @font-face {
        font-family: "PingFang SC";
        src: url("https://cdn.jsdelivr.net/npm/font-pingfang-sc@1.0.5/PingFangSC-Semibold.woff2") format("woff2");
        font-weight: 600 700;
        font-style: normal;
        font-display: swap;
      }

      /* Shared 1px neutral Fresnel hairline rim (zero fake CSS rainbow, zero center glow) */
      .lg-crystal-rim {
        position: relative;
      }
      .lg-crystal-rim::before {
        content: "";
        position: absolute;
        inset: 0;
        border-radius: inherit;
        padding: 1px;
        background:
          linear-gradient(
            180deg,
            var(--lg-rim-top, rgba(255, 255, 255, 0.54)) 0%,
            rgba(255, 255, 255, 0.14) 38%,
            rgba(255, 255, 255, 0.08) 66%,
            var(--lg-rim-bot, rgba(255, 255, 255, 0.28)) 100%
          );
        -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        -webkit-mask-composite: xor;
        mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
        mask-composite: exclude;
        opacity: var(--lg-rim-k, 1);
        pointer-events: none;
        z-index: 4;
      }
      .lg-crystal-layer {
        position: absolute;
        inset: 0;
        border-radius: inherit;
        pointer-events: none;
        z-index: 0;
      }
    `;
    document.head.appendChild(s);
  }

  function ensureSvgDefs() {
    if (svgHost?.isConnected) return svgHost.firstChild;
    svgHost = document.createElementNS(NS, 'svg');
    svgHost.setAttribute('aria-hidden', 'true');
    svgHost.setAttribute('width', '0');
    svgHost.setAttribute('height', '0');
    svgHost.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
    const defs = document.createElementNS(NS, 'defs');
    svgHost.appendChild(defs);
    document.body.appendChild(svgHost);
    return defs;
  }

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(NS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    return el;
  }

  function roundedBoxSDF(px, py, hw, hh, r) {
    const bx = Math.max(0, hw - r);
    const by = Math.max(0, hh - r);
    const qx = Math.abs(px) - bx;
    const qy = Math.abs(py) - by;
    const ox = qx > 0 ? qx : 0;
    const oy = qy > 0 ? qy : 0;
    const inside = Math.min(Math.max(qx, qy), 0);
    return Math.hypot(ox, oy) + inside - r;
  }

  // Fast 4-quadrant symmetric SDF rim map with LRU cache (<= 18,000 px)
  function renderRimSdfMap({ width, height, radius, bezel }) {
    const kw = Math.max(8, Math.round(width / 4) * 4);
    const kh = Math.max(8, Math.round(height / 4) * 4);
    const kr = Math.max(0, Math.round(radius / 2) * 2);
    const kb = Math.max(4, Math.round(bezel));
    const cacheKey = `${kw}|${kh}|${kr}|${kb}`;
    const cached = mapCache.get(cacheKey);
    if (cached) {
      mapCache.delete(cacheKey);
      mapCache.set(cacheKey, cached);
      return cached;
    }

    const scale = Math.min(1.5, Math.sqrt(MAP_PIXEL_BUDGET / Math.max(1, kw * kh)));
    const w = clamp(Math.round(kw * scale), 16, 320);
    const h = clamp(Math.round(kh * scale), kh < 24 ? 16 : 32, 200);
    const hw = kw / 2;
    const hh = kh / 2;
    const r = clamp(kr, 0, Math.min(hw, hh));
    const bz = clamp(kb, 4, Math.min(hw, hh));
    const bx = Math.max(0, hw - r);
    const by = Math.max(0, hh - r);
    const sx = kw / w;
    const sy = kh / h;
    const eps = Math.max(0.5, Math.min(sx, sy));

    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(w, h);
    const data = img.data;
    // Fill entire buffer with neutral (128,128,128,255) once
    new Uint32Array(data.buffer).fill(0xff808080);

    const qw = Math.ceil(w / 2);
    const qh = Math.ceil(h / 2);

    for (let y = 0; y < qh; y++) {
      const py = (y + 0.5) * sy - hh; // <= 0
      const y2 = h - 1 - y;
      const row1 = y * w;
      const row2 = y2 * w;
      for (let x = 0; x < qw; x++) {
        const px = (x + 0.5) * sx - hw; // <= 0
        const qx = -px - bx;
        const qy = -py - by;
        const ox = qx > 0 ? qx : 0;
        const oy = qy > 0 ? qy : 0;
        const corner = Math.hypot(ox, oy);
        const dIn = -(corner + Math.min(Math.max(qx, qy), 0) - r);
        if (dIn <= 0 || dIn >= bz) continue;

        const t = dIn / bz;
        const mag = smoothstep(0.0, 0.34, t) * Math.pow(smoothstep(1.0, 0.34, t), 1.48);
        let nx;
        let ny;
        if (Math.abs(qx - qy) > 2) {
          if (qx > 0 && qy > 0) {
            const inv = 1 / (corner || 1);
            nx = -ox * inv;
            ny = -oy * inv;
          } else if (qx > qy) {
            nx = -1;
            ny = 0;
          } else {
            nx = 0;
            ny = -1;
          }
        } else {
          const gx = roundedBoxSDF(px + eps, py, hw, hh, r) - roundedBoxSDF(px - eps, py, hw, hh, r);
          const gy = roundedBoxSDF(px, py + eps, hw, hh, r) - roundedBoxSDF(px, py - eps, hw, hh, r);
          const gLen = Math.hypot(gx, gy) || 1;
          nx = gx / gLen;
          ny = gy / gLen;
        }

        const dx = Math.round(-nx * mag * 127);
        const dy = Math.round(-ny * mag * 127);
        const x2 = w - 1 - x;

        const iTL = (row1 + x) * 4;
        data[iTL] = clamp(128 + dx, 0, 255);
        data[iTL + 1] = clamp(128 + dy, 0, 255);

        if (x2 !== x) {
          const iTR = (row1 + x2) * 4;
          data[iTR] = clamp(128 - dx, 0, 255);
          data[iTR + 1] = clamp(128 + dy, 0, 255);
        }
        if (y2 !== y) {
          const iBL = (row2 + x) * 4;
          data[iBL] = clamp(128 + dx, 0, 255);
          data[iBL + 1] = clamp(128 - dy, 0, 255);
          if (x2 !== x) {
            const iBR = (row2 + x2) * 4;
            data[iBR] = clamp(128 - dx, 0, 255);
            data[iBR + 1] = clamp(128 - dy, 0, 255);
          }
        }
      }
    }

    ctx.putImageData(img, 0, 0);
    const url = canvas.toDataURL('image/png');
    if (mapCache.size >= MAP_CACHE_MAX) {
      mapCache.delete(mapCache.keys().next().value);
    }
    mapCache.set(cacheKey, url);
    return url;
  }

  function createChromaticFilter({ width, height, radius, bezel = 12, pxStrength = 8, pxCa = 2.4 }) {
    injectCoreStyles();
    const defs = ensureSvgDefs();
    const id = `lg-crystal-${++filterSeq}`;
    const filter = svgEl('filter', {
      id,
      filterUnits: 'objectBoundingBox',
      primitiveUnits: 'objectBoundingBox',
      x: '-0.12',
      y: '-0.25',
      width: '1.24',
      height: '1.50',
      'color-interpolation-filters': 'sRGB',
    });

    const flood = svgEl('feFlood', {
      x: '-0.12', y: '-0.25', width: '1.24', height: '1.50',
      'flood-color': 'rgb(128,128,128)',
      'flood-opacity': '1',
      result: 'neutral',
    });
    const feImg = svgEl('feImage', {
      x: '0', y: '0', width: '1', height: '1',
      preserveAspectRatio: 'none',
      result: 'rawMap',
    });
    const mapUrl = renderRimSdfMap({ width, height, radius, bezel });
    feImg.setAttribute('href', mapUrl);
    feImg.setAttributeNS(XLINK, 'xlink:href', mapUrl);
    const compMap = svgEl('feComposite', {
      in: 'rawMap', in2: 'neutral', operator: 'over', result: 'displacementMap',
    });
    filter.append(flood, feImg, compMap);

    const toScale = (px, refW) => ((2 * px) / Math.max(1, refW)).toFixed(5);
    const makeChannel = (scaleVal, matrix, outName, dispName) => {
      const disp = svgEl('feDisplacementMap', {
        in: 'SourceGraphic',
        in2: 'displacementMap',
        scale: scaleVal,
        xChannelSelector: 'R',
        yChannelSelector: 'G',
        result: dispName,
      });
      const mat = svgEl('feColorMatrix', {
        in: dispName, type: 'matrix', values: matrix, result: outName,
      });
      filter.append(disp, mat);
      return disp;
    };

    const dispR = makeChannel(toScale(pxStrength + pxCa * 2, width), '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0', 'displacedR', 'dR');
    const dispG = makeChannel(toScale(pxStrength + pxCa, width), '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0', 'displacedG', 'dG');
    const dispB = makeChannel(toScale(pxStrength, width), '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0', 'displacedB', 'dB');

    filter.append(
      svgEl('feBlend', { in: 'displacedR', in2: 'displacedG', mode: 'screen', result: 'rg' }),
      svgEl('feBlend', { in: 'rg', in2: 'displacedB', mode: 'screen' })
    );
    defs.appendChild(filter);

    return {
      id,
      url: `url(#${id})`,
      setSize(w, h, r, bz = bezel) {
        const url = renderRimSdfMap({ width: w, height: h, radius: r, bezel: bz });
        feImg.setAttribute('href', url);
        feImg.setAttributeNS(XLINK, 'xlink:href', url);
      },
      setPxScales(strPx, caPx, liveW) {
        dispR.setAttribute('scale', toScale(strPx + caPx * 2, liveW));
        dispG.setAttribute('scale', toScale(strPx + caPx, liveW));
        dispB.setAttribute('scale', toScale(strPx, liveW));
      },
      destroy() {
        filter.remove();
      },
    };
  }

  // Attach a blown-crystal rim refraction surface to any element (supports lazy & idleMode)
  function attachGlassSurface(el, opts = {}) {
    injectCoreStyles();
    if (!el) return null;
    if (el.__lgSurface) return el.__lgSurface;

    const cfg = {
      bezel: opts.bezel ?? 12,
      pxStrength: opts.pxStrength ?? 8,
      pxCa: opts.pxCa ?? 2.4,
      blur: opts.blur ?? 1.6,
      brightVar: opts.brightVar ?? '--lg-glass-bright',
      satVar: opts.satVar ?? '--lg-glass-sat',
      fallbackBlur: opts.fallbackBlur ?? 16,
      radius: opts.radius ?? null,
      lazy: Boolean(opts.lazy),
      idleMode: opts.idleMode ?? 'frost', // 'frost' | 'none'
      idleBlur: opts.idleBlur ?? 12,
    };

    let active = opts.active !== undefined ? Boolean(opts.active) : !cfg.lazy;
    let filter = null;
    let lastW = 0;
    let lastH = 0;
    let curStr = cfg.pxStrength;
    let curCa = cfg.pxCa;
    let sizeK = 1;
    let resizeTimer = 0;

    function updateSizeScale() {
      const w = el.offsetWidth;
      const h = el.offsetHeight;
      if (w >= 8 && h >= 8) {
        sizeK = sizeRimFactor(w, h);
        el.style.setProperty('--lg-rim-k', sizeK.toFixed(3));
      }
      return { w, h };
    }

    function applyEffScales(liveW) {
      if (!filter) return;
      const strEff = curStr * lerp(0.62, 1.0, sizeK);
      const caEff = curCa * lerp(0.55, 1.0, sizeK);
      filter.setPxScales(strEff, caEff, Math.max(1, liveW || lastW));
    }
    let deactivateTimer = 0;
    let hovered = false;
    let focused = false;
    let pressed = false;

    function getRadius(w, h) {
      if (typeof cfg.radius === 'number') return cfg.radius;
      const br = parseFloat(getComputedStyle(el).borderTopLeftRadius);
      return Number.isFinite(br) ? Math.min(br, Math.min(w, h) / 2) : Math.min(w, h) / 2;
    }

    function getToneVars() {
      const cs = getComputedStyle(document.documentElement);
      const bcs = getComputedStyle(el);
      const bright = bcs.getPropertyValue(cfg.brightVar).trim() || cs.getPropertyValue(cfg.brightVar).trim() || '1.01';
      const sat = bcs.getPropertyValue(cfg.satVar).trim() || cs.getPropertyValue(cfg.satVar).trim() || '1.46';
      return { bright, sat };
    }

    function applyCss() {
      if (!active) {
        if (cfg.idleMode === 'none') {
          el.style.backdropFilter = 'none';
          el.style.webkitBackdropFilter = 'none';
        } else {
          const { bright, sat } = getToneVars();
          const val = `blur(${cfg.idleBlur}px) brightness(${bright}) saturate(${sat})`;
          el.style.backdropFilter = val;
          el.style.webkitBackdropFilter = val;
        }
        return;
      }

      const { bright, sat } = getToneVars();
      const blurPart = cfg.blur > 0 ? `blur(${cfg.blur}px) ` : '';
      const val = supportsBackdropFilterUrl && filter
        ? `${blurPart}${filter.url} brightness(${bright}) saturate(${sat})`
        : `blur(${cfg.fallbackBlur}px) brightness(${bright}) saturate(${sat})`;
      el.style.backdropFilter = val;
      el.style.webkitBackdropFilter = val;
    }

    function sync(rebuild = true) {
      const { w, h } = updateSizeScale();
      if (!active) {
        applyCss();
        return;
      }
      if (w < 8 || h < 8) {
        applyCss();
        return;
      }
      if (supportsBackdropFilterUrl) {
        if (!filter) {
          const r = getRadius(w, h);
          filter = createChromaticFilter({
            width: w, height: h, radius: r, bezel: cfg.bezel,
            pxStrength: curStr * lerp(0.62, 1.0, sizeK),
            pxCa: curCa * lerp(0.55, 1.0, sizeK),
          });
          lastW = w;
          lastH = h;
        } else if (rebuild && (Math.abs(w - lastW) > Math.max(28, lastW * 0.25) || Math.abs(h - lastH) > Math.max(20, lastH * 0.25))) {
          const r = getRadius(w, h);
          filter.setSize(w, h, r, cfg.bezel);
          applyEffScales(w);
          lastW = w;
          lastH = h;
        } else {
          applyEffScales(w);
        }
      }
      applyCss();
    }

    function setActive(next) {
      const flag = Boolean(next);
      clearTimeout(deactivateTimer);
      if (flag === active) {
        if (flag && !filter && el.offsetWidth >= 8 && el.offsetHeight >= 8) sync(true);
        return;
      }
      active = flag;
      if (active) sync(true);
      else applyCss();
    }

    function scheduleDeactivate() {
      clearTimeout(deactivateTimer);
      deactivateTimer = setTimeout(() => {
        if (!hovered && !focused && !pressed) setActive(false);
      }, 60);
    }

    const onEnter = () => { hovered = true; setActive(true); };
    const onLeave = () => { hovered = false; scheduleDeactivate(); };
    const onDown = () => { pressed = true; setActive(true); };
    const onUp = () => { pressed = false; scheduleDeactivate(); };
    const onFocusIn = () => { focused = true; setActive(true); };
    const onFocusOut = () => {
      focused = false;
      clearTimeout(deactivateTimer);
      if (!hovered && !pressed) setActive(false);
    };

    if (cfg.lazy) {
      el.addEventListener('pointerenter', onEnter, { passive: true });
      el.addEventListener('pointerleave', onLeave, { passive: true });
      el.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onUp, { passive: true });
      el.addEventListener('focusin', onFocusIn, { passive: true });
      el.addEventListener('focusout', onFocusOut, { passive: true });
    }

    const ro = new ResizeObserver(() => {
      const { w } = updateSizeScale();
      if (!active) return;
      if (filter && w >= 8) applyEffScales(w);
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => sync(true), 120);
    });
    ro.observe(el);
    sync(true);

    const api = {
      setActive,
      isActive: () => active,
      hasFilter: () => Boolean(active && filter),
      setScales(strPx, caPx) {
        curStr = strPx;
        curCa = caPx;
        if (active && filter) applyEffScales(el.offsetWidth || lastW);
      },
      refresh: applyCss,
      sync: () => sync(true),
      destroy() {
        clearTimeout(resizeTimer);
        clearTimeout(deactivateTimer);
        ro.disconnect();
        if (cfg.lazy) {
          el.removeEventListener('pointerenter', onEnter);
          el.removeEventListener('pointerleave', onLeave);
          el.removeEventListener('pointerdown', onDown);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
          el.removeEventListener('focusin', onFocusIn);
          el.removeEventListener('focusout', onFocusOut);
        }
        filter?.destroy();
        filter = null;
        surfaces.delete(api);
        delete el.__lgSurface;
      },
    };
    el.__lgSurface = api;
    surfaces.add(api);
    return api;
  }

  injectCoreStyles();

  global.LGCrystal = {
    supportsBackdropFilterUrl,
    isReducedMotion,
    clamp,
    lerp,
    smoothstep,
    rubberBand,
    sizeRimFactor,
    createChromaticFilter,
    attachGlassSurface,
    getActiveFilterCount() {
      let n = 0;
      surfaces.forEach((s) => { if (s.hasFilter()) n++; });
      return n;
    },
    refreshAll() {
      surfaces.forEach((s) => s.refresh());
    },
  };
})(window);
