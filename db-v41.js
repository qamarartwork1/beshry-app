/* ============================================================
   طبقة البيانات — نفس شكل جداول سوبابيز بالحرف
   كل الدوال async عشان لما نوصل سوبابيز نبدل الجسم بس
   الجداول: products, orders, order_items, drivers, settings
   ============================================================ */
const DB_KEY = 'beshry_app_v4';

/* بصمة الكود: مش تشفير حقيقي، بس الكود مش بيتخزن نص صريح */
function hashCode4(s) {
  let h = 5381;
  const t = String(s || '');
  for (let i = 0; i < t.length; i++) { h = ((h << 5) + h) + t.charCodeAt(i); h = h & 0xffffffff; }
  return 'h' + (h >>> 0).toString(36);
}
const SEED_PRODUCTS = [];   /* مفيش كتالوج في الكود: الأصناف من القاعدة بس. لو القاعدة مش متاحة، التطبيق بيقول «مفيش اتصال». */

/* مفيش طيارين جاهزين — المشرف هو اللي بيضيفهم */
/* مفيش طيارين مزروعين: كل طيار بيتضاف من لوحة المشرف على القاعدة. */
const SEED_DRIVERS = [];

/* النسخة المحلية (لما القاعدة مش متاحة) بتبدأ فاضية من أي بيانات محلة:
   مفيش تليفون ولا إيميل ولا عرض توصيل مزروع. كل حاجة بتتظبط من اللوحة. */
const SEED_SETTINGS = {
  shop_name: 'بشري ماركت',
  shop_phone: '01204091437',         /* اتصال وتوصيل */
  shop_email: '',
  whatsapp_phone: '01508079103',     /* واتساب */
  complaints_phone: '01501512001',   /* شكاوى */
  slogan: '',
  supervisor_name: '',
  supervisor_phone: '',
  supervisor_code_hash: '',
  supervisor_recovery_hash: '',
  free_delivery: 'off',
  free_delivery_until: '',
  free_delivery_note: ''
};

function freshDB() {
  return {
    products: SEED_PRODUCTS.map((p, i) => ({
      id: 'p-' + (i + 1), name: p.name, price: p.price, cat: p.cat, unit: p.unit, sub: p.sub,
      src: p.src, read: p.read, active: true, sort: p.sort
    })),
    orders: [],
    order_items: [],
    drivers: SEED_DRIVERS.slice(),
    settings: Object.assign({}, SEED_SETTINGS),
    counter: 1000
  };
}

let DB = null;
function dbLoad() {
  if (DB) return DB;
  let raw = null;
  try { raw = localStorage.getItem(DB_KEY); }
  catch (e) { throw new Error('storage-unavailable'); }
  if (raw) {
    let parsed = null;
    try { parsed = JSON.parse(raw); } catch (e) { throw new Error('storage-corrupt'); }
    if (!parsed || !Array.isArray(parsed.products)) throw new Error('storage-corrupt');
    if (!Array.isArray(parsed.price_changes)) parsed.price_changes = [];
    DB = parsed;
    return DB;
  }
  DB = freshDB();
  if (!dbSave()) { DB = null; throw new Error('storage-write-failed'); }
  return DB;
}
function dbSave() {
  if (!DB) return false;
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(DB));
    return true;
  } catch (e) {
    console.error('dbSave failed:', e && e.message);
    return false;
  }
}

/* ---------- الواجهة اللي التطبيق بيتكلم بيها (تتبدل بسوبابيز بعدين) ---------- */

/* ==========================================================
   طبقة Supabase — نفس واجهة API بالظبط.
   لو المفاتيح مش موجودة، التطبيق بيكمل على التخزين المحلي زي الأول.
   ========================================================== */
const CFG = (typeof window !== 'undefined' && window.BESHRY_CONFIG) || {};
const SB_URL = String(CFG.supabaseUrl || '').replace(/\/+$/, '');
const SB_KEY = String(CFG.supabaseAnonKey || '');
const SB_ON = !!(SB_URL && SB_KEY && typeof fetch === 'function');
let LOCAL_MODE = false;   // القاعدة مش متاحة → كل حاجة محليًا
const SB_TOKEN_KEY = 'beshry_sb_session';

let SB_TOKEN = null;
let SB_ROLE = null;
let SB_CACHE = { orders: [] };
let SB_PENDING_RECOVERY = null;

function sbLoadSession() {
  try {
    const r = JSON.parse(localStorage.getItem(SB_TOKEN_KEY) || 'null');
    if (r && r.token) { SB_TOKEN = r.token; SB_ROLE = r.role; }
  } catch (e) {}
}
function sbSaveSession(token, role) {
  SB_TOKEN = token || null; SB_ROLE = role || null;
  try {
    if (token) localStorage.setItem(SB_TOKEN_KEY, JSON.stringify({ token: token, role: role }));
    else localStorage.removeItem(SB_TOKEN_KEY);
  } catch (e) {}
}
function sbToken() { if (!SB_TOKEN) sbLoadSession(); return SB_TOKEN; }

