/* Love Menu · Simplified Liquid-Glass Mobile Order App */
(function () {
  const KEYS = {
    theme: 'love_menu_theme_v1',
    menu: 'love_menu_items_v1',
    cart: 'love_menu_cart_v1',
    orders: 'love_menu_orders_v1',
    wishes: 'love_menu_wishes_v1',
    deviceRole: 'love_menu_device_role_v1',
  };

  const STATUS_META = {
    pending: { label: '待接单', tone: 'warning', next: 'cooking', nextLabel: '开始做菜' },
    cooking: { label: '备菜中', tone: 'accent', next: 'served', nextLabel: '已上菜' },
    served: { label: '已上菜', tone: 'success', next: null, nextLabel: null },
  };

  const SOURCE_META = {
    homemade: { label: '我做的菜', cls: 'homemade', cat: '我做的菜' },
    takeout: { label: '常点外卖', cls: 'takeout', cat: '常点外卖' },
    perk: { label: '浪漫彩蛋', cls: 'perk', cat: '浪漫彩蛋' },
  };

  const MEAL_TIMES = ['立刻开做', '30分钟后', '今晚19:00', '明天中午', '周末大餐'];

  const state = {
    appMode: 'customer',
    kitchenTab: 'orders',
    kitchenOrderFilter: 'active',
    kitchenMenuCat: '全部',
    deviceDefaultMode: localStorage.getItem(KEYS.deviceRole) || 'customer',
    cloudDeviceSynced: false,
    editingDishId: null,
    editDishCat: '我做的菜',
    editDishSource: 'homemade',
    editDishStars: 4,
    editDishSpecKey: 'mild',
    editDishSpecTouched: false,
    editDishOrigSpecs: [],
    editDishPhotoUrl: '',
    kitchenPollTimer: null,
    lastKnownPendingIds: new Set(),
    lastCloudPullAt: 0,
    tab: 'menu',
    searchQuery: '',
    activeCategory: '全部',
    menuSourceFilter: 'all',
    menuStarFilter: 'all',
    menuAvailableOnly: false,
    orderStatusFilter: 'all',
    wishStatusFilter: 'all',
    wishSourceFilter: 'all',
    menu: loadJson(KEYS.menu, clone(window.DEFAULT_MENU_ITEMS)),
    cart: loadJson(KEYS.cart, []),
    orders: loadJson(KEYS.orders, []),
    wishes: loadJson(KEYS.wishes, []),
    wishType: 'homemade',
    specDish: null,
    specSelection: {},
    lastReceipt: null,
    confirmCallback: null,
    cartWasVisible: false,
  };

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (_) {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (_) {}
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toast(title, tone = 'info') {
    if (window.LGToast && typeof window.LGToast.show === 'function') {
      window.LGToast.show({ title, tone, duration: 2200 });
    }
  }

  function uid(prefix) {
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  }

  function formatTime(iso) {
    const d = new Date(iso || Date.now());
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function plateSvg(sourceType) {
    if (sourceType === 'takeout') {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 11H6.2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/><path d="M9 13h6"/></svg>`;
    }
    if (sourceType === 'perk') {
      return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>`;
    }
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16"/><path d="M6 12a6 6 0 0 1 12 0"/><path d="M3 16h18"/><path d="M7 19h10"/></svg>`;
  }

  function dishCoverHtml(dish) {
    if (dish.image_url) {
      return `<img src="${esc(dish.image_url)}" alt="${esc(dish.name)}" loading="lazy" />`;
    }
    const cls = dish.source_type === 'takeout' ? 'tone-takeout' : dish.source_type === 'perk' ? 'tone-perk' : 'tone-homemade';
    return `<div class="dish-plate ${cls}">${plateSvg(dish.source_type)}</div>`;
  }

  function getDishStarsSafe(dish) {
    return typeof window.getDishStars === 'function' ? window.getDishStars(dish) : 3;
  }

  function getFilteredMenu() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.menu.filter((item) => {
      if (state.activeCategory !== '全部' && item.category !== state.activeCategory) return false;
      if (state.menuSourceFilter !== 'all' && item.source_type !== state.menuSourceFilter) return false;
      if (state.menuStarFilter !== 'all' && String(getDishStarsSafe(item)) !== String(state.menuStarFilter)) return false;
      if (state.menuAvailableOnly && item.is_available === false) return false;
      if (!q) return true;
      return (
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.category || '').toLowerCase().includes(q)
      );
    });
  }

  function getDishCartQty(dishId) {
    return state.cart.reduce((sum, entry) => (entry.dishId === dishId ? sum + entry.qty : sum), 0);
  }

  function getCategoryCartQty(cat) {
    if (cat === '全部') return getCartTotalQty();
    const dishCatMap = new Map(state.menu.map((d) => [d.id, d.category]));
    return state.cart.reduce((sum, entry) => (dishCatMap.get(entry.dishId) === cat ? sum + entry.qty : sum), 0);
  }

  function getCartTotalQty() {
    return state.cart.reduce((sum, entry) => sum + entry.qty, 0);
  }

  function renderMenuCatRail() {
    const rail = document.getElementById('menuCatRail');
    if (!rail) return;
    const cats = ['全部', ...(window.MENU_CATEGORIES || [])];
    rail.innerHTML = cats
      .map((cat) => {
        const active = state.activeCategory === cat;
        const cartQty = cat === '全部' ? 0 : getCategoryCartQty(cat);
        return `
        <button type="button" class="cat-rail-btn ${active ? 'is-active' : ''}" data-cat="${esc(cat)}" aria-pressed="${active ? 'true' : 'false'}">
          <span class="cat-rail-label">${esc(cat)}</span>
          ${cartQty > 0 ? `<span class="cat-rail-badge">${cartQty}</span>` : ''}
        </button>`;
      })
      .join('');

    rail.querySelectorAll('.cat-rail-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextCat = btn.dataset.cat || '全部';
        if (state.activeCategory === nextCat) return;
        state.activeCategory = nextCat;
        renderMenuCatRail();
        renderMenu();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    });
  }

  function updateDishQtyBadges() {
    document.querySelectorAll('#dishFeed .dish-card[data-dish-id]').forEach((card) => {
      const id = card.dataset.dishId;
      const cta = card.querySelector('.dish-cta');
      if (!cta) return;
      const qty = getDishCartQty(id);
      let pill = cta.querySelector('.qty-pill');
      if (qty > 0) {
        if (!pill) {
          pill = document.createElement('span');
          pill.className = 'qty-pill';
          cta.prepend(pill);
        }
        pill.textContent = String(qty);
      } else if (pill) {
        pill.remove();
      }
    });
    renderMenuCatRail();
  }

  function renderMenu() {
    const feed = document.getElementById('dishFeed');
    if (!feed) return;

    const filtered = getFilteredMenu();
    if (!filtered.length) {
      feed.innerHTML = `
        <div class="empty-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <div>没有找到菜品</div>
        </div>`;
      return;
    }

    const groups = new Map();
    window.MENU_CATEGORIES.forEach((cat) => groups.set(cat, []));
    filtered.forEach((item) => {
      const cat = item.category || '其他';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(item);
    });

    const sectionsHtml = [];
    groups.forEach((items, cat) => {
      if (!items.length) return;
      const cardsHtml = items
        .map((dish) => {
          const src = SOURCE_META[dish.source_type] || SOURCE_META.homemade;
          const qty = getDishCartQty(dish.id);
          const hasSpecs = Array.isArray(dish.specs) && dish.specs.length > 0;
          const soldOut = dish.is_available === false;
          return `
          <article class="dish-card ${soldOut ? 'is-soldout' : ''}" data-dish-id="${esc(dish.id)}">
            <div class="dish-thumb">${dishCoverHtml(dish)}</div>
            <div class="dish-body">
              <div class="dish-head">
                <h2 class="dish-name">${esc(dish.name)}</h2>
                <span class="src-tag ${src.cls}">${src.label}</span>
              </div>
              <div class="dish-foot">
                <span class="love-price">${esc(dish.love_price || '免单')}</span>
                <div class="dish-cta">
                  ${qty > 0 ? `<span class="qty-pill">${qty}</span>` : ''}
                  <button type="button" class="order-btn ${hasSpecs ? '' : 'is-plus'}" data-action="pick" ${soldOut ? 'disabled' : ''}>
                    ${soldOut ? '缺货' : hasSpecs ? '选规格' : '+'}
                  </button>
                </div>
              </div>
            </div>
          </article>`;
        })
        .join('');

      sectionsHtml.push(`
        <section class="cat-section">
          <div class="cat-section-title">${esc(cat)}<span>${items.length}</span></div>
          ${cardsHtml}
        </section>`);
    });

    feed.innerHTML = sectionsHtml.join('');

    feed.querySelectorAll('.dish-card').forEach((card) => {
      const dish = state.menu.find((d) => d.id === card.dataset.dishId);
      if (!dish) return;
      const pickBtn = card.querySelector('[data-action="pick"]');
      if (pickBtn) {
        pickBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (dish.is_available === false) return;
          if (Array.isArray(dish.specs) && dish.specs.length > 0) {
            openSpecSheet(dish);
          } else {
            addToCart(dish, [], 1);
            animateBump(document.getElementById('cartCountBadge'));
          }
        });
      }
    });
  }

  function animateBump(el) {
    if (!el || !window.gsap) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    window.gsap.fromTo(el, { scale: 0.78 }, { scale: 1, duration: 0.32, ease: 'back.out(2.2)' });
  }

  function renderCartBar() {
    const bar = document.getElementById('cartBar');
    const countEl = document.getElementById('cartCountBadge');
    const textEl = document.getElementById('cartTotalText');
    if (!bar || !countEl || !textEl) return;

    const total = getCartTotalQty();
    const shouldShow = state.appMode === 'customer' && state.tab === 'menu' && total > 0;
    document.body.classList.toggle('has-cart', shouldShow);
    countEl.textContent = String(total);
    textEl.textContent = `共 ${total} 道`;
    bar.hidden = !shouldShow;
    state.cartWasVisible = shouldShow;
  }

  function addToCart(dish, selectedSpecs, qty) {
    const specKey = selectedSpecs.join(' / ');
    const key = `${dish.id}|${specKey}`;
    const existing = state.cart.find((c) => c.key === key);
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        key,
        dishId: dish.id,
        name: dish.name,
        source_type: dish.source_type,
        love_price: dish.love_price || '免单',
        specText: specKey,
        qty,
      });
    }
    saveJson(KEYS.cart, state.cart);
    updateDishQtyBadges();
    renderCartBar();
    toast('已加入餐篮', 'success');
  }

  function openSpecSheet(dish) {
    state.specDish = dish;
    state.specSelection = {};
    const title = document.getElementById('specTitle');
    const price = document.getElementById('specPrice');
    const preview = document.getElementById('specPreview');
    const groups = document.getElementById('specGroups');
    const stepper = document.getElementById('specStepper');

    if (title) title.textContent = dish.name;
    if (price) price.textContent = dish.love_price || '免单';
    if (preview) preview.innerHTML = dishCoverHtml(dish);
    if (stepper && stepper.__lgStepper) stepper.__lgStepper.value = 1;

    const specArr = Array.isArray(dish.specs) ? dish.specs : [];
    groups.innerHTML = specArr
      .map((g, gi) => {
        const opts = Array.isArray(g.options) ? g.options : [];
        if (opts.length) state.specSelection[gi] = opts[0];
        return `
        <div class="spec-group" data-group-index="${gi}">
          <div class="spec-group-title">${esc(g.name)}</div>
          <div class="spec-chip-row">
            ${opts
              .map(
                (opt, oi) =>
                  `<button type="button" data-lg-chip data-active="${oi === 0 ? 'true' : 'false'}" data-group="${gi}" data-opt="${esc(opt)}">${esc(opt)}</button>`
              )
              .join('')}
          </div>
        </div>`;
      })
      .join('');

    groups.querySelectorAll('[data-lg-chip]').forEach((chip) => {
      if (window.LGPopoverGlass && typeof window.LGPopoverGlass.mountChip === 'function') {
        window.LGPopoverGlass.mountChip(chip);
      }
      chip.addEventListener('click', () => {
        const gi = chip.dataset.group;
        state.specSelection[gi] = chip.dataset.opt;
        groups.querySelectorAll(`[data-group="${gi}"]`).forEach((c) => {
          c.dataset.active = c === chip ? 'true' : 'false';
        });
      });
    });

    window.LGSheet?.open(document.getElementById('specSheet'));
  }

  function renderCartSheet() {
    const list = document.getElementById('cartItemsList');
    if (!list) return;
    if (!state.cart.length) {
      list.innerHTML = `<div class="empty-box">餐篮是空的</div>`;
      return;
    }
    list.innerHTML = state.cart
      .map(
        (item, idx) => `
        <div class="cart-item-row" data-idx="${idx}">
          <div class="cart-item-info">
            <div class="cart-item-name">${esc(item.name)}</div>
            ${item.specText ? `<div class="cart-item-spec">${esc(item.specText)}</div>` : ''}
          </div>
          <div class="inline-stepper">
            <button type="button" class="step-circle" data-step="-1" aria-label="减少">-</button>
            <span>${item.qty}</span>
            <button type="button" class="step-circle plus" data-step="1" aria-label="增加">+</button>
          </div>
        </div>`
      )
      .join('');

    list.querySelectorAll('.cart-item-row').forEach((row) => {
      const idx = Number(row.dataset.idx);
      row.querySelectorAll('[data-step]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = state.cart[idx];
          if (!item) return;
          item.qty += Number(btn.dataset.step);
          if (item.qty <= 0) state.cart.splice(idx, 1);
          saveJson(KEYS.cart, state.cart);
          updateDishQtyBadges();
          renderCartBar();
          renderCartSheet();
          if (!state.cart.length) window.LGSheet?.close(document.getElementById('cartSheet'));
        });
      });
    });
  }

  function openCartSheet() {
    if (!state.cart.length) return;
    renderCartSheet();
    window.LGSheet?.open(document.getElementById('cartSheet'));
  }

  function buildReceiptText(order) {
    return [
      `点餐小票 ${order.order_no}`,
      `${formatTime(order.created_at)} · ${order.meal_time}`,
      ...order.items.map((it) => `• ${it.name} ×${it.qty}${it.specText ? `（${it.specText}）` : ''}`),
      '应付：¥0.00',
    ].join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => toast('已复制', 'success'),
        () => fallbackCopy(text)
      );
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast('已复制', 'success');
    } catch (_) {
      toast('复制失败', 'warning');
    }
    document.body.removeChild(ta);
  }

  function submitOrder() {
    if (!state.cart.length) return;
    const pickerEl = document.getElementById('mealTimePicker');
    const mealIdx = pickerEl && pickerEl.__lgPicker ? pickerEl.__lgPicker.index : 0;
    const mealTime = (pickerEl && pickerEl.__lgPicker && pickerEl.__lgPicker.value) || MEAL_TIMES[mealIdx] || '立刻开做';

    const seq = String(state.orders.length + 1).padStart(3, '0');
    const order = {
      id: uid('ord'),
      order_no: `#LOVE-${seq}`,
      items: clone(state.cart),
      meal_time: mealTime,
      note: '',
      status: 'pending',
      rating: 0,
      review: '',
      created_at: new Date().toISOString(),
    };

    state.orders.unshift(order);
    state.cart = [];
    state.lastReceipt = order;
    saveJson(KEYS.orders, state.orders);
    saveJson(KEYS.cart, state.cart);

    updateDishQtyBadges();
    renderCartBar();
    renderOrders();
    window.LGSheet?.close(document.getElementById('cartSheet'));

    if (window.LoveSupabase?.isConfigured()) {
      window.LoveSupabase.createOrder(order).catch(() => {});
    }

    openReceiptSheet(order);
  }

  function openReceiptSheet(order) {
    state.lastReceipt = order;
    const noEl = document.getElementById('rcOrderNo');
    const timeEl = document.getElementById('rcTime');
    const itemsEl = document.getElementById('rcItems');
    if (noEl) noEl.textContent = order.order_no;
    if (timeEl) timeEl.textContent = order.meal_time;
    if (itemsEl) {
      itemsEl.innerHTML = order.items
        .map(
          (it) => `
          <div class="order-item-row">
            <div>
              <div>${esc(it.name)}</div>
              ${it.specText ? `<div class="order-item-spec">${esc(it.specText)}</div>` : ''}
            </div>
            <span>×${it.qty}</span>
          </div>`
        )
        .join('');
    }
    window.LGSheet?.open(document.getElementById('receiptSheet'));
  }

  function renderOrders() {
    const list = document.getElementById('ordersList');
    const badge = document.getElementById('orderCountBadge');
    const filteredOrders = state.orders.filter((order) => {
      if (state.orderStatusFilter === 'all') return true;
      if (state.orderStatusFilter === 'unrated') return !order.rating;
      return order.status === state.orderStatusFilter;
    });
    if (badge) badge.textContent = String(filteredOrders.length);
    if (!list) return;

    if (!filteredOrders.length) {
      list.innerHTML = `
        <div class="empty-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 9h6M9 13h4"/></svg>
          <div>${state.orders.length ? '当前筛选下暂无订单' : '暂无订单'}</div>
        </div>`;
      return;
    }

    // Customer view is strictly read-only on status: cannot advance or finish orders.
    list.innerHTML = filteredOrders
      .map((order) => {
        const st = STATUS_META[order.status] || STATUS_META.pending;
        return `
        <article class="order-card" data-order-id="${esc(order.id)}">
          <div class="order-top">
            <div>
              <div class="order-no">${esc(order.order_no)}</div>
              <div class="order-time">${formatTime(order.created_at)} · ${esc(order.meal_time)}</div>
            </div>
            <span data-lg-badge data-tone="${st.tone}" data-dot="true">${st.label}</span>
          </div>
          <div class="order-items">
            ${order.items
              .map(
                (it) => `
                <div class="order-item-row">
                  <div>
                    <div>${esc(it.name)}</div>
                    ${it.specText ? `<div class="order-item-spec">${esc(it.specText)}</div>` : ''}
                  </div>
                  <span>×${it.qty}</span>
                </div>`
              )
              .join('')}
          </div>
          <div class="order-review-row">
            <span class="row-label">评分</span>
            <div class="order-rating" data-lg-rating data-value="${order.rating || 0}" data-max="5"></div>
          </div>
          <div class="order-actions">
            <button type="button" class="text-btn" data-action="copy">复制小票</button>
          </div>
        </article>`;
      })
      .join('');

    list.querySelectorAll('.order-card').forEach((card) => {
      const order = state.orders.find((o) => o.id === card.dataset.orderId);
      if (!order) return;

      const ratingEl = card.querySelector('.order-rating');
      if (ratingEl) {
        if (window.LGRatingGlass?.mountRating) window.LGRatingGlass.mountRating(ratingEl);
        ratingEl.addEventListener('lg-rating-change', (e) => {
          order.rating = e.detail.value;
          saveJson(KEYS.orders, state.orders);
          if (window.LoveSupabase?.isConfigured()) {
            window.LoveSupabase.updateOrder(order.id, { rating: order.rating }).catch(() => {});
          }
          toast('已评分', 'success');
        });
      }

      card.querySelector('[data-action="copy"]')?.addEventListener('click', () => copyText(buildReceiptText(order)));
    });

    if (window.LGRatingGlass?.mountAll) window.LGRatingGlass.mountAll(list);
    if (window.LGButtonGlass?.mountAll) window.LGButtonGlass.mountAll(list);
    window.LGCrystal?.refreshAll?.();
  }

  function renderWishes() {
    const list = document.getElementById('wishesList');
    const badge = document.getElementById('wishCountBadge');
    const filteredWishes = state.wishes.filter((w) => {
      if (state.wishStatusFilter === 'open' && w.status === 'added') return false;
      if (state.wishStatusFilter === 'added' && w.status !== 'added') return false;
      if (state.wishSourceFilter !== 'all' && w.source_type !== state.wishSourceFilter) return false;
      return true;
    });
    if (badge) badge.textContent = String(filteredWishes.length);
    if (!list) return;

    if (!filteredWishes.length) {
      list.innerHTML = `
        <div class="empty-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>
          <div>${state.wishes.length ? '当前筛选下暂无心愿' : '暂无心愿'}</div>
        </div>`;
      return;
    }

    // Customer view cannot promote wishes into menu; only chef's kitchen can.
    list.innerHTML = filteredWishes
      .map((w) => {
        const src = SOURCE_META[w.source_type] || SOURCE_META.homemade;
        const added = w.status === 'added';
        return `
        <article class="wish-card" data-wish-id="${esc(w.id)}">
          <div class="wish-main">
            <span class="wish-name">${esc(w.dish_name)}</span>
            <span class="src-tag ${src.cls}">${src.label}</span>
          </div>
          ${added ? '<span data-lg-badge data-tone="success">已加入菜单</span>' : '<span data-lg-badge data-tone="neutral">待主厨收录</span>'}
        </article>`;
      })
      .join('');
  }

  function updateCloudBadges() {
    const configured = Boolean(window.LoveSupabase?.isConfigured());
    const text = configured ? `已连接 · ${window.LoveSupabase.getConfig().roomCode}` : '本地模式';
    ['customerCloudBadge', 'kitchenCloudBadge'].forEach((id) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = text;
      el.dataset.tone = configured ? 'success' : 'neutral';
    });
    const memEl = document.getElementById('deviceMemoryStatus');
    if (memEl) {
      if (state.deviceDefaultMode !== 'kitchen') {
        memEl.textContent = '默认打开前台';
      } else if (configured && state.cloudDeviceSynced) {
        memEl.textContent = '云端已记住此设备';
      } else if (configured) {
        memEl.textContent = '本地已记住 · 待同步云端';
      } else {
        memEl.textContent = '本地已记住（配置云端后同步）';
      }
    }
  }

  function fillCloudInputs() {
    const cfg = window.LoveSupabase?.getConfig?.() || { supabaseUrl: '', supabaseAnonKey: '', roomCode: 'love-01' };
    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el?.__lgInput) el.__lgInput.value = v || '';
    };
    setVal('cCloudUrl', cfg.supabaseUrl);
    setVal('cCloudKey', cfg.supabaseAnonKey);
    setVal('cCloudRoom', cfg.roomCode);
    setVal('kCloudUrl', cfg.supabaseUrl);
    setVal('kCloudKey', cfg.supabaseAnonKey);
    setVal('kCloudRoom', cfg.roomCode);
    updateCloudBadges();
  }

  function setDeviceDefaultMode(mode, syncCloud = true) {
    const next = mode === 'kitchen' ? 'kitchen' : 'customer';
    state.deviceDefaultMode = next;
    try { localStorage.setItem(KEYS.deviceRole, next); } catch (_) {}
    const chk = document.getElementById('chkDefaultKitchen');
    if (chk) {
      chk.checked = next === 'kitchen';
      document.getElementById('chkDefaultKitchenWrap')?.__lgSwitch?.sync?.(true);
    }
    updateCloudBadges();

    if (syncCloud && window.LoveSupabase?.isConfigured()) {
      window.LoveSupabase.upsertDeviceRole(
        window.LoveSupabase.getDeviceId(),
        next,
        window.LoveSupabase.getDeviceLabel()
      ).then((res) => {
        state.cloudDeviceSynced = Boolean(res && res.ok);
        updateCloudBadges();
      });
    }
  }

  function updateOrderStatus(order, nextStatus) {
    if (!order || !STATUS_META[nextStatus]) return;
    order.status = nextStatus;
    saveJson(KEYS.orders, state.orders);
    renderKitchenOrders();
    renderOrders();
    if (window.LoveSupabase?.isConfigured()) {
      window.LoveSupabase.updateOrder(order.id, { status: nextStatus }).catch(() => {});
    }
    toast(STATUS_META[nextStatus].label, 'success');
  }

  function renderKitchenOrders() {
    const list = document.getElementById('kitchenOrdersList');
    const pendingN = state.orders.filter((o) => o.status === 'pending').length;
    const cookingN = state.orders.filter((o) => o.status === 'cooking').length;
    const servedN = state.orders.filter((o) => o.status === 'served').length;

    const badge = document.getElementById('kitchenPendingBadge');
    if (badge) {
      badge.textContent = String(pendingN + cookingN);
      badge.dataset.tone = pendingN > 0 ? 'warning' : cookingN > 0 ? 'accent' : 'success';
    }
    const sP = document.getElementById('kStatPending');
    const sC = document.getElementById('kStatCooking');
    const sS = document.getElementById('kStatServed');
    if (sP) sP.textContent = String(pendingN);
    if (sC) sC.textContent = String(cookingN);
    if (sS) sS.textContent = String(servedN);

    if (!list) return;
    const filtered = state.orders.filter((o) => {
      if (state.kitchenOrderFilter === 'active') return o.status !== 'served';
      if (state.kitchenOrderFilter === 'served') return o.status === 'served';
      return true;
    });

    if (!filtered.length) {
      list.innerHTML = `
        <div class="empty-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/></svg>
          <div>${state.kitchenOrderFilter === 'active' ? '当前没有待处理订单' : '暂无订单'}</div>
        </div>`;
      return;
    }

    list.innerHTML = filtered
      .map((order) => {
        const st = STATUS_META[order.status] || STATUS_META.pending;
        const starsHtml = order.rating ? `<span class="k-order-rating">${'★'.repeat(order.rating)}</span>` : '';
        let actionHtml = '';
        if (order.status === 'pending') {
          actionHtml = `
            <button type="button" class="k-sub-btn" data-kact="copy">小票</button>
            <button type="button" data-lg-button data-kact="served">直接完成</button>
            <button type="button" data-lg-button data-tone="tinted" data-kact="cooking">接单开做</button>`;
        } else if (order.status === 'cooking') {
          actionHtml = `
            <button type="button" class="k-sub-btn" data-kact="copy">小票</button>
            <button type="button" data-lg-button data-tone="tinted" data-kact="served">上菜完成</button>`;
        } else {
          actionHtml = `
            <button type="button" class="k-sub-btn" data-kact="copy">复制小票</button>
            <span data-lg-badge data-tone="success">已完成</span>`;
        }
        return `
        <article class="order-card kitchen-order-card is-${esc(order.status)}" data-order-id="${esc(order.id)}">
          <div class="order-top">
            <div>
              <div class="order-no">${esc(order.order_no)} ${starsHtml}</div>
              <div class="order-time">${formatTime(order.created_at)}</div>
            </div>
            <div class="k-top-tags">
              <span class="k-meal-time">${esc(order.meal_time)}</span>
              <span data-lg-badge data-tone="${st.tone}" data-dot="true">${st.label}</span>
            </div>
          </div>
          <div class="order-items">
            ${order.items
              .map(
                (it) => `
                <div class="order-item-row">
                  <div>
                    <div>${esc(it.name)}</div>
                    ${it.specText ? `<div class="order-item-spec">${esc(it.specText)}</div>` : ''}
                  </div>
                  <span class="k-item-qty">×${it.qty}</span>
                </div>`
              )
              .join('')}
          </div>
          <div class="kitchen-order-actions">${actionHtml}</div>
        </article>`;
      })
      .join('');

    list.querySelectorAll('.kitchen-order-card').forEach((card) => {
      const order = state.orders.find((o) => o.id === card.dataset.orderId);
      if (!order) return;
      card.querySelector('[data-kact="copy"]')?.addEventListener('click', () => copyText(buildReceiptText(order)));
      card.querySelector('[data-kact="cooking"]')?.addEventListener('click', () => updateOrderStatus(order, 'cooking'));
      card.querySelector('[data-kact="served"]')?.addEventListener('click', () => updateOrderStatus(order, 'served'));
    });

    if (window.LGButtonGlass?.mountAll) window.LGButtonGlass.mountAll(list);
    window.LGCrystal?.refreshAll?.();
  }

  function renderKitchenCatStrip() {
    const strip = document.getElementById('kitchenCatFilter');
    if (!strip) return;
    const cats = ['全部', ...(window.MENU_CATEGORIES || [])];
    strip.innerHTML = cats
      .map((cat) => `<button type="button" class="k-cat-pill ${state.kitchenMenuCat === cat ? 'is-active' : ''}" data-kcat="${esc(cat)}">${esc(cat)}</button>`)
      .join('');
    strip.querySelectorAll('.k-cat-pill').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.kitchenMenuCat = btn.dataset.kcat || '全部';
        renderKitchenMenu();
      });
    });
  }

  function renderKitchenMenu() {
    renderKitchenCatStrip();
    const box = document.getElementById('kitchenMenuList');
    if (!box) return;
    const list = state.menu.filter((d) => state.kitchenMenuCat === '全部' || d.category === state.kitchenMenuCat);
    if (!list.length) {
      box.innerHTML = `<div class="empty-box">该分类暂无菜品</div>`;
      return;
    }

    box.innerHTML = list
      .map((d) => {
        const src = SOURCE_META[d.source_type] || SOURCE_META.homemade;
        const stars = getDishStarsSafe(d);
        return `
        <div class="k-dish-row" data-id="${esc(d.id)}">
          <div class="k-dish-thumb">${dishCoverHtml(d)}</div>
          <div class="k-dish-meta">
            <div class="k-dish-name">${esc(d.name)}</div>
            <div class="k-dish-tags">
              <span class="src-tag ${src.cls}">${src.label}</span>
              <span class="k-star-tag">${stars}★</span>
              <span class="k-price-tag">${esc(d.love_price || '免单')}</span>
            </div>
          </div>
          <div class="k-dish-ops">
            <label data-lg-switch class="manage-switch">
              <input type="checkbox" ${d.is_available !== false ? 'checked' : ''} aria-label="${esc(d.name)}" />
            </label>
            <div class="k-dish-btns">
              <button type="button" class="text-btn" data-action="edit">编辑</button>
              <button type="button" class="text-btn danger" data-action="delete">删除</button>
            </div>
          </div>
        </div>`;
      })
      .join('');

    box.querySelectorAll('.k-dish-row').forEach((row) => {
      const id = row.dataset.id;
      const dish = state.menu.find((d) => d.id === id);
      if (!dish) return;
      const sw = row.querySelector('[data-lg-switch]');
      if (sw && window.LGCheckboxGlass?.mountSwitch) window.LGCheckboxGlass.mountSwitch(sw);
      const chk = row.querySelector('input[type="checkbox"]');
      if (chk) {
        chk.addEventListener('change', () => {
          dish.is_available = chk.checked;
          saveJson(KEYS.menu, state.menu);
          renderMenu();
          if (window.LoveSupabase?.isConfigured()) {
            window.LoveSupabase.upsertMenuItem(dish, dish.sort_order).catch(() => {});
          }
        });
      }
      row.querySelector('[data-action="edit"]')?.addEventListener('click', () => openDishEditor(dish));
      row.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
        openConfirm(`删除「${dish.name}」？`, () => {
          state.menu = state.menu.filter((d) => d.id !== id);
          state.cart = state.cart.filter((c) => c.dishId !== id);
          saveJson(KEYS.menu, state.menu);
          saveJson(KEYS.cart, state.cart);
          renderMenu();
          renderMenuCatRail();
          renderCartBar();
          renderKitchenMenu();
          if (window.LoveSupabase?.isConfigured()) {
            window.LoveSupabase.deleteMenuItem(id).catch(() => {});
          }
          toast('已删除', 'info');
        });
      });
    });

    if (window.LGCheckboxGlass?.mountAll) window.LGCheckboxGlass.mountAll(box);
  }

  function renderKitchenWishes() {
    const list = document.getElementById('kitchenWishesList');
    const badge = document.getElementById('kWishCountBadge');
    const openCount = state.wishes.filter((w) => w.status !== 'added').length;
    if (badge) badge.textContent = String(openCount);
    if (!list) return;

    if (!state.wishes.length) {
      list.innerHTML = `<div class="empty-box">暂无对象心愿</div>`;
      return;
    }

    list.innerHTML = state.wishes
      .map((w) => {
        const src = SOURCE_META[w.source_type] || SOURCE_META.homemade;
        const added = w.status === 'added';
        return `
        <article class="wish-card k-wish-card" data-wish-id="${esc(w.id)}">
          <div class="wish-main">
            <span class="wish-name">${esc(w.dish_name)}</span>
            <span class="src-tag ${src.cls}">${src.label}</span>
          </div>
          <div class="k-wish-ops">
            ${added ? '<span data-lg-badge data-tone="success">已收录</span>' : '<button type="button" class="order-btn" data-action="promote">收入菜单</button>'}
            <button type="button" class="text-btn danger" data-action="del-wish">删除</button>
          </div>
        </article>`;
      })
      .join('');

    list.querySelectorAll('.k-wish-card').forEach((card) => {
      const id = card.dataset.wishId;
      const w = state.wishes.find((item) => item.id === id);
      if (!w) return;
      card.querySelector('[data-action="promote"]')?.addEventListener('click', () => {
        const src = SOURCE_META[w.source_type] || SOURCE_META.homemade;
        const newDish = {
          id: uid('dish'),
          name: w.dish_name,
          category: src.cat,
          source_type: w.source_type,
          description: '',
          love_price: '免单',
          stars: 4,
          image_url: '',
          specs: clone((window.DISH_SPEC_PRESETS && window.DISH_SPEC_PRESETS.mild) || []),
          is_available: true,
          sort_order: state.menu.length + 1,
        };
        state.menu.push(newDish);
        w.status = 'added';
        saveJson(KEYS.menu, state.menu);
        saveJson(KEYS.wishes, state.wishes);
        renderMenu();
        renderMenuCatRail();
        renderWishes();
        renderKitchenMenu();
        renderKitchenWishes();
        if (window.LoveSupabase?.isConfigured()) {
          window.LoveSupabase.upsertMenuItem(newDish, newDish.sort_order).catch(() => {});
          window.LoveSupabase.updateWish(w.id, { status: 'added' }).catch(() => {});
        }
        toast('已收入菜单', 'success');
      });
      card.querySelector('[data-action="del-wish"]')?.addEventListener('click', () => {
        state.wishes = state.wishes.filter((item) => item.id !== id);
        saveJson(KEYS.wishes, state.wishes);
        renderWishes();
        renderKitchenWishes();
        if (window.LoveSupabase?.isConfigured()) {
          window.LoveSupabase.deleteWish(id).catch(() => {});
        }
        toast('已删除', 'info');
      });
    });
  }

  function renderKitchenSettings() {
    const wrap = document.getElementById('chkDefaultKitchenWrap');
    const chk = document.getElementById('chkDefaultKitchen');
    if (chk) {
      chk.checked = state.deviceDefaultMode === 'kitchen';
      if (wrap && !wrap.__lgSwitch) window.LGCheckboxGlass?.mountSwitch?.(wrap);
      wrap?.__lgSwitch?.sync?.(true);
    }
    const curTheme = document.body.dataset.theme === 'dark' ? 'dark' : 'light';
    syncCapsuleActive('kitchenThemeCapsule', curTheme);
    fillCloudInputs();
  }

  function syncCapsuleActive(capsuleId, value) {
    const cap = document.getElementById(capsuleId);
    if (!cap) return;
    const btns = Array.from(cap.querySelectorAll('button'));
    const idx = btns.findIndex((b) => b.value === String(value));
    btns.forEach((b) => { b.dataset.active = b.value === String(value) ? 'true' : 'false'; });
    if (idx >= 0 && cap.__lgAutoShell?.select) {
      cap.__lgAutoShell.syncMetrics?.();
      cap.__lgAutoShell.select(idx, { immediate: true, emit: false });
    }
  }

  function detectSpecPresetKey(specs) {
    if (!Array.isArray(specs) || !specs.length) return 'none';
    const presets = window.DISH_SPEC_PRESETS || {};
    const target = JSON.stringify(specs);
    for (const [k, v] of Object.entries(presets)) {
      if (JSON.stringify(v) === target) return k;
    }
    return 'custom';
  }

  function renderEditPhotoPreview() {
    const preview = document.getElementById('editDishPhotoPreview');
    const clearBtn = document.getElementById('btnClearDishPhoto');
    const text = document.getElementById('editDishPhotoText');
    if (preview) {
      preview.innerHTML = state.editDishPhotoUrl
        ? `<img src="${esc(state.editDishPhotoUrl)}" alt="" />`
        : `<div class="dish-plate tone-${esc(state.editDishSource)}">${plateSvg(state.editDishSource)}</div>`;
    }
    if (clearBtn) clearBtn.hidden = !state.editDishPhotoUrl;
    if (text) text.textContent = state.editDishPhotoUrl ? '更换照片' : '选照片';
  }

  function openDishEditor(dish) {
    const isEdit = Boolean(dish);
    state.editingDishId = isEdit ? dish.id : null;
    state.editDishCat = isEdit ? (dish.category || '我做的菜') : (state.kitchenMenuCat !== '全部' ? state.kitchenMenuCat : '我做的菜');
    state.editDishSource = isEdit ? (dish.source_type || 'homemade') : 'homemade';
    state.editDishStars = isEdit ? getDishStarsSafe(dish) : 4;
    state.editDishOrigSpecs = isEdit && Array.isArray(dish.specs) ? clone(dish.specs) : [];
    state.editDishSpecKey = isEdit ? detectSpecPresetKey(dish.specs) : 'mild';
    state.editDishSpecTouched = false;
    state.editDishPhotoUrl = isEdit ? (dish.image_url || '') : '';

    const titleEl = document.getElementById('dishEditTitle');
    if (titleEl) titleEl.textContent = isEdit ? '编辑菜品' : '新增菜品';

    const nameEl = document.getElementById('editDishName');
    if (nameEl?.__lgInput) nameEl.__lgInput.value = isEdit ? (dish.name || '') : '';

    const priceEl = document.getElementById('editDishPrice');
    if (priceEl?.__lgInput) priceEl.__lgInput.value = isEdit ? (dish.love_price || '免单') : '免单';

    const availChk = document.getElementById('editDishAvailable');
    if (availChk) {
      availChk.checked = isEdit ? dish.is_available !== false : true;
      document.getElementById('editDishAvailableWrap')?.__lgSwitch?.sync?.(true);
    }

    const catWrap = document.getElementById('editDishCatWrap');
    if (catWrap) {
      catWrap.innerHTML = (window.MENU_CATEGORIES || [])
        .map((c) => `<button type="button" class="edit-chip ${state.editDishCat === c ? 'is-active' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`)
        .join('');
      catWrap.querySelectorAll('.edit-chip').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.editDishCat = btn.dataset.cat;
          catWrap.querySelectorAll('.edit-chip').forEach((b) => b.classList.toggle('is-active', b === btn));
        });
      });
    }

    document.querySelectorAll('#editDishSpecPreset .edit-chip').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.spec === state.editDishSpecKey);
    });

    renderEditPhotoPreview();
    window.LGSheet?.open(document.getElementById('dishEditSheet'));

    requestAnimationFrame(() => {
      syncCapsuleActive('editDishSource', state.editDishSource);
      syncCapsuleActive('editDishStars', String(state.editDishStars));
      window.LGCrystal?.refreshAll?.();
    });
    setTimeout(() => {
      syncCapsuleActive('editDishSource', state.editDishSource);
      syncCapsuleActive('editDishStars', String(state.editDishStars));
    }, 320);
  }

  function saveEditedDish() {
    const name = document.getElementById('editDishName')?.__lgInput?.value.trim() || '';
    if (!name) {
      toast('请输入菜名', 'warning');
      return;
    }
    const lovePrice = document.getElementById('editDishPrice')?.__lgInput?.value.trim() || '免单';
    const isAvailable = Boolean(document.getElementById('editDishAvailable')?.checked);
    const presets = window.DISH_SPEC_PRESETS || {};
    let specs;
    if (!state.editDishSpecTouched && state.editDishSpecKey === 'custom') {
      specs = clone(state.editDishOrigSpecs);
    } else if (state.editDishSpecKey === 'none') {
      specs = [];
    } else {
      specs = clone(presets[state.editDishSpecKey] || []);
    }

    let dish;
    if (state.editingDishId) {
      dish = state.menu.find((d) => d.id === state.editingDishId);
      if (dish) {
        dish.name = name;
        dish.category = state.editDishCat;
        dish.source_type = state.editDishSource;
        dish.stars = Number(state.editDishStars) || 4;
        dish.love_price = lovePrice;
        dish.specs = specs;
        dish.image_url = state.editDishPhotoUrl || '';
        dish.is_available = isAvailable;
      }
    } else {
      dish = {
        id: uid('dish'),
        name,
        category: state.editDishCat,
        source_type: state.editDishSource,
        description: '',
        love_price: lovePrice,
        stars: Number(state.editDishStars) || 4,
        image_url: state.editDishPhotoUrl || '',
        specs,
        is_available: isAvailable,
        sort_order: state.menu.length + 1,
      };
      state.menu.push(dish);
    }

    saveJson(KEYS.menu, state.menu);
    renderMenu();
    renderMenuCatRail();
    renderKitchenMenu();
    window.LGSheet?.close(document.getElementById('dishEditSheet'));
    if (dish && window.LoveSupabase?.isConfigured()) {
      window.LoveSupabase.upsertMenuItem(dish, dish.sort_order).catch(() => {});
    }
    toast(state.editingDishId ? '已更新菜品' : '已新增菜品', 'success');
    state.editingDishId = null;
  }

  function handleEditDishPhoto(file) {
    if (!file) return;
    if (window.LoveSupabase?.isConfigured()) {
      window.LoveSupabase.uploadDishPhoto(file)
        .then((url) => {
          state.editDishPhotoUrl = url;
          renderEditPhotoPreview();
          toast('照片已就绪', 'success');
        })
        .catch(() => compressToDataUrl(file));
    } else {
      compressToDataUrl(file);
    }
  }

  function compressToDataUrl(file) {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 480;
        let w = img.width;
        let h = img.height;
        if (w > maxSide || h > maxSide) {
          if (w >= h) {
            h = Math.round((h * maxSide) / w);
            w = maxSide;
          } else {
            w = Math.round((w * maxSide) / h);
            h = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        state.editDishPhotoUrl = canvas.toDataURL('image/jpeg', 0.78);
        renderEditPhotoPreview();
        toast('照片已就绪', 'success');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function switchKitchenTab(nextTab) {
    state.kitchenTab = nextTab;
    document.querySelectorAll('.kitchen-view').forEach((v) => {
      v.classList.toggle('is-active', v.dataset.kview === nextTab);
    });
    if (nextTab === 'orders') renderKitchenOrders();
    else if (nextTab === 'menu') renderKitchenMenu();
    else if (nextTab === 'manage') {
      renderKitchenWishes();
      renderKitchenSettings();
    }
    requestAnimationFrame(() => {
      if (nextTab === 'orders') syncCapsuleActive('kitchenOrderFilter', state.kitchenOrderFilter);
      if (nextTab === 'manage') syncCapsuleActive('kitchenThemeCapsule', document.body.dataset.theme === 'dark' ? 'dark' : 'light');
      window.LGCrystal?.refreshAll?.();
    });
  }

  function startKitchenPolling() {
    stopKitchenPolling();
    if (!window.LoveSupabase?.isConfigured()) return;
    state.lastKnownPendingIds = new Set(state.orders.filter((o) => o.status === 'pending').map((o) => o.id));
    state.kitchenPollTimer = setInterval(async () => {
      if (state.appMode !== 'kitchen' || !window.LoveSupabase?.isConfigured()) return;
      try {
        const data = await window.LoveSupabase.fetchAll();
        if (data.orders) {
          const newPending = data.orders.filter((o) => o.status === 'pending' && !state.lastKnownPendingIds.has(o.id));
          state.orders = data.orders;
          saveJson(KEYS.orders, state.orders);
          state.lastKnownPendingIds = new Set(state.orders.filter((o) => o.status === 'pending').map((o) => o.id));
          if (newPending.length) {
            toast(`收到 ${newPending.length} 份新点单`, 'warning');
          }
        }
        if (data.wishes) {
          state.wishes = data.wishes;
          saveJson(KEYS.wishes, state.wishes);
        }
        if (data.menuItems && data.menuItems.length) {
          state.menu = data.menuItems;
          saveJson(KEYS.menu, state.menu);
        }
        renderKitchenOrders();
        if (state.kitchenTab === 'manage') renderKitchenWishes();
        if (state.kitchenTab === 'menu') renderKitchenMenu();
      } catch (_) {}
    }, 8000);
  }

  function stopKitchenPolling() {
    if (state.kitchenPollTimer) {
      clearInterval(state.kitchenPollTimer);
      state.kitchenPollTimer = null;
    }
  }

  function enterKitchenMode({ persistDefault = true } = {}) {
    state.appMode = 'kitchen';
    document.body.classList.add('is-kitchen-mode');
    const shell = document.getElementById('kitchenShell');
    if (shell) shell.hidden = false;
    window.LoveGacha?.onLeave?.();
    renderCartBar();

    if (persistDefault) {
      setDeviceDefaultMode('kitchen', true);
    }

    renderKitchenOrders();
    renderKitchenMenu();
    renderKitchenWishes();
    renderKitchenSettings();
    startKitchenPolling();
    window.scrollTo({ top: 0 });

    requestAnimationFrame(() => {
      const tb = document.getElementById('kitchenTabbar');
      if (tb?.__lgTabbar) {
        const btns = Array.from(tb.querySelectorAll(':scope > button'));
        const idx = Math.max(0, btns.findIndex((b) => b.value === state.kitchenTab));
        tb.__lgTabbar.syncMirror?.();
        tb.__lgTabbar.select?.(idx, { immediate: true, emit: false });
      }
      syncCapsuleActive('kitchenOrderFilter', state.kitchenOrderFilter);
      syncCapsuleActive('kitchenThemeCapsule', document.body.dataset.theme === 'dark' ? 'dark' : 'light');
      window.LGCrystal?.refreshAll?.();
    });
  }

  function exitKitchenMode() {
    state.appMode = 'customer';
    document.body.classList.remove('is-kitchen-mode');
    const shell = document.getElementById('kitchenShell');
    if (shell) shell.hidden = true;
    stopKitchenPolling();

    renderMenuCatRail();
    renderMenu();
    renderOrders();
    renderWishes();
    renderCartBar();
    renderSidebarForTab(state.tab);
    if (state.tab === 'gacha') window.LoveGacha?.onEnter?.();
    if (state.tab === 'menu' || state.tab === 'orders' || state.tab === 'wishes') {
      pullFromCloudSilent();
    }
    window.scrollTo({ top: 0 });

    requestAnimationFrame(() => {
      const tb = document.getElementById('mainTabbar');
      if (tb?.__lgTabbar) {
        const btns = Array.from(tb.querySelectorAll(':scope > button'));
        const idx = Math.max(0, btns.findIndex((b) => b.value === state.tab));
        tb.__lgTabbar.syncMirror?.();
        tb.__lgTabbar.select?.(idx, { immediate: true, emit: false });
      }
      syncCapsuleActive('themeCapsule', document.body.dataset.theme === 'dark' ? 'dark' : 'light');
      window.LGCrystal?.refreshAll?.();
    });
  }

  function openConfirm(title, onConfirm) {
    state.confirmCallback = onConfirm;
    const t = document.getElementById('confirmDlgTitle');
    if (t) t.textContent = title;
    window.LGDialog?.open(document.getElementById('confirmDialog'));
  }

  function sbItem(label, value, active, opts = {}) {
    const group = opts.group ? ` data-sb-group="${esc(opts.group)}"` : '';
    const action = opts.action ? ` data-sb-action="${esc(opts.action)}"` : '';
    const toggle = opts.isAction ? ' data-sb-toggle="action"' : '';
    const keep = opts.keepOpen ? ' data-sb-keep-open="true"' : '';
    const count = opts.count != null ? `<span class="sb-count">${opts.count}</span>` : '';
    return `<button type="button" data-sb-item data-active="${active ? 'true' : 'false'}" value="${esc(value)}"${group}${action}${toggle}${keep}><span class="sb-item-text">${esc(label)}</span>${count}</button>`;
  }

  function renderSidebarForTab(tab) {
    const sidebar = document.getElementById('catSidebar');
    if (!sidebar) return;

    if (tab === 'menu') {
      const counts = {
        all: state.menu.length,
        homemade: state.menu.filter((d) => d.source_type === 'homemade').length,
        takeout: state.menu.filter((d) => d.source_type === 'takeout').length,
        perk: state.menu.filter((d) => d.source_type === 'perk').length,
      };
      sidebar.innerHTML = `
        <div class="sb-title">点餐筛选</div>
        <div class="sb-group-label">来源</div>
        ${sbItem('全部来源', 'all', state.menuSourceFilter === 'all', { group: 'menu-src', action: 'menu-source', count: counts.all })}
        ${sbItem('我做的菜', 'homemade', state.menuSourceFilter === 'homemade', { group: 'menu-src', action: 'menu-source', count: counts.homemade })}
        ${sbItem('常点外卖', 'takeout', state.menuSourceFilter === 'takeout', { group: 'menu-src', action: 'menu-source', count: counts.takeout })}
        ${sbItem('浪漫彩蛋', 'perk', state.menuSourceFilter === 'perk', { group: 'menu-src', action: 'menu-source', count: counts.perk })}
        <div class="sb-divider"></div>
        <div class="sb-group-label">星级</div>
        ${sbItem('全部星级', 'all', state.menuStarFilter === 'all', { group: 'menu-star', action: 'menu-star' })}
        ${sbItem('5★ 珍藏', '5', state.menuStarFilter === '5', { group: 'menu-star', action: 'menu-star' })}
        ${sbItem('4★ 精选', '4', state.menuStarFilter === '4', { group: 'menu-star', action: 'menu-star' })}
        ${sbItem('3★ 日常', '3', state.menuStarFilter === '3', { group: 'menu-star', action: 'menu-star' })}
        <div class="sb-divider"></div>
        ${sbItem(state.menuAvailableOnly ? '仅看可点 · 开' : '仅看可点', 'avail', state.menuAvailableOnly, { action: 'menu-avail', isAction: true })}
        ${sbItem('重置筛选', 'reset', false, { action: 'menu-reset', isAction: true })}
      `;
      return;
    }

    if (tab === 'orders') {
      const pendingN = state.orders.filter((o) => o.status === 'pending').length;
      const cookingN = state.orders.filter((o) => o.status === 'cooking').length;
      const servedN = state.orders.filter((o) => o.status === 'served').length;
      const unratedN = state.orders.filter((o) => !o.rating).length;
      sidebar.innerHTML = `
        <div class="sb-title">订单筛选</div>
        <div class="sb-group-label">状态</div>
        ${sbItem('全部订单', 'all', state.orderStatusFilter === 'all', { group: 'ord-st', action: 'order-status', count: state.orders.length })}
        ${sbItem('待接单', 'pending', state.orderStatusFilter === 'pending', { group: 'ord-st', action: 'order-status', count: pendingN })}
        ${sbItem('备菜中', 'cooking', state.orderStatusFilter === 'cooking', { group: 'ord-st', action: 'order-status', count: cookingN })}
        ${sbItem('已上菜', 'served', state.orderStatusFilter === 'served', { group: 'ord-st', action: 'order-status', count: servedN })}
        <div class="sb-divider"></div>
        ${sbItem('待评分订单', 'unrated', state.orderStatusFilter === 'unrated', { group: 'ord-st', action: 'order-status', count: unratedN })}
      `;
      return;
    }

    if (tab === 'gacha') {
      const gInfo = window.LoveGacha?.getFilterState?.() || { star: 'all', ownership: 'all', owned: 0, total: state.menu.length, bobo: 50 };
      const locked = Math.max(0, gInfo.total - gInfo.owned);
      sidebar.innerHTML = `
        <div class="sb-title">祈愿导航</div>
        <div class="sb-group-label">收藏进度</div>
        ${sbItem('全部藏品', 'all', gInfo.ownership === 'all', { group: 'gacha-own', action: 'gacha-own', count: gInfo.total })}
        ${sbItem('已解锁', 'owned', gInfo.ownership === 'owned', { group: 'gacha-own', action: 'gacha-own', count: gInfo.owned })}
        ${sbItem('未解锁', 'locked', gInfo.ownership === 'locked', { group: 'gacha-own', action: 'gacha-own', count: locked })}
        <div class="sb-divider"></div>
        <div class="sb-group-label">星级</div>
        ${sbItem('全部星级', 'all', gInfo.star === 'all', { group: 'gacha-star', action: 'gacha-star' })}
        ${sbItem('5★ 珍藏', '5', gInfo.star === '5', { group: 'gacha-star', action: 'gacha-star' })}
        ${sbItem('4★ 精选', '4', gInfo.star === '4', { group: 'gacha-star', action: 'gacha-star' })}
        ${sbItem('3★ 日常', '3', gInfo.star === '3', { group: 'gacha-star', action: 'gacha-star' })}
        <div class="sb-divider"></div>
        <div class="sb-group-label">快捷祈愿</div>
        ${sbItem('单抽 · 1 啵啵', 'pull1', false, { action: 'gacha-pull', isAction: true })}
        ${sbItem('十连 · 10 啵啵', 'pull10', false, { action: 'gacha-pull', isAction: true })}
        ${sbItem('补充 +50 啵啵', 'refill', false, { action: 'gacha-pull', isAction: true, count: gInfo.bobo })}
      `;
      return;
    }

    if (tab === 'wishes') {
      const openN = state.wishes.filter((w) => w.status !== 'added').length;
      const addedN = state.wishes.filter((w) => w.status === 'added').length;
      const homeN = state.wishes.filter((w) => w.source_type === 'homemade').length;
      const takeN = state.wishes.filter((w) => w.source_type === 'takeout').length;
      sidebar.innerHTML = `
        <div class="sb-title">心愿筛选</div>
        <div class="sb-group-label">进度</div>
        ${sbItem('全部心愿', 'all', state.wishStatusFilter === 'all', { group: 'wish-st', action: 'wish-status', count: state.wishes.length })}
        ${sbItem('待实现', 'open', state.wishStatusFilter === 'open', { group: 'wish-st', action: 'wish-status', count: openN })}
        ${sbItem('已加入菜单', 'added', state.wishStatusFilter === 'added', { group: 'wish-st', action: 'wish-status', count: addedN })}
        <div class="sb-divider"></div>
        <div class="sb-group-label">类型</div>
        ${sbItem('全部类型', 'all', state.wishSourceFilter === 'all', { group: 'wish-src', action: 'wish-source' })}
        ${sbItem('做给我吃', 'homemade', state.wishSourceFilter === 'homemade', { group: 'wish-src', action: 'wish-source', count: homeN })}
        ${sbItem('点外卖', 'takeout', state.wishSourceFilter === 'takeout', { group: 'wish-src', action: 'wish-source', count: takeN })}
      `;
      return;
    }

    if (tab === 'settings') {
      const curTheme = document.body.dataset.theme === 'dark' ? 'dark' : 'light';
      sidebar.innerHTML = `
        <div class="sb-title">设置导航</div>
        <div class="sb-group-label">区块</div>
        ${sbItem('外观主题', 'sec-theme', true, { group: 'set-sec', action: 'settings-jump' })}
        ${sbItem('云端同步', 'sec-cloud', false, { group: 'set-sec', action: 'settings-jump' })}
        <div class="sb-divider"></div>
        <div class="sb-group-label">主题</div>
        ${sbItem('浅色外观', 'light', curTheme === 'light', { group: 'set-theme', action: 'settings-theme' })}
        ${sbItem('深色外观', 'dark', curTheme === 'dark', { group: 'set-theme', action: 'settings-theme' })}
      `;
    }
  }

  function handleSidebarSelect(detail) {
    const { action, value } = detail || {};
    if (action === 'menu-source') {
      state.menuSourceFilter = value || 'all';
      renderMenu();
      renderSidebarForTab('menu');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (action === 'menu-star') {
      state.menuStarFilter = value || 'all';
      renderMenu();
      renderSidebarForTab('menu');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (action === 'menu-avail') {
      state.menuAvailableOnly = !state.menuAvailableOnly;
      renderMenu();
      renderSidebarForTab('menu');
    } else if (action === 'menu-reset') {
      state.activeCategory = '全部';
      state.menuSourceFilter = 'all';
      state.menuStarFilter = 'all';
      state.menuAvailableOnly = false;
      renderMenuCatRail();
      renderMenu();
      renderSidebarForTab('menu');
      toast('已重置筛选', 'info');
    } else if (action === 'order-status') {
      state.orderStatusFilter = value || 'all';
      renderOrders();
      renderSidebarForTab('orders');
    } else if (action === 'gacha-own') {
      window.LoveGacha?.setOwnershipFilter?.(value || 'all');
      renderSidebarForTab('gacha');
    } else if (action === 'gacha-star') {
      window.LoveGacha?.setStarFilter?.(value || 'all');
      renderSidebarForTab('gacha');
    } else if (action === 'gacha-pull') {
      if (value === 'pull1') window.LoveGacha?.startPull?.(1);
      else if (value === 'pull10') window.LoveGacha?.startPull?.(10);
      else if (value === 'refill') window.LoveGacha?.refillBobo?.(50);
      renderSidebarForTab('gacha');
    } else if (action === 'wish-status') {
      state.wishStatusFilter = value || 'all';
      renderWishes();
      renderSidebarForTab('wishes');
    } else if (action === 'wish-source') {
      state.wishSourceFilter = value || 'all';
      renderWishes();
      renderSidebarForTab('wishes');
    } else if (action === 'settings-jump') {
      const el = document.getElementById(value);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (action === 'settings-theme') {
      applyTheme(value);
      renderSidebarForTab('settings');
    }
  }

  function switchTab(nextTab) {
    const prevTab = state.tab;
    state.tab = nextTab;
    document.querySelectorAll('.tab-view').forEach((v) => {
      v.classList.toggle('is-active', v.dataset.view === nextTab);
    });
    renderCartBar();
    if (prevTab === 'gacha' && nextTab !== 'gacha') {
      window.LoveGacha?.onLeave?.();
    }
    if (nextTab === 'settings') {
      fillCloudInputs();
    } else if (nextTab === 'orders') {
      renderOrders();
      pullFromCloudSilent();
    } else if (nextTab === 'wishes') {
      renderWishes();
      pullFromCloudSilent();
    } else if (nextTab === 'gacha') {
      window.LoveGacha?.onEnter?.();
    } else if (nextTab === 'menu') {
      renderMenuCatRail();
      pullFromCloudSilent();
    }
    renderSidebarForTab(nextTab);
  }

  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.body.dataset.theme = t;
    localStorage.setItem(KEYS.theme, t);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t === 'dark' ? '#3a3a3e' : '#e8e8ed';
    syncCapsuleActive('themeCapsule', t);
    syncCapsuleActive('kitchenThemeCapsule', t);
    requestAnimationFrame(() => window.LGCrystal?.refreshAll?.());
  }

  async function pullFromCloudSilent({ showToast = false, force = false } = {}) {
    if (!window.LoveSupabase?.isConfigured()) return false;
    const now = Date.now();
    if (!force && now - state.lastCloudPullAt < 3000) return false;
    state.lastCloudPullAt = now;
    try {
      const data = await window.LoveSupabase.fetchAll();
      if (data.menuItems && data.menuItems.length) {
        state.menu = data.menuItems;
        saveJson(KEYS.menu, state.menu);
      }
      if (data.orders) {
        state.orders = data.orders;
        saveJson(KEYS.orders, state.orders);
      }
      if (data.wishes) {
        state.wishes = data.wishes;
        saveJson(KEYS.wishes, state.wishes);
      }
      renderMenuCatRail();
      renderMenu();
      renderOrders();
      renderWishes();
      renderKitchenOrders();
      renderKitchenMenu();
      renderKitchenWishes();
      if (showToast) toast('已拉取云端数据', 'success');
      return true;
    } catch (err) {
      if (showToast) toast((err && err.message) || '拉取失败', 'warning');
      return false;
    }
  }

  async function syncDeviceRoleOnBoot() {
    if (!window.LoveSupabase?.isConfigured()) return;
    try {
      const row = await window.LoveSupabase.getDeviceRole(window.LoveSupabase.getDeviceId());
      if (!row) {
        updateCloudBadges();
        return;
      }
      state.cloudDeviceSynced = true;
      const cloudMode = row.default_mode === 'kitchen' ? 'kitchen' : 'customer';
      if (cloudMode === 'kitchen') {
        setDeviceDefaultMode('kitchen', false);
        if (state.appMode !== 'kitchen') {
          enterKitchenMode({ persistDefault: false });
        }
      } else if (cloudMode === 'customer' && state.deviceDefaultMode === 'kitchen') {
        setDeviceDefaultMode('customer', false);
        if (state.appMode === 'kitchen') {
          exitKitchenMode();
        }
      }
      updateCloudBadges();
    } catch (_) {}
  }

  async function saveCloudSettingsFromPrefix(prefix, { test = true, pull = true } = {}) {
    const url = document.getElementById(`${prefix}CloudUrl`)?.__lgInput?.value.trim() || '';
    const key = document.getElementById(`${prefix}CloudKey`)?.__lgInput?.value.trim() || '';
    const room = document.getElementById(`${prefix}CloudRoom`)?.__lgInput?.value.trim() || 'love-01';
    window.LoveSupabase.saveConfig({ supabaseUrl: url, supabaseAnonKey: key, roomCode: room });
    fillCloudInputs();
    if (!window.LoveSupabase.isConfigured()) {
      toast('已切回本地模式', 'info');
      stopKitchenPolling();
      return;
    }
    if (test) {
      try {
        await window.LoveSupabase.testConnection();
        toast('云端连接成功', 'success');
      } catch (err) {
        toast(`连接失败：${(err && err.message) || ''}`, 'warning');
        return;
      }
    }
    if (pull) await pullFromCloudSilent({ showToast: false, force: true });
    if (state.appMode === 'kitchen') {
      if (state.deviceDefaultMode === 'kitchen') setDeviceDefaultMode('kitchen', true);
      startKitchenPolling();
    } else {
      await syncDeviceRoleOnBoot();
    }
  }

  function bindEvents() {
    // Liquid-glass sidebar trigger & context-aware select
    const sidebar = document.getElementById('catSidebar');
    document.getElementById('btnOpenSidebar')?.addEventListener('click', () => {
      renderSidebarForTab(state.tab);
      window.LGSidebar?.open(sidebar);
    });
    sidebar?.addEventListener('lg-sidebar-select', (e) => {
      handleSidebarSelect(e.detail);
    });

    // Top search bar
    document.getElementById('menuSearchInput')?.addEventListener('lg-input', (e) => {
      state.searchQuery = e.detail.value || '';
      if (state.tab !== 'menu') {
        const menuBtn = document.querySelector('#mainTabbar button[value="menu"]');
        if (menuBtn) menuBtn.click();
        else switchTab('menu');
      }
      renderMenu();
    });

    // Bottom tabbar
    document.getElementById('mainTabbar')?.addEventListener('lg-tabbar-change', (e) => {
      switchTab(e.detail.value);
    });

    // Spec sheet confirm
    document.getElementById('btnConfirmSpec')?.addEventListener('click', () => {
      if (!state.specDish) return;
      const specArr = Array.isArray(state.specDish.specs) ? state.specDish.specs : [];
      const selected = specArr.map((g, gi) => state.specSelection[gi] || (g.options && g.options[0]) || '').filter(Boolean);
      const qty = document.getElementById('specStepper')?.__lgStepper?.value || 1;
      addToCart(state.specDish, selected, Number(qty) || 1);
      window.LGSheet?.close(document.getElementById('specSheet'));
    });

    // Cart & Checkout
    document.getElementById('btnOpenCart')?.addEventListener('click', openCartSheet);
    document.getElementById('btnGoCheckout')?.addEventListener('click', openCartSheet);
    document.getElementById('btnClearCart')?.addEventListener('click', () => {
      openConfirm('清空餐篮？', () => {
        state.cart = [];
        saveJson(KEYS.cart, state.cart);
        updateDishQtyBadges();
        renderCartBar();
        window.LGSheet?.close(document.getElementById('cartSheet'));
        toast('已清空', 'info');
      });
    });
    document.getElementById('btnSubmitOrder')?.addEventListener('click', submitOrder);

    // Receipt
    document.getElementById('btnCopyReceipt')?.addEventListener('click', () => {
      if (state.lastReceipt) copyText(buildReceiptText(state.lastReceipt));
    });
    document.getElementById('btnViewOrders')?.addEventListener('click', () => {
      window.LGSheet?.close(document.getElementById('receiptSheet'));
      const ordersBtn = document.querySelector('#mainTabbar button[value="orders"]');
      if (ordersBtn) ordersBtn.click();
      else switchTab('orders');
    });

    // Wishes
    document.getElementById('wishTypeShell')?.addEventListener('lg-change', (e) => {
      state.wishType = e.detail.value || 'homemade';
    });
    document.getElementById('btnAddWish')?.addEventListener('click', () => {
      const nameEl = document.getElementById('wishNameInput');
      const dish_name = nameEl?.__lgInput?.value.trim() || '';
      if (!dish_name) {
        toast('请输入想吃的菜', 'warning');
        return;
      }
      const wish = {
        id: uid('wish'),
        dish_name,
        source_type: state.wishType,
        note: '',
        status: 'open',
        created_at: new Date().toISOString(),
      };
      state.wishes.unshift(wish);
      saveJson(KEYS.wishes, state.wishes);
      if (nameEl?.__lgInput) nameEl.__lgInput.value = '';
      renderWishes();
      if (window.LoveSupabase?.isConfigured()) {
        window.LoveSupabase.createWish(wish).catch(() => {});
      }
      toast('已添加', 'success');
    });

    // Settings: Theme
    document.getElementById('themeCapsule')?.addEventListener('lg-change', (e) => {
      applyTheme(e.detail.value);
    });

    // Customer Settings: Cloud Sync fold & save
    document.getElementById('btnToggleCustomerCloud')?.addEventListener('click', () => {
      const form = document.getElementById('customerCloudForm');
      if (!form) return;
      form.hidden = !form.hidden;
      if (!form.hidden) fillCloudInputs();
    });
    document.getElementById('btnCustomerCloudSave')?.addEventListener('click', () => {
      saveCloudSettingsFromPrefix('c', { test: true, pull: true });
    });

    // Secret Kitchen Entrance (bottom of Settings)
    document.getElementById('btnEnterKitchen')?.addEventListener('click', () => {
      enterKitchenMode({ persistDefault: true });
      toast(window.LoveSupabase?.isConfigured() ? '已进入后厨，正在同步设备记忆' : '已进入后厨，本设备下次默认打开后厨', 'success');
    });

    // Kitchen Navbar actions
    document.getElementById('btnExitKitchen')?.addEventListener('click', () => {
      exitKitchenMode();
    });
    document.getElementById('btnKitchenSync')?.addEventListener('click', () => {
      if (!window.LoveSupabase?.isConfigured()) {
        toast('尚未配置云端', 'warning');
        return;
      }
      pullFromCloudSilent({ showToast: true, force: true });
    });

    // Kitchen Bottom Tabbar
    document.getElementById('kitchenTabbar')?.addEventListener('lg-tabbar-change', (e) => {
      switchKitchenTab(e.detail.value);
    });

    // Kitchen Order Filter
    document.getElementById('kitchenOrderFilter')?.addEventListener('lg-change', (e) => {
      state.kitchenOrderFilter = e.detail.value || 'active';
      renderKitchenOrders();
    });

    // Kitchen Menu Actions
    document.getElementById('btnKitchenAddDish')?.addEventListener('click', () => openDishEditor(null));
    document.getElementById('btnResetMenu')?.addEventListener('click', () => {
      openConfirm('恢复默认菜单？', () => {
        state.menu = clone(window.DEFAULT_MENU_ITEMS);
        saveJson(KEYS.menu, state.menu);
        renderMenu();
        renderMenuCatRail();
        renderKitchenMenu();
        if (window.LoveSupabase?.isConfigured()) {
          window.LoveSupabase.syncMenuItems(state.menu).catch(() => {});
        }
        toast('已恢复默认', 'success');
      });
    });

    // Kitchen Settings: default kitchen memory switch & theme
    document.getElementById('chkDefaultKitchen')?.addEventListener('change', (e) => {
      const checked = Boolean(e.target.checked);
      setDeviceDefaultMode(checked ? 'kitchen' : 'customer', true);
      toast(checked ? '下次默认进入后厨' : '下次默认进入前台', 'info');
    });
    document.getElementById('kitchenThemeCapsule')?.addEventListener('lg-change', (e) => {
      applyTheme(e.detail.value);
    });

    // Kitchen Cloud Sync buttons
    document.getElementById('btnKitchenCloudSave')?.addEventListener('click', () => {
      saveCloudSettingsFromPrefix('k', { test: true, pull: true });
    });
    document.getElementById('btnKitchenCloudPush')?.addEventListener('click', async () => {
      if (!window.LoveSupabase?.isConfigured()) {
        toast('请先保存云端配置', 'warning');
        return;
      }
      try {
        await window.LoveSupabase.syncMenuItems(state.menu);
        const roleRes = await window.LoveSupabase.upsertDeviceRole(
          window.LoveSupabase.getDeviceId(),
          state.deviceDefaultMode,
          window.LoveSupabase.getDeviceLabel()
        );
        state.cloudDeviceSynced = Boolean(roleRes && roleRes.ok);
        updateCloudBadges();
        toast('已推送到云端', 'success');
      } catch (err) {
        toast(`推送失败：${(err && err.message) || ''}`, 'warning');
      }
    });
    document.getElementById('btnKitchenCloudPull')?.addEventListener('click', () => {
      if (!window.LoveSupabase?.isConfigured()) {
        toast('请先保存云端配置', 'warning');
        return;
      }
      pullFromCloudSilent({ showToast: true, force: true });
    });

    // Dish Editor Sheet controls
    document.getElementById('editDishSource')?.addEventListener('lg-change', (e) => {
      state.editDishSource = e.detail.value || 'homemade';
      if (!state.editDishPhotoUrl) renderEditPhotoPreview();
    });
    document.getElementById('editDishStars')?.addEventListener('lg-change', (e) => {
      state.editDishStars = Number(e.detail.value) || 4;
    });
    document.querySelectorAll('#editDishSpecPreset .edit-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.editDishSpecKey = btn.dataset.spec || 'none';
        state.editDishSpecTouched = true;
        document.querySelectorAll('#editDishSpecPreset .edit-chip').forEach((b) => b.classList.toggle('is-active', b === btn));
      });
    });
    document.getElementById('editDishFile')?.addEventListener('change', (e) => {
      handleEditDishPhoto(e.target.files && e.target.files[0]);
      e.target.value = '';
    });
    document.getElementById('btnClearDishPhoto')?.addEventListener('click', () => {
      state.editDishPhotoUrl = '';
      renderEditPhotoPreview();
    });
    document.getElementById('btnSaveEditDish')?.addEventListener('click', saveEditedDish);

    // Confirm Dialog
    document.getElementById('btnConfirmCancel')?.addEventListener('click', () => {
      state.confirmCallback = null;
      window.LGDialog?.close(document.getElementById('confirmDialog'));
    });
    document.getElementById('btnConfirmOk')?.addEventListener('click', () => {
      const cb = state.confirmCallback;
      state.confirmCallback = null;
      window.LGDialog?.close(document.getElementById('confirmDialog'));
      if (typeof cb === 'function') cb();
    });
  }

  function init() {
    window.LGCheckboxGlass?.mountAll?.();
    const savedTheme = localStorage.getItem(KEYS.theme) || 'light';
    applyTheme(savedTheme);
    renderMenuCatRail();
    renderMenu();
    renderCartBar();
    renderOrders();
    renderWishes();
    fillCloudInputs();
    renderSidebarForTab(state.tab);
    bindEvents();

    // Immediately resume kitchen mode if this device remembered it
    if (state.deviceDefaultMode === 'kitchen') {
      enterKitchenMode({ persistDefault: false });
    }

    if (window.LoveSupabase?.isConfigured()) {
      pullFromCloudSilent({ force: true });
      syncDeviceRoleOnBoot();
    }
    requestAnimationFrame(() => {
      document.getElementById('chkDefaultKitchenWrap')?.__lgSwitch?.sync?.(true);
      document.getElementById('editDishAvailableWrap')?.__lgSwitch?.sync?.(true);
      window.LGCrystal?.refreshAll?.();
    });
  }

  window.LoveApp = {
    getMenu: () => state.menu,
    addDishToCart: (dish) => addToCart(dish, [], 1),
    dishCoverHtml,
    toast,
    refreshSidebar: () => renderSidebarForTab(state.tab),
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
