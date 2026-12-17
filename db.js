/* ============================================================
   طبقة البيانات — نفس شكل جداول سوبابيز بالحرف
   كل الدوال async عشان لما نوصل سوبابيز نبدل الجسم بس
   الجداول: products, orders, order_items, drivers, settings
   ============================================================ */
const DB_KEY = 'beshry_app_v1';
const SEED_PRODUCTS = [
 {
  "name": "لبن جهينة كامل الدسم 1 لتر",
  "price": 42,
  "cat": "ألبان وأجبان",
  "unit": "لتر",
  "sort": 0
 },
 {
  "name": "لبن المراعي خالي الدسم 1 لتر",
  "price": 45,
  "cat": "ألبان وأجبان",
  "unit": "لتر",
  "sort": 1
 },
 {
  "name": "زبادي جهينة 170 جم",
  "price": 12,
  "cat": "ألبان وأجبان",
  "unit": "علبة",
  "sort": 2
 },
 {
  "name": "جبنة بيضاء دومتي 500 جم",
  "price": 78,
  "cat": "ألبان وأجبان",
  "unit": "علبة",
  "sort": 3
 },
 {
  "name": "جبنة رومي اسطنبولي 250 جم",
  "price": 145,
  "cat": "ألبان وأجبان",
  "unit": "قطعة",
  "sort": 4
 },
 {
  "name": "جبنة شيدر شرائح لاكتيل 200 جم",
  "price": 92,
  "cat": "ألبان وأجبان",
  "unit": "علبة",
  "sort": 5
 },
 {
  "name": "قشطة بوك 170 جم",
  "price": 38,
  "cat": "ألبان وأجبان",
  "unit": "علبة",
  "sort": 6
 },
 {
  "name": "لبنة بوك 400 جم",
  "price": 55,
  "cat": "ألبان وأجبان",
  "unit": "علبة",
  "sort": 7
 },
 {
  "name": "بيض بلدي طبق 30 بيضة",
  "price": 175,
  "cat": "ألبان وأجبان",
  "unit": "طبق",
  "sort": 8
 },
 {
  "name": "مياه نستله 1.5 لتر",
  "price": 10,
  "cat": "مشروبات",
  "unit": "زجاجة",
  "sort": 9
 },
 {
  "name": "مياه بركة 600 مل",
  "price": 5,
  "cat": "مشروبات",
  "unit": "زجاجة",
  "sort": 10
 },
 {
  "name": "بيبسي 1 لتر",
  "price": 25,
  "cat": "مشروبات",
  "unit": "زجاجة",
  "sort": 11
 },
 {
  "name": "كوكاكولا كانز 320 مل",
  "price": 15,
  "cat": "مشروبات",
  "unit": "كانز",
  "sort": 12
 },
 {
  "name": "عصير جهينة برتقال 1 لتر",
  "price": 35,
  "cat": "مشروبات",
  "unit": "كرتونة",
  "sort": 13
 },
 {
  "name": "شاي العروسة 100 فتلة",
  "price": 68,
  "cat": "مشروبات",
  "unit": "علبة",
  "sort": 14
 },
 {
  "name": "قهوة أبو عوف تركي 100 جم",
  "price": 95,
  "cat": "مشروبات",
  "unit": "علبة",
  "sort": 15
 },
 {
  "name": "نسكافيه جولد 100 جم",
  "price": 210,
  "cat": "مشروبات",
  "unit": "برطمان",
  "sort": 16
 },
 {
  "name": "حليب مجفف نيدو 400 جم",
  "price": 175,
  "cat": "مشروبات",
  "unit": "علبة",
  "sort": 17
 },
 {
  "name": "أرز مصري أبو كاس 1 كجم",
  "price": 42,
  "cat": "بقالة",
  "unit": "كيس",
  "sort": 18
 },
 {
  "name": "مكرونة ريجينا 400 جم",
  "price": 18,
  "cat": "بقالة",
  "unit": "كيس",
  "sort": 19
 },
 {
  "name": "سكر ناعم 1 كجم",
  "price": 38,
  "cat": "بقالة",
  "unit": "كيس",
  "sort": 20
 },
 {
  "name": "زيت عافية 1.8 لتر",
  "price": 165,
  "cat": "بقالة",
  "unit": "زجاجة",
  "sort": 21
 },
 {
  "name": "دقيق فاخر 1 كجم",
  "price": 30,
  "cat": "بقالة",
  "unit": "كيس",
  "sort": 22
 },
 {
  "name": "عدس أصفر 500 جم",
  "price": 35,
  "cat": "بقالة",
  "unit": "كيس",
  "sort": 23
 },
 {
  "name": "فول مدمس حدائق 400 جم",
  "price": 22,
  "cat": "بقالة",
  "unit": "علبة",
  "sort": 24
 },
 {
  "name": "صلصة طماطم هاينز 320 جم",
  "price": 32,
  "cat": "بقالة",
  "unit": "علبة",
  "sort": 25
 },
 {
  "name": "تونة صن شاين 140 جم",
  "price": 62,
  "cat": "بقالة",
  "unit": "علبة",
  "sort": 26
 },
 {
  "name": "ملح طعام 500 جم",
  "price": 8,
  "cat": "بقالة",
  "unit": "كيس",
  "sort": 27
 },
 {
  "name": "شيكولاتة كادبوري 90 جم",
  "price": 45,
  "cat": "بقالة",
  "unit": "قطعة",
  "sort": 28
 },
 {
  "name": "برسيل مسحوق 2.5 كجم",
  "price": 195,
  "cat": "منظفات",
  "unit": "كيس",
  "sort": 29
 },
 {
  "name": "صابون سائل فيري 750 مل",
  "price": 68,
  "cat": "منظفات",
  "unit": "زجاجة",
  "sort": 30
 },
 {
  "name": "كلور كلوروكس 1 لتر",
  "price": 28,
  "cat": "منظفات",
  "unit": "زجاجة",
  "sort": 31
 },
 {
  "name": "معطر جو إير ويك",
  "price": 55,
  "cat": "منظفات",
  "unit": "علبة",
  "sort": 32
 },
 {
  "name": "ورق تواليت فاين 6 رول",
  "price": 48,
  "cat": "منظفات",
  "unit": "باكت",
  "sort": 33
 },
 {
  "name": "مناديل كلينكس 200",
  "price": 35,
  "cat": "منظفات",
  "unit": "علبة",
  "sort": 34
 },
 {
  "name": "معجون أسنان سيجنال 100 مل",
  "price": 42,
  "cat": "عناية شخصية",
  "unit": "أنبوبة",
  "sort": 35
 },
 {
  "name": "شامبو هيد اند شولدرز 400 مل",
  "price": 185,
  "cat": "عناية شخصية",
  "unit": "زجاجة",
  "sort": 36
 },
 {
  "name": "صابون لوكس 3 قطع",
  "price": 30,
  "cat": "عناية شخصية",
  "unit": "باكت",
  "sort": 37
 },
 {
  "name": "مزيل عرق ريكسونا",
  "price": 65,
  "cat": "عناية شخصية",
  "unit": "قطعة",
  "sort": 38
 },
 {
  "name": "عيش فينو 5 قطع",
  "price": 15,
  "cat": "مخبوزات",
  "unit": "كيس",
  "sort": 39
 },
 {
  "name": "توست ريتش بيك 600 جم",
  "price": 38,
  "cat": "مخبوزات",
  "unit": "كيس",
  "sort": 40
 },
 {
  "name": "كرواسون بالشيكولاتة",
  "price": 12,
  "cat": "مخبوزات",
  "unit": "قطعة",
  "sort": 41
 },
 {
  "name": "فراخ كاملة طازجة",
  "price": 145,
  "cat": "لحوم ودواجن",
  "unit": "كجم",
  "sort": 42
 },
 {
  "name": "لحمة بتلو مفرومة",
  "price": 380,
  "cat": "لحوم ودواجن",
  "unit": "كجم",
  "sort": 43
 },
 {
  "name": "سجق حلواني 500 جم",
  "price": 120,
  "cat": "لحوم ودواجن",
  "unit": "علبة",
  "sort": 44
 },
 {
  "name": "بسطرمة 250 جم",
  "price": 165,
  "cat": "لحوم ودواجن",
  "unit": "قطعة",
  "sort": 45
 },
 {
  "name": "بطاطس مقلية مكعبات 1 كجم",
  "price": 65,
  "cat": "مجمدات",
  "unit": "كيس",
  "sort": 46
 },
 {
  "name": "بسلة مجمدة 400 جم",
  "price": 32,
  "cat": "مجمدات",
  "unit": "كيس",
  "sort": 47
 },
 {
  "name": "آيس كريم فاميلي 1 لتر",
  "price": 85,
  "cat": "مجمدات",
  "unit": "علبة",
  "sort": 48
 },
 {
  "name": "شيبسي بالملح 170 جم",
  "price": 20,
  "cat": "سناكس",
  "unit": "كيس",
  "sort": 49
 },
 {
  "name": "بسكويت أوريو",
  "price": 25,
  "cat": "سناكس",
  "unit": "باكت",
  "sort": 50
 },
 {
  "name": "مكسرات مشكلة 250 جم",
  "price": 145,
  "cat": "سناكس",
  "unit": "كيس",
  "sort": 51
 },
 {
  "name": "طماطم",
  "price": 18,
  "cat": "خضار وفاكهة",
  "unit": "كجم",
  "sort": 52
 },
 {
  "name": "بطاطس",
  "price": 22,
  "cat": "خضار وفاكهة",
  "unit": "كجم",
  "sort": 53
 },
 {
  "name": "موز",
  "price": 35,
  "cat": "خضار وفاكهة",
  "unit": "كجم",
  "sort": 54
 },
 {
  "name": "تفاح أحمر",
  "price": 65,
  "cat": "خضار وفاكهة",
  "unit": "كجم",
  "sort": 55
 },
 {
  "name": "مارلبورو أحمر",
  "price": 95,
  "cat": "سجائر",
  "unit": "علبة",
  "sort": 56
 },
 {
  "name": "مارلبورو جولد",
  "price": 95,
  "cat": "سجائر",
  "unit": "علبة",
  "sort": 57
 },
 {
  "name": "إل إم أزرق",
  "price": 75,
  "cat": "سجائر",
  "unit": "علبة",
  "sort": 58
 },
 {
  "name": "إل إم أحمر",
  "price": 75,
  "cat": "سجائر",
  "unit": "علبة",
  "sort": 59
 },
 {
  "name": "ميريت أصفر",
  "price": 80,
  "cat": "سجائر",
  "unit": "علبة",
  "sort": 60
 },
 {
  "name": "ميريت أزرق",
  "price": 80,
  "cat": "سجائر",
  "unit": "علبة",
  "sort": 61
 },
 {
  "name": "وينستون أزرق",
  "price": 70,
  "cat": "سجائر",
  "unit": "علبة",
  "sort": 62
 },
 {
  "name": "كليوباترا بوكس",
  "price": 45,
  "cat": "سجائر",
  "unit": "علبة",
  "sort": 63
 },
 {
  "name": "كليوباترا سوبر",
  "price": 40,
  "cat": "سجائر",
  "unit": "علبة",
  "sort": 64
 },
 {
  "name": "بوند أزرق",
  "price": 45,
  "cat": "سجائر",
  "unit": "علبة",
  "sort": 65
 },
 {
  "name": "نكست أحمر",
  "price": 60,
  "cat": "سجائر",
  "unit": "علبة",
  "sort": 66
 },
 {
  "name": "فيسروي",
  "price": 25,
  "cat": "سجائر",
  "unit": "علبة",
  "sort": 67
 }
];

