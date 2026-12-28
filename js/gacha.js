/* Love Menu · 祈愿 (20-Effect Elastic Gacha + Dish-Specific Reveal FX + Collection Gallery) */
(function () {
  const STORE_KEY = 'love_menu_gacha_v1';

  const RARITY_COLOR = {
    5: { main: '#f5b82e', glow: 'rgba(245, 184, 46, 0.65)', bg: '#3b2908' },
    4: { main: '#c864ff', glow: 'rgba(200, 100, 255, 0.62)', bg: '#28133d' },
    3: { main: '#4aa8ff', glow: 'rgba(74, 168, 255, 0.58)', bg: '#10243d' },
  };

  const DRAW_EFFECTS = [
    { id: 'meteor', name: '星穹流星' },
    { id: 'zipper', name: '战术拉链' },
    { id: 'twin-comet', name: '双星交汇' },
    { id: 'prism', name: '水晶棱镜' },
    { id: 'shower', name: '流星雨幕' },
    { id: 'giftbox', name: '礼盒弹射' },
    { id: 'capsule', name: '扭蛋滚落' },
    { id: 'cloche', name: '主厨掀盖' },
    { id: 'aurora', name: '极光帷幕' },
    { id: 'collapse', name: '引力坍缩' },
    { id: 'slot', name: '幸运拉霸' },
    { id: 'tarot', name: '塔罗翻牌' },
    { id: 'rift', name: '时空裂隙' },
    { id: 'firework', name: '烟花绽放' },
    { id: 'bubbles', name: '星泡升腾' },
    { id: 'flame', name: '烈焰锅气' },
    { id: 'scan', name: '光束扫描' },
    { id: 'sakura', name: '樱花旋风' },
    { id: 'heartbeat', name: '心跳共振' },
    { id: 'stargate', name: '星门开启' },
  ];

  const SOURCE_LABEL = {
    homemade: '我做的菜',
    takeout: '常点外卖',
    perk: '浪漫彩蛋',
  };

  let gState = loadState();
  let filterStar = 'all';
  let lastPullResults = [];
  let lastPullCount = 1;
  let animating = false;
  let rafId = 0;
  let revealTimer = 0;
  let activeParticles = [];

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (raw && typeof raw.bobo === 'number') {
        return {
          bobo: raw.bobo,
          collection: raw.collection || {},
          pity: raw.pity || 0,
        };
      }
    } catch (_) {}
    return { bobo: 50, collection: {}, pity: 0 };
  }

  function saveState() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(gState));
    } catch (_) {}
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getMenu() {
    return (window.LoveApp && window.LoveApp.getMenu()) || window.DEFAULT_MENU_ITEMS || [];
  }

  function getStars(dish) {
    if (typeof window.getDishStars === 'function') return window.getDishStars(dish);
    return 3;
  }

  function starsText(n) {
    return '★'.repeat(Math.max(3, Math.min(5, n)));
  }

  function pickOneDish(forceFive) {
    const menu = getMenu();
    if (!menu.length) return null;
    const byStar = {
      5: menu.filter((d) => getStars(d) === 5),
      4: menu.filter((d) => getStars(d) === 4),
      3: menu.filter((d) => getStars(d) === 3),
    };
    let tier = 3;
    if (forceFive || gState.pity >= 14) {
      tier = 5;
    } else {
      const r = Math.random();
      if (r < 0.14) tier = 5;
      else if (r < 0.48) tier = 4;
      else tier = 3;
    }
    const pool = (byStar[tier] && byStar[tier].length) ? byStar[tier] : menu;
    const dish = pool[Math.floor(Math.random() * pool.length)];
    const actualStar = getStars(dish);
    if (actualStar === 5) gState.pity = 0;
    else gState.pity += 1;
    return dish;
  }

  function renderBobo() {
    const el = document.getElementById('boboCount');
    if (el) el.textContent = String(gState.bobo);
  }

  function renderPoolPreview() {
    const box = document.getElementById('gachaPoolPreview');
    if (!box) return;
    const menu = getMenu();
    const featured = menu.filter((d) => getStars(d) === 5).slice(0, 4);
    box.innerHTML = featured
      .map((d) => {
        const cls = d.source_type === 'takeout' ? 'tone-takeout' : d.source_type === 'perk' ? 'tone-perk' : 'tone-homemade';
        return `<span class="pool-chip ${cls}">${esc(d.name)}</span>`;
      })
      .join('');
  }

  function renderCollection() {
    const track = document.getElementById('collectionTrack');
    const prog = document.getElementById('collectionProgress');
    const menu = getMenu();
    const collectedTotal = menu.filter((d) => gState.collection[d.id]).length;
    if (prog) prog.textContent = `${collectedTotal} / ${menu.length}`;
    if (!track) return;

    const list = menu.filter((d) => {
      if (filterStar === 'all') return true;
      return String(getStars(d)) === String(filterStar);
    });

    // Sort: collected first, then highest stars
    list.sort((a, b) => {
      const ca = gState.collection[a.id] ? 1 : 0;
      const cb = gState.collection[b.id] ? 1 : 0;
      if (ca !== cb) return cb - ca;
      return getStars(b) - getStars(a);
    });

    track.innerHTML = list
      .map((d) => {
        const entry = gState.collection[d.id];
        const st = getStars(d);
        const cls = d.source_type === 'takeout' ? 'tone-takeout' : d.source_type === 'perk' ? 'tone-perk' : 'tone-homemade';
        if (entry) {
          const cover = window.LoveApp.dishCoverHtml(d);
          return `
          <button type="button" class="col-card is-owned star-${st}" data-dish-id="${esc(d.id)}">
            <span class="col-count">×${entry.count}</span>
            <div class="col-thumb">${cover}</div>
            <div class="col-stars">${starsText(st)}</div>
            <div class="col-name">${esc(d.name)}</div>
          </button>`;
        }
        return `
        <div class="col-card is-locked star-${st}">
          <div class="col-thumb locked-thumb">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>
          </div>
          <div class="col-stars">${starsText(st)}</div>
          <div class="col-name">${esc(d.name)}</div>
        </div>`;
      })
      .join('');

    track.querySelectorAll('.col-card.is-owned').forEach((card) => {
      card.addEventListener('click', () => {
        const dish = getMenu().find((d) => d.id === card.dataset.dishId);
        if (dish) window.LoveApp?.addDishToCart(dish);
      });
    });
  }

  function resizeCanvas(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function spawnParticles(list) {
    activeParticles.push(...list);
  }

  function renderDishSpecificParticles(dish, w, h) {
    const cx = w / 2;
    const cy = h / 2;
    const cat = dish.category || '';
    const src = dish.source_type || 'homemade';
    const out = [];

    if (src === 'perk') {
      // Burst of glowing hearts
      for (let i = 0; i < 28; i++) {
        const ang = (Math.PI * 2 * i) / 28 + Math.random() * 0.2;
        const spd = 2.5 + Math.random() * 4.5;
        out.push({ x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1.2, r: 5 + Math.random() * 5, alpha: 1, life: 0, max: 60 + Math.random() * 25, color: i % 2 ? '#ff6b8b' : '#ffd166', shape: 'heart' });
      }
    } else if (cat === '奶茶甜品') {
      // Glossy pearls & pastel confetti
      for (let i = 0; i < 32; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 5;
        out.push({ x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1, r: 4 + Math.random() * 6, alpha: 1, life: 0, max: 65, color: ['#f8a5c2', '#ffeaa7', '#a29bfe', '#ffffff'][i % 4], shape: 'circle' });
      }
    } else if (cat === '深夜夜宵') {
      // Sizzling sparks
      for (let i = 0; i < 36; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 3 + Math.random() * 6;
        out.push({ x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, r: 2 + Math.random() * 3, alpha: 1, life: 0, max: 45 + Math.random() * 20, color: i % 2 ? '#ff7b29' : '#ffd166', shape: 'spark' });
      }
    } else if (cat === '暖胃汤羹') {
      // Rising warm rings
      for (let i = 0; i < 6; i++) {
        out.push({ x: cx, y: cy + 40 - i * 16, vx: 0, vy: -1.4 - i * 0.25, r: 16 + i * 12, alpha: 0.75, life: 0, max: 70, color: '#ffe5a8', shape: 'ring' });
      }
    } else if (src === 'takeout') {
      // Speed streaks
      for (let i = 0; i < 26; i++) {
        const ang = (Math.PI * 2 * i) / 26;
        out.push({ x: cx + Math.cos(ang) * 20, y: cy + Math.sin(ang) * 20, vx: Math.cos(ang) * 9, vy: Math.sin(ang) * 9, r: 3, alpha: 0.95, life: 0, max: 35, color: '#ffb366', shape: 'spark' });
      }
    } else {
      // Homemade golden steam stars
      for (let i = 0; i < 24; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 2 + Math.random() * 4;
        out.push({ x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 0.8, r: 4 + Math.random() * 4, alpha: 1, life: 0, max: 60, color: i % 2 ? '#ffd166' : '#ff9f43', shape: 'star' });
      }
    }
    spawnParticles(out);
  }

  function drawParticle(ctx, p) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, p.alpha);
    ctx.fillStyle = p.color;
    ctx.strokeStyle = p.color;
    if (p.shape === 'ring') {
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.shape === 'spark') {
      ctx.lineWidth = p.r;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 2.4, p.y - p.vy * 2.4);
      ctx.stroke();
    } else if (p.shape === 'star') {
      ctx.translate(p.x, p.y);
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * p.r * 1.4, Math.sin(a) * p.r * 1.4);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * p.r * 0.45, Math.sin(a + Math.PI / 4) * p.r * 0.45);
      }
      ctx.closePath();
      ctx.fill();
    } else if (p.shape === 'heart') {
      ctx.translate(p.x, p.y);
      const s = p.r / 6;
      ctx.scale(s, s);
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(-8, -2, -8, -8, 0, -4);
      ctx.bezierCurveTo(8, -8, 8, -2, 0, 4);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function buildDomProp(effectId, color) {
    const props = document.getElementById('gachaProps');
    if (!props) return;
    props.innerHTML = '';

    if (effectId === 'zipper') {
      props.innerHTML = `
        <div class="gp-bag">
          <div class="gp-bag-top"></div>
          <div class="gp-zip-track"><div class="gp-zip-glow" style="background:${color};box-shadow:0 0 28px ${color}"></div><div class="gp-zip-pull"></div></div>
          <div class="gp-bag-bot"></div>
        </div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-bag', { scale: 0.72, y: 60 }, { scale: 1, y: 0, duration: 0.42, ease: 'elastic.out(1, 0.55)' });
        window.gsap.fromTo('.gp-zip-pull', { x: -130 }, { x: 130, duration: 0.72, delay: 0.25, ease: 'power3.inOut' });
        window.gsap.fromTo('.gp-zip-glow', { scaleX: 0 }, { scaleX: 1, duration: 0.72, delay: 0.25, ease: 'power3.inOut' });
        window.gsap.to('.gp-bag-top', { y: -110, rotation: -6, opacity: 0, duration: 0.45, delay: 0.92, ease: 'power3.in' });
        window.gsap.to('.gp-bag-bot', { y: 110, rotation: 5, opacity: 0, duration: 0.45, delay: 0.92, ease: 'power3.in' });
      }
    } else if (effectId === 'cloche') {
      props.innerHTML = `
        <div class="gp-cloche-wrap">
          <div class="gp-beam" style="background:linear-gradient(to top, ${color}, transparent)"></div>
          <div class="gp-cloche-dome"></div>
          <div class="gp-cloche-plate"></div>
        </div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-cloche-wrap', { scale: 0.7, y: 70 }, { scale: 1, y: 0, duration: 0.36, ease: 'back.out(1.9)' });
        window.gsap.to('.gp-cloche-dome', { x: 4, repeat: 5, yoyo: true, duration: 0.05, delay: 0.35 });
        window.gsap.to('.gp-cloche-dome', { y: -220, rotation: -18, opacity: 0, duration: 0.55, delay: 0.68, ease: 'power3.in' });
        window.gsap.fromTo('.gp-beam', { scaleY: 0, opacity: 0 }, { scaleY: 1, opacity: 0.95, duration: 0.42, delay: 0.68, ease: 'power3.out' });
      }
    } else if (effectId === 'giftbox') {
      props.innerHTML = `
        <div class="gp-gift">
          <div class="gp-gift-lid" style="border-color:${color}"></div>
          <div class="gp-gift-body" style="border-color:${color}"></div>
        </div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-gift', { scale: 0.4, rotation: -12 }, { scale: 1, rotation: 0, duration: 0.48, ease: 'elastic.out(1, 0.45)' });
        window.gsap.to('.gp-gift-lid', { y: -170, x: 45, rotation: 38, opacity: 0, duration: 0.5, delay: 0.62, ease: 'power3.out' });
        window.gsap.to('.gp-gift-body', { scale: 1.28, opacity: 0, duration: 0.42, delay: 0.78, ease: 'power2.in' });
      }
    } else if (effectId === 'capsule') {
      props.innerHTML = `
        <div class="gp-capsule">
          <div class="gp-cap-top" style="background:${color}"></div>
          <div class="gp-cap-bot"></div>
        </div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-capsule', { y: -260, rotation: -220 }, { y: 0, rotation: 0, duration: 0.62, ease: 'bounce.out' });
        window.gsap.to('.gp-cap-top', { y: -110, rotation: -35, opacity: 0, duration: 0.42, delay: 0.74, ease: 'power3.out' });
        window.gsap.to('.gp-cap-bot', { y: 110, rotation: 35, opacity: 0, duration: 0.42, delay: 0.74, ease: 'power3.out' });
      }
    } else if (effectId === 'tarot') {
      props.innerHTML = `<div class="gp-tarot" style="border-color:${color};box-shadow:0 0 42px ${color}"><svg viewBox="0 0 24 24" fill="${color}"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg></div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-tarot', { scale: 0.3, rotationY: 0 }, { scale: 1.15, rotationY: 720, duration: 1.05, ease: 'power4.inOut' });
        window.gsap.to('.gp-tarot', { scale: 1.7, opacity: 0, duration: 0.25, delay: 1.02 });
      }
    } else if (effectId === 'slot') {
      props.innerHTML = `
        <div class="gp-slot" style="border-color:${color}">
          <div class="gp-reel"><span>★</span><span>◆</span><span>●</span><span>★</span></div>
          <div class="gp-reel"><span>●</span><span>★</span><span>◆</span><span>★</span></div>
          <div class="gp-reel"><span>◆</span><span>●</span><span>★</span><span>★</span></div>
        </div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-slot', { scale: 0.7, y: 40 }, { scale: 1, y: 0, duration: 0.32, ease: 'back.out(2)' });
        document.querySelectorAll('.gp-reel').forEach((r, idx) => {
          window.gsap.fromTo(r, { y: 0 }, { y: -180, duration: 0.55 + idx * 0.16, delay: 0.12, ease: 'back.out(1.6)' });
        });
      }
    } else if (effectId === 'stargate' || effectId === 'prism' || effectId === 'heartbeat') {
      const rings = effectId === 'heartbeat' ? 3 : 4;
      props.innerHTML = Array.from({ length: rings }, (_, i) => `<div class="gp-gate-ring" style="--i:${i};border-color:${color};box-shadow:0 0 24px ${color}"></div>`).join('');
      if (window.gsap) {
        document.querySelectorAll('.gp-gate-ring').forEach((el, i) => {
          if (effectId === 'heartbeat') {
            window.gsap.fromTo(el, { scale: 0.2, opacity: 0 }, { scale: 1.4 + i * 0.35, opacity: 1, duration: 0.26, delay: i * 0.28, yoyo: true, repeat: 1, ease: 'power3.out' });
          } else {
            window.gsap.fromTo(el, { scale: 0.15, rotation: i * 45, opacity: 0 }, { scale: 1 + i * 0.36, rotation: i * 45 + 180, opacity: 1, duration: 0.9, ease: 'elastic.out(1, 0.55)' });
          }
        });
      }
    }
  }

  function runCanvasEffect(effectId, tierColor, durationMs, onDone) {
    const canvas = document.getElementById('gachaCanvas');
    if (!canvas) { onDone(); return; }
    const { ctx, w, h } = resizeCanvas(canvas);
    const start = performance.now();
    activeParticles = [];

    function frame(now) {
      if (!animating) return;
      const t = Math.min(1, (now - start) / durationMs);
      const cx = w / 2;
      const cy = h / 2;

      ctx.fillStyle = 'rgba(12, 12, 16, 0.24)';
      ctx.fillRect(0, 0, w, h);

      // Unique canvas choreography per effect
      if (effectId === 'meteor' || effectId === 'shower') {
        const count = effectId === 'shower' ? 7 : 1;
        for (let i = 0; i < count; i++) {
          const lt = Math.max(0, Math.min(1, (t - i * 0.06) / 0.65));
          const sx = w * (0.95 - i * 0.08);
          const sy = -40 - i * 20;
          const mx = sx + (cx - sx) * Math.pow(lt, 1.4);
          const my = sy + (cy - sy) * Math.pow(lt, 1.4);
          if (lt > 0 && lt < 1) {
            const grad = ctx.createLinearGradient(mx, my, mx + 140, my - 180);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.25, tierColor);
            grad.addColorStop(1, 'transparent');
            ctx.strokeStyle = grad;
            ctx.lineWidth = effectId === 'shower' ? 3 : 6;
            ctx.beginPath();
            ctx.moveTo(mx, my);
            ctx.lineTo(mx + 140, my - 180);
            ctx.stroke();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(mx, my, effectId === 'shower' ? 4 : 8, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        if (t > 0.62) {
          const r = (t - 0.62) * Math.max(w, h) * 1.4;
          ctx.strokeStyle = tierColor;
          ctx.lineWidth = Math.max(1, (1 - t) * 18);
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (effectId === 'twin-comet') {
        const ang = t * Math.PI * 5;
        const dist = (1 - Math.pow(t, 1.3)) * Math.min(w, h) * 0.55;
        [0, Math.PI].forEach((offset) => {
          const x = cx + Math.cos(ang + offset) * dist;
          const y = cy + Math.sin(ang + offset) * dist;
          ctx.fillStyle = offset === 0 ? tierColor : '#ffffff';
          ctx.beginPath();
          ctx.arc(x, y, 7 + t * 5, 0, Math.PI * 2);
          ctx.fill();
        });
      } else if (effectId === 'rift') {
        const len = Math.min(w, h) * 0.9 * Math.min(1, t * 2);
        const open = Math.max(0, (t - 0.35) * 48);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-0.45);
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = tierColor;
        ctx.shadowBlur = 32;
        ctx.fillRect(-len / 2, -open / 2 - 2, len, open + 4);
        ctx.restore();
      } else if (effectId === 'firework') {
        if (t < 0.45) {
          const ry = h - (t / 0.45) * (h * 0.52);
          ctx.fillStyle = tierColor;
          ctx.beginPath();
          ctx.arc(cx, ry, 5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const bt = (t - 0.45) / 0.55;
          for (let i = 0; i < 36; i++) {
            const a = (Math.PI * 2 * i) / 36;
            const d = bt * 200;
            ctx.fillStyle = i % 2 ? tierColor : '#fff';
            ctx.globalAlpha = 1 - bt;
            ctx.beginPath();
            ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d + bt * bt * 60, 3.5, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      } else if (effectId === 'aurora') {
        for (let i = 0; i < 4; i++) {
          ctx.save();
          ctx.globalAlpha = 0.25;
          ctx.fillStyle = i % 2 ? tierColor : '#ffffff';
          const shift = t * 180 * (i % 2 ? 1 : -1);
          ctx.beginPath();
          ctx.ellipse(cx + shift, cy + (i - 1.5) * 80, w * 0.55, 42, 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (effectId === 'collapse') {
        for (let i = 0; i < 40; i++) {
          const a = (Math.PI * 2 * i) / 40 + t * 2;
          const d = t < 0.72 ? (1 - t / 0.72) * 280 : ((t - 0.72) / 0.28) * 320;
          ctx.fillStyle = i % 3 === 0 ? '#fff' : tierColor;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (effectId === 'bubbles') {
        for (let i = 0; i < 16; i++) {
          const by = h - ((t * 1.15 + i * 0.08) % 1.2) * h;
          const bx = cx + Math.sin(i * 1.9 + t * 4) * 120;
          ctx.strokeStyle = i % 2 ? tierColor : 'rgba(255,255,255,0.75)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(bx, by, 10 + (i % 4) * 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (effectId === 'flame') {
        for (let i = 0; i < 28; i++) {
          const a = t * 7 + (Math.PI * 2 * i) / 28;
          const d = 50 + Math.sin(t * Math.PI) * 90;
          ctx.fillStyle = i % 2 ? '#ff6b2b' : tierColor;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d - t * 40, 6 + (1 - t) * 5, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (effectId === 'scan') {
        const sy = h * t;
        ctx.strokeStyle = tierColor;
        ctx.lineWidth = 4;
        ctx.shadowColor = tierColor;
        ctx.shadowBlur = 24;
        ctx.beginPath();
        ctx.moveTo(0, sy);
        ctx.lineTo(w, sy);
        ctx.stroke();
        ctx.shadowBlur = 0;
      } else if (effectId === 'sakura') {
        for (let i = 0; i < 32; i++) {
          const a = (Math.PI * 2 * i) / 32 + t * 4.5;
          const d = (1 - t * 0.7) * 240;
          ctx.save();
          ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d);
          ctx.rotate(a);
          ctx.fillStyle = i % 2 ? '#ff8fab' : tierColor;
          ctx.beginPath();
          ctx.ellipse(0, 0, 9, 4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else {
        // Default energetic shockwave backing for DOM-prop effects (zipper/cloche/giftbox/capsule/tarot/slot/stargate/prism/heartbeat)
        if (t > 0.55) {
          const bt = (t - 0.55) / 0.45;
          ctx.strokeStyle = tierColor;
          ctx.lineWidth = Math.max(1, (1 - bt) * 14);
          ctx.beginPath();
          ctx.arc(cx, cy, bt * Math.max(w, h) * 0.85, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Update & draw dish-specific particles
      for (let i = activeParticles.length - 1; i >= 0; i--) {
        const p = activeParticles[i];
        p.life += 1;
        p.x += p.vx;
        p.y += p.vy;
        if (p.shape === 'ring') p.r += 2.6;
        else { p.vx *= 0.96; p.vy *= 0.96; }
        p.alpha = 1 - p.life / p.max;
        drawParticle(ctx, p);
        if (p.life >= p.max) activeParticles.splice(i, 1);
      }

      if (t < 1) {
        rafId = requestAnimationFrame(frame);
      } else {
        onDone();
      }
    }
    rafId = requestAnimationFrame(frame);
  }

  function keepParticlesLoop() {
    const canvas = document.getElementById('gachaCanvas');
    if (!canvas) return;
    const { ctx, w, h } = resizeCanvas(canvas);
    function tick() {
      const overlay = document.getElementById('gachaOverlay');
      if (!overlay || overlay.hidden) return;
      ctx.clearRect(0, 0, w, h);
      for (let i = activeParticles.length - 1; i >= 0; i--) {
        const p = activeParticles[i];
        p.life += 1;
        p.x += p.vx;
        p.y += p.vy;
        if (p.shape === 'ring') p.r += 2.2;
        else { p.vx *= 0.95; p.vy *= 0.95; }
        p.alpha = 1 - p.life / p.max;
        drawParticle(ctx, p);
        if (p.life >= p.max) activeParticles.splice(i, 1);
      }
      if (activeParticles.length > 0) rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
  }

  function showResults(results) {
    animating = false;
    clearTimeout(revealTimer);
    cancelAnimationFrame(rafId);

    const props = document.getElementById('gachaProps');
    const flash = document.getElementById('gachaFlash');
    const resultBox = document.getElementById('gachaResult');
    const wrap = document.getElementById('gachaCardsWrap');
    const sunburst = document.getElementById('gachaSunburst');
    const skipBtn = document.getElementById('btnSkipGacha');
    if (props) props.innerHTML = '';
    if (skipBtn) skipBtn.hidden = true;

    const maxStar = Math.max(...results.map((r) => getStars(r.dish)));
    const tier = RARITY_COLOR[maxStar] || RARITY_COLOR[3];

    if (flash) {
      flash.style.background = tier.main;
      if (window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.gsap.fromTo(flash, { opacity: 0.72 }, { opacity: 0, duration: 0.45, ease: 'power3.out' });
      }
    }

    if (sunburst) sunburst.hidden = maxStar < 5;

    const isSingle = results.length === 1;
    wrap.className = isSingle ? 'gacha-cards-wrap is-single' : 'gacha-cards-wrap is-ten';
    wrap.innerHTML = results
      .map(({ dish, isNew }) => {
        const st = getStars(dish);
        const cls = dish.source_type === 'takeout' ? 'tone-takeout' : dish.source_type === 'perk' ? 'tone-perk' : 'tone-homemade';
        const cover = window.LoveApp.dishCoverHtml(dish);
        return `
        <button type="button" class="pull-card star-${st} ${isSingle ? 'is-hero' : ''}" data-dish-id="${esc(dish.id)}">
          ${isNew ? '<span class="new-badge">NEW</span>' : ''}
          <div class="pull-thumb">${cover}</div>
          <div class="pull-stars">${starsText(st)}</div>
          <div class="pull-name">${esc(dish.name)}</div>
          ${isSingle ? `<div class="pull-src">${SOURCE_LABEL[dish.source_type] || '我做的菜'}</div>` : ''}
        </button>`;
      })
      .join('');

    wrap.querySelectorAll('.pull-card').forEach((card) => {
      card.addEventListener('click', () => {
        const d = getMenu().find((m) => m.id === card.dataset.dishId);
        if (d) window.LoveApp?.addDishToCart(d);
      });
    });

    resultBox.hidden = false;

    // Trigger dish-specific particles for top dish
    const topDish = results.reduce((best, cur) => (getStars(cur.dish) >= getStars(best.dish) ? cur : best), results[0]).dish;
    renderDishSpecificParticles(topDish, window.innerWidth, window.innerHeight);
    keepParticlesLoop();

    if (window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      if (maxStar === 5) {
        window.gsap.fromTo('#gachaResult', { x: -6 }, { x: 0, duration: 0.36, ease: 'elastic.out(2.2, 0.25)' });
      }
      window.gsap.fromTo(
        wrap.querySelectorAll('.pull-card'),
        { scale: 0.35, y: 36, opacity: 0 },
        { scale: 1, y: 0, opacity: 1, duration: 0.46, stagger: isSingle ? 0 : 0.045, ease: 'back.out(1.75)' }
      );
    }

    if (window.LGButtonGlass?.mountAll) window.LGButtonGlass.mountAll(resultBox);
  }

  function startPull(count) {
    const cost = count === 10 ? 10 : 1;
    if (gState.bobo < cost) {
      window.LoveApp?.toast(`需要 ${cost} 啵啵`, 'warning');
      return;
    }

    const menu = getMenu();
    if (!menu.length) return;

    gState.bobo -= cost;
    lastPullCount = count;

    const results = [];
    let hasFive = false;
    for (let i = 0; i < count; i++) {
      const forceFive = count === 10 && i === count - 1 && !hasFive;
      const dish = pickOneDish(forceFive);
      if (!dish) continue;
      if (getStars(dish) === 5) hasFive = true;
      const isNew = !gState.collection[dish.id];
      gState.collection[dish.id] = {
        count: (gState.collection[dish.id]?.count || 0) + 1,
        firstAt: gState.collection[dish.id]?.firstAt || new Date().toISOString(),
      };
      results.push({ dish, isNew });
    }
    lastPullResults = results;
    saveState();
    renderBobo();
    renderCollection();

    const maxStar = Math.max(...results.map((r) => getStars(r.dish)));
    const tier = RARITY_COLOR[maxStar] || RARITY_COLOR[3];
    const effect = DRAW_EFFECTS[Math.floor(Math.random() * DRAW_EFFECTS.length)];

    const overlay = document.getElementById('gachaOverlay');
    const resultBox = document.getElementById('gachaResult');
    const badge = document.getElementById('gachaEffectName');
    const skipBtn = document.getElementById('btnSkipGacha');
    const canvas = document.getElementById('gachaCanvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = tier.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    overlay.style.background = `radial-gradient(circle at center, ${tier.bg}, #0a0a0e)`;
    overlay.hidden = false;
    resultBox.hidden = true;
    if (skipBtn) skipBtn.hidden = false;
    if (badge) {
      badge.textContent = effect.name;
      badge.style.color = tier.main;
    }

    animating = true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      revealTimer = setTimeout(() => showResults(results), 220);
      return;
    }

    buildDomProp(effect.id, tier.main);
    runCanvasEffect(effect.id, tier.main, 1280, () => showResults(results));
  }

  function closeOverlay() {
    animating = false;
    clearTimeout(revealTimer);
    cancelAnimationFrame(rafId);
    activeParticles = [];
    const overlay = document.getElementById('gachaOverlay');
    const props = document.getElementById('gachaProps');
    if (overlay) overlay.hidden = true;
    if (props) props.innerHTML = '';
  }

  function bindEvents() {
    document.getElementById('btnPullOne')?.addEventListener('click', () => startPull(1));
    document.getElementById('btnPullTen')?.addEventListener('click', () => startPull(10));
    document.getElementById('btnRefillBobo')?.addEventListener('click', () => {
      gState.bobo += 20;
      saveState();
      renderBobo();
      window.LoveApp?.toast('已补充 20 啵啵', 'success');
    });
    document.getElementById('btnSkipGacha')?.addEventListener('click', () => {
      if (animating && lastPullResults.length) showResults(lastPullResults);
    });
    document.getElementById('btnGachaClose')?.addEventListener('click', closeOverlay);
    document.getElementById('btnGachaAgain')?.addEventListener('click', () => startPull(lastPullCount));
    document.getElementById('btnGachaAddAll')?.addEventListener('click', () => {
      lastPullResults.forEach(({ dish }) => window.LoveApp?.addDishToCart(dish));
      closeOverlay();
      window.LoveApp?.toast('已加入餐篮', 'success');
    });
    document.getElementById('collectionFilter')?.addEventListener('lg-change', (e) => {
      filterStar = e.detail.value || 'all';
      renderCollection();
    });
  }

  function onEnter() {
    renderBobo();
    renderPoolPreview();
    renderCollection();
  }

  function init() {
    bindEvents();
    onEnter();
  }

  window.LoveGacha = { onEnter, startPull, DRAW_EFFECTS };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