/* معرّف جهاز ثابت — بيستخدم كمفتاح قفل المحاولات */
const SB_DEVICE_KEY = 'beshry_device_id';
function sbDeviceId() {
  try {
    let v = localStorage.getItem(SB_DEVICE_KEY);
    if (!v) {
      const b = new Uint8Array(9);
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(b);
      else for (let i = 0; i < 9; i++) b[i] = Math.floor(Math.random() * 256);
      v = Array.from(b).map(x => x.toString(16).padStart(2, '0')).join('');
      localStorage.setItem(SB_DEVICE_KEY, v);
    }
    return v;
  } catch (e) { return 'no-storage'; }
}

/* ===== مهلة على طلبات القاعدة =====
   المشكلة: من غير مهلة، لو نت التليفون علّق الطلب بيفضل مفتوح، والصفحة تقعد على
   السكيلتون للأبد ومفيش شاشة «مفيش اتصال». الحل: 8 ثواني للمحاولة، محاولة تانية
   أوتوماتيك، وبعدها فشل واضح يودّي على شاشة «مفيش اتصال» بزرار «حاول تاني». */
const SB_TIMEOUT_MS = 8000;

/* القراءة بس اللي بتعيد المحاولة. الكتابة محاولة واحدة بالظبط:
   لو الطلب وصل السيرفر والرد ضاع (مهلة أو الشبكة قطعت)، إعادة المحاولة
   بتعمل طلب مكرر — عميل بطلب واحد، والمحل بيشوف اتنين، والطيار يوصّل مرتين. */
const SB_READ_RPCS = ['supervisor_state', 'supervisor_me', 'supervisor_orders', 'supervisor_drivers',
  'supervisor_report', 'supervisor_products', 'supervisor_price_log', 'driver_orders', 'order_track'];

async function sbFetch(url, opts, attempts) {
  const tries = Math.max(1, attempts || 1);
  let lastErr = null;
  for (let attempt = 0; attempt < tries; attempt++) {
    const ctl = (typeof AbortController === 'function') ? new AbortController() : null;
    const timer = ctl ? setTimeout(function () { ctl.abort(); }, SB_TIMEOUT_MS) : null;
    try {
      return await fetch(url, ctl ? Object.assign({}, opts, { signal: ctl.signal }) : opts);
    } catch (e) {
      lastErr = e;
      if (attempt + 1 < tries) await new Promise(function (r) { setTimeout(r, 400); });
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  const err = new Error('network-timeout');
  err.cause = lastErr;
  throw err;
}

async function sbRpc(fn, args) {
  const res = await sbFetch(SB_URL + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Content-Type': 'application/json',
               'x-device-id': sbDeviceId() },
    body: JSON.stringify(args || {})
  }, SB_READ_RPCS.indexOf(fn) > -1 ? 2 : 1);
  const txt = await res.text();
  let data = null;
  try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
  if (!res.ok) {
    const msg = (data && (data.message || data.hint || data.details)) || 'rpc-failed';
    const err = new Error(String(msg));
    err.status = res.status;
    throw err;
  }
  return data;
}

async function sbSelect(path) {
  const res = await sbFetch(SB_URL + '/rest/v1/' + path, {
    headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY }
  }, 2);   /* قراءة: محاولة تانية مسموحة */
  const txt = await res.text();
  if (!res.ok) throw new Error('select-failed');
  return txt ? JSON.parse(txt) : [];
}

function sbOrderRow(o) {
  return {
    id: o.id, code: o.code, status: o.status, driver_id: o.driver_id || null,
    customer_name: o.customer_name || '', customer_phone: o.customer_phone || '',
    address: o.address || '', note: o.note || '', total: Number(o.total) || 0,
    delivery_free: o.delivery_free, discount: Number(o.discount) || 0,
    discount_first: Number(o.discount_first) || 0, created_at: o.created_at,
    assigned_at: o.assigned_at || null, picked_at: o.picked_at || null, delivered_at: o.delivered_at || null,
    items: (o.items || []).map(i => ({ name: i.name, qty: Number(i.qty), line_total: Number(i.line_total) }))
  };
}

/* ==========================================================
   مفاتيح التشغيل — من window.BESHRY_FLAGS في beshry-config.js
   ========================================================== */
function flagOn(name) {
  const f = (typeof window !== 'undefined' && window.BESHRY_FLAGS) || {};
  return f[name] === true;
}
/* فلاج «السعر عند الطلب» — مقفول افتراضيًا */
function porOn() { return flagOn('priceOnRequest'); }