/* مفيش طيارين جاهزين — المشرف هو اللي بيضيفهم */
const SEED_DRIVERS = [];

const SEED_SETTINGS = {
  shop_name: 'بشري ماركت',
  shop_phone: '01101906143',
  supervisor_code: '1234',
  free_delivery: 'on',
  free_delivery_until: '2027-01-31',
  free_delivery_note: 'التوصيل مجاني لفترة محدودة'
};

function freshDB() {
  return {
    products: SEED_PRODUCTS.map((p, i) => ({
      id: 'p-' + (i + 1), name: p.name, price: p.price, cat: p.cat, unit: p.unit,
      active: true, sort: p.sort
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
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.products) && parsed.products.length) { DB = parsed; return DB; }
    }
  } catch (e) { /* fall through to a fresh seed */ }
  DB = freshDB();
  dbSave();
  return DB;
}
function dbSave() { try { localStorage.setItem(DB_KEY, JSON.stringify(DB)); } catch (e) {} }

/* ---------- الواجهة اللي التطبيق بيتكلم بيها (تتبدل بسوبابيز بعدين) ---------- */
const API = {
  async settings() { return Object.assign({}, dbLoad().settings); },
  async saveSettings(patch) { const d = dbLoad(); Object.assign(d.settings, patch); dbSave(); return d.settings; },

  async products() {
    return dbLoad().products.filter(p => p.active).sort((a, b) => a.sort - b.sort);
  },
  async allProducts() { return dbLoad().products.slice().sort((a, b) => a.sort - b.sort); },
  async updateProduct(id, patch) {
    const d = dbLoad();
    const p = d.products.find(x => x.id === id);
    if (p) { Object.assign(p, patch); dbSave(); }
    return p;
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
    const drv = { id: 'drv-' + (d.drivers.length + 1) + '-' + Date.now().toString(36), name: row.name, phone: row.phone, code: row.code, active: true };
    d.drivers.push(drv); dbSave(); return drv;
  },
  async driverByCode(code) { return dbLoad().drivers.find(d => d.active && d.code === String(code)) || null; },
  async supervisorByCode(code) { return dbLoad().settings.supervisor_code === String(code); },

  async createOrder(order, items) {
    const d = dbLoad();
    d.counter = (d.counter || 1000) + 1;
    const row = Object.assign({
      id: 'ord-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 999),
      code: 'B-' + d.counter,
      status: 'new',
      driver_id: null,
      created_at: new Date().toISOString(),
      accepted_at: null,
      delivered_at: null
    }, order);
    d.orders.push(row);
    items.forEach((it, i) => d.order_items.push(Object.assign({
      id: row.id + '-i' + i, order_id: row.id
    }, it)));
    dbSave();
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
    dbSave();
    return o;
  },

  async driver(id) { return dbLoad().drivers.find(d => d.id === id) || null; }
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
