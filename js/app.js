/* Love Menu · Simplified Liquid-Glass Mobile Order App */
(function () {
  const KEYS = {
    theme: 'love_menu_theme_v1',
    menu: 'love_menu_items_v1',
    cart: 'love_menu_cart_v1',
    orders: 'love_menu_orders_v1',
    wishes: 'love_menu_wishes_v1',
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
    tab: 'menu',
    searchQuery: '',
    activeCategory: '全部',
    menu: loadJson(KEYS.menu, clone(window.DEFAULT_MENU_ITEMS)),
    cart: loadJson(KEYS.cart, []),
    orders: loadJson(KEYS.orders, []),
    wishes: loadJson(KEYS.wishes, []),
    wishType: 'homemade',
    quickSource: 'homemade',
    quickPhotoUrl: '',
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

  function getFilteredMenu() {
    const q = state.searchQuery.trim().toLowerCase();
    return state.menu.filter((item) => {
      if (state.activeCategory !== '全部' && item.category !== state.activeCategory) return false;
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

  function getCartTotalQty() {
    return state.cart.reduce((sum, entry) => sum + entry.qty, 0);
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
    const shouldShow = state.tab === 'menu' && total > 0;
    document.body.classList.toggle('has-cart', shouldShow);
    countEl.textContent = String(total);
    textEl.textContent = `共 ${total} 道`;

    if (shouldShow && !state.cartWasVisible) {
      bar.hidden = false;
      if (window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.gsap.fromTo(bar, { y: 20, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.28, ease: 'power2.out' });
      }
    } else if (!shouldShow && state.cartWasVisible) {
      if (window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.gsap.to(bar, {
          y: 16,
          autoAlpha: 0,
          duration: 0.18,
          ease: 'power2.in',
          onComplete: () => {
            bar.hidden = true;
            window.gsap.set(bar, { clearProps: 'transform,opacity,visibility' });
          },
        });
      } else {
        bar.hidden = true;
      }
    } else {
      bar.hidden = !shouldShow;
    }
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
    renderMenu();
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
          renderMenu();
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

    renderMenu();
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
    if (badge) badge.textContent = String(state.orders.length);
    if (!list) return;

    if (!state.orders.length) {
      list.innerHTML = `
        <div class="empty-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 9h6M9 13h4"/></svg>
          <div>暂无订单</div>
        </div>`;
      return;
    }

    list.innerHTML = state.orders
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
            ${st.next ? `<button type="button" data-lg-button data-tone="tinted" data-action="advance">${st.nextLabel}</button>` : ''}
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
      card.querySelector('[data-action="advance"]')?.addEventListener('click', () => {
        const st = STATUS_META[order.status] || STATUS_META.pending;
        if (!st.next) return;
        order.status = st.next;
        saveJson(KEYS.orders, state.orders);
        renderOrders();
        if (window.LoveSupabase?.isConfigured()) {
          window.LoveSupabase.updateOrder(order.id, { status: order.status }).catch(() => {});
        }
        toast(STATUS_META[order.status].label, 'success');
      });
    });

    if (window.LGRatingGlass?.mountAll) window.LGRatingGlass.mountAll(list);
    if (window.LGButtonGlass?.mountAll) window.LGButtonGlass.mountAll(list);
    window.LGCrystal?.refreshAll?.();
  }

  function renderWishes() {
    const list = document.getElementById('wishesList');
    const badge = document.getElementById('wishCountBadge');
    if (badge) badge.textContent = String(state.wishes.length);
    if (!list) return;

    if (!state.wishes.length) {
      list.innerHTML = `
        <div class="empty-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>
          <div>暂无心愿</div>
        </div>`;
      return;
    }

    list.innerHTML = state.wishes
      .map((w) => {
        const src = SOURCE_META[w.source_type] || SOURCE_META.homemade;
        const added = w.status === 'added';
        return `
        <article class="wish-card" data-wish-id="${esc(w.id)}">
          <div class="wish-main">
            <span class="wish-name">${esc(w.dish_name)}</span>
            <span class="src-tag ${src.cls}">${src.label}</span>
          </div>
          ${added ? '<span data-lg-badge data-tone="success">已添加</span>' : `<button type="button" class="order-btn" data-action="promote">加入菜单</button>`}
        </article>`;
      })
      .join('');

    list.querySelectorAll('.wish-card').forEach((card) => {
      const btn = card.querySelector('[data-action="promote"]');
      if (!btn) return;
      btn.addEventListener('click', () => {
        const w = state.wishes.find((item) => item.id === card.dataset.wishId);
        if (!w) return;
        const src = SOURCE_META[w.source_type] || SOURCE_META.homemade;
        const newDish = {
          id: uid('dish'),
          name: w.dish_name,
          category: src.cat,
          source_type: w.source_type,
          description: '',
          love_price: '免单',
          image_url: '',
          specs: [],
          is_available: true,
          sort_order: state.menu.length + 1,
        };
        state.menu.push(newDish);
        w.status = 'added';
        saveJson(KEYS.menu, state.menu);
        saveJson(KEYS.wishes, state.wishes);
        renderMenu();
        renderWishes();
        renderManageDishList();
        if (window.LoveSupabase?.isConfigured()) {
          window.LoveSupabase.upsertMenuItem(newDish, newDish.sort_order).catch(() => {});
          window.LoveSupabase.updateWish(w.id, { status: 'added' }).catch(() => {});
        }
        toast('已加入菜单', 'success');
      });
    });

    if (window.LGRatingGlass?.mountAll) window.LGRatingGlass.mountAll(list);
  }

  function renderManageDishList() {
    const box = document.getElementById('manageDishList');
    if (!box) return;
    box.innerHTML = state.menu
      .map((d) => {
        const src = SOURCE_META[d.source_type] || SOURCE_META.homemade;
        return `
        <div class="manage-item" data-id="${esc(d.id)}">
          <div class="manage-item-info">
            <span class="manage-item-name">${esc(d.name)}</span>
            <span class="src-tag ${src.cls}">${src.label}</span>
          </div>
          <div class="manage-item-actions">
            <label data-lg-switch class="manage-switch">
              <input type="checkbox" ${d.is_available !== false ? 'checked' : ''} aria-label="${esc(d.name)}" />
            </label>
            <button type="button" class="text-btn danger" data-action="delete">删除</button>
          </div>
        </div>`;
      })
      .join('');

    box.querySelectorAll('.manage-item').forEach((row) => {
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
      row.querySelector('[data-action="delete"]')?.addEventListener('click', () => {
        state.menu = state.menu.filter((d) => d.id !== id);
        state.cart = state.cart.filter((c) => c.dishId !== id);
        saveJson(KEYS.menu, state.menu);
        saveJson(KEYS.cart, state.cart);
        renderMenu();
        renderCartBar();
        renderManageDishList();
        if (window.LoveSupabase?.isConfigured()) {
          window.LoveSupabase.deleteMenuItem(id).catch(() => {});
        }
        toast('已删除', 'info');
      });
    });

    if (window.LGCheckboxGlass?.mountAll) window.LGCheckboxGlass.mountAll(box);
  }

  function handleQuickPhoto(file) {
    if (!file) return;
    if (window.LoveSupabase?.isConfigured()) {
      window.LoveSupabase.uploadDishPhoto(file)
        .then((url) => {
          state.quickPhotoUrl = url;
          const t = document.getElementById('quickPhotoText');
          if (t) t.textContent = '已选照片';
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
        state.quickPhotoUrl = canvas.toDataURL('image/jpeg', 0.78);
        const t = document.getElementById('quickPhotoText');
        if (t) t.textContent = '已选照片';
        toast('照片已就绪', 'success');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function openConfirm(title, onConfirm) {
    state.confirmCallback = onConfirm;
    const t = document.getElementById('confirmDlgTitle');
    if (t) t.textContent = title;
    window.LGDialog?.open(document.getElementById('confirmDialog'));
  }

  function switchTab(nextTab) {
    state.tab = nextTab;
    document.querySelectorAll('.tab-view').forEach((v) => {
      const active = v.dataset.view === nextTab;
      v.classList.toggle('is-active', active);
      if (active && window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.gsap.fromTo(v, { y: 8, opacity: 0.8 }, { y: 0, opacity: 1, duration: 0.22, ease: 'power2.out' });
      }
    });
    renderCartBar();
    if (nextTab === 'settings') {
      renderManageDishList();
      requestAnimationFrame(() => {
        window.dispatchEvent(new Event('resize'));
        window.LGCrystal?.refreshAll?.();
      });
    } else if (nextTab === 'orders') {
      renderOrders();
    } else if (nextTab === 'wishes') {
      renderWishes();
    }
  }

  function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.body.dataset.theme = t;
    localStorage.setItem(KEYS.theme, t);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = t === 'dark' ? '#3a3a3e' : '#e8e8ed';
    const cap = document.getElementById('themeCapsule');
    if (cap) {
      cap.querySelectorAll('button').forEach((b) => {
        b.dataset.active = b.value === t ? 'true' : 'false';
      });
    }
    requestAnimationFrame(() => window.LGCrystal?.refreshAll?.());
  }

  async function pullFromCloudSilent() {
    if (!window.LoveSupabase?.isConfigured()) return;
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
      renderMenu();
      renderOrders();
      renderWishes();
      renderManageDishList();
    } catch (_) {}
  }

  function bindEvents() {
    // Liquid-glass sidebar trigger & select
    const sidebar = document.getElementById('catSidebar');
    document.getElementById('btnOpenSidebar')?.addEventListener('click', () => {
      window.LGSidebar?.open(sidebar);
    });
    sidebar?.addEventListener('lg-sidebar-select', (e) => {
      state.activeCategory = e.detail.value || '全部';
      renderMenu();
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
        renderMenu();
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

    // Settings: Foolproof Quick Add Dish
    document.getElementById('quickDishSource')?.addEventListener('lg-change', (e) => {
      state.quickSource = e.detail.value || 'homemade';
    });
    document.getElementById('quickDishFile')?.addEventListener('change', (e) => {
      handleQuickPhoto(e.target.files && e.target.files[0]);
      e.target.value = '';
    });
    document.getElementById('btnQuickSaveDish')?.addEventListener('click', () => {
      const nameEl = document.getElementById('quickDishName');
      const name = nameEl?.__lgInput?.value.trim() || '';
      if (!name) {
        toast('请输入菜名', 'warning');
        return;
      }
      const src = SOURCE_META[state.quickSource] || SOURCE_META.homemade;
      const dish = {
        id: uid('dish'),
        name,
        category: src.cat,
        source_type: state.quickSource,
        description: '',
        love_price: '免单',
        image_url: state.quickPhotoUrl || '',
        specs: [],
        is_available: true,
        sort_order: state.menu.length + 1,
      };
      state.menu.push(dish);
      state.quickPhotoUrl = '';
      saveJson(KEYS.menu, state.menu);
      if (nameEl?.__lgInput) nameEl.__lgInput.value = '';
      const t = document.getElementById('quickPhotoText');
      if (t) t.textContent = '选照片';
      renderMenu();
      renderManageDishList();
      if (window.LoveSupabase?.isConfigured()) {
        window.LoveSupabase.upsertMenuItem(dish, dish.sort_order).catch(() => {});
      }
      toast('已添加', 'success');
    });

    // Settings: Reset default menu
    document.getElementById('btnResetMenu')?.addEventListener('click', () => {
      openConfirm('恢复默认菜单？', () => {
        state.menu = clone(window.DEFAULT_MENU_ITEMS);
        saveJson(KEYS.menu, state.menu);
        renderMenu();
        renderManageDishList();
        toast('已恢复默认', 'success');
      });
    });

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
    const savedTheme = localStorage.getItem(KEYS.theme) || 'light';
    applyTheme(savedTheme);
    renderMenu();
    renderCartBar();
    renderOrders();
    renderWishes();
    renderManageDishList();
    bindEvents();
    if (window.LoveSupabase?.isConfigured()) {
      pullFromCloudSilent();
    }
    requestAnimationFrame(() => window.LGCrystal?.refreshAll?.());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