const SB = {
  async exportJSON() { const out = { orders: await SB.orders({}), drivers: await SB.allDrivers(), products: await SB.allProducts() };
    return JSON.stringify(out, null, 1);
  },
  async settings() { const st = await sbRpc('supervisor_state', {});
    return {
      shop_name: st.shop_name || '', shop_phone: st.shop_phone || '', shop_email: st.shop_email || '', slogan: st.slogan || '',
      whatsapp_phone: st.whatsapp_phone || '',
      complaints_phone: st.complaints_phone || '',
      supervisor_name: '', supervisor_phone: '',   /* الاسم مش بيتقرا من الدالة المفتوحة — بييجي من جلسة المشرف */
      supervisor_code_hash: st.has_code ? 'sb' : '',
      supervisor_recovery_hash: '',
      free_delivery: st.free_delivery ? 'on' : 'off',
      free_delivery_until: st.free_delivery_until || '',
      free_delivery_note: st.free_delivery_note || ''
    };
  },
  async saveSettings(patch) { const p = {};
    if ('shop_name' in patch) p.shop_name = patch.shop_name;
    if ('shop_phone' in patch) p.shop_phone = patch.shop_phone;
    if ('shop_email' in patch) p.shop_email = patch.shop_email;
    if ('whatsapp_phone' in patch) p.whatsapp_phone = patch.whatsapp_phone;
    if ('complaints_phone' in patch) p.complaints_phone = patch.complaints_phone;
    if ('slogan' in patch) p.slogan = patch.slogan;
    if ('supervisor_name' in patch) p.supervisor_name = patch.supervisor_name;
    if ('free_delivery' in patch) p.free_delivery = patch.free_delivery === 'on';
    if ('free_delivery_until' in patch) p.free_delivery_until = patch.free_delivery_until || null;
    if ('free_delivery_note' in patch) p.free_delivery_note = patch.free_delivery_note;
    await sbRpc('supervisor_save_settings', { p_token: sbToken(), p: p });
    const out = await SB.settings();
    if ('supervisor_name' in p) out.supervisor_name = p.supervisor_name;
    return out;
  },
  async products() {
    /* offer_price اتضاف في تحديث 2026-12-18. لو القاعدة لسه ماعندهاش العمود،
       بنقرا من غيرها بدل ما التطبيق كله يرجع محلي. */
    /* فلاج «السعر عند الطلب»: وهو مفتوح الفلتر بيجيب كمان الأصناف اللي سعرها 0
       (وهي اللي active = false). وهو مقفول، الاستعلام زي ما هو بالحرف. */
    const filt = porOn() ? 'or=(active.eq.true,price.eq.0)' : 'active=eq.true';
    let rows;
    try { rows = await sbSelect('products?select=id,name,price,offer_price,unit,cat,active,sort,img&' + filt + '&order=sort.asc'); }
    catch (e) { rows = await sbSelect('products?select=id,name,price,unit,cat,active,sort,img&' + filt + '&order=sort.asc'); }
    return rows.map(r => ({ id: r.id, name: r.name, price: Number(r.price) || 0, offer_price: r.offer_price == null ? null : Number(r.offer_price), unit: r.unit || '', cat: r.cat || '', active: true, sort: r.sort || 0, img: r.img || '' }));
  },
  async allProducts() { const t = sbToken();
    if (t) {
      try {
        const rows = await sbRpc('supervisor_products', { p_token: t });
        if (rows) return rows.map(r => ({ id: r.id, name: r.name, price: Number(r.price) || 0, offer_price: r.offer_price == null ? null : Number(r.offer_price), unit: r.unit || '', cat: r.cat || '', active: !!r.active, sort: r.sort || 0, img: r.img || '' }));
      } catch (e) {}
    }
    try {
      let rows;
      try { rows = await sbSelect('products?select=id,name,price,offer_price,unit,cat,active,sort,img&order=sort.asc'); }
      catch (e) { rows = await sbSelect('products?select=id,name,price,unit,cat,active,sort,img&order=sort.asc'); }
      if (rows && rows.length) return rows.map(r => ({ id: r.id, name: r.name, price: Number(r.price) || 0, offer_price: r.offer_price == null ? null : Number(r.offer_price), unit: r.unit || '', cat: r.cat || '', active: !!r.active, sort: r.sort || 0, img: r.img || '' }));
    } catch (e) { console.warn('beshry: supabase products unavailable, using the local catalogue'); }
    return null;
  },
  async me() { try { return await sbRpc('supervisor_me', { p_token: sbToken() }); } catch (e) { return null; } },
  async logout() { const t = sbToken(); sbSaveSession(null, null);
    try { if (t) await sbRpc('session_logout', { p_token: t }); } catch (e) {} return true; },
  async handover(confirmWord) {
    return await sbRpc('supervisor_handover', { p_token: sbToken(), p_confirm: String(confirmWord || '') });
  },
  async track(code, tail) {
    return await sbRpc('order_track', { p_code: String(code || '').trim(), p_phone_tail: String(tail || '').replace(/\D/g, '').slice(-4) });
  },
  async priceLog() {
    try { return (await sbRpc('supervisor_price_log', { p_token: sbToken() })) || []; }
    catch (e) { return []; }
  },
  async updateProduct(id, patch) { await sbRpc('supervisor_upsert_product', { p_token: sbToken(), p: Object.assign({ id: id }, patch) });
    const all = await SB.allProducts();
    return all.find(x => x.id === id) || null;
  },
  async addProduct(row) { const r = await sbRpc('supervisor_upsert_product', { p_token: sbToken(), p: { name: row.name, price: row.price, cat: row.cat, unit: row.unit, sort: row.sort || 0 } });
    return { id: r.id, name: row.name, price: row.price, cat: row.cat, unit: row.unit, active: true };
  },
  async drivers() { return (await SB.allDrivers()).filter(d => d.active); },
  async allDrivers() { const rows = await sbRpc('supervisor_drivers', { p_token: sbToken() });
    return (rows || []).map(d => ({ id: d.id, name: d.name, phone: d.phone || '', active: !!d.active, code_hash: d.has_code ? 'sb' : null, must_change: !!d.must_change, last_login_at: d.last_login_at }));
  },
  async setDriverActive(id, active) { await sbRpc('supervisor_set_driver', { p_token: sbToken(), p_id: id, p: { active: !!active } }); return { id: id, active: !!active }; },
  async setDriverPhone(id, phone) { await sbRpc('supervisor_set_driver', { p_token: sbToken(), p_id: id, p: { phone: phone } }); return { id: id, phone: phone }; },
  async setDriverTempCode(id, code) { await sbRpc('supervisor_set_driver', { p_token: sbToken(), p_id: id, p: { temp_code: code } }); return { id: id }; },
  async addDriver(row) { const r = await sbRpc('supervisor_add_driver', { p_token: sbToken(), p_name: row.name, p_phone: row.phone, p_temp_code: row.code });
    return { id: r.id, name: row.name, phone: row.phone, active: true, must_change: true };
  },
  async driverByCode(code) { try {
      const r = await sbRpc('driver_login', { p_code: code });
      if (!r || r.error || !r.token) return null;
      sbSaveSession(r.token, 'driver');
      return { id: r.id, name: r.name, must_change: !!r.must_change, code_hash: 'sb' };
    } catch (e) {
      if (e.status === 429 || /too-many/i.test(String(e.message))) throw new Error('too-many-attempts');
      return null;
    }
  },
  async driver(id) { return (await SB.allDrivers()).find(d => d.id === id) || null; },
  async driverCodeHashes() { return []; },
  async setDriverCode(id, code) { const r = await sbRpc('driver_set_code', { p_token: sbToken(), p_new: code });
    return (r && r.ok) ? { id: id, must_change: false } : null;
  },
  async supervisorByCode(code) { try {
      const r = await sbRpc('supervisor_login', { p_code: code });
      if (!r || r.error || !r.token) return false;
      sbSaveSession(r.token, 'supervisor');
      return { name: r.name || '', shop_name: r.shop_name || '' };
    } catch (e) {
      if (e.status === 429 || /too-many/i.test(String(e.message))) throw new Error('too-many-attempts');
      return false;
    }
  },
  async supervisorHasCode() { return !!(await SB.settings()).supervisor_code_hash; },
  async setSupervisorCode(code, recovery) { const t = sbToken();
    let r = null;
    if (t && SB_ROLE === 'supervisor') {
      r = await sbRpc('supervisor_change_code', { p_token: t, p_new: code, p_recovery_new: recovery });
    } else if (SB_PENDING_RECOVERY) {
      const recNew = genRecovery();
      r = await sbRpc('supervisor_reset_by_recovery', { p_recovery: SB_PENDING_RECOVERY, p_new: code, p_recovery_new: recNew });
      if (r && r.error) return r;   /* كود استرجاع غلط: المحاولة تفضل مفتوحة */
      SB_PENDING_RECOVERY = null;
      window.__SB_NEW_RECOVERY = recNew;
    } else {
      r = await sbRpc('supervisor_set_code', { p_new: code, p_recovery: recovery, p_old: null });
    }
    if (r && r.error) return r;
    return true;
  },
  async setSupervisorRecovery(rec) { return true; },
  async checkSupervisorRecovery(rec) { SB_PENDING_RECOVERY = rec; return true; },
  async createOrder(order, items) {
    /* مرجع واحد لكل محاولة إرسال: لو الشبكة قطعت بعد ما السيرفر استلم،
       نفس المرجع يرجّع نفس الطلب بدل ما يتعمل طلب تاني (بعد ما الـmigration تنفّذ). */
    let ref = order && order.client_ref;
    if (!ref) {
      try { ref = (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID() : ''; } catch (e) {}
      if (!ref) ref = 'r-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
    }
    const r = await sbRpc('order_create', { p_order: Object.assign({}, order, { client_ref: ref }), p_items: items.map(i => ({ product_id: i.product_id, qty: i.qty })) });
    const row = {
      id: r.id, code: r.code, total: Number(r.total) || 0, status: 'new',
      customer_name: order.customer_name, customer_phone: order.customer_phone,
      address: order.address, note: order.note, delivery_free: order.delivery_free,
      created_at: new Date().toISOString(), driver_id: null,
      items: items.map(i => ({ name: i.name, qty: i.qty, line_total: Math.round(Number(i.line_total) * 100) / 100 }))
    };
    SB_CACHE.orders = [row].concat(SB_CACHE.orders);
    return row;
  },
  async orders(filter) { const t = sbToken();
    const rows = (SB_ROLE === 'driver')
      ? ((await sbRpc('driver_orders', { p_token: t })) || [])
      : ((await sbRpc('supervisor_orders', { p_token: t, p_status: null })) || []);
    let list = rows.map(sbOrderRow);
    if (filter && filter.driver_id) list = list.filter(o => o.driver_id === filter.driver_id);
    if (filter && filter.status) list = list.filter(o => o.status === filter.status);
    if (filter && filter.phone) list = list.filter(o => o.customer_phone === filter.phone);
    SB_CACHE.orders = list;
    return list;
  },
  async order(id) { const hit = SB_CACHE.orders.find(o => o.id === id);
    if (hit) return hit;
    try { const l = await SB.orders({}); return l.find(o => o.id === id) || null; } catch (e) { return null; }
  },
  async updateOrder(id, patch) { const t = sbToken();
    if (patch && patch.driver_id) await sbRpc('supervisor_assign', { p_token: t, p_order: id, p_driver: patch.driver_id });
    if (patch && patch.status === 'canceled') await sbRpc('supervisor_set_order_status', { p_token: t, p_order: id, p_status: 'canceled' });
    if (patch && (patch.status === 'onway' || patch.status === 'done')) await sbRpc('driver_set_status', { p_token: t, p_order: id, p_status: patch.status });
    const hit = SB_CACHE.orders.find(o => o.id === id);
    if (hit) Object.assign(hit, patch);
    return hit || { id: id };
  },

  /* ===== كرت القهوة =====
     الكارت مربوط بالجهاز (sbDeviceId)، والكود هو اللي الكاشير بيدخّله.
     الختم من لوحة المشرف بس — الدالة بتتحقق من جلسة المشرف. */
  async coffeeOpen() {
    return await sbRpc('coffee_open', { p_device: sbDeviceId() });
  },
  async coffeeStatus(code) {
    return await sbRpc('coffee_status', { p_code: String(code || '') });
  },
  async coffeeAttach(code) {
    return await sbRpc('coffee_attach', { p_device: sbDeviceId(), p_code: String(code || '') });
  },
  async coffeeLookup(code) {
    return await sbRpc('supervisor_coffee_lookup', { p_token: sbToken(), p_code: String(code || '') });
  },
  async coffeeStamp(code, byName) {
    return await sbRpc('supervisor_coffee_stamp', { p_token: sbToken(), p_code: String(code || ''), p_by: String(byName || '') });
  },

  /* ===== الكوبون =====
     التحقق قبل الطلب، والتطبيق بعده — عشان دالة إنشاء الطلب ما تتلمسش. */
  async couponCheck(code) {
    return await sbRpc('coupon_check', { p_code: String(code || ''), p_device: sbDeviceId() });
  },
  async couponApply(code, orderId, orderCode) {
    return await sbRpc('order_apply_coupon', {
      p_code: String(code || ''), p_device: sbDeviceId(),
      p_order: orderId, p_order_code: String(orderCode || '')
    });
  },
  async couponGet() {
    return await sbRpc('supervisor_coupon_get', { p_token: sbToken() });
  },
  async couponSet(patch) {
    return await sbRpc('supervisor_coupon_set', { p_token: sbToken(), p: patch || {} });
  },

  /* ===== خصم أول طلب + عدّاد العملاء =====
     الخصم بيتحقق منه قبل الطلب وبيتطبق بعده بدالة منفصلة — نفس أسلوب الكوبون،
     عشان دالة إنشاء الطلب ما تتلمسش. */
  async customerOpen() {
    return await sbRpc('app_customer_open', { p_device: sbDeviceId() });
  },
  async firstOrderCheck(total) {
    return await sbRpc('first_order_check', { p_device: sbDeviceId(), p_total: Number(total) || 0 });
  },
  async firstOrderApply(orderId, orderCode) {
    return await sbRpc('order_apply_first_order', {
      p_device: sbDeviceId(), p_order: orderId, p_order_code: String(orderCode || '')
    });
  },
  async streakApply(orderId, orderCode) {
    return await sbRpc('order_streak_apply', {
      p_device: sbDeviceId(), p_order: orderId, p_order_code: String(orderCode || '')
    });
  },
  async customersGet() {
    return await sbRpc('supervisor_customers_get', { p_token: sbToken() });
  },
  async customerClaim(serial, byName) {
    return await sbRpc('supervisor_customer_claim', {
      p_token: sbToken(), p_serial: Number(serial) || 0, p_by: String(byName || '')
    });
  },
  async campaignGet() {
    return await sbRpc('supervisor_campaign_get', { p_token: sbToken() });
  },
  async campaignSet(patch) {
    return await sbRpc('supervisor_campaign_set', { p_token: sbToken(), p: patch || {} });
  }
};

sbLoadSession();

const API = {
  /* فحص مرة واحدة عند الفتح: لو القاعدة مش متاحة أو فاضية → التطبيق كله محلي */
  async probe() {
    if (!SB_ON) { LOCAL_MODE = true; return 'local'; }
    try {
      const pr = await SB.products();
      if (!pr || !pr.length) { LOCAL_MODE = true; return 'local'; }
      return 'sb';
    } catch (e) { LOCAL_MODE = true; return 'local'; }
  },
  isLocal() { return LOCAL_MODE; },
  async exportJSON() { return JSON.stringify(dbLoad(), null, 1); },
  async settings() { return Object.assign({}, dbLoad().settings); },
  async saveSettings(patch) { const d = dbLoad(); Object.assign(d.settings, patch); dbSave(); return d.settings; },

  async products() {
    /* نفس منطق القاعدة: الفلاج المفتوح بيسيب الأصناف اللي من غير سعر تظهر */
    return dbLoad().products.filter(p => p.active || (porOn() && !(Number(p.price) > 0)))
      .sort((a, b) => a.sort - b.sort);
  },
  async allProducts() { return dbLoad().products.slice().sort((a, b) => a.sort - b.sort); },
  async updateProduct(id, patch) {
    const d = dbLoad();
    const p = d.products.find(x => x.id === id);
    if (p) {
      const oldPrice = p.price;
      Object.assign(p, patch);
      if (patch && patch.price != null && Number(patch.price) !== Number(oldPrice)) {
        if (!Array.isArray(d.price_changes)) d.price_changes = [];
        d.price_changes.unshift({ name: p.name, old_price: Number(oldPrice), new_price: Number(p.price), at: new Date().toISOString() });
        d.price_changes = d.price_changes.slice(0, 200);
      }
      dbSave();
    }
    return p;
  },

  async me() { const st = dbLoad().settings || {}; return { name: st.supervisor_name || '', phone: st.supervisor_phone || '', email: st.shop_email || '' }; },
  async logout() { return true; },
  async handover(confirmWord) {
    if (String(confirmWord || '').trim() !== 'تسليم') throw new Error('confirm-required');
    const d = dbLoad();
    d.orders = []; d.drivers = []; d.price_changes = [];
    d.settings = Object.assign({}, d.settings, {
      supervisor_code_hash: '', supervisor_recovery_hash: '', supervisor_name: '', supervisor_phone: ''
    });
    dbSave(); clearSession();
    return { ok: true };
  },
  async track(code, tail) {
    const c = String(code || '').trim().toUpperCase(), t = String(tail || '').replace(/\D/g, '').slice(-4);
    const o = dbLoad().orders.find(x => String(x.code).toUpperCase() === c && String(x.customer_phone || '').replace(/\D/g, '').slice(-4) === t);
    return o ? { id: o.id, code: o.code, status: o.status, total: o.total, address: o.address, created_at: o.created_at,
                 items: (o.items || []).map(i => ({ name: i.name, qty: i.qty, line_total: i.line_total })) } : null;
  },
  async priceLog() {
    if (SB_ON) return SB.priceLog();
    const d = dbLoad();
    return (d.price_changes || []).slice(0, 20);
  },
  async addProduct(row) {
    const d = dbLoad();
    const p = { id: 'p-' + Date.now().toString(36), name: row.name, price: row.price, cat: row.cat, unit: row.unit, active: true, sort: (d.products.reduce((a, x) => Math.max(a, x.sort), 0) || 0) + 1 };
    d.products.push(p); dbSave(); return p;
  },

  async drivers() { return dbLoad().drivers.filter(d => d.active); },
  async allDrivers() { return dbLoad().drivers.slice(); },
  async setDriverActive(id, active) {
    const d = dbLoad();
    const x = d.drivers.find(v => v.id === id);
    if (x) { x.active = !!active; dbSave(); }
    return x;
  },
  async addDriver(row) {
    const d = dbLoad();
    const drv = { id: 'drv-' + (d.drivers.length + 1) + '-' + Date.now().toString(36), name: row.name, phone: row.phone, code_hash: hashCode4(row.code), must_change: true, active: true };
    d.drivers.push(drv); dbSave(); return drv;
  },
  async driverByCode(code) {
    const h = hashCode4(code);
    return dbLoad().drivers.find(d => d.active && d.code_hash && d.code_hash === h) || null;
  },
  async setDriverPhone(id, phone) {
    const d = dbLoad();
    const drv = d.drivers.find(v => v.id === id);
    if (!drv) return null;
    drv.phone = String(phone || '').replace(/\D/g, '');
    dbSave(); return drv;
  },
  async driverCodeHashes() { return dbLoad().drivers.map(d => d.code_hash).filter(Boolean); },
  async setDriverTempCode(id, code) {
    const d = dbLoad();
    const drv = d.drivers.find(v => v.id === id);
    if (!drv) return null;
    drv.code_hash = hashCode4(code); drv.must_change = true; dbSave(); return drv;
  },
  async setDriverCode(id, code) {
    const d = dbLoad();
    const drv = d.drivers.find(v => v.id === id);
    if (!drv) return null;
    drv.code_hash = hashCode4(code); drv.must_change = false; dbSave(); return drv;
  },
  async supervisorByCode(code) {
    const s = dbLoad().settings;
    return !!s.supervisor_code_hash && s.supervisor_code_hash === hashCode4(code);
  },
  async supervisorHasCode() { return !!dbLoad().settings.supervisor_code_hash; },
  async setSupervisorCode(code, recovery) { const p = { supervisor_code_hash: hashCode4(code) }; if (recovery) p.supervisor_recovery_hash = hashCode4(recovery); return API.saveSettings(p); },
  async setSupervisorRecovery(rec) { return API.saveSettings({ supervisor_recovery_hash: hashCode4(rec) }); },
  async checkSupervisorRecovery(rec) {
    const s = dbLoad().settings;
    return !!s.supervisor_recovery_hash && s.supervisor_recovery_hash === hashCode4(rec);
  },

  async createOrder(order, items) {
    const d = dbLoad();
    // كود عشوائي مش متسلسل: الكود هو مفتاح التتبع، والتسلسل بيكشف طلبات الناس.
    let code = '';
    for (let i = 0; i < 40; i++) {
      const c = 'B-' + String(Math.floor(100000 + Math.random() * 900000));
      if (!d.orders.some(o => o.code === c)) { code = c; break; }
    }
    if (!code) throw new Error('code-collision');
    const row = Object.assign({
      id: 'ord-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 999),
      code: code,
      status: 'new',
      driver_id: null,
      created_at: new Date().toISOString(),
      accepted_at: null,
      picked_at: null,
      delivered_at: null
    }, order);
    const itemRows = items.map((it, i) => Object.assign({ id: row.id + '-i' + i, order_id: row.id }, it));
    d.orders.push(row);
    itemRows.forEach(r => d.order_items.push(r));
    if (!dbSave()) {
      d.orders = d.orders.filter(o => o.id !== row.id);
      d.order_items = d.order_items.filter(i => i.order_id !== row.id);
      d.counter = (d.counter || 1001) - 1;
      throw new Error('save-failed');
    }
    return row;
  },

  async orders(filter) {
    const d = dbLoad();
    let rows = d.orders.slice();
    if (filter && filter.phone) rows = rows.filter(o => o.customer_phone === filter.phone);
    if (filter && filter.driver_id) rows = rows.filter(o => o.driver_id === filter.driver_id);
    if (filter && filter.status) rows = rows.filter(o => o.status === filter.status);
    rows.sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    return rows.map(o => Object.assign({}, o, { items: d.order_items.filter(i => i.order_id === o.id) }));
  },

  async order(id) {
    const d = dbLoad();
    const o = d.orders.find(x => x.id === id);
    if (!o) return null;
    return Object.assign({}, o, { items: d.order_items.filter(i => i.order_id === o.id) });
  },

  async updateOrder(id, patch) {
    const d = dbLoad();
    const o = d.orders.find(x => x.id === id);
    if (!o) return null;
    Object.assign(o, patch);
    const now = new Date().toISOString();
    if (patch.status === 'onway' && !o.picked_at) o.picked_at = patch.picked_at || now;
    if (patch.status === 'done' && !o.delivered_at) o.delivered_at = now;
    dbSave();
    return o;
  },

  async driver(id) { return dbLoad().drivers.find(d => d.id === id) || null; },

  /* ===== كرت القهوة (وضع محلي: كله على الجهاز) ===== */
  _coffee() { const d = dbLoad(); if (!d.coffee || !Array.isArray(d.coffee.cards)) d.coffee = { cards: [] }; return d.coffee; },
  _coffeeDevice() { try { return localStorage.getItem('beshry_device_id') || 'local'; } catch (e) { return 'local'; } },
  _coffeeCard(c) { return { ok: true, code: c.code, stamps: c.stamps, rewards: c.rewards, last_stamp_at: c.last_stamp_at, created_at: c.created_at }; },
  async coffeeOpen() {
    const k = API._coffee(); const dev = API._coffeeDevice();
    let c = k.cards.find(x => x.device === dev);
    if (!c) {
      let code = '';
      for (let i = 0; i < 60; i++) {
        const t = String(10000 + Math.floor(Math.random() * 90000));
        if (!k.cards.some(x => x.code === t)) { code = t; break; }
      }
      c = { code: code, device: dev, stamps: 1, rewards: 0, last_stamp_at: null, last_day: null, created_at: new Date().toISOString() };
      k.cards.push(c); dbSave();
    }
    return API._coffeeCard(c);
  },
  async coffeeStatus(code) {
    const c = API._coffee().cards.find(x => x.code === String(code || '').replace(/\D/g, ''));
    return c ? API._coffeeCard(c) : { ok: false, error: 'not-found' };
  },
  async coffeeAttach(code) {
    const k = API._coffee(); const dev = API._coffeeDevice();
    const c = k.cards.find(x => x.code === String(code || '').replace(/\D/g, ''));
    if (!c) return { ok: false, error: 'not-found' };
    const other = k.cards.find(x => x.device === dev && x !== c);
    if (other) {
      if (other.stamps > 1 || other.rewards > 0) return { ok: false, error: 'device-busy' };
      k.cards = k.cards.filter(x => x !== other);
    }
    c.device = dev; dbSave();
    return API._coffeeCard(c);
  },
  async coffeeLookup(code) {
    const c = API._coffee().cards.find(x => x.code === String(code || '').replace(/\D/g, ''));
    if (!c) return { ok: false, error: 'not-found' };
    const today = new Date().toISOString().slice(0, 10);
    return Object.assign(API._coffeeCard(c), { stamped_today: c.last_day === today });
  },
  async coffeeStamp(code, byName) {
    const c = API._coffee().cards.find(x => x.code === String(code || '').replace(/\D/g, ''));
    if (!c) return { ok: false, error: 'not-found' };
    const today = new Date().toISOString().slice(0, 10);
    if (c.last_day === today) return { ok: false, error: 'already-today', code: c.code, stamps: c.stamps, rewards: c.rewards, last_stamp_at: c.last_stamp_at };
    const kind = c.stamps >= 6 ? 'reward' : 'stamp';
    c.stamps = kind === 'reward' ? 0 : c.stamps + 1;
    if (kind === 'reward') c.rewards = (c.rewards || 0) + 1;
    c.last_stamp_at = new Date().toISOString(); c.last_day = today; c.last_by = String(byName || '');
    dbSave();
    return { ok: true, type: kind, code: c.code, stamps: c.stamps, rewards: c.rewards, last_stamp_at: c.last_stamp_at };
  },

  /* الكوبون في الوضع المحلي مش متاح — التطبيق بيقول مقفول */
  async couponCheck() { return { ok: false, error: 'off' }; },
  async couponApply() { return { ok: false, error: 'off' }; },
  async couponGet() { return { ok: false, error: 'off' }; },
  async couponSet() { return { ok: false, error: 'off' }; },

  /* خصم أول طلب وعدّاد العملاء في الوضع المحلي مش متاحين */
  async customerOpen() { return { ok: false, error: 'off' }; },
  async firstOrderCheck() { return { ok: true, eligible: false, amount: 0, reason: 'off' }; },
  async streakApply() { return { ok: false, error: 'off' }; },
  async firstOrderApply() { return { ok: false, error: 'off' }; },
  async customersGet() { return { ok: false, error: 'off' }; },
  async customerClaim() { return { ok: false, error: 'off' }; },
  async campaignGet() { return { ok: false, error: 'off' }; },
  async campaignSet() { return { ok: false, error: 'off' }; }
};

/* ---------- أدوات مساعدة ---------- */
const STATUS = {
  new: { label: 'طلب جديد', cls: 'st-new', step: 1 },
  assigned: { label: 'مع الطيار', cls: 'st-assigned', step: 2 },
  onway: { label: 'في الطريق', cls: 'st-onway', step: 3 },
  done: { label: 'اتسلّم', cls: 'st-done', step: 4 },
  canceled: { label: 'ملغي', cls: 'st-cancel', step: 0 }
};
function money(n) { const v = Math.round((Number(n) || 0) * 100) / 100; return v.toLocaleString('en-US', { maximumFractionDigits: 2 }); }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function qty(n) { const v = Math.round(n * 100) / 100; return Number.isInteger(v) ? String(v) : String(v); }
function timeAgo(iso) {
  const t = new Date(iso).getTime(); const mins = Math.round((Date.now() - t) / 60000);
  if (mins < 1) return 'دلوقتي';
  if (mins < 60) return 'قبل ' + mins + ' دقيقة';
  const h = Math.round(mins / 60);
  if (h < 24) return 'قبل ' + h + ' ساعة';
  return 'قبل ' + Math.round(h / 24) + ' يوم';
}
function waLink(phone, text) { return 'https://wa.me/2' + String(phone).replace(/\D/g, '').replace(/^20/, '').replace(/^0/, '') + (text ? '?text=' + encodeURIComponent(text) : ''); }

/* ------------------------------------------------------------
   التوجيه: API هي الواجهة اللي الشاشات بتنادي عليها.
   لو القاعدة متاحة (SB_ON && !LOCAL_MODE) كل نداء يروح لطبقة سوبابيز،
   وإلا يفضل على التخزين المحلي. الغلاف ده هو المكان الوحيد اللي بيقرر.
   ------------------------------------------------------------ */
(function routeToSupabase() {
  var NAMES = ['exportJSON','settings','saveSettings','products','allProducts','priceLog',
    'updateProduct','addProduct','drivers','allDrivers','setDriverActive','setDriverPhone',
    'setDriverTempCode','addDriver','driverByCode','driver','driverCodeHashes','setDriverCode',
    'supervisorByCode','supervisorHasCode','setSupervisorCode','setSupervisorRecovery',
    'checkSupervisorRecovery','createOrder','orders','order','updateOrder','track','handover','me','logout',
    'coffeeOpen','coffeeStatus','coffeeAttach','coffeeLookup','coffeeStamp',
    'couponCheck','couponApply','couponGet','couponSet',
    'customerOpen','firstOrderCheck','firstOrderApply','streakApply','customersGet','customerClaim','campaignGet','campaignSet'];
  NAMES.forEach(function (k) {
    var local = API[k], remote = SB[k];
    if (typeof local !== 'function' || typeof remote !== 'function') return;
    API[k] = function () {
      if (SB_ON && !LOCAL_MODE) return remote.apply(SB, arguments);
      return local.apply(API, arguments);
    };
  });
})();
