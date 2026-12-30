/* Love Menu · 祈愿 v2 (60 High-Impact Elastic Effects + Level-Up Progress + Escalating Card Showcase) */
(function () {
  const STORE_KEY = 'love_menu_gacha_v1';

  const RARITY_COLOR = {
    5: { main: '#f5b82e', alt: '#fff1b8', accent: '#ff9ec6', glow: 'rgba(245, 184, 46, 0.68)', bg: '#261907', label: '璨金高光' },
    4: { main: '#b56bff', alt: '#e5c4ff', glow: 'rgba(181, 107, 255, 0.56)', bg: '#1c102d', label: '紫曜星芒' },
    3: { main: '#7aa8ff', alt: '#b5a8ff', glow: 'rgba(122, 168, 255, 0.42)', bg: '#13162a', label: '星尘微光' },
  };

  const SHOWCASE_TITLES = [
    '清透微光',
    '流光初现',
    '霓虹棱镜',
    '星辉圣殿',
    '幻彩超新星',
    '永恒星穹 MAX',
  ];

  // 12 visual families × 5 unique choreographies = 60 distinct draw effects
  const DRAW_EFFECTS = [
    // 1. 天体星穹
    { id: 'meteor', name: '星穹流星', family: 'celestial', variant: 0, propType: 'none', hueShift: 0, shake: 1.0 },
    { id: 'twin-comet', name: '双星交汇', family: 'celestial', variant: 1, propType: 'none', hueShift: 18, shake: 1.1 },
    { id: 'shower', name: '流星雨幕', family: 'celestial', variant: 2, propType: 'none', hueShift: -15, shake: 1.2 },
    { id: 'supernova', name: '超新星爆', family: 'celestial', variant: 3, propType: 'crystal', hueShift: 28, shake: 1.5 },
    { id: 'blackhole', name: '黑洞视界', family: 'celestial', variant: 4, propType: 'portal', hueShift: -40, shake: 1.4 },

    // 2. 机械拆封
    { id: 'zipper', name: '战术拉链', family: 'mech', variant: 0, propType: 'zipper', hueShift: 0, shake: 1.1 },
    { id: 'vault', name: '保险金库', family: 'mech', variant: 1, propType: 'vault', hueShift: 20, shake: 1.3 },
    { id: 'cube', name: '量子魔方', family: 'mech', variant: 2, propType: 'cube', hueShift: -25, shake: 1.2 },
    { id: 'clock', name: '齿轮星钟', family: 'mech', variant: 3, propType: 'vault', hueShift: 35, shake: 1.0 },
    { id: 'pod', name: '电磁密封舱', family: 'mech', variant: 4, propType: 'capsule', hueShift: -50, shake: 1.3 },

    // 3. 美食厨艺
    { id: 'cloche', name: '主厨掀盖', family: 'culinary', variant: 0, propType: 'cloche', hueShift: 8, shake: 1.1 },
    { id: 'flame', name: '烈焰锅气', family: 'culinary', variant: 1, propType: 'none', hueShift: -20, shake: 1.35 },
    { id: 'soup-boil', name: '金汤沸腾', family: 'culinary', variant: 2, propType: 'cloche', hueShift: 25, shake: 1.0 },
    { id: 'knife-flash', name: '流星刀光', family: 'culinary', variant: 3, propType: 'blade', hueShift: -10, shake: 1.4 },
    { id: 'sugar-nebula', name: '糖丝星云', family: 'culinary', variant: 4, propType: 'none', hueShift: 45, shake: 0.95 },

    // 4. 浪漫花雨
    { id: 'sakura', name: '樱花旋风', family: 'romance', variant: 0, propType: 'none', hueShift: 330, shake: 0.9 },
    { id: 'rose-burst', name: '玫瑰星爆', family: 'romance', variant: 1, propType: 'crystal', hueShift: 345, shake: 1.2 },
    { id: 'heartbeat', name: '心跳共振', family: 'romance', variant: 2, propType: 'portal', hueShift: 350, shake: 1.3 },
    { id: 'firefly', name: '萤火银河', family: 'romance', variant: 3, propType: 'none', hueShift: 55, shake: 0.85 },
    { id: 'feather', name: '星羽飘落', family: 'romance', variant: 4, propType: 'tarot', hueShift: 290, shake: 0.9 },

    // 5. 光学晶体
    { id: 'prism', name: '水晶棱镜', family: 'crystal', variant: 0, propType: 'crystal', hueShift: 190, shake: 1.1 },
    { id: 'kaleido', name: '万花筒境', family: 'crystal', variant: 1, propType: 'crystal', hueShift: 260, shake: 1.2 },
    { id: 'mirror-fix', name: '碎镜重圆', family: 'crystal', variant: 2, propType: 'blade', hueShift: 175, shake: 1.3 },
    { id: 'aurora', name: '七彩极光', family: 'crystal', variant: 3, propType: 'none', hueShift: 140, shake: 1.0 },
    { id: 'holo-warp', name: '全息折跃', family: 'crystal', variant: 4, propType: 'cube', hueShift: 220, shake: 1.35 },

    // 6. 能量武器
    { id: 'rift', name: '时空裂隙', family: 'energy', variant: 0, propType: 'blade', hueShift: 200, shake: 1.45 },
    { id: 'excalibur', name: '圣剑斩光', family: 'energy', variant: 1, propType: 'blade', hueShift: 45, shake: 1.55 },
    { id: 'thunder', name: '雷霆万钧', family: 'energy', variant: 2, propType: 'none', hueShift: 210, shake: 1.6 },
    { id: 'cannon', name: '轨道光炮', family: 'energy', variant: 3, propType: 'portal', hueShift: 15, shake: 1.55 },
    { id: 'photon-grid', name: '光子矩阵', family: 'energy', variant: 4, propType: 'cube', hueShift: 165, shake: 1.25 },

    // 7. 盲盒游乐
    { id: 'giftbox', name: '礼盒弹射', family: 'toy', variant: 0, propType: 'giftbox', hueShift: 10, shake: 1.15 },
    { id: 'capsule', name: '扭蛋滚落', family: 'toy', variant: 1, propType: 'capsule', hueShift: 30, shake: 1.1 },
    { id: 'slot', name: '幸运拉霸', family: 'toy', variant: 2, propType: 'slot', hueShift: 42, shake: 1.25 },
    { id: 'wheel', name: '黄金转盘', family: 'toy', variant: 3, propType: 'wheel', hueShift: 38, shake: 1.2 },
    { id: 'pinball', name: '弹珠狂潮', family: 'toy', variant: 4, propType: 'none', hueShift: 110, shake: 1.3 },

    // 8. 奇幻魔法
    { id: 'tarot', name: '塔罗翻牌', family: 'magic', variant: 0, propType: 'tarot', hueShift: 270, shake: 1.1 },
    { id: 'hexagram', name: '六芒法阵', family: 'magic', variant: 1, propType: 'portal', hueShift: 280, shake: 1.3 },
    { id: 'stargate', name: '星门开启', family: 'magic', variant: 2, propType: 'portal', hueShift: 205, shake: 1.4 },
    { id: 'rune-chain', name: '符文链解', family: 'magic', variant: 3, propType: 'vault', hueShift: 245, shake: 1.2 },
    { id: 'alchemy', name: '炼金熔炉', family: 'magic', variant: 4, propType: 'crystal', hueShift: 32, shake: 1.35 },

    // 9. 自然元素
    { id: 'tornado', name: '龙卷风眼', family: 'nature', variant: 0, propType: 'none', hueShift: 170, shake: 1.3 },
    { id: 'frost', name: '冰晶绽裂', family: 'nature', variant: 1, propType: 'crystal', hueShift: 195, shake: 1.2 },
    { id: 'tide', name: '潮汐漩涡', family: 'nature', variant: 2, propType: 'none', hueShift: 205, shake: 1.15 },
    { id: 'eclipse', name: '日蚀金环', family: 'nature', variant: 3, propType: 'portal', hueShift: 40, shake: 1.45 },
    { id: 'fullmoon', name: '月相圆满', family: 'nature', variant: 4, propType: 'none', hueShift: 52, shake: 1.0 },

    // 10. 赛博霓虹
    { id: 'scan', name: '光束扫描', family: 'cyber', variant: 0, propType: 'none', hueShift: 185, shake: 1.0 },
    { id: 'glitch', name: '故障跃迁', family: 'cyber', variant: 1, propType: 'cube', hueShift: 315, shake: 1.45 },
    { id: 'datastream', name: '数据洪流', family: 'cyber', variant: 2, propType: 'zipper', hueShift: 155, shake: 1.2 },
    { id: 'cyber-gate', name: '赛博霓虹门', family: 'cyber', variant: 3, propType: 'portal', hueShift: 300, shake: 1.35 },
    { id: 'radar', name: '脉冲雷达', family: 'cyber', variant: 4, propType: 'wheel', hueShift: 145, shake: 1.1 },

    // 11. 庆典烟火
    { id: 'firework', name: '烟花绽放', family: 'festival', variant: 0, propType: 'none', hueShift: 12, shake: 1.3 },
    { id: 'confetti', name: '金箔礼炮', family: 'festival', variant: 1, propType: 'giftbox', hueShift: 45, shake: 1.25 },
    { id: 'lantern', name: '灯笼升空', family: 'festival', variant: 2, propType: 'none', hueShift: 22, shake: 0.9 },
    { id: 'ribbon', name: '霓虹彩带', family: 'festival', variant: 3, propType: 'none', hueShift: 320, shake: 1.1 },
    { id: 'spark-fall', name: '星火瀑布', family: 'festival', variant: 4, propType: 'none', hueShift: 35, shake: 1.35 },

    // 12. 流体星泡
    { id: 'bubbles', name: '星泡升腾', family: 'fluid', variant: 0, propType: 'capsule', hueShift: 195, shake: 0.95 },
    { id: 'mercury', name: '液态水银', family: 'fluid', variant: 1, propType: 'none', hueShift: 220, shake: 1.2 },
    { id: 'collapse', name: '引力坍缩', family: 'fluid', variant: 2, propType: 'portal', hueShift: 270, shake: 1.45 },
    { id: 'ripple', name: '波纹共振', family: 'fluid', variant: 3, propType: 'none', hueShift: 185, shake: 1.1 },
    { id: 'nebula', name: '星云诞生', family: 'fluid', variant: 4, propType: 'crystal', hueShift: 295, shake: 1.4 },
  ];

  const SOURCE_LABEL = {
    homemade: '我做的菜',
    takeout: '常点外卖',
    perk: '浪漫彩蛋',
  };

  // 6 unmistakably different per-dish vibe profiles (visual, audio, haptic, physics)
  const DISH_VIBES = {
    perk: { key: 'perk', stamp: '专属特权', bg: '#381226', c1: '#ff6b8b', c2: '#ffd166', haptic: [25, 50, 35] },
    dessert: { key: 'dessert', stamp: 'Q弹甜心', bg: '#2f1938', c1: '#ff9ff3', c2: '#ffeaa7', haptic: [15, 25, 15] },
    night: { key: 'night', stamp: '炭火炙烤', bg: '#2b1209', c1: '#ff6b2b', c2: '#ffd166', haptic: [45, 25, 30] },
    soup: { key: 'soup', stamp: '温润暖胃', bg: '#132926', c1: '#7bed9f', c2: '#ffe5a8', haptic: [20] },
    takeout: { key: 'takeout', stamp: '极速送达', bg: '#152238', c1: '#ffa502', c2: '#5ed3ff', haptic: [18, 22, 18] },
    homemade: { key: 'homemade', stamp: '现炒出锅', bg: '#30200b', c1: '#f5b82e', c2: '#ff8a5c', haptic: [30, 20] },
  };

  function getDishVibe(dish) {
    if (!dish) return DISH_VIBES.homemade;
    if (dish.source_type === 'perk' || dish.category === '浪漫彩蛋') return DISH_VIBES.perk;
    if (dish.category === '奶茶甜品') return DISH_VIBES.dessert;
    if (dish.category === '深夜夜宵') return DISH_VIBES.night;
    if (dish.category === '暖胃汤羹') return DISH_VIBES.soup;
    if (dish.source_type === 'takeout' || dish.category === '常点外卖') return DISH_VIBES.takeout;
    return DISH_VIBES.homemade;
  }

  let audioCtx = null;
  function getAudioCtx() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch (_) {
      return null;
    }
  }

  function playTone(ctx, freq, startOffset, dur, type = 'triangle', gainPeak = 0.08, endFreq = null) {
    const t = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gainPeak, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function playDishSfx(vibeKey, stars) {
    const vibe = DISH_VIBES[vibeKey] || DISH_VIBES.homemade;
    try { navigator.vibrate?.(vibe.haptic); } catch (_) {}
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      if (vibeKey === 'perk') {
        [349.23, 440, 523.25, 659.25].forEach((f, i) => playTone(ctx, f, i * 0.07, 0.42, 'sine', 0.08));
      } else if (vibeKey === 'dessert') {
        playTone(ctx, 420, 0, 0.16, 'sine', 0.09, 680);
        playTone(ctx, 520, 0.1, 0.18, 'sine', 0.09, 860);
      } else if (vibeKey === 'night') {
        playTone(ctx, 130, 0, 0.28, 'sawtooth', 0.09, 52);
        // Short sizzling noise burst
        const len = Math.floor(ctx.sampleRate * 0.22);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const filt = ctx.createBiquadFilter();
        filt.type = 'bandpass';
        filt.frequency.value = 3400;
        const g = ctx.createGain();
        g.gain.value = 0.06;
        src.connect(filt);
        filt.connect(g);
        g.connect(ctx.destination);
        src.start(ctx.currentTime + 0.04);
      } else if (vibeKey === 'soup') {
        playTone(ctx, 587.33, 0, 0.55, 'sine', 0.07);
        playTone(ctx, 880, 0.14, 0.55, 'sine', 0.06);
      } else if (vibeKey === 'takeout') {
        playTone(ctx, 880, 0, 0.16, 'triangle', 0.08);
        playTone(ctx, 660, 0.13, 0.22, 'triangle', 0.08);
      } else {
        [523.25, 659.25, 783.99].forEach((f, i) => playTone(ctx, f, i * 0.055, 0.34, 'triangle', 0.07));
      }
      if (stars === 5) {
        [1046.5, 1318.5, 1567.98].forEach((f, i) => playTone(ctx, f, 0.16 + i * 0.06, 0.48, 'sine', 0.05));
      }
    } catch (_) {}
  }

  function playTierSfx(stars, isFirst = true) {
    if (stars === 5) {
      try { navigator.vibrate?.([35, 30, 50]); } catch (_) {}
    } else if (stars === 4) {
      try { navigator.vibrate?.([16]); } catch (_) {}
    }
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      if (stars === 3) {
        if (!isFirst) return;
        playTone(ctx, 523.25, 0, 0.18, 'sine', 0.045);
        playTone(ctx, 659.25, 0.05, 0.22, 'sine', 0.035);
      } else if (stars === 4) {
        playTone(ctx, 587.33, 0, 0.28, 'triangle', 0.065);
        playTone(ctx, 880, 0.06, 0.34, 'sine', 0.055);
      } else if (stars === 5) {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          playTone(ctx, f, i * 0.055, 0.52, 'sine', i >= 3 ? 0.065 : 0.055);
        });
      }
    } catch (_) {}
  }

  let gState = loadState();
  let filterStar = 'all';
  let filterOwnership = 'all';
  let lastPullResults = [];
  let lastPullCount = 1;
  let animating = false;
  let rafId = 0;
  let revealTimer = 0;
  let resultTimers = [];
  let activeParticles = [];

  function clearResultTimers() {
    while (resultTimers.length) {
      clearTimeout(resultTimers.pop());
    }
  }

  // Hero stage ambient particle engine (replaces flat SVG-only altar feel)
  let heroRaf = 0;
  let heroRunning = false;
  let heroOrbits = [];
  let heroMotes = [];
  let heroBursts = [];
  let heroSize = { w: 0, h: 0 };

  // Showcase state
  let showcaseDish = null;
  let showcaseMaxLv = 0;
  let showcasePlayingLv = 0;
  let showcaseRaf = 0;
  let showcaseParticles = [];

  // Offscreen radial-glow sprite cache for luminous bokeh & star cores
  const glowCache = new Map();
  function getGlowSprite(color) {
    let spr = glowCache.get(color);
    if (spr) return spr;
    spr = document.createElement('canvas');
    spr.width = 48;
    spr.height = 48;
    const gctx = spr.getContext('2d');
    const grad = gctx.createRadialGradient(24, 24, 1, 24, 24, 24);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.28, color);
    grad.addColorStop(0.62, color + '55');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, 48, 48);
    if (glowCache.size > 48) glowCache.clear();
    glowCache.set(color, spr);
    return spr;
  }

  function loadState() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      if (raw && typeof raw.bobo === 'number') {
        return { bobo: raw.bobo, collection: raw.collection || {}, pity: raw.pity || 0 };
      }
    } catch (_) {}
    return { bobo: 50, collection: {}, pity: 0 };
  }

  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(gState)); } catch (_) {}
  }

  // Level math: Lv.1 = 10, Lv.2 = +20 (30), Lv.3 = +30 (60), Lv.4 = +40 (100), ...
  function getLevelInfo(count) {
    const total = Math.max(0, Math.floor(count || 0));
    let level = 0;
    let remaining = total;
    let need = 10;
    while (remaining >= need) {
      remaining -= need;
      level += 1;
      need = (level + 1) * 10;
    }
    return { level, current: remaining, need, ratio: need ? remaining / need : 0, total };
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
    return typeof window.getDishStars === 'function' ? window.getDishStars(dish) : 3;
  }

  function starsText(n) {
    return '★'.repeat(Math.max(3, Math.min(5, n)));
  }

  function hslAccent(baseHex, shift) {
    if (!shift) return baseHex;
    // Fast hex -> subtle hue variation
    const n = parseInt(baseHex.slice(1), 16);
    let r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    const nh = (h + shift * 0.45 + 360) % 360;
    return `hsl(${Math.round(nh)}, ${Math.max(70, Math.round(s * 100))}%, ${Math.max(58, Math.round(l * 100))}%)`;
  }

  function pickOneDish(forceFourPlus) {
    const menu = getMenu();
    if (!menu.length) return null;
    const byStar = {
      5: menu.filter((d) => getStars(d) === 5),
      4: menu.filter((d) => getStars(d) === 4),
      3: menu.filter((d) => getStars(d) === 3),
    };
    const r = Math.random();
    let tier = 3;
    if (gState.pity >= 49) tier = 5;
    else if (forceFourPlus) tier = r < 0.03 ? 5 : 4;
    else if (r < 0.03) tier = 5;
    else if (r < 0.30) tier = 4;
    else tier = 3;
    const pool = byStar[tier]?.length ? byStar[tier] : menu;
    const dish = pool[Math.floor(Math.random() * pool.length)];
    if (getStars(dish) === 5) gState.pity = 0;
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
    const featured = getMenu().filter((d) => getStars(d) === 5).slice(0, 4);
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
      if (filterStar !== 'all' && String(getStars(d)) !== String(filterStar)) return false;
      const owned = Boolean(gState.collection[d.id]);
      if (filterOwnership === 'owned' && !owned) return false;
      if (filterOwnership === 'locked' && owned) return false;
      return true;
    });
    list.sort((a, b) => {
      const ca = gState.collection[a.id]?.count || 0;
      const cb = gState.collection[b.id]?.count || 0;
      if ((ca > 0) !== (cb > 0)) return cb > 0 ? 1 : -1;
      const la = getLevelInfo(ca).level;
      const lb = getLevelInfo(cb).level;
      if (la !== lb) return lb - la;
      return getStars(b) - getStars(a);
    });

    track.innerHTML = list
      .map((d) => {
        const entry = gState.collection[d.id];
        const st = getStars(d);
        if (entry) {
          const info = getLevelInfo(entry.count);
          const lvCls = `lv-${Math.min(5, info.level)}`;
          const vibe = getDishVibe(d);
          const pct = Math.round(info.ratio * 100);
          return `
          <button type="button" class="col-card is-owned star-${st} ${lvCls} vibe-${vibe.key}" data-dish-id="${esc(d.id)}">
            <span class="lv-badge">Lv.${info.level}</span>
            <span class="col-count">×${entry.count}</span>
            <div class="col-thumb">${window.LoveApp.dishCoverHtml(d)}</div>
            <div class="col-stars">${starsText(st)}</div>
            <div class="col-name">${esc(d.name)}</div>
            <div class="col-xp-bar"><span style="width:${pct}%"></span></div>
          </button>`;
        }
        return `
        <div class="col-card is-locked star-${st}">
          <div class="col-thumb locked-thumb">
            <img class="wish-art gift" src="./assets/wish/gift.webp" alt="" draggable="false" /><span class="lock-label">未解锁</span>
          </div>
          <div class="col-stars">${starsText(st)}</div>
          <div class="col-name">${esc(d.name)}</div>
        </div>`;
      })
      .join('');

    track.querySelectorAll('.col-card.is-owned').forEach((card) => {
      card.addEventListener('click', () => {
        const dish = getMenu().find((d) => d.id === card.dataset.dishId);
        if (dish) openCardShowcase(dish);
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

  function drawParticle(ctx, p) {
    ctx.save();
    const flicker = p.twinkle ? 0.65 + 0.35 * Math.sin(p.life * p.twinkle + (p.phase || 0)) : 1;
    ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * flicker));
    ctx.fillStyle = p.color;
    ctx.strokeStyle = p.color;
    if (p.shape === 'orb') {
      const rad = p.r * 3.1;
      if (/^#[0-9a-f]{6}$/i.test(p.color)) {
        ctx.drawImage(getGlowSprite(p.color), p.x - rad, p.y - rad, rad * 2, rad * 2);
      } else {
        const grad = ctx.createRadialGradient(p.x, p.y, 0.5, p.x, p.y, rad);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.4, p.color);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.shape === 'confetti') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      const flip = Math.cos(p.tilt || 0);
      ctx.scale(1, Math.max(0.22, Math.abs(flip)));
      ctx.fillRect(-p.r * 1.1, -p.r * 0.55, p.r * 2.2, p.r * 1.1);
      if (flip > 0.7) {
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.fillRect(-p.r * 0.8, -p.r * 0.35, p.r * 1.6, p.r * 0.45);
      }
    } else if (p.shape === 'petal') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      const s = p.r * 0.24;
      ctx.scale(s, s * (0.65 + 0.35 * Math.abs(Math.cos(p.tilt || 0))));
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.bezierCurveTo(8, -6, 9, 4, 0, 10);
      ctx.bezierCurveTo(-9, 4, -8, -6, 0, -10);
      ctx.closePath();
      ctx.fill();
    } else if (p.shape === 'ring') {
      ctx.lineWidth = p.lw || 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.shape === 'spark') {
      const tx = p.x - p.vx * 3.8;
      const ty = p.y - p.vy * 3.8;
      const g = ctx.createLinearGradient(p.x, p.y, tx, ty);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, p.color);
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = Math.max(1.4, p.r * 0.72);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(1.2, p.r * 0.42), 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shape === 'shard') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.beginPath();
      ctx.moveTo(0, -p.r * 1.45);
      ctx.lineTo(p.r * 0.72, 0);
      ctx.lineTo(0, p.r * 1.45);
      ctx.lineTo(-p.r * 0.72, 0);
      ctx.closePath();
      ctx.fill();
    } else if (p.shape === 'star') {
      if (/^#[0-9a-f]{6}$/i.test(p.color)) {
        const halo = p.r * 2.6;
        ctx.drawImage(getGlowSprite(p.color), p.x - halo, p.y - halo, halo * 2, halo * 2);
      }
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot || 0);
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.lineTo(Math.cos(a) * p.r * 1.85, Math.sin(a) * p.r * 1.85);
        ctx.lineTo(Math.cos(a + Math.PI / 4) * p.r * 0.36, Math.sin(a + Math.PI / 4) * p.r * 0.36);
      }
      ctx.closePath();
      ctx.fill();
    } else if (p.shape === 'heart') {
      if (/^#[0-9a-f]{6}$/i.test(p.color)) {
        const halo = p.r * 2.2;
        ctx.drawImage(getGlowSprite(p.color), p.x - halo, p.y - halo, halo * 2, halo * 2);
      }
      ctx.translate(p.x, p.y);
      const s = p.r / 5.2;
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

  function buildBurstParticles(w, h, colorA, colorB, count, shapes) {
    const cx = w / 2, cy = h / 2;
    const arr = [];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.34;
      const ringLayer = i % 3;
      const spd = ringLayer === 0 ? 5.5 + Math.random() * 11 : ringLayer === 1 ? 2.8 + Math.random() * 6.5 : 1.4 + Math.random() * 3.8;
      const shape = shapes[i % shapes.length];
      arr.push({
        x: cx + (Math.random() - 0.5) * 14,
        y: cy + (Math.random() - 0.5) * 14,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (shape === 'confetti' || shape === 'petal' ? 2.6 : 1.2),
        g: shape === 'confetti' || shape === 'petal' ? 0.085 : shape === 'spark' ? 0.04 : 0.012,
        drag: shape === 'confetti' || shape === 'petal' ? 0.978 : 0.96,
        sway: shape === 'confetti' || shape === 'petal' ? 0.09 + Math.random() * 0.08 : 0,
        swayAmp: shape === 'confetti' || shape === 'petal' ? 0.45 + Math.random() * 0.65 : 0,
        r: shape === 'orb' ? 3 + Math.random() * 5.5 : 2.6 + Math.random() * 5.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.24,
        tilt: Math.random() * Math.PI * 2,
        vtilt: 0.1 + Math.random() * 0.16,
        twinkle: shape === 'star' || shape === 'orb' ? 0.22 + Math.random() * 0.18 : 0,
        phase: Math.random() * Math.PI * 2,
        alpha: 1,
        life: 0,
        max: 58 + Math.random() * 52,
        color: i % 4 === 0 ? '#ffffff' : i % 2 === 0 ? colorA : colorB,
        shape,
      });
    }
    return arr;
  }

  function spawnBurstAt(cx, cy, colorA, colorB, count, shapes) {
    const arr = [];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.36;
      const spd = 2.0 + Math.random() * 6.8;
      const shape = shapes[i % shapes.length];
      arr.push({
        x: cx + (Math.random() - 0.5) * 10,
        y: cy + (Math.random() - 0.5) * 10,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - (shape === 'confetti' ? 2.0 : 0.8),
        g: shape === 'confetti' ? 0.08 : 0.02,
        drag: 0.955,
        sway: shape === 'confetti' ? 0.09 : 0,
        swayAmp: shape === 'confetti' ? 0.45 : 0,
        r: shape === 'orb' ? 2.4 + Math.random() * 3.8 : 2.2 + Math.random() * 4.2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.22,
        tilt: Math.random() * Math.PI * 2,
        vtilt: 0.1 + Math.random() * 0.14,
        twinkle: shape === 'star' || shape === 'orb' ? 0.2 : 0,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.95,
        life: 0,
        max: 42 + Math.random() * 34,
        color: i % 4 === 0 ? '#ffffff' : i % 2 === 0 ? colorA : colorB,
        shape,
      });
    }
    activeParticles.push(...arr);
  }

  function spawnAmbientParticle(w, h, _vibeKey, stars) {
    const tier = RARITY_COLOR[stars] || RARITY_COLOR[3];
    const x = Math.random() * w;
    const y = -14;
    const pool = stars === 5 ? ['star', 'confetti', 'orb'] : ['orb', 'star'];
    const shape = pool[Math.floor(Math.random() * pool.length)];
    const color = stars === 5 && Math.random() < 0.28 ? '#ffffff' : Math.random() < 0.55 ? tier.main : tier.alt;
    return {
      x,
      y,
      vx: (Math.random() - 0.5) * 0.48,
      vy: 0.55 + Math.random() * 1.1,
      g: 0,
      drag: 0.996,
      sway: 0.04 + Math.random() * 0.03,
      swayAmp: 0.35 + Math.random() * 0.35,
      r: shape === 'orb' ? 2.0 + Math.random() * 3.0 : 2.2 + Math.random() * 3.4,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.05,
      tilt: Math.random() * Math.PI * 2,
      vtilt: 0.06,
      twinkle: 0.14 + Math.random() * 0.1,
      phase: Math.random() * Math.PI * 2,
      alpha: stars === 5 ? 0.8 : 0.52,
      life: 0,
      max: 140 + Math.random() * 80,
      color,
      shape,
    };
  }

  // ===== Live Particle Engine inside .gacha-hero =====
  function setupHeroParticles() {
    const canvas = document.getElementById('gachaHeroCanvas');
    const stage = document.getElementById('gachaHeroStage');
    if (!canvas || !stage) return null;
    const rect = stage.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width));
    const h = Math.max(220, Math.round(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (heroSize.w !== w || heroSize.h !== h || canvas.width !== Math.round(w * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      heroSize = { w, h };
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function seedHeroParticles(w, h) {
    const palette = ['#9373e3', '#b774f6', '#c39ee8', '#a591f3'];
    heroOrbits = Array.from({ length: 10 }, (_, i) => ({
      angle: (Math.PI * 2 * i) / 10,
      speed: (i % 2 === 0 ? 1 : -1) * (0.011 + (i % 3) * 0.004),
      rx: 0.93 + (i % 4) * 0.04,
      ry: 0.94 + (i % 3) * 0.05,
      tilt: (i % 3 - 1) * 0.08,
      r: 1.6 + (i % 2) * 0.9,
      color: palette[i % palette.length],
      phase: i * 0.9,
      trail: [],
    }));
    heroMotes = Array.from({ length: 20 }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.24,
      vy: -(0.18 + Math.random() * 0.38),
      r: 1.5 + Math.random() * 2.4,
      color: palette[i % palette.length],
      shape: i % 5 === 0 ? 'star' : 'orb',
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.03,
      tilt: Math.random() * Math.PI * 2,
      vtilt: 0.04,
      twinkle: 0.07 + Math.random() * 0.06,
      phase: Math.random() * Math.PI * 2,
      life: Math.floor(Math.random() * 100),
      alpha: 0.28 + Math.random() * 0.28,
    }));
  }

  function spawnHeroTapBurst(clientX, clientY) {
    const stage = document.getElementById('gachaHeroStage');
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const x = clientX != null ? clientX - rect.left : rect.width / 2;
    const y = clientY != null ? clientY - rect.top : 88;
    const palette = ['#d94668', '#b774f6', '#e3a6d8', '#c896ff'];
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.35;
      const spd = 1.4 + Math.random() * 3.6;
      heroBursts.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 0.6,
        g: 0.04,
        drag: 0.95,
        r: 1.8 + Math.random() * 2.6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.16,
        twinkle: 0.2,
        phase: i,
        alpha: 0.78,
        life: 0,
        max: 30 + Math.random() * 18,
        color: palette[i % palette.length],
        shape: i % 3 === 0 ? 'star' : 'orb',
      });
    }
    if (!heroRunning) startHeroParticles();
  }

  function startHeroParticles() {
    if (heroRunning) return;
    const view = document.getElementById('view-gacha');
    if (!view || !view.classList.contains('is-active')) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const info = setupHeroParticles();
    if (!info) return;
    if (!heroOrbits.length) seedHeroParticles(info.w, info.h);
    heroRunning = true;

    function tickHero() {
      if (!heroRunning) return;
      const setup = setupHeroParticles();
      if (!setup) { heroRunning = false; return; }
      const { ctx, w, h } = setup;
      const isDark = document.body.dataset.theme === 'dark';
      ctx.clearRect(0, 0, w, h);

      // Anchor orbital ring center around the star emblem
      const emblem = document.getElementById('gachaEmblem');
      const stage = document.getElementById('gachaHeroStage');
      let cx = w / 2, cy = 88, radiusX = 100, radiusY = 56;
      if (emblem && stage) {
        const er = emblem.getBoundingClientRect();
        const sr = stage.getBoundingClientRect();
        if (er.width > 0) {
          cx = er.left - sr.left + er.width / 2;
          cy = er.top - sr.top + er.height / 2;
          radiusX = er.width * 0.51;
          radiusY = er.height * 0.50;
        }
      }

      ctx.globalCompositeOperation = isDark ? 'lighter' : 'source-over';

      // 1. Floating stardust & bokeh motes
      for (let i = 0; i < heroMotes.length; i++) {
        const m = heroMotes[i];
        m.life += 1;
        m.x += m.vx + Math.sin(m.life * 0.03 + m.phase) * 0.28;
        m.y += m.vy;
        m.rot += m.vrot;
        m.tilt += m.vtilt;
        if (m.y < -18) { m.y = h + 16; m.x = Math.random() * w; }
        if (m.x < -18) m.x = w + 16;
        if (m.x > w + 18) m.x = -16;
        drawParticle(ctx, m);
      }

      // 2. Orbital luminous particles around emblem
      for (let i = 0; i < heroOrbits.length; i++) {
        const o = heroOrbits[i];
        o.angle += o.speed;
        const lx = Math.cos(o.angle) * o.rx * radiusX;
        const ly = Math.sin(o.angle) * o.ry * radiusY;
        const cosT = Math.cos(o.tilt), sinT = Math.sin(o.tilt);
        const px = cx + lx * cosT - ly * sinT;
        const py = cy + lx * sinT + ly * cosT;
        o.trail.push({ x: px, y: py });
        if (o.trail.length > 7) o.trail.shift();

        if (o.trail.length > 1) {
          ctx.save();
          ctx.strokeStyle = o.color;
          ctx.lineCap = 'round';
          for (let j = 1; j < o.trail.length; j++) {
            ctx.globalAlpha = (j / o.trail.length) * (isDark ? 0.52 : 0.34);
            ctx.lineWidth = (j / o.trail.length) * o.r * 1.15;
            ctx.beginPath();
            ctx.moveTo(o.trail[j - 1].x, o.trail[j - 1].y);
            ctx.lineTo(o.trail[j].x, o.trail[j].y);
            ctx.stroke();
          }
          ctx.restore();
        }

        drawParticle(ctx, {
          x: px,
          y: py,
          r: o.r,
          color: o.color,
          shape: i % 4 === 0 ? 'star' : 'orb',
          rot: o.angle,
          life: o.angle * 10,
          twinkle: 0.35,
          phase: o.phase,
          alpha: isDark ? 0.92 : 0.78,
        });
      }

      // 3. Interactive tap/click spark bursts
      for (let i = heroBursts.length - 1; i >= 0; i--) {
        const p = heroBursts[i];
        p.life += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.g;
        p.vx *= p.drag;
        p.vy *= p.drag;
        p.rot += p.vrot;
        p.alpha = 1 - p.life / p.max;
        drawParticle(ctx, p);
        if (p.life >= p.max) heroBursts.splice(i, 1);
      }

      ctx.globalCompositeOperation = 'source-over';
      heroRaf = requestAnimationFrame(tickHero);
    }

    heroRaf = requestAnimationFrame(tickHero);
  }

  function stopHeroParticles() {
    heroRunning = false;
    cancelAnimationFrame(heroRaf);
    heroRaf = 0;
  }

  function buildDomProp(propType, colorA, colorB) {
    const props = document.getElementById('gachaProps');
    if (!props) return;
    props.innerHTML = '';
    if (propType === 'none') return;

    if (propType === 'zipper') {
      props.innerHTML = `<div class="gp-bag"><div class="gp-bag-top"></div><div class="gp-zip-track"><div class="gp-zip-glow" style="background:linear-gradient(90deg,${colorA},${colorB});box-shadow:0 0 36px ${colorA}"></div><div class="gp-zip-pull"></div></div><div class="gp-bag-bot"></div></div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-bag', { scale: 0.55, y: 80, rotation: -8 }, { scale: 1.05, y: 0, rotation: 0, duration: 0.42, ease: 'elastic.out(1, 0.45)' });
        window.gsap.fromTo('.gp-zip-pull', { x: -140 }, { x: 140, duration: 0.68, delay: 0.22, ease: 'expo.inOut' });
        window.gsap.fromTo('.gp-zip-glow', { scaleX: 0 }, { scaleX: 1, duration: 0.68, delay: 0.22, ease: 'expo.inOut' });
        window.gsap.to('.gp-bag-top', { y: -180, rotation: -12, opacity: 0, duration: 0.42, delay: 0.9, ease: 'power4.in' });
        window.gsap.to('.gp-bag-bot', { y: 180, rotation: 10, opacity: 0, duration: 0.42, delay: 0.9, ease: 'power4.in' });
      }
    } else if (propType === 'cloche') {
      props.innerHTML = `<div class="gp-cloche-wrap"><div class="gp-beam" style="background:linear-gradient(to top, ${colorA}, ${colorB}, transparent)"></div><div class="gp-cloche-dome"></div><div class="gp-cloche-plate"></div></div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-cloche-wrap', { scale: 0.6, y: 90 }, { scale: 1.08, y: 0, duration: 0.36, ease: 'back.out(2.2)' });
        window.gsap.to('.gp-cloche-dome', { x: 7, repeat: 6, yoyo: true, duration: 0.04, delay: 0.32 });
        window.gsap.to('.gp-cloche-dome', { y: -280, rotation: -24, opacity: 0, duration: 0.5, delay: 0.64, ease: 'power4.in' });
        window.gsap.fromTo('.gp-beam', { scaleY: 0, opacity: 0 }, { scaleY: 1.6, opacity: 1, duration: 0.4, delay: 0.64, ease: 'expo.out' });
      }
    } else if (propType === 'giftbox') {
      props.innerHTML = `<div class="gp-gift"><div class="gp-gift-lid" style="border-color:${colorA};box-shadow:0 0 28px ${colorA}"></div><div class="gp-gift-body" style="border-color:${colorB};box-shadow:0 0 24px ${colorB}"></div></div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-gift', { scale: 0.25, rotation: -22 }, { scale: 1.15, rotation: 0, duration: 0.48, ease: 'elastic.out(1.2, 0.4)' });
        window.gsap.to('.gp-gift-lid', { y: -240, x: 70, rotation: 62, opacity: 0, duration: 0.48, delay: 0.58, ease: 'power4.out' });
        window.gsap.to('.gp-gift-body', { scale: 1.5, opacity: 0, duration: 0.38, delay: 0.72, ease: 'power3.in' });
      }
    } else if (propType === 'capsule') {
      props.innerHTML = `<div class="gp-capsule"><div class="gp-cap-top" style="background:${colorA};box-shadow:0 0 32px ${colorA}"></div><div class="gp-cap-bot"></div></div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-capsule', { y: -320, rotation: -360 }, { y: 0, rotation: 0, duration: 0.58, ease: 'bounce.out' });
        window.gsap.to('.gp-cap-top', { y: -150, rotation: -48, opacity: 0, duration: 0.4, delay: 0.7, ease: 'power4.out' });
        window.gsap.to('.gp-cap-bot', { y: 150, rotation: 48, opacity: 0, duration: 0.4, delay: 0.7, ease: 'power4.out' });
      }
    } else if (propType === 'tarot') {
      props.innerHTML = `<div class="gp-tarot" style="border-color:${colorA};box-shadow:0 0 56px ${colorA}, inset 0 0 28px ${colorB}"><svg viewBox="0 0 24 24" fill="${colorA}"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/></svg></div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-tarot', { scale: 0.2, rotationY: 0 }, { scale: 1.25, rotationY: 1080, duration: 0.98, ease: 'power4.inOut' });
        window.gsap.to('.gp-tarot', { scale: 2.2, opacity: 0, duration: 0.28, delay: 0.95 });
      }
    } else if (propType === 'slot') {
      props.innerHTML = `<div class="gp-slot" style="border-color:${colorA};box-shadow:0 0 42px ${colorA}"><div class="gp-reel"><span>★</span><span>◆</span><span>●</span><span>★</span></div><div class="gp-reel"><span>●</span><span>★</span><span>◆</span><span>★</span></div><div class="gp-reel"><span>◆</span><span>●</span><span>★</span><span>★</span></div></div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-slot', { scale: 0.55, y: 60 }, { scale: 1.12, y: 0, duration: 0.34, ease: 'elastic.out(1, 0.5)' });
        document.querySelectorAll('.gp-reel').forEach((r, idx) => {
          window.gsap.fromTo(r, { y: 0 }, { y: -180, duration: 0.48 + idx * 0.14, delay: 0.12, ease: 'back.out(2)' });
        });
      }
    } else if (propType === 'vault') {
      props.innerHTML = `<div class="gp-vault" style="border-color:${colorA};box-shadow:0 0 48px ${colorA}"><div class="gp-vault-spoke" style="background:${colorB}"></div><div class="gp-vault-spoke r2" style="background:${colorB}"></div><div class="gp-vault-core" style="background:${colorA}"></div></div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-vault', { scale: 0.4, rotation: -180 }, { scale: 1.15, rotation: 360, duration: 0.85, ease: 'back.out(1.7)' });
        window.gsap.to('.gp-vault', { scale: 2.1, opacity: 0, duration: 0.32, delay: 0.88, ease: 'power3.in' });
      }
    } else if (propType === 'cube') {
      props.innerHTML = `<div class="gp-cube" style="border-color:${colorA};box-shadow:0 0 44px ${colorA}, inset 0 0 28px ${colorB}"><div class="gp-cube-inner" style="border-color:${colorB}"></div></div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-cube', { scale: 0.2, rotation: 0 }, { scale: 1.3, rotation: 360, duration: 0.88, ease: 'elastic.out(1, 0.5)' });
        window.gsap.to('.gp-cube', { scale: 2.4, opacity: 0, duration: 0.28, delay: 0.9, ease: 'power4.in' });
      }
    } else if (propType === 'wheel') {
      props.innerHTML = `<div class="gp-wheel" style="border-color:${colorA};box-shadow:0 0 48px ${colorA};background:repeating-conic-gradient(${colorA}55 0deg 30deg, transparent 30deg 60deg)"></div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-wheel', { scale: 0.3, rotation: 0 }, { scale: 1.18, rotation: 900, duration: 1.0, ease: 'power4.inOut' });
        window.gsap.to('.gp-wheel', { scale: 2.2, opacity: 0, duration: 0.28, delay: 0.96 });
      }
    } else if (propType === 'blade') {
      props.innerHTML = `<div class="gp-blade-slash" style="background:linear-gradient(90deg,transparent,#fff,${colorA},transparent);box-shadow:0 0 48px ${colorA}"></div><div class="gp-blade-slash s2" style="background:linear-gradient(90deg,transparent,#fff,${colorB},transparent);box-shadow:0 0 48px ${colorB}"></div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-blade-slash', { scaleX: 0, opacity: 0 }, { scaleX: 1.3, opacity: 1, duration: 0.28, stagger: 0.18, ease: 'expo.out' });
        window.gsap.to('.gp-blade-slash', { scaleY: 3.5, opacity: 0, duration: 0.34, delay: 0.52, ease: 'power3.in' });
      }
    } else if (propType === 'crystal') {
      props.innerHTML = `<div class="gp-crystal" style="border-color:${colorA};box-shadow:0 0 56px ${colorA}, inset 0 0 36px ${colorB}"></div>`;
      if (window.gsap) {
        window.gsap.fromTo('.gp-crystal', { scale: 0.15, rotation: 45 }, { scale: 1.25, rotation: 405, duration: 0.78, ease: 'elastic.out(1, 0.45)' });
        window.gsap.to('.gp-crystal', { scale: 2.8, opacity: 0, duration: 0.32, delay: 0.84, ease: 'power3.in' });
      }
    } else if (propType === 'portal') {
      props.innerHTML = Array.from({ length: 5 }, (_, i) => `<div class="gp-gate-ring" style="--i:${i};border-color:${i % 2 ? colorB : colorA};box-shadow:0 0 28px ${i % 2 ? colorB : colorA}"></div>`).join('');
      if (window.gsap) {
        document.querySelectorAll('.gp-gate-ring').forEach((el, i) => {
          window.gsap.fromTo(el, { scale: 0.08, rotation: i * 40, opacity: 0 }, { scale: 0.92 + i * 0.24, rotation: i * 40 + 220, opacity: 0.92, duration: 0.72, ease: 'elastic.out(1, 0.5)' });
          window.gsap.to(el, { scale: 2.2, opacity: 0, duration: 0.36, delay: 0.88, ease: 'power3.in' });
        });
      }
    }
  }

  // Subtle, calm draw choreography for non-5-star pulls (no flashy explosions)
  function runSubtleDrawEffect(maxStar, colorA, colorB, durationMs, onDone) {
    const canvas = document.getElementById('gachaCanvas');
    if (!canvas) { onDone(); return; }
    const { ctx, w, h } = resizeCanvas(canvas);
    const start = performance.now();
    const dustCount = maxStar === 4 ? 22 : 12;
    const motes = Array.from({ length: dustCount }, (_, i) => ({
      ang: (Math.PI * 2 * i) / dustCount,
      dist: 70 + (i % 4) * 38,
      r: 1.8 + (i % 3) * 0.9,
      phase: i * 0.7,
    }));

    function frame(now) {
      if (!animating) return;
      const t = Math.min(1, (now - start) / durationMs);
      const cx = w / 2, cy = h / 2;

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = maxStar === 4 ? 'rgba(28, 16, 45, 0.28)' : 'rgba(19, 22, 42, 0.30)';
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = 'lighter';

      // Soft arcing meteor(s)
      const count = maxStar === 4 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const lt = Math.max(0, Math.min(1, t / 0.72));
        const sx = i === 0 ? w * 0.9 : w * 0.1;
        const sy = i === 0 ? h * 0.12 : h * 0.2;
        const mx = sx + (cx - sx) * Math.pow(lt, 1.35);
        const my = sy + (cy - sy) * Math.pow(lt, 1.35);
        if (lt > 0 && lt < 1) {
          const tailX = mx + (sx - cx) * 0.24;
          const tailY = my + (sy - cy) * 0.24;
          const g = ctx.createLinearGradient(mx, my, tailX, tailY);
          g.addColorStop(0, '#ffffff');
          g.addColorStop(0.35, i === 0 ? colorA : colorB);
          g.addColorStop(1, 'transparent');
          ctx.strokeStyle = g;
          ctx.lineWidth = maxStar === 4 ? 4.5 : 3;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(mx, my);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();
          drawParticle(ctx, { x: mx, y: my, r: maxStar === 4 ? 4.5 : 3.2, color: colorA, shape: 'orb', alpha: 0.92, life: 0 });
        }
      }

      // Gentle converging stardust motes
      motes.forEach((m, i) => {
        const d = m.dist * (1 - t * 0.72);
        const a = m.ang + t * 1.4;
        drawParticle(ctx, {
          x: cx + Math.cos(a) * d,
          y: cy + Math.sin(a) * d,
          r: m.r,
          color: i % 2 === 0 ? colorA : colorB,
          shape: maxStar === 4 && i % 4 === 0 ? 'star' : 'orb',
          rot: a,
          alpha: (1 - Math.abs(t - 0.55)) * 0.8,
          life: t * 20,
          twinkle: 0.15,
          phase: m.phase,
        });
      });

      // Soft expanding halo at climax
      if (t > 0.58) {
        const bt = (t - 0.58) / 0.42;
        ctx.strokeStyle = colorA;
        ctx.globalAlpha = (1 - bt) * (maxStar === 4 ? 0.72 : 0.48);
        ctx.lineWidth = maxStar === 4 ? 3.5 : 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 18 + bt * (maxStar === 4 ? 170 : 120), 0, Math.PI * 2);
        ctx.stroke();
        if (maxStar === 4) {
          ctx.strokeStyle = colorB;
          ctx.globalAlpha = (1 - bt) * 0.46;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, 10 + bt * 110, 0, Math.PI * 2);
          ctx.stroke();
        }
        const rad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 48 + bt * 96);
        rad.addColorStop(0, '#ffffff');
        rad.addColorStop(0.35, colorA);
        rad.addColorStop(1, 'transparent');
        ctx.fillStyle = rad;
        ctx.globalAlpha = (1 - bt) * (maxStar === 4 ? 0.52 : 0.34);
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }

      ctx.globalCompositeOperation = 'source-over';
      if (t < 1) rafId = requestAnimationFrame(frame);
      else onDone();
    }
    rafId = requestAnimationFrame(frame);
  }

  // Grand purple-to-champagne-gold highlight draw effect strictly reserved for 5-star pulls
  function runFiveStarDrawEffect(effect, onDone) {
    const canvas = document.getElementById('gachaCanvas');
    if (!canvas) { onDone(); return; }
    const { ctx, w, h } = resizeCanvas(canvas);
    const start = performance.now();
    const durationMs = 1420;
    activeParticles = [];
    const purpleA = RARITY_COLOR[4].main;
    const goldA = RARITY_COLOR[5].main;
    const goldB = RARITY_COLOR[5].alt;

    function frame(now) {
      if (!animating) return;
      const t = Math.min(1, (now - start) / durationMs);
      const cx = w / 2, cy = h / 2;
      const isGold = t >= 0.36;
      const curA = isGold ? goldA : purpleA;
      const curB = isGold ? goldB : RARITY_COLOR[4].alt;

      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = isGold ? 'rgba(38, 25, 7, 0.22)' : 'rgba(28, 16, 45, 0.25)';
      ctx.fillRect(0, 0, w, h);

      ctx.globalCompositeOperation = 'lighter';

      // Converging speed lines once turned gold
      if (isGold) {
        const gt = (t - 0.36) / 0.64;
        ctx.strokeStyle = goldA;
        ctx.globalAlpha = Math.max(0, (1 - gt * 0.4) * 0.38);
        ctx.lineWidth = 1.6;
        for (let i = 0; i < 16; i++) {
          const a = (Math.PI * 2 * i) / 16 + gt * 0.9;
          const inner = (1 - gt * 0.5) * 76;
          const outer = inner + 120 + gt * 190;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
          ctx.lineTo(cx + Math.cos(a) * outer, cy + Math.sin(a) * outer);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Main comet / dual golden star arc
      const lt = Math.min(1, t / 0.68);
      for (let i = 0; i < (isGold ? 2 : 1); i++) {
        const sx = i === 0 ? w * 0.95 : w * 0.05;
        const sy = i === 0 ? -20 : h * 0.14;
        const mx = sx + (cx - sx) * Math.pow(lt, 1.45);
        const my = sy + (cy - sy) * Math.pow(lt, 1.45);
        const g = ctx.createLinearGradient(mx, my, mx + (sx - cx) * 0.42, my + (sy - cy) * 0.42);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.28, i === 0 ? curA : curB);
        g.addColorStop(1, 'transparent');
        ctx.strokeStyle = g;
        ctx.lineWidth = isGold ? 7.5 : 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + (sx - cx) * 0.42, my + (sy - cy) * 0.42);
        ctx.stroke();
        drawParticle(ctx, { x: mx, y: my, r: isGold ? 6.5 : 4.5, color: curA, shape: 'orb', alpha: 0.95, life: 0 });
      }

      // Continuous converging energy particles
      if (t < 0.78) {
        const n = isGold ? 3 : 2;
        for (let e = 0; e < n; e++) {
          const ang = Math.random() * Math.PI * 2;
          const dist = Math.min(w, h) * (0.26 + Math.random() * 0.36);
          const pull = isGold ? 4.4 : 2.8;
          activeParticles.push({
            x: cx + Math.cos(ang) * dist,
            y: cy + Math.sin(ang) * dist,
            vx: -Math.cos(ang) * pull,
            vy: -Math.sin(ang) * pull,
            rot: ang,
            vrot: 0.12,
            alpha: 0.92,
            life: 0,
            max: 26 + Math.random() * 16,
            color: e % 2 === 0 ? curA : curB,
            shape: isGold ? (e % 3 === 0 ? 'star' : 'spark') : 'orb',
            r: isGold ? 2.8 + Math.random() * 2.5 : 2 + Math.random() * 1.5,
          });
        }
      }
      for (let i = activeParticles.length - 1; i >= 0; i--) {
        const p = activeParticles[i];
        p.life += 1;
        p.x += p.vx;
        p.y += p.vy;
        p.rot = (p.rot || 0) + (p.vrot || 0);
        p.alpha = 1 - p.life / p.max;
        drawParticle(ctx, p);
        if (p.life >= p.max) activeParticles.splice(i, 1);
      }

      // Golden climax double shockwave + radiant flare
      if (t > 0.58) {
        const bt = (t - 0.58) / 0.42;
        ctx.strokeStyle = goldA;
        ctx.lineWidth = Math.max(1, (1 - bt) * 20);
        ctx.beginPath(); ctx.arc(cx, cy, bt * Math.max(w, h) * 0.88, 0, Math.PI * 2); ctx.stroke();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, (1 - bt) * 8);
        ctx.beginPath(); ctx.arc(cx, cy, bt * Math.max(w, h) * 0.58, 0, Math.PI * 2); ctx.stroke();

        const rad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 110 + bt * 240);
        rad.addColorStop(0, '#ffffff');
        rad.addColorStop(0.32, goldA);
        rad.addColorStop(1, 'transparent');
        ctx.fillStyle = rad;
        ctx.globalAlpha = (1 - bt * 0.55) * 0.82;
        ctx.fillRect(0, 0, w, h);
        ctx.globalAlpha = 1;
      }

      ctx.globalCompositeOperation = 'source-over';
      if (t < 1) rafId = requestAnimationFrame(frame);
      else onDone();
    }
    rafId = requestAnimationFrame(frame);
  }

  function keepParticlesLoop(canvasId, getArr, setRaf, ambientCfg) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const { ctx, w, h } = resizeCanvas(canvas);
    const overlayEl = canvas.closest('.gacha-overlay, .showcase-overlay');
    let frameTick = 0;

    function tick() {
      if (overlayEl && overlayEl.hidden) return;
      const arr = getArr();
      frameTick += 1;

      if (ambientCfg && arr.length < ambientCfg.cap && frameTick % ambientCfg.every === 0) {
        arr.push(spawnAmbientParticle(w, h, ambientCfg.vibeKey, ambientCfg.stars));
      }

      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = arr.length - 1; i >= 0; i--) {
        const p = arr[i];
        p.life += 1;
        const swayOffset = p.sway ? Math.sin(p.life * p.sway + (p.phase || 0)) * (p.swayAmp || 0.5) : 0;
        p.x += p.vx + swayOffset;
        p.y += p.vy;
        if (p.shape === 'ring') {
          p.r += 3.2;
        } else {
          if (p.g) p.vy += p.g;
          const drag = p.drag || 0.96;
          p.vx *= drag;
          p.vy *= drag;
          p.rot = (p.rot || 0) + (p.vrot || 0);
          p.tilt = (p.tilt || 0) + (p.vtilt || 0);
        }
        p.alpha = 1 - p.life / p.max;
        drawParticle(ctx, p);
        if (p.life >= p.max) arr.splice(i, 1);
      }
      ctx.globalCompositeOperation = 'source-over';
      if (arr.length > 0 || ambientCfg) setRaf(requestAnimationFrame(tick));
    }
    setRaf(requestAnimationFrame(tick));
  }

  function showResults(results) {
    animating = false;
    clearTimeout(revealTimer);
    clearResultTimers();
    cancelAnimationFrame(rafId);

    const props = document.getElementById('gachaProps');
    const flash = document.getElementById('gachaFlash');
    const resultBox = document.getElementById('gachaResult');
    const wrap = document.getElementById('gachaCardsWrap');
    const sunburst = document.getElementById('gachaSunburst');
    const skipBtn = document.getElementById('btnSkipGacha');
    if (props) props.innerHTML = '';
    if (skipBtn) skipBtn.hidden = true;

    const isSingle = results.length === 1;
    // Sort 10-pull results ascending by rarity: 3★ -> 4★ -> 5★ finale
    const ordered = isSingle
      ? results.slice()
      : results
          .map((item, origIdx) => ({ item, origIdx, stars: getStars(item.dish) }))
          .sort((a, b) => (a.stars !== b.stars ? a.stars - b.stars : a.origIdx - b.origIdx))
          .map((x) => x.item);

    const maxStar = Math.max(...ordered.map((r) => getStars(r.dish)));
    const tier = RARITY_COLOR[maxStar] || RARITY_COLOR[3];
    const overlay = document.getElementById('gachaOverlay');
    if (overlay) {
      overlay.style.background = `radial-gradient(circle at center, ${tier.bg}, #0a0912)`;
    }
    const effectBadge = document.getElementById('gachaEffectName');
    if (effectBadge) {
      effectBadge.textContent = tier.label;
      effectBadge.style.color = tier.main;
    }

    if (flash) {
      flash.style.background = `radial-gradient(circle, #ffffff, ${tier.main})`;
      const flashOpacity = maxStar === 5 ? 0.78 : maxStar === 4 ? 0.32 : 0.18;
      if (window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.gsap.fromTo(flash, { opacity: flashOpacity }, { opacity: 0, duration: maxStar === 5 ? 0.56 : 0.34, ease: 'power3.out' });
      }
    }
    // Sunburst rays strictly reserved for 5-star highlight pulls
    if (sunburst) sunburst.hidden = maxStar < 5;

    wrap.className = isSingle ? 'gacha-cards-wrap is-single' : 'gacha-cards-wrap is-ten';
    wrap.innerHTML = ordered
      .map(({ dish, isNew, beforeInfo, afterInfo, leveledUp }, idx) => {
        const st = getStars(dish);
        const lvCls = `lv-${Math.min(5, afterInfo.level)}`;
        const vibe = getDishVibe(dish);
        const badge = leveledUp
          ? '<span class="lv-up-badge">LEVEL UP</span>'
          : isNew
            ? '<span class="new-badge">NEW</span>'
            : '';
        return `
        <button type="button" class="pull-card star-${st} ${lvCls} ${isSingle ? 'is-hero' : ''}" data-dish-id="${esc(dish.id)}" data-stars="${st}" data-idx="${idx}">
          ${badge}
          <span class="pull-lv-tag">Lv.${afterInfo.level}</span>
          <div class="pull-thumb">${window.LoveApp.dishCoverHtml(dish)}</div>
          <div class="pull-stars">${starsText(st)}</div>
          <div class="pull-name">${esc(dish.name)}</div>
          <span class="vibe-stamp">${vibe.stamp}</span>
          <div class="card-xp-wrap">
            <div class="card-xp-track">
              <div class="card-xp-fill" data-from="${beforeInfo.ratio.toFixed(3)}" data-to="${afterInfo.ratio.toFixed(3)}" data-lvlup="${leveledUp ? '1' : '0'}"></div>
            </div>
            <span class="card-xp-text">${afterInfo.current}/${afterInfo.need}</span>
          </div>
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

    // Restrained uniform ambient particles (5★ gets richer gold highlight)
    activeParticles = [];
    if (maxStar === 5) {
      activeParticles.push(...buildBurstParticles(window.innerWidth, window.innerHeight, RARITY_COLOR[5].main, RARITY_COLOR[5].alt, 48, ['star', 'confetti', 'orb']));
    } else if (maxStar === 4) {
      activeParticles.push(...buildBurstParticles(window.innerWidth, window.innerHeight, RARITY_COLOR[4].main, RARITY_COLOR[4].alt, 20, ['orb', 'star']));
    }
    keepParticlesLoop('gachaCanvas', () => activeParticles, (id) => { rafId = id; }, {
      vibeKey: 'uniform',
      stars: maxStar,
      every: maxStar === 5 ? 4 : maxStar === 4 ? 7 : 12,
      cap: maxStar === 5 ? 78 : maxStar === 4 ? 40 : 22,
    });

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cardEls = Array.from(wrap.querySelectorAll('.pull-card'));

    if (window.gsap && !reduced) {
      let cursor = 0;
      let prevStar = 0;
      let seen3 = false;
      cardEls.forEach((card) => {
        const st = Number(card.dataset.stars || 3);
        if (prevStar && st > prevStar) {
          cursor += st === 5 ? 0.34 : 0.20;
        }
        const delay = cursor;
        const bar = card.querySelector('.card-xp-fill');

        if (st === 3) {
          window.gsap.fromTo(
            card,
            { y: 14, scale: 0.94, opacity: 0 },
            { y: 0, scale: 1, opacity: 1, duration: 0.24, delay, ease: 'power2.out' }
          );
          const first3 = !seen3;
          seen3 = true;
          resultTimers.push(setTimeout(() => {
            if (document.getElementById('gachaOverlay')?.hidden) return;
            playTierSfx(3, first3);
          }, Math.round(delay * 1000)));
          cursor += isSingle ? 0 : 0.055;
        } else if (st === 4) {
          window.gsap.fromTo(
            card,
            { y: 26, scale: 0.72, opacity: 0 },
            { y: 0, scale: 1, opacity: 1, duration: 0.44, delay, ease: 'back.out(1.75)' }
          );
          resultTimers.push(setTimeout(() => {
            if (document.getElementById('gachaOverlay')?.hidden) return;
            card.classList.add('tier-flash-4');
            const rect = card.getBoundingClientRect();
            if (rect.width > 0) {
              spawnBurstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, RARITY_COLOR[4].main, RARITY_COLOR[4].alt, 18, ['orb', 'star']);
            }
            playTierSfx(4, true);
          }, Math.round(delay * 1000)));
          cursor += isSingle ? 0 : 0.16;
        } else {
          window.gsap.fromTo(
            card,
            { scale: 1.55, rotationY: -180, y: -22, opacity: 0 },
            { scale: 1, rotationY: 0, y: 0, opacity: 1, duration: 0.68, delay, ease: 'elastic.out(1, 0.56)' }
          );
          resultTimers.push(setTimeout(() => {
            if (document.getElementById('gachaOverlay')?.hidden) return;
            card.classList.add('tier-flash-5');
            window.gsap.fromTo('#gachaResult', { x: -7, y: 4 }, { x: 0, y: 0, duration: 0.36, ease: 'elastic.out(2.2, 0.3)' });
            const rect = card.getBoundingClientRect();
            if (rect.width > 0) {
              spawnBurstAt(rect.left + rect.width / 2, rect.top + rect.height / 2, RARITY_COLOR[5].main, RARITY_COLOR[5].alt, 65, ['star', 'confetti', 'spark', 'orb']);
            }
            playTierSfx(5, true);
          }, Math.round(delay * 1000)));
          cursor += isSingle ? 0 : 0.36;
        }

        if (bar) {
          const from = Number(bar.dataset.from || 0);
          const to = Number(bar.dataset.to || 0);
          const lvlUp = bar.dataset.lvlup === '1';
          const barDelay = delay + 0.18;
          if (lvlUp) {
            const tl = window.gsap.timeline({ delay: barDelay });
            tl.fromTo(bar, { scaleX: from }, { scaleX: 1, duration: 0.32, ease: 'power2.out' })
              .set(bar, { scaleX: 0 })
              .to(bar, { scaleX: to, duration: 0.42, ease: 'power3.out' });
          } else {
            window.gsap.fromTo(bar, { scaleX: from }, { scaleX: to, duration: 0.5, delay: barDelay, ease: 'power3.out' });
          }
        }
        prevStar = st;
      });
    } else {
      cardEls.forEach((card) => { card.style.opacity = '1'; });
      wrap.querySelectorAll('.card-xp-fill').forEach((bar) => {
        bar.style.transform = `scaleX(${bar.dataset.to || 0})`;
      });
      playTierSfx(maxStar, true);
    }

    if (window.LGButtonGlass?.mountAll) window.LGButtonGlass.mountAll(resultBox);
  }

  function startPull(count) {
    const cost = count === 10 ? 10 : 1;
    if (gState.bobo < cost) {
      window.LoveApp?.toast(`需要 ${cost} 啵啵`, 'warning');
      return;
    }
    if (!getMenu().length) return;

    clearResultTimers();
    gState.bobo -= cost;
    lastPullCount = count;

    const results = [];
    let hasFourPlus = false;
    for (let i = 0; i < count; i++) {
      const forceFourPlus = count === 10 && i === count - 1 && !hasFourPlus;
      const dish = pickOneDish(forceFourPlus);
      if (!dish) continue;
      if (getStars(dish) >= 4) hasFourPlus = true;
      const beforeCount = gState.collection[dish.id]?.count || 0;
      const afterCount = beforeCount + 1;
      const beforeInfo = getLevelInfo(beforeCount);
      const afterInfo = getLevelInfo(afterCount);
      gState.collection[dish.id] = {
        count: afterCount,
        firstAt: gState.collection[dish.id]?.firstAt || new Date().toISOString(),
      };
      results.push({
        dish,
        isNew: beforeCount === 0,
        beforeInfo,
        afterInfo,
        leveledUp: afterInfo.level > beforeInfo.level,
      });
    }
    lastPullResults = results;
    saveState();
    renderBobo();
    renderCollection();

    const maxStar = Math.max(...results.map((r) => getStars(r.dish)));
    const tier = RARITY_COLOR[maxStar] || RARITY_COLOR[3];
    const overlay = document.getElementById('gachaOverlay');
    const resultBox = document.getElementById('gachaResult');
    const badge = document.getElementById('gachaEffectName');
    const skipBtn = document.getElementById('btnSkipGacha');
    const props = document.getElementById('gachaProps');

    if (props) props.innerHTML = '';
    overlay.style.background = `radial-gradient(circle at center, ${tier.bg}, #0a0912)`;
    overlay.hidden = false;
    resultBox.hidden = true;
    if (skipBtn) skipBtn.hidden = false;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (maxStar === 5) {
      const goldProps = ['portal', 'crystal', 'tarot', 'cloche', 'giftbox'];
      const chosenProp = goldProps[Math.floor(Math.random() * goldProps.length)];
      const effect = DRAW_EFFECTS.find((e) => e.propType === chosenProp) || DRAW_EFFECTS[0];
      if (badge) {
        badge.textContent = `${tier.label} · ${effect.name}`;
        badge.style.color = tier.main;
      }
      animating = true;
      if (reduced) {
        revealTimer = setTimeout(() => showResults(results), 180);
        return;
      }
      // Hard safety fallback so rAF throttling in background tabs never freezes the reveal
      revealTimer = setTimeout(() => {
        if (animating) showResults(results);
      }, 1750);
      buildDomProp(chosenProp, tier.main, tier.alt);
      runFiveStarDrawEffect(effect, () => showResults(results));
    } else {
      if (badge) {
        badge.textContent = tier.label;
        badge.style.color = tier.main;
      }
      animating = true;
      if (reduced) {
        revealTimer = setTimeout(() => showResults(results), 140);
        return;
      }
      const dur = maxStar === 4 ? 880 : 680;
      revealTimer = setTimeout(() => {
        if (animating) showResults(results);
      }, dur + 320);
      runSubtleDrawEffect(maxStar, tier.main, tier.alt, dur, () => showResults(results));
    }
  }

  // ===== Collection Card Level-Unlocked Showcase (unified rarity palette) =====
  function playLevelShowcaseFx(dish, lv) {
    const overlay = document.getElementById('cardShowcaseOverlay');
    const titleEl = document.getElementById('showcaseLevelTitle');
    const flash = document.getElementById('showcaseFlash');
    const host = document.getElementById('showcaseCardHost');
    if (!overlay || !dish) return;

    showcasePlayingLv = lv;
    const clampedLv = Math.min(5, lv);
    const titleName = SHOWCASE_TITLES[clampedLv] || SHOWCASE_TITLES[5];
    const st = getStars(dish);
    const tier = RARITY_COLOR[st] || RARITY_COLOR[3];
    const vibe = getDishVibe(dish);
    const entry = gState.collection[dish.id] || { count: 1 };
    const info = getLevelInfo(entry.count);

    if (titleEl) {
      titleEl.textContent = `Lv.${lv} · ${titleName}`;
      titleEl.style.color = tier.main;
    }

    overlay.style.background = `radial-gradient(circle at center, ${tier.bg}, #0a0912)`;
    host.innerHTML = `
      <div class="showcase-card star-${st} lv-${clampedLv}">
        <span class="pull-lv-tag">Lv.${info.level}</span>
        <div class="pull-thumb">${window.LoveApp.dishCoverHtml(dish)}</div>
        <div class="pull-stars">${starsText(st)}</div>
        <div class="pull-name">${esc(dish.name)}</div>
        <span class="vibe-stamp">${vibe.stamp}</span>
        <div class="card-xp-wrap">
          <div class="card-xp-track"><div class="card-xp-fill" style="transform:scaleX(${info.ratio.toFixed(3)})"></div></div>
          <span class="card-xp-text">${info.current}/${info.need}</span>
        </div>
      </div>`;

    document.querySelectorAll('#showcaseLevelPills .sc-lv-pill').forEach((p) => {
      p.classList.toggle('is-active', Number(p.dataset.lv) === lv);
    });

    cancelAnimationFrame(showcaseRaf);
    const canvas = document.getElementById('showcaseCanvas');
    const { w, h } = resizeCanvas(canvas);
    const particleCounts = [16, 28, 44, 62, 82, 108];
    const shapes = st === 5 ? ['star', 'confetti', 'orb'] : ['orb', 'star'];
    showcaseParticles = buildBurstParticles(w, h, tier.main, tier.alt, particleCounts[clampedLv], shapes);
    keepParticlesLoop('showcaseCanvas', () => showcaseParticles, (id) => { showcaseRaf = id; }, {
      vibeKey: 'uniform',
      stars: st,
      every: Math.max(5, 11 - clampedLv),
      cap: 30 + clampedLv * 12,
    });
    playTierSfx(st, true);

    if (flash && window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      flash.style.background = `radial-gradient(circle, #fff, ${tier.main})`;
      window.gsap.fromTo(flash, { opacity: st === 5 ? 0.55 : 0.25 }, { opacity: 0, duration: 0.42, ease: 'power3.out' });
      window.gsap.fromTo(
        host.querySelector('.showcase-card'),
        { scale: st === 5 ? 1.28 : 0.88, y: 18, opacity: 0 },
        { scale: 1, y: 0, opacity: 1, duration: st === 5 ? 0.56 : 0.36, ease: st === 5 ? 'elastic.out(1, 0.55)' : 'back.out(1.6)' }
      );
    }
  }

  function openCardShowcase(dish) {
    const entry = gState.collection[dish.id];
    if (!entry) return;
    showcaseDish = dish;
    showcaseMaxLv = getLevelInfo(entry.count).level;

    const overlay = document.getElementById('cardShowcaseOverlay');
    const pills = document.getElementById('showcaseLevelPills');
    const showMax = Math.max(5, showcaseMaxLv);
    pills.innerHTML = Array.from({ length: showMax + 1 }, (_, i) => {
      const unlocked = i <= showcaseMaxLv;
      return `<button type="button" class="sc-lv-pill ${unlocked ? '' : 'is-locked'}" data-lv="${i}" ${unlocked ? '' : 'disabled'}>${unlocked ? `Lv.${i}` : `Lv.${i} 🔒`}</button>`;
    }).join('');

    pills.querySelectorAll('.sc-lv-pill:not(:disabled)').forEach((btn) => {
      btn.addEventListener('click', () => playLevelShowcaseFx(showcaseDish, Number(btn.dataset.lv)));
    });

    overlay.hidden = false;
    playLevelShowcaseFx(dish, showcaseMaxLv);
  }

  function closeShowcase() {
    cancelAnimationFrame(showcaseRaf);
    showcaseParticles = [];
    const overlay = document.getElementById('cardShowcaseOverlay');
    if (overlay) overlay.hidden = true;
  }

  function closeOverlay() {
    animating = false;
    clearTimeout(revealTimer);
    clearResultTimers();
    cancelAnimationFrame(rafId);
    activeParticles = [];
    const overlay = document.getElementById('gachaOverlay');
    const props = document.getElementById('gachaProps');
    if (overlay) overlay.hidden = true;
    if (props) props.innerHTML = '';
  }

  function setStarFilter(val) {
    filterStar = val || 'all';
    const cap = document.getElementById('collectionFilter');
    if (cap) {
      cap.querySelectorAll('button').forEach((b) => {
        b.dataset.active = b.value === String(filterStar) ? 'true' : 'false';
      });
    }
    renderCollection();
  }

  function setOwnershipFilter(val) {
    filterOwnership = val || 'all';
    renderCollection();
  }

  function refillBobo(amount = 50) {
    gState.bobo += amount;
    saveState();
    renderBobo();
    window.LoveApp?.toast(`已补充 ${amount} 啵啵`, 'success');
    window.LoveApp?.refreshSidebar?.();
  }

  function getFilterState() {
    const menu = getMenu();
    const owned = menu.filter((d) => gState.collection[d.id]).length;
    return {
      star: filterStar,
      ownership: filterOwnership,
      owned,
      total: menu.length,
      bobo: gState.bobo,
    };
  }

  function bindEvents() {
    document.getElementById('btnPullOne')?.addEventListener('click', (e) => {
      spawnHeroTapBurst(e.clientX, e.clientY);
      startPull(1);
    });
    document.getElementById('btnPullTen')?.addEventListener('click', (e) => {
      spawnHeroTapBurst(e.clientX, e.clientY);
      startPull(10);
    });
    document.getElementById('gachaHeroStage')?.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      spawnHeroTapBurst(e.clientX, e.clientY);
    });
    document.getElementById('btnRefillBobo')?.addEventListener('click', () => refillBobo(50));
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
      window.LoveApp?.refreshSidebar?.();
    });
    document.getElementById('btnCloseShowcase')?.addEventListener('click', closeShowcase);
    document.getElementById('btnReplayShowcase')?.addEventListener('click', () => {
      if (showcaseDish) playLevelShowcaseFx(showcaseDish, showcasePlayingLv);
    });
    document.getElementById('btnShowcaseAddCart')?.addEventListener('click', () => {
      if (showcaseDish) {
        window.LoveApp?.addDishToCart(showcaseDish);
        closeShowcase();
      }
    });
  }

  function onEnter() {
    renderBobo();
    renderPoolPreview();
    renderCollection();
    requestAnimationFrame(() => startHeroParticles());
  }

  function onLeave() {
    stopHeroParticles();
  }

  function init() {
    bindEvents();
    renderBobo();
    renderPoolPreview();
    renderCollection();
  }

  window.LoveGacha = {
    onEnter,
    onLeave,
    startPull,
    refillBobo,
    setStarFilter,
    setOwnershipFilter,
    getFilterState,
    getLevelInfo,
    getDishVibe,
    openCardShowcase,
    DRAW_EFFECTS,
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
