// Zero-dependency Supabase PostgREST + Storage client with graceful local fallback.
(function () {
  const CLOUD_CFG_KEY = 'love_menu_supabase_cfg_v1';
  const DEVICE_ID_KEY = 'love_menu_device_id_v1';

  function getDeviceId() {
    try {
      let id = localStorage.getItem(DEVICE_ID_KEY);
      if (!id) {
        id = `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
        localStorage.setItem(DEVICE_ID_KEY, id);
      }
      return id;
    } catch (_) {
      return `dev-${Date.now().toString(36)}`;
    }
  }

  function getDeviceLabel() {
    const ua = String((navigator && navigator.userAgent) || '');
    if (/iPhone/i.test(ua)) return 'iPhone';
    if (/iPad/i.test(ua)) return 'iPad';
    if (/Android/i.test(ua)) return 'Android';
    if (/Mac/i.test(ua)) return 'Mac';
    if (/Win/i.test(ua)) return 'Windows';
    return 'Device';
  }

  function normalizeUrl(url) {
    return String(url || '').trim().replace(/\/+$/, '');
  }

  function getConfig() {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(CLOUD_CFG_KEY) || '{}') || {};
    } catch (_) {
      saved = {};
    }
    const base = window.APP_CONFIG || {};
    return {
      supabaseUrl: normalizeUrl(saved.supabaseUrl || base.supabaseUrl || ''),
      supabaseAnonKey: String(saved.supabaseAnonKey || base.supabaseAnonKey || '').trim(),
      roomCode: String(saved.roomCode || base.roomCode || 'love-01').trim() || 'love-01',
    };
  }

  function saveConfig(cfg) {
    const clean = {
      supabaseUrl: normalizeUrl(cfg.supabaseUrl),
      supabaseAnonKey: String(cfg.supabaseAnonKey || '').trim(),
      roomCode: String(cfg.roomCode || 'love-01').trim() || 'love-01',
    };
    localStorage.setItem(CLOUD_CFG_KEY, JSON.stringify(clean));
    return clean;
  }

  function isConfigured(cfg) {
    const c = cfg || getConfig();
    return Boolean(c.supabaseUrl && c.supabaseAnonKey && c.roomCode);
  }

  function headers(cfg, extra) {
    return Object.assign(
      {
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${cfg.supabaseAnonKey}`,
        'Content-Type': 'application/json',
      },
      extra || {}
    );
  }

  async function request(path, options, cfgOverride) {
    const cfg = cfgOverride || getConfig();
    if (!isConfigured(cfg)) {
      throw new Error('Supabase 尚未配置');
    }
    const url = `${cfg.supabaseUrl}${path}`;
    const res = await fetch(url, {
      ...options,
      headers: headers(cfg, options && options.headers),
    });
    if (!res.ok) {
      let msg = `HTTP ${res.status}`;
      try {
        const err = await res.json();
        msg = err.message || err.error || msg;
      } catch (_) {}
      throw new Error(msg);
    }
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  }

  async function testConnection(cfgOverride) {
    const cfg = cfgOverride || getConfig();
    const q = encodeURIComponent(cfg.roomCode);
    await request(`/rest/v1/kitchen_config?room_code=eq.${q}&select=room_code&limit=1`, { method: 'GET' }, cfg);
    return true;
  }

  async function fetchAll(roomCodeOverride) {
    const cfg = getConfig();
    const room = encodeURIComponent(roomCodeOverride || cfg.roomCode);
    const [configs, menu, orders, wishes] = await Promise.all([
      request(`/rest/v1/kitchen_config?room_code=eq.${room}&select=*&limit=1`, { method: 'GET' }, cfg),
      request(`/rest/v1/menu_items?room_code=eq.${room}&select=*&order=sort_order.asc,created_at.asc`, { method: 'GET' }, cfg),
      request(`/rest/v1/orders?room_code=eq.${room}&select=*&order=created_at.desc`, { method: 'GET' }, cfg),
      request(`/rest/v1/wishes?room_code=eq.${room}&select=*&order=created_at.desc`, { method: 'GET' }, cfg),
    ]);
    return {
      config: Array.isArray(configs) && configs[0] ? configs[0] : null,
      menuItems: Array.isArray(menu) ? menu.map(fromDbMenuItem) : [],
      orders: Array.isArray(orders) ? orders.map(fromDbOrder) : [],
      wishes: Array.isArray(wishes) ? wishes.map(fromDbWish) : [],
    };
  }

  function toDbMenuItem(item, roomCode, sortOrder, includeStars = true) {
    const row = {
      id: item.id,
      room_code: roomCode,
      name: item.name,
      category: item.category,
      source_type: item.source_type || 'homemade',
      description: item.description || '',
      love_price: item.love_price || '免单',
      image_url: item.image_url || '',
      specs_json: Array.isArray(item.specs) ? item.specs : [],
      is_available: item.is_available !== false,
      sort_order: typeof sortOrder === 'number' ? sortOrder : item.sort_order || 0,
    };
    if (includeStars && typeof item.stars === 'number') {
      row.stars = item.stars;
    }
    return row;
  }

  function fromDbMenuItem(row) {
    const item = {
      id: row.id,
      name: row.name,
      category: row.category,
      source_type: row.source_type || 'homemade',
      description: row.description || '',
      love_price: row.love_price || '免单',
      image_url: row.image_url || '',
      specs: Array.isArray(row.specs_json) ? row.specs_json : [],
      is_available: row.is_available !== false,
      sort_order: row.sort_order || 0,
    };
    if (typeof row.stars === 'number') {
      item.stars = row.stars;
    }
    return item;
  }

  function toDbOrder(order, roomCode) {
    return {
      id: order.id,
      room_code: roomCode,
      order_no: order.order_no,
      items_json: Array.isArray(order.items) ? order.items : [],
      meal_time: order.meal_time || '立刻开做',
      note: order.note || '',
      status: order.status || 'pending',
      rating: order.rating || null,
      review: order.review || '',
      created_at: order.created_at || new Date().toISOString(),
    };
  }

  function fromDbOrder(row) {
    return {
      id: row.id,
      order_no: row.order_no,
      items: Array.isArray(row.items_json) ? row.items_json : [],
      meal_time: row.meal_time || '立刻开做',
      note: row.note || '',
      status: row.status || 'pending',
      rating: row.rating || 0,
      review: row.review || '',
      created_at: row.created_at,
    };
  }

  function toDbWish(wish, roomCode) {
    return {
      id: wish.id,
      room_code: roomCode,
      dish_name: wish.dish_name,
      source_type: wish.source_type || 'homemade',
      note: wish.note || '',
      status: wish.status || 'open',
      created_at: wish.created_at || new Date().toISOString(),
    };
  }

  function fromDbWish(row) {
    return {
      id: row.id,
      dish_name: row.dish_name,
      source_type: row.source_type || 'homemade',
      note: row.note || '',
      status: row.status || 'open',
      created_at: row.created_at,
    };
  }

  async function upsertConfig(storeCfg) {
    const cfg = getConfig();
    return request(
      '/rest/v1/kitchen_config?on_conflict=room_code',
      {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify({
          room_code: cfg.roomCode,
          store_name: storeCfg.store_name,
          table_label: storeCfg.table_label,
          welcome_note: storeCfg.welcome_note,
          updated_at: new Date().toISOString(),
        }),
      },
      cfg
    );
  }

  async function upsertMenuItem(item, sortOrder) {
    const cfg = getConfig();
    try {
      return await request(
        '/rest/v1/menu_items?on_conflict=id',
        {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify(toDbMenuItem(item, cfg.roomCode, sortOrder, true)),
        },
        cfg
      );
    } catch (err) {
      if (err && /stars/i.test(String(err.message || ''))) {
        return request(
          '/rest/v1/menu_items?on_conflict=id',
          {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
            body: JSON.stringify(toDbMenuItem(item, cfg.roomCode, sortOrder, false)),
          },
          cfg
        );
      }
      throw err;
    }
  }

  async function syncMenuItems(items) {
    const cfg = getConfig();
    try {
      const payload = items.map((item, idx) => toDbMenuItem(item, cfg.roomCode, idx, true));
      return await request(
        '/rest/v1/menu_items?on_conflict=id',
        {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates' },
          body: JSON.stringify(payload),
        },
        cfg
      );
    } catch (err) {
      if (err && /stars/i.test(String(err.message || ''))) {
        const payload = items.map((item, idx) => toDbMenuItem(item, cfg.roomCode, idx, false));
        return request(
          '/rest/v1/menu_items?on_conflict=id',
          {
            method: 'POST',
            headers: { Prefer: 'resolution=merge-duplicates' },
            body: JSON.stringify(payload),
          },
          cfg
        );
      }
      throw err;
    }
  }

  async function deleteMenuItem(id) {
    const cfg = getConfig();
    const q = encodeURIComponent(id);
    return request(`/rest/v1/menu_items?id=eq.${q}&room_code=eq.${encodeURIComponent(cfg.roomCode)}`, { method: 'DELETE' }, cfg);
  }

  async function deleteOrder(id) {
    const cfg = getConfig();
    const q = encodeURIComponent(id);
    return request(`/rest/v1/orders?id=eq.${q}&room_code=eq.${encodeURIComponent(cfg.roomCode)}`, { method: 'DELETE' }, cfg);
  }

  async function deleteWish(id) {
    const cfg = getConfig();
    const q = encodeURIComponent(id);
    return request(`/rest/v1/wishes?id=eq.${q}&room_code=eq.${encodeURIComponent(cfg.roomCode)}`, { method: 'DELETE' }, cfg);
  }

  async function getDeviceRole(deviceId) {
    const cfg = getConfig();
    if (!isConfigured(cfg)) return null;
    try {
      const id = encodeURIComponent(deviceId || getDeviceId());
      const room = encodeURIComponent(cfg.roomCode);
      const rows = await request(
        `/rest/v1/device_roles?device_id=eq.${id}&room_code=eq.${room}&select=*&limit=1`,
        { method: 'GET' },
        cfg
      );
      return Array.isArray(rows) && rows[0] ? rows[0] : null;
    } catch (_) {
      return null;
    }
  }

  async function upsertDeviceRole(deviceId, defaultMode, deviceLabel) {
    const cfg = getConfig();
    if (!isConfigured(cfg)) return { ok: false, error: 'Supabase 尚未配置' };
    try {
      const mode = defaultMode === 'kitchen' ? 'kitchen' : 'customer';
      const rows = await request(
        '/rest/v1/device_roles?on_conflict=device_id',
        {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
          body: JSON.stringify({
            device_id: deviceId || getDeviceId(),
            room_code: cfg.roomCode,
            default_mode: mode,
            device_label: deviceLabel || getDeviceLabel(),
            updated_at: new Date().toISOString(),
          }),
        },
        cfg
      );
      return { ok: true, row: Array.isArray(rows) && rows[0] ? rows[0] : null };
    } catch (err) {
      return { ok: false, error: (err && err.message) || '同步失败' };
    }
  }

  async function createOrder(order) {
    const cfg = getConfig();
    return request(
      '/rest/v1/orders?on_conflict=id',
      {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify(toDbOrder(order, cfg.roomCode)),
      },
      cfg
    );
  }

  async function updateOrder(id, patch) {
    const cfg = getConfig();
    const q = encodeURIComponent(id);
    return request(
      `/rest/v1/orders?id=eq.${q}&room_code=eq.${encodeURIComponent(cfg.roomCode)}`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(patch),
      },
      cfg
    );
  }

  async function createWish(wish) {
    const cfg = getConfig();
    return request(
      '/rest/v1/wishes?on_conflict=id',
      {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=representation' },
        body: JSON.stringify(toDbWish(wish, cfg.roomCode)),
      },
      cfg
    );
  }

  async function updateWish(id, patch) {
    const cfg = getConfig();
    const q = encodeURIComponent(id);
    return request(
      `/rest/v1/wishes?id=eq.${q}&room_code=eq.${encodeURIComponent(cfg.roomCode)}`,
      {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify(patch),
      },
      cfg
    );
  }

  async function uploadDishPhoto(file) {
    const cfg = getConfig();
    if (!isConfigured(cfg)) throw new Error('Supabase 尚未配置');
    const ext = (file.name && file.name.includes('.')) ? file.name.split('.').pop().toLowerCase() : 'jpg';
    const safeExt = /^[a-z0-9]{2,5}$/.test(ext) ? ext : 'jpg';
    const objectPath = `${cfg.roomCode}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${safeExt}`;
    const url = `${cfg.supabaseUrl}/storage/v1/object/dish-photos/${objectPath}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        apikey: cfg.supabaseAnonKey,
        Authorization: `Bearer ${cfg.supabaseAnonKey}`,
        'Content-Type': file.type || 'image/jpeg',
        'x-upsert': 'true',
      },
      body: file,
    });
    if (!res.ok) {
      let msg = `上传失败 (${res.status})`;
      try {
        const err = await res.json();
        msg = err.message || msg;
      } catch (_) {}
      throw new Error(msg);
    }
    return `${cfg.supabaseUrl}/storage/v1/object/public/dish-photos/${objectPath}`;
  }

  window.LoveSupabase = {
    getDeviceId,
    getDeviceLabel,
    getConfig,
    saveConfig,
    isConfigured,
    testConnection,
    fetchAll,
    upsertConfig,
    upsertMenuItem,
    syncMenuItems,
    deleteMenuItem,
    createOrder,
    updateOrder,
    deleteOrder,
    createWish,
    updateWish,
    deleteWish,
    getDeviceRole,
    upsertDeviceRole,
    uploadDishPhoto,
  };
})();
