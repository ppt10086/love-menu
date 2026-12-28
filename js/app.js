/* Love Menu (专属私房小馆) · LGCrystal Mobile Scan-to-Order App */
(function () {
  const KEYS = {
    theme: 'love_menu_theme_v1',
    store: 'love_menu_store_v1',
    menu: 'love_menu_items_v1',
    cart: 'love_menu_cart_v1',
    orders: 'love_menu_orders_v1',
    wishes: 'love_menu_wishes_v1',
  };

  const STATUS_META = {
    pending: { label: '待接单', tone: 'warning', next: 'cooking', nextLabel: '开始做菜' },
    cooking: { label: '备菜中', tone: 'accent', next: 'served', nextLabel: '标记已上菜' },
    served: { label: '已上菜', tone: 'success', next: null, nextLabel: null },
  };

  const SOURCE_META = {
    homemade: { label: '亲手做', cls: 'homemade' },
    takeout: { label: '常点外卖', cls: 'takeout' },
    perk: { label: '彩蛋', cls: 'perk' },
  };

  const MEAL_TIMES = ['立刻开做', '30分钟后', '今晚19:00', '明天中午', '周末大餐'];

  const state = {
    tab: 'menu',
    sourceFilter: 'all',
    searchQuery: '',
    activeCategory: window.MENU_CATEGORIES[0],
    store: loadJson(KEYS.store, { ...window.DEFAULT_STORE_CONFIG }),
    menu: loadJson(KEYS.menu, clone(window.DEFAULT_MENU_ITEMS)),
    cart: loadJson(KEYS.cart, []),
    orders: loadJson(KEYS.orders, []),
    wishes: loadJson(KEYS.wishes, []),
    wishType: 'homemade',
    editingDishId: null,
    editDishSource: 'homemade',
    editDishDataUrl: '',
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

  function toast(title, detail, tone = 'info') {
    if (window.LGToast && typeof window.LGToast.show === 'function') {
      window.LGToast.show({ title, detail, tone, duration: 2800 });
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
      if (state.sourceFilter === 'homemade' && item.source_type !== 'homemade') return false;
      if (state.sourceFilter === 'takeout' && item.source_type !== 'takeout') return false;
      if (!q) return true;
      return (
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.description || '').toLowerCase().includes(q) ||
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

  function renderNavbar() {
    const nameEl = document.getElementById('navStoreName');
    const badgeEl = document.getElementById('navTableBadge');
    if (nameEl) nameEl.textContent = state.store.store_name || '专属私房小馆';
    if (badgeEl) badgeEl.textContent = `${state.store.table_label || '01 号桌'} · 免单`;
  }

  function renderMenu() {
    const rail = document.getElementById('catRail');
    const feed = document.getElementById('dishFeed');
    if (!rail || !feed) return;

    const filtered = getFilteredMenu();
    const groups = new Map();
    window.MENU_CATEGORIES.forEach((cat) => groups.set(cat, []));
    filtered.forEach((item) => {
      const cat = item.category || '其他';
      if (!groups.has(cat)) groups.set(cat, []);
      groups.get(cat).push(item);
    });

    const visibleCats = [];
    groups.forEach((items, cat) => {
      if (items.length > 0) visibleCats.push({ cat, items });
    });

    if (visibleCats.length && !visibleCats.some((g) => g.cat === state.activeCategory)) {
      state.activeCategory = visibleCats[0].cat;
    }

    rail.innerHTML = visibleCats
      .map(
        ({ cat, items }) => `
        <button type="button" class="cat-btn ${cat === state.activeCategory ? 'is-active' : ''}" data-cat="${esc(cat)}">
          <span>${esc(cat)}</span>
          <span class="cat-count">${items.length}</span>
        </button>`
      )
      .join('');

    rail.querySelectorAll('.cat-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.cat;
        state.activeCategory = cat;
        rail.querySelectorAll('.cat-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
        const sec = feed.querySelector(`[data-cat-section="${CSS.escape(cat)}"]`);
        if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    if (!visibleCats.length) {
      feed.innerHTML = `
        <div class="empty-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <div>没有找到匹配的菜品</div>
          <button type="button" class="reserve-slot-btn" id="btnEmptyAdd">+ 预留这道新菜位</button>
        </div>`;
      const btn = document.getElementById('btnEmptyAdd');
      if (btn) btn.addEventListener('click', () => openDishEditor(null));
      return;
    }

    const sectionsHtml = visibleCats
      .map(({ cat, items }) => {
        const cardsHtml = items
          .map((dish) => {
            const src = SOURCE_META[dish.source_type] || SOURCE_META.homemade;
            const qty = getDishCartQty(dish.id);
            const hasSpecs = Array.isArray(dish.specs) && dish.specs.length > 0;
            const soldOut = dish.is_available === false;
            return `
            <article class="dish-card ${soldOut ? 'is-soldout' : ''}" data-dish-id="${esc(dish.id)}">
              <div class="dish-thumb" data-action="edit" role="button" aria-label="编辑${esc(dish.name)}">
                ${dishCoverHtml(dish)}
              </div>
              <div class="dish-body">
                <div>
                  <div class="dish-head">
                    <h3 class="dish-name">${esc(dish.name)}</h3>
                  </div>
                  <p class="dish-desc">${esc(dish.description || '点击照片可编辑菜名与口味备注')}</p>
                </div>
                <div class="dish-tags">
                  <span class="src-tag ${src.cls}">${src.label}</span>
                  ${soldOut ? '<span class="src-tag">暂未备料</span>' : ''}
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
        return `
        <section class="cat-section" data-cat-section="${esc(cat)}">
          <h2 class="cat-section-title">${esc(cat)}<span>${items.length} 道</span></h2>
          ${cardsHtml}
        </section>`;
      })
      .join('');

    feed.innerHTML =
      sectionsHtml +
      `<button type="button" class="reserve-slot-btn" id="btnReserveNewSlot">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>
        <span>预留新菜位（我做的菜 / 常点外卖）</span>
      </button>`;

    feed.querySelectorAll('.dish-card').forEach((card) => {
      const id = card.dataset.dishId;
      const dish = state.menu.find((d) => d.id === id);
      if (!dish) return;
      const pickBtn = card.querySelector('[data-action="pick"]');
      const thumb = card.querySelector('[data-action="edit"]');
      if (pickBtn) {
        pickBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          if (dish.is_available === false) return;
          if (Array.isArray(dish.specs) && dish.specs.length > 0) {
            openSpecSheet(dish);
          } else {
            addToCart(dish, [], 1, '');
            animateBump(document.getElementById('cartCountBadge'));
          }
        });
      }
      if (thumb) {
        thumb.addEventListener('click', (e) => {
          e.stopPropagation();
          openDishEditor(dish);
        });
      }
    });

    const reserveBtn = document.getElementById('btnReserveNewSlot');
    if (reserveBtn) reserveBtn.addEventListener('click', () => openDishEditor(null));
  }

  function animateBump(el) {
    if (!el || !window.gsap) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    window.gsap.fromTo(el, { scale: 0.78 }, { scale: 1, duration: 0.34, ease: 'back.out(2.2)' });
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
        window.gsap.fromTo(bar, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.32, ease: 'power2.out' });
      }
    } else if (!shouldShow && state.cartWasVisible) {
      if (window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.gsap.to(bar, {
          y: 20,
          autoAlpha: 0,
          duration: 0.2,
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

  function addToCart(dish, selectedSpecs, qty, note) {
    const specKey = selectedSpecs.join(' / ');
    const noteClean = String(note || '').trim();
    const key = `${dish.id}|${specKey}|${noteClean}`;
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
        note: noteClean,
        qty,
      });
    }
    saveJson(KEYS.cart, state.cart);
    renderMenu();
    renderCartBar();
    toast('已加入餐篮', `${dish.name} ×${qty}`, 'success');
  }

  function openSpecSheet(dish) {
    state.specDish = dish;
    state.specSelection = {};
    const title = document.getElementById('specTitle');
    const desc = document.getElementById('specDesc');
    const price = document.getElementById('specPrice');
    const preview = document.getElementById('specPreview');
    const groups = document.getElementById('specGroups');
    const stepper = document.getElementById('specStepper');
    const noteInput = document.getElementById('specNoteInput');

    if (title) title.textContent = dish.name;
    if (desc) desc.textContent = dish.description || '按你的口味来';
    if (price) price.textContent = dish.love_price || '免单';
    if (preview) preview.innerHTML = dishCoverHtml(dish);
    if (stepper && stepper.__lgStepper) stepper.__lgStepper.value = 1;
    if (noteInput && noteInput.__lgInput) noteInput.__lgInput.value = '';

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

    // Re-initialize LGCrystal chips inside sheet
    groups.querySelectorAll('[data-lg-chip]').forEach((chip) => {
      if (window.LGPopoverGlass && typeof window.LGPopoverGlass.mountChip === 'function') {
        window.LGPopoverGlass.mountChip(chip);
      }
      chip.addEventListener('click', () => {
        const gi = chip.dataset.group;
        const opt = chip.dataset.opt;
        state.specSelection[gi] = opt;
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
      list.innerHTML = `<div class="empty-box" style="padding:20px;">餐篮还是空的</div>`;
      return;
    }
    list.innerHTML = state.cart
      .map(
        (item, idx) => `
        <div class="cart-item-row" data-idx="${idx}">
          <div class="cart-item-info">
            <div class="cart-item-name">${esc(item.name)}</div>
            <div class="cart-item-spec">${esc([item.specText, item.note].filter(Boolean).join(' · ') || item.love_price)}</div>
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
          const delta = Number(btn.dataset.step);
          const item = state.cart[idx];
          if (!item) return;
          item.qty += delta;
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
    if (!state.cart.length) {
      toast('餐篮是空的', '先选几道想吃的菜吧', 'info');
      return;
    }
    renderCartSheet();
    window.LGSheet?.open(document.getElementById('cartSheet'));
  }

  function buildReceiptText(order) {
    const lines = [
      `「${state.store.store_name}」点餐小票`,
      `单号：${order.order_no}`,
      `时间：${formatTime(order.created_at)}（${order.meal_time}）`,
      '--------------------',
      ...order.items.map((it) => {
        const extra = [it.specText, it.note].filter(Boolean).join(' / ');
        return `• ${it.name} ×${it.qty}${extra ? `（${extra}）` : ''}`;
      }),
      '--------------------',
      order.note ? `备注：${order.note}` : '备注：按你的心意来',
      '金额：¥0.00（终身免单卡 · 爱意全额抵扣）',
    ];
    return lines.join('\n');
  }

  function copyText(text, okMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => toast(okMsg || '已复制', '可以直接发给对方啦', 'success'),
        () => fallbackCopy(text, okMsg)
      );
    } else {
      fallbackCopy(text, okMsg);
    }
  }

  function fallbackCopy(text, okMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      toast(okMsg || '已复制', '可以直接发给对方啦', 'success');
    } catch (_) {
      toast('复制失败', '请长按手动复制', 'warning');
    }
    document.body.removeChild(ta);
  }

  async function submitOrder() {
    if (!state.cart.length) return;
    const pickerEl = document.getElementById('mealTimePicker');
    const noteEl = document.getElementById('orderNoteInput');
    const mealIdx = pickerEl && pickerEl.__lgPicker ? pickerEl.__lgPicker.index : 0;
    const mealTime = (pickerEl && pickerEl.__lgPicker && pickerEl.__lgPicker.value) || MEAL_TIMES[mealIdx] || '立刻开做';
    const note = noteEl && noteEl.__lgInput ? noteEl.__lgInput.value.trim() : '';

    const seq = String(state.orders.length + 1).padStart(3, '0');
    const order = {
      id: uid('ord'),
      order_no: `#LOVE-${seq}`,
      items: clone(state.cart),
      meal_time: mealTime,
      note,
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
    if (noteEl && noteEl.__lgInput) noteEl.__lgInput.value = '';

    renderMenu();
    renderCartBar();
    renderOrders();
    window.LGSheet?.close(document.getElementById('cartSheet'));

    if (window.LoveSupabase?.isConfigured()) {
      window.LoveSupabase.createOrder(order).catch((e) => {
        toast('云端同步稍后重试', e.message, 'warning');
      });
    }

    openReceiptSheet(order);
  }

  function openReceiptSheet(order) {
    state.lastReceipt = order;
    const storeEl = document.getElementById('rcStoreName');
    const metaEl = document.getElementById('rcMeta');
    const itemsEl = document.getElementById('rcItems');
    const noteEl = document.getElementById('rcNote');

    if (storeEl) storeEl.textContent = state.store.store_name;
    if (metaEl) metaEl.textContent = `${order.order_no} · ${order.meal_time}`;
    if (itemsEl) {
      itemsEl.innerHTML = order.items
        .map(
          (it) => `
          <div class="order-item-row">
            <div>
              <div>${esc(it.name)}</div>
              ${it.specText || it.note ? `<div class="order-item-spec">${esc([it.specText, it.note].filter(Boolean).join(' · '))}</div>` : ''}
            </div>
            <span>×${it.qty}</span>
          </div>`
        )
        .join('');
    }
    if (noteEl) {
      if (order.note) {
        noteEl.textContent = `备注：${order.note}`;
        noteEl.hidden = false;
      } else {
        noteEl.hidden = true;
      }
    }
    window.LGSheet?.open(document.getElementById('receiptSheet'));
  }

  function renderOrders() {
    const list = document.getElementById('ordersList');
    const badge = document.getElementById('orderCountBadge');
    if (badge) badge.textContent = `${state.orders.length} 单`;
    if (!list) return;

    if (!state.orders.length) {
      list.innerHTML = `
        <div class="empty-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 9h6M9 13h4"/></svg>
          <div>还没有点餐记录</div>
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
              <div class="order-meta">${formatTime(order.created_at)} · ${esc(order.meal_time)}</div>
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
                    ${it.specText || it.note ? `<div class="order-item-spec">${esc([it.specText, it.note].filter(Boolean).join(' · '))}</div>` : ''}
                  </div>
                  <span>×${it.qty}</span>
                </div>`
              )
              .join('')}
          </div>
          ${order.note ? `<div class="order-note-box">备注：${esc(order.note)}</div>` : ''}
          <div class="order-review-block">
            <div class="order-review-row">
              <span class="field-label">饭后打分</span>
              <div class="order-rating" data-lg-rating data-value="${order.rating || 0}" data-max="5"></div>
            </div>
            <input type="text" class="native-select order-review-input" placeholder="留一句好吃反馈..." value="${esc(order.review || '')}" />
          </div>
          <div class="order-actions">
            <button type="button" class="text-btn" data-action="copy">复制小票</button>
            ${st.next ? `<button type="button" data-lg-button data-tone="tinted" data-action="advance">${st.nextLabel}</button>` : ''}
          </div>
        </article>`;
      })
      .join('');

    // Initialize dynamic LGCrystal badges, ratings, buttons inside orders
    list.querySelectorAll('.order-card').forEach((card) => {
      const id = card.dataset.orderId;
      const order = state.orders.find((o) => o.id === id);
      if (!order) return;

      const ratingEl = card.querySelector('.order-rating');
      if (ratingEl) {
        if (window.LGRatingGlass && typeof window.LGRatingGlass.mountRating === 'function') {
          window.LGRatingGlass.mountRating(ratingEl);
        }
        ratingEl.addEventListener('lg-rating-change', (e) => {
          order.rating = e.detail.value;
          saveJson(KEYS.orders, state.orders);
          if (window.LoveSupabase?.isConfigured()) {
            window.LoveSupabase.updateOrder(order.id, { rating: order.rating }).catch(() => {});
          }
          toast('评价已保存', `给了 ${order.rating} 颗星`, 'success');
        });
      }

      const reviewInput = card.querySelector('.order-review-input');
      if (reviewInput) {
        reviewInput.addEventListener('change', () => {
          order.review = reviewInput.value.trim();
          saveJson(KEYS.orders, state.orders);
          if (window.LoveSupabase?.isConfigured()) {
            window.LoveSupabase.updateOrder(order.id, { review: order.review }).catch(() => {});
          }
        });
      }

      const copyBtn = card.querySelector('[data-action="copy"]');
      if (copyBtn) copyBtn.addEventListener('click', () => copyText(buildReceiptText(order), '小票已复制'));

      const advBtn = card.querySelector('[data-action="advance"]');
      if (advBtn) {
        advBtn.addEventListener('click', () => {
          const st = STATUS_META[order.status] || STATUS_META.pending;
          if (!st.next) return;
          order.status = st.next;
          saveJson(KEYS.orders, state.orders);
          renderOrders();
          if (window.LoveSupabase?.isConfigured()) {
            window.LoveSupabase.updateOrder(order.id, { status: order.status }).catch(() => {});
          }
          toast('状态已更新', `${order.order_no} · ${STATUS_META[order.status].label}`, 'success');
        });
      }
    });

    if (window.LGRatingGlass?.mountAll) window.LGRatingGlass.mountAll(list);
    if (window.LGButtonGlass?.mountAll) window.LGButtonGlass.mountAll(list);
    window.LGCrystal?.refreshAll?.();
  }

  function renderWishes() {
    const list = document.getElementById('wishesList');
    const badge = document.getElementById('wishCountBadge');
    if (badge) badge.textContent = `${state.wishes.length} 条`;
    if (!list) return;

    if (!state.wishes.length) {
      list.innerHTML = `
        <div class="empty-box">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/></svg>
          <div>想到什么想吃的，先记在这里</div>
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
            <div class="wish-name">${esc(w.dish_name)}</div>
            <div class="dish-tags">
              <span class="src-tag ${src.cls}">${src.label}</span>
              ${added ? '<span class="src-tag" style="background:var(--track-bg);color:var(--ink-muted);">已收入菜单</span>' : ''}
            </div>
            ${w.note ? `<div class="wish-note">${esc(w.note)}</div>` : ''}
          </div>
          ${added ? '' : `<button type="button" class="order-btn" data-action="promote">收入菜单</button>`}
        </article>`;
      })
      .join('');

    list.querySelectorAll('.wish-card').forEach((card) => {
      const btn = card.querySelector('[data-action="promote"]');
      if (!btn) return;
      btn.addEventListener('click', () => {
        const w = state.wishes.find((item) => item.id === card.dataset.wishId);
        if (!w) return;
        const newDish = {
          id: uid('dish'),
          name: w.dish_name,
          category: w.source_type === 'takeout' ? '常点外卖' : '我做的菜',
          source_type: w.source_type,
          description: w.note || '来自心愿单的新菜品',
          love_price: '抱抱 ×1',
          image_url: '',
          specs: [{ name: '口味', options: ['正常', '偏清淡', '偏辣'] }],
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
        toast('已收入菜单', `${w.dish_name} 可以直接点了`, 'success');
      });
    });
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
            <span class="manage-item-sub">${esc(d.category)} · ${src.label} · ${d.is_available === false ? '暂未备料' : '可点'}</span>
          </div>
          <div class="manage-item-actions">
            <button type="button" class="text-btn" data-action="edit">编辑</button>
          </div>
        </div>`;
      })
      .join('');

    box.querySelectorAll('.manage-item').forEach((row) => {
      row.querySelector('[data-action="edit"]').addEventListener('click', () => {
        const dish = state.menu.find((d) => d.id === row.dataset.id);
        if (dish) openDishEditor(dish);
      });
    });
  }

  function renderSettingsValues() {
    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el && el.__lgInput) el.__lgInput.value = v || '';
    };
    setVal('cfgStoreName', state.store.store_name);
    setVal('cfgTableLabel', state.store.table_label);
    setVal('cfgWelcomeNote', state.store.welcome_note);

    const sbCfg = window.LoveSupabase?.getConfig() || {};
    setVal('sbUrlInput', sbCfg.supabaseUrl);
    setVal('sbKeyInput', sbCfg.supabaseAnonKey);
    setVal('sbRoomInput', sbCfg.roomCode || 'love-01');

    const badge = document.getElementById('cloudStatusBadge');
    const photoBadge = document.getElementById('dishPhotoModeBadge');
    const connected = window.LoveSupabase?.isConfigured();
    if (badge) {
      badge.textContent = connected ? '云端已配置' : '本地模式';
      badge.dataset.tone = connected ? 'success' : 'neutral';
    }
    if (photoBadge) {
      photoBadge.textContent = connected ? '云端存储' : '本地图片';
      photoBadge.dataset.tone = connected ? 'accent' : 'neutral';
    }
  }

  function openDishEditor(dish) {
    state.editingDishId = dish ? dish.id : null;
    state.editDishSource = dish ? dish.source_type : 'homemade';
    state.editDishDataUrl = '';

    const title = document.getElementById('dishEditorTitle');
    const catSelect = document.getElementById('editDishCategory');
    const nameEl = document.getElementById('editDishName');
    const priceEl = document.getElementById('editDishPrice');
    const descEl = document.getElementById('editDishDesc');
    const specsEl = document.getElementById('editDishSpecs');
    const imgUrlEl = document.getElementById('editDishImgUrl');
    const availEl = document.getElementById('editDishAvailable');
    const delBtn = document.getElementById('btnDeleteDish');
    const srcShell = document.getElementById('editDishSource');

    if (title) title.textContent = dish ? '编辑菜品' : '新增预留菜位';
    if (catSelect) {
      catSelect.innerHTML = window.MENU_CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
      catSelect.value = dish ? dish.category : state.activeCategory || '我做的菜';
    }
    if (nameEl && nameEl.__lgInput) nameEl.__lgInput.value = dish ? dish.name : '';
    if (priceEl && priceEl.__lgInput) priceEl.__lgInput.value = dish ? dish.love_price || '免单' : '抱抱 ×1';
    if (descEl && descEl.__lgInput) descEl.__lgInput.value = dish ? dish.description || '' : '';
    if (imgUrlEl && imgUrlEl.__lgInput) imgUrlEl.__lgInput.value = dish ? dish.image_url || '' : '';
    if (specsEl) {
      const specs = dish && Array.isArray(dish.specs) ? dish.specs : [];
      specsEl.value = specs.map((g) => `${g.name}:${(g.options || []).join(',')}`).join('\n');
    }
    if (availEl) availEl.checked = dish ? dish.is_available !== false : true;
    if (delBtn) delBtn.hidden = !dish;

    if (srcShell) {
      srcShell.querySelectorAll('button').forEach((b) => {
        b.dataset.active = b.value === state.editDishSource ? 'true' : 'false';
      });
      if (srcShell.__lgAutoShell && typeof srcShell.__lgAutoShell.sync === 'function') {
        srcShell.__lgAutoShell.sync();
      }
    }

    window.LGSheet?.open(document.getElementById('dishEditorSheet'));
  }

  function parseSpecsText(text) {
    return String(text || '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const sepIdx = line.indexOf(':') >= 0 ? line.indexOf(':') : line.indexOf('：');
        if (sepIdx < 0) return null;
        const name = line.slice(0, sepIdx).trim();
        const options = line
          .slice(sepIdx + 1)
          .split(/[,，]/)
          .map((s) => s.trim())
          .filter(Boolean);
        if (!name || !options.length) return null;
        return { name, options };
      })
      .filter(Boolean);
  }

  function saveDishFromEditor() {
    const name = document.getElementById('editDishName')?.__lgInput?.value.trim() || '';
    if (!name) {
      toast('请输入菜品名称', '', 'warning');
      return;
    }
    const category = document.getElementById('editDishCategory')?.value || '我做的菜';
    const love_price = document.getElementById('editDishPrice')?.__lgInput?.value.trim() || '免单';
    const description = document.getElementById('editDishDesc')?.__lgInput?.value.trim() || '';
    const image_url = state.editDishDataUrl || document.getElementById('editDishImgUrl')?.__lgInput?.value.trim() || '';
    const specs = parseSpecsText(document.getElementById('editDishSpecs')?.value);
    const is_available = Boolean(document.getElementById('editDishAvailable')?.checked);

    let saved;
    if (state.editingDishId) {
      const idx = state.menu.findIndex((d) => d.id === state.editingDishId);
      if (idx >= 0) {
        state.menu[idx] = {
          ...state.menu[idx],
          name,
          category,
          source_type: state.editDishSource,
          love_price,
          description,
          image_url,
          specs,
          is_available,
        };
        saved = state.menu[idx];
      }
    } else {
      saved = {
        id: uid('dish'),
        name,
        category,
        source_type: state.editDishSource,
        love_price,
        description,
        image_url,
        specs,
        is_available,
        sort_order: state.menu.length + 1,
      };
      state.menu.push(saved);
      state.activeCategory = category;
    }

    saveJson(KEYS.menu, state.menu);
    renderMenu();
    renderManageDishList();
    window.LGSheet?.close(document.getElementById('dishEditorSheet'));

    if (saved && window.LoveSupabase?.isConfigured()) {
      window.LoveSupabase.upsertMenuItem(saved, saved.sort_order).catch((e) => {
        toast('云端保存失败', e.message, 'warning');
      });
    }
    toast('菜品已保存', name, 'success');
  }

  function openConfirm(title, desc, onConfirm) {
    state.confirmCallback = onConfirm;
    const t = document.getElementById('confirmDlgTitle');
    const d = document.getElementById('confirmDlgDesc');
    if (t) t.textContent = title;
    if (d) d.textContent = desc;
    window.LGDialog?.open(document.getElementById('confirmDialog'));
  }

  function switchTab(nextTab) {
    state.tab = nextTab;
    document.querySelectorAll('.tab-view').forEach((v) => {
      const active = v.dataset.view === nextTab;
      v.classList.toggle('is-active', active);
      if (active && window.gsap && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        window.gsap.fromTo(v, { y: 10, opacity: 0.75 }, { y: 0, opacity: 1, duration: 0.24, ease: 'power2.out' });
      }
    });
    renderCartBar();
    if (nextTab === 'settings') {
      renderSettingsValues();
      renderManageDishList();
      requestAnimationFrame(() => {
        const acc = document.getElementById('settingsAccordion');
        acc?.__lgAccordion?.refresh?.();
        if (window.LGRatingGlass?.mountAll) window.LGRatingGlass.mountAll(list);
    if (window.LGButtonGlass?.mountAll) window.LGButtonGlass.mountAll(list);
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

  function handleFileUpload(file) {
    if (!file) return;
    if (window.LoveSupabase?.isConfigured()) {
      toast('正在上传照片...', file.name, 'info');
      window.LoveSupabase.uploadDishPhoto(file)
        .then((url) => {
          state.editDishDataUrl = '';
          const urlInput = document.getElementById('editDishImgUrl');
          if (urlInput && urlInput.__lgInput) urlInput.__lgInput.value = url;
          toast('照片已上传云端', '保存菜品后生效', 'success');
        })
        .catch((e) => {
          toast('云端上传失败', e.message, 'warning');
          compressToDataUrl(file);
        });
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
        state.editDishDataUrl = canvas.toDataURL('image/jpeg', 0.78);
        const urlInput = document.getElementById('editDishImgUrl');
        if (urlInput && urlInput.__lgInput) urlInput.__lgInput.value = '已选择本地照片';
        toast('照片已就绪', '保存菜品后生效（本地预览）', 'success');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  async function pullFromCloud(silent = false) {
    if (!window.LoveSupabase?.isConfigured()) return;
    try {
      const data = await window.LoveSupabase.fetchAll();
      if (data.config) {
        state.store = {
          store_name: data.config.store_name || state.store.store_name,
          table_label: data.config.table_label || state.store.table_label,
          welcome_note: data.config.welcome_note || state.store.welcome_note,
        };
        saveJson(KEYS.store, state.store);
      }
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
      renderNavbar();
      renderMenu();
      renderOrders();
      renderWishes();
      renderManageDishList();
      renderSettingsValues();
      if (!silent) toast('云端拉取成功', `已同步 ${state.menu.length} 道菜品`, 'success');
    } catch (e) {
      if (!silent) toast('拉取失败', e.message, 'danger');
    }
  }

  function bindEvents() {
    // Bottom tabbar
    const tabbar = document.getElementById('mainTabbar');
    if (tabbar) {
      tabbar.addEventListener('lg-tabbar-change', (e) => switchTab(e.detail.value));
    }

    // Source filter shell
    const sourceFilter = document.getElementById('sourceFilter');
    if (sourceFilter) {
      sourceFilter.addEventListener('lg-change', (e) => {
        state.sourceFilter = e.detail.value || 'all';
        renderMenu();
      });
    }

    // Search
    const searchEl = document.getElementById('menuSearch');
    if (searchEl) {
      searchEl.addEventListener('lg-search-input', (e) => {
        state.searchQuery = e.detail.query || '';
        renderMenu();
      });
      searchEl.addEventListener('lg-search-toggle', (e) => {
        if (!e.detail.open && state.searchQuery) {
          state.searchQuery = '';
          renderMenu();
        }
      });
    }

    // Quick Add Dish buttons
    document.getElementById('btnQuickAddDish')?.addEventListener('click', () => openDishEditor(null));
    document.getElementById('btnManageAddDish')?.addEventListener('click', () => openDishEditor(null));

    // Spec sheet confirm
    document.getElementById('btnConfirmSpec')?.addEventListener('click', () => {
      if (!state.specDish) return;
      const specArr = Array.isArray(state.specDish.specs) ? state.specDish.specs : [];
      const selected = specArr.map((g, gi) => state.specSelection[gi] || (g.options && g.options[0]) || '').filter(Boolean);
      const qty = document.getElementById('specStepper')?.__lgStepper?.value || 1;
      const note = document.getElementById('specNoteInput')?.__lgInput?.value || '';
      addToCart(state.specDish, selected, Number(qty) || 1, note);
      window.LGSheet?.close(document.getElementById('specSheet'));
    });

    // Cart bar & checkout
    document.getElementById('btnOpenCart')?.addEventListener('click', openCartSheet);
    document.getElementById('btnGoCheckout')?.addEventListener('click', openCartSheet);
    document.getElementById('btnClearCart')?.addEventListener('click', () => {
      openConfirm('清空餐篮？', '清空后需要重新选择菜品。', () => {
        state.cart = [];
        saveJson(KEYS.cart, state.cart);
        renderMenu();
        renderCartBar();
        window.LGSheet?.close(document.getElementById('cartSheet'));
        toast('已清空餐篮', '', 'info');
      });
    });
    document.getElementById('btnSubmitOrder')?.addEventListener('click', submitOrder);

    // Receipt sheet
    document.getElementById('btnCopyReceipt')?.addEventListener('click', () => {
      if (state.lastReceipt) copyText(buildReceiptText(state.lastReceipt), '小票已复制');
    });
    document.getElementById('btnViewOrders')?.addEventListener('click', () => {
      window.LGSheet?.close(document.getElementById('receiptSheet'));
      const tabbarEl = document.getElementById('mainTabbar');
      const ordersBtn = tabbarEl?.querySelector('button[value="orders"]');
      if (ordersBtn) ordersBtn.click();
      else switchTab('orders');
    });

    // Wishes
    document.getElementById('wishTypeShell')?.addEventListener('lg-change', (e) => {
      state.wishType = e.detail.value || 'homemade';
    });
    document.getElementById('btnAddWish')?.addEventListener('click', () => {
      const nameEl = document.getElementById('wishNameInput');
      const noteEl = document.getElementById('wishNoteInput');
      const dish_name = nameEl?.__lgInput?.value.trim() || '';
      if (!dish_name) {
        toast('先写下想吃的名字吧', '', 'warning');
        return;
      }
      const wish = {
        id: uid('wish'),
        dish_name,
        source_type: state.wishType,
        note: noteEl?.__lgInput?.value.trim() || '',
        status: 'open',
        created_at: new Date().toISOString(),
      };
      state.wishes.unshift(wish);
      saveJson(KEYS.wishes, state.wishes);
      if (nameEl?.__lgInput) nameEl.__lgInput.value = '';
      if (noteEl?.__lgInput) noteEl.__lgInput.value = '';
      renderWishes();
      if (window.LoveSupabase?.isConfigured()) {
        window.LoveSupabase.createWish(wish).catch(() => {});
      }
      toast('已记入心愿单', dish_name, 'success');
    });

    // Settings Theme
    document.getElementById('themeCapsule')?.addEventListener('lg-change', (e) => {
      applyTheme(e.detail.value);
    });

    // Settings Store Config
    document.getElementById('btnSaveStoreCfg')?.addEventListener('click', () => {
      state.store = {
        store_name: document.getElementById('cfgStoreName')?.__lgInput?.value.trim() || '专属私房小馆',
        table_label: document.getElementById('cfgTableLabel')?.__lgInput?.value.trim() || '01 号桌',
        welcome_note: document.getElementById('cfgWelcomeNote')?.__lgInput?.value.trim() || '',
      };
      saveJson(KEYS.store, state.store);
      renderNavbar();
      if (window.LoveSupabase?.isConfigured()) {
        window.LoveSupabase.upsertConfig(state.store).catch(() => {});
      }
      toast('已保存小馆信息', state.store.store_name, 'success');
    });

    // Reset default menu
    document.getElementById('btnResetMenu')?.addEventListener('click', () => {
      openConfirm('恢复默认菜单？', '将重置为预留的 28 道示例菜品。', () => {
        state.menu = clone(window.DEFAULT_MENU_ITEMS);
        saveJson(KEYS.menu, state.menu);
        renderMenu();
        renderManageDishList();
        toast('已恢复默认菜单', '', 'success');
      });
    });

    // Dish Editor
    document.getElementById('editDishSource')?.addEventListener('lg-change', (e) => {
      state.editDishSource = e.detail.value || 'homemade';
    });
    document.getElementById('editDishFile')?.addEventListener('change', (e) => {
      handleFileUpload(e.target.files && e.target.files[0]);
      e.target.value = '';
    });
    document.getElementById('btnSaveDish')?.addEventListener('click', saveDishFromEditor);
    document.getElementById('btnDeleteDish')?.addEventListener('click', () => {
      if (!state.editingDishId) return;
      const targetId = state.editingDishId;
      window.LGSheet?.close(document.getElementById('dishEditorSheet'));
      openConfirm('删除这道菜？', '删除后将从菜单中移除。', () => {
        state.menu = state.menu.filter((d) => d.id !== targetId);
        state.cart = state.cart.filter((c) => c.dishId !== targetId);
        saveJson(KEYS.menu, state.menu);
        saveJson(KEYS.cart, state.cart);
        renderMenu();
        renderCartBar();
        renderManageDishList();
        if (window.LoveSupabase?.isConfigured()) {
          window.LoveSupabase.deleteMenuItem(targetId).catch(() => {});
        }
        toast('已删除菜品', '', 'info');
      });
    });

    // Supabase buttons
    document.getElementById('btnSbSaveTest')?.addEventListener('click', async () => {
      const cfg = {
        supabaseUrl: document.getElementById('sbUrlInput')?.__lgInput?.value || '',
        supabaseAnonKey: document.getElementById('sbKeyInput')?.__lgInput?.value || '',
        roomCode: document.getElementById('sbRoomInput')?.__lgInput?.value || 'love-01',
      };
      window.LoveSupabase.saveConfig(cfg);
      renderSettingsValues();
      if (!window.LoveSupabase.isConfigured(cfg)) {
        toast('请填写完整配置', 'Project URL 和 Anon Key 必填', 'warning');
        return;
      }
      try {
        await window.LoveSupabase.testConnection(cfg);
        toast('Supabase 连接成功', `房间暗号：${cfg.roomCode}`, 'success');
      } catch (e) {
        toast('连接失败', `${e.message}（请确认已运行 schema.sql）`, 'danger');
      }
    });

    document.getElementById('btnSbPush')?.addEventListener('click', async () => {
      if (!window.LoveSupabase?.isConfigured()) {
        toast('请先配置 Supabase', '填写 URL 与 Anon Key 并保存', 'warning');
        return;
      }
      try {
        await window.LoveSupabase.upsertConfig(state.store);
        await window.LoveSupabase.syncMenuItems(state.menu);
        toast('已推送到云端', `同步 ${state.menu.length} 道菜品`, 'success');
      } catch (e) {
        toast('推送失败', e.message, 'danger');
      }
    });

    document.getElementById('btnSbPull')?.addEventListener('click', () => {
      if (!window.LoveSupabase?.isConfigured()) {
        toast('请先配置 Supabase', '填写 URL 与 Anon Key 并保存', 'warning');
        return;
      }
      pullFromCloud(false);
    });

    document.getElementById('btnSbCopySql')?.addEventListener('click', async () => {
      try {
        const res = await fetch('./supabase/schema.sql');
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const sql = await res.text();
        copyText(sql, '建表 SQL 已复制');
      } catch (_) {
        toast('请直接打开本地 supabase/schema.sql', 'file:// 下浏览器限制读取本地 SQL', 'info');
      }
    });

    // Confirm dialog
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
    renderNavbar();
    renderMenu();
    renderCartBar();
    renderOrders();
    renderWishes();
    renderManageDishList();
    renderSettingsValues();
    bindEvents();
    if (window.LoveSupabase?.isConfigured()) {
      pullFromCloud(true);
    }
    requestAnimationFrame(() => window.LGCrystal?.refreshAll?.());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
