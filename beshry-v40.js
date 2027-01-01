/* ============================================================
   بشري ماركت — تطبيق الطلبات
   مشرف / طيار / عميل
   ============================================================ */
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));

const APP_VERSION = '1.0';
/* الأرقام الرسمية التلاتة — بتتقرا من بيانات المحل، ولو القاعدة لسه ماجابتهاش بتظهر بالافتراضي ده */
const SHOP_PHONE_DEFAULT = '01204091437';       /* اتصال وتوصيل */
const WHATSAPP_PHONE_DEFAULT = '01508079103';   /* واتساب */
const COMPLAINTS_PHONE_DEFAULT = '01501512001'; /* شكاوى */
let SET = {};
let session = null;            // {role:'supervisor'|'driver', id, name} | {role:'customer', phone}
let cart = [];                 // [{pid,name,price,unit,qty}]
let route = 'cust';
let loginRole = 'supervisor';
let pin = '';
let justSetCode = '';   // الكود اللي اتحدد لسه — بندخل بيه على طول بعد شاشة الاسترجاع
let loginMode = 'pin';
let shownRecovery = '';
let pendingDriver = null;
let waBlocked = false;
let ui = { cat: 'الكل', q: '', filter: 'all', supTab: 'orders' };
let lastOrderId = null;
let LAST = {};
let prodId = null;        // الصنف المفتوح في شاشة التفاصيل
let reviewOpen = false;   // خطوة مراجعة الطلب قبل الإرسال
let draft = null;         // بيانات الفورم بين المراجعة والإرسال
let trackOrder = null;    // الطلب المعروض في شاشة التتبع
let coffee = null;        // كرت القهوة بتاع العميل (الكود + الختمات)
let coffeeRefreshing = false;
let cofUI = { code: '', res: null, busy: false };   // حالة شاشة الختم في لوحة المشرف
const COFFEE_KEY = 'beshry_coffee';
const COFFEE_MAX = 6;
let coupon = null;          // {code, amount} — الكوبون المطبق على السلة
let couponNote = '';        // رسالة تحت خانة الكوبون
let cust = null;            // {no, gift_amount, streak, ...} — رقم العميل والعروض بتاعته
let firstEligible = false;  // العميل لسه ما استخدمش خصم أول طلب
let firstOff = 0;           // خصم أول طلب المستحق على السلة الحالية (حسب مستواها)
// آخر بيانات كتبها العميل في الفورم، عشان الفورم يفتكرها — مش حساب ولا تسجيل دخول


/* طقم أيقونات واحد: شبكة 24، سماكة 2، حواف ونهايات مدورة، نفس البصريات.
   كل أيقونة مرسومة مخصوص للتطبيق — مفيش أيقونة جاهزة ولا إيموجي. */
/* وردمارك «بشري ماركت»: مسارات SVG مرسومة (مش نص بخط)، محوّلة من Reem Kufi Bold
   بترخيص SIL OFL 1.1 ومضبوطة يدويًا. الملف مضمّن هنا عشان مفيش طلب شبكة زيادة،
   ونسخة مستقلة في assets/brand/wordmark.svg للاستخدام بره التطبيق. */
const WM_D = 'M496 448Q472 448 455 431Q438 414 438 390Q438 366 455 349Q472 332 496 332Q520 332 537 349Q554 366 554 390Q554 414 537 431Q520 448 496 448ZM323 448Q299 448 282 431Q265 414 265 390Q265 366 282 349Q299 332 323 332Q347 332 364 349Q381 366 381 390Q381 414 364 431Q347 448 323 448ZM725 0V-140H945V0ZM25 0 109 -140H685V0ZM605 0V-140H685V-309L825 -340V-23Q825 -11 815 -6Q805 -1 795 -0.5Q785 0 785 0ZM865 0 949 -140H1685Q1686 -167 1668.5 -183.5Q1651 -200 1595 -200H1004L1146 -340H1595Q1669 -340 1714 -319Q1759 -298 1782.5 -263Q1806 -228 1815 -186Q1824 -144 1824.5 -101.5Q1825 -59 1825 -23Q1825 -11 1815 -6Q1805 -1 1795 -0.5Q1785 0 1785 0ZM1188 -209 1117 -311 1481 -671V-462Q1474 -473 1467 -473Q1460 -473 1454 -467ZM1765 150Q1809 162 1837.5 159Q1866 156 1882 142Q1898 128 1904 106.5Q1910 85 1910 60V-309L2050 -340V60Q2050 113 2027.5 146.5Q2005 180 1969 195.5Q1933 211 1893.5 210Q1854 209 1819.5 193.5Q1785 178 1765 150ZM2140 0Q2140 0 2130 -0.5Q2120 -1 2110 -6Q2100 -11 2100 -23V-769L2240 -800V-140H2320V0ZM2280 0V-140H2480L2527 0ZM2524 0Q2478 0 2439 -23Q2400 -46 2376.5 -85Q2353 -124 2353 -170Q2353 -217 2376.5 -255.5Q2400 -294 2439 -317Q2478 -340 2525 -340Q2571 -340 2609 -317Q2647 -294 2670 -255.5Q2693 -217 2693 -170Q2693 -123 2670 -84.5Q2647 -46 2609 -23Q2571 0 2524 0ZM2524 -140Q2537 -140 2545 -148.5Q2553 -157 2553 -170Q2553 -183 2545 -191.5Q2537 -200 2524 -200Q2511 -200 2502 -191.5Q2493 -183 2493 -170Q2493 -157 2502 -148.5Q2511 -140 2524 -140ZM3174 -242Q3150 -242 3133 -259Q3116 -276 3116 -300Q3116 -324 3133 -341Q3150 -358 3174 -358Q3198 -358 3215 -341Q3232 -324 3232 -300Q3232 -276 3215 -259Q3198 -242 3174 -242ZM3001 -242Q2977 -242 2960 -259Q2943 -276 2943 -300Q2943 -324 2960 -341Q2977 -358 3001 -358Q3025 -358 3042 -341Q3059 -324 3059 -300Q3059 -276 3042 -259Q3025 -242 3001 -242ZM3241 200 3010 -203Q2970 -274 2971.5 -328Q2973 -382 3002 -422.5Q3031 -463 3071 -493Q3102 -516 3119 -534Q3136 -552 3136 -591L3475 0H3319L3122 -340Q3116 -329 3116.5 -309.5Q3117 -290 3127 -272L3396 200ZM3375 0 3305 -140H3372Q3390 -140 3410 -150Q3430 -160 3440 -180L3548 0ZM2873 200 2981 20Q2991 40 3011 50Q3031 60 3049 60H3206L3266 200ZM3747 0V-140H3893V0ZM3488 150Q3532 162 3560.5 159Q3589 156 3605 142Q3621 128 3627 106.5Q3633 85 3633 60V-309L3773 -340V60Q3773 113 3750.5 146.5Q3728 180 3692 195.5Q3656 211 3616.5 210Q3577 209 3542.5 193.5Q3508 178 3488 150ZM4218 498Q4194 498 4177 481Q4160 464 4160 440Q4160 416 4177 399Q4194 382 4218 382Q4242 382 4259 399Q4276 416 4276 440Q4276 464 4259 481Q4242 498 4218 498ZM4304 648Q4280 648 4263 631Q4246 614 4246 590Q4246 566 4263 549Q4280 532 4304 532Q4328 532 4345 549Q4362 566 4362 590Q4362 614 4345 631Q4328 648 4304 648ZM4131 648Q4107 648 4090 631Q4073 614 4073 590Q4073 566 4090 549Q4107 532 4131 532Q4155 532 4172 549Q4189 566 4189 590Q4189 614 4172 631Q4155 648 4131 648ZM3853 0V-140H3933V-309L4073 -340V-140H4133V-359L4273 -390V-140H4333V-409L4473 -440V-140H4593V0ZM4656 -92Q4632 -92 4615 -109Q4598 -126 4598 -150Q4598 -174 4615 -191Q4632 -208 4656 -208Q4680 -208 4697 -191Q4714 -174 4714 -150Q4714 -126 4697 -109Q4680 -92 4656 -92ZM4553 0V-140H4633V-309L4773 -340V-23Q4773 -11 4763 -6Q4753 -1 4743 -0.5Q4733 0 4733 0Z';
const WM_VB = '25 -800 4748 1448';
function wordmark(cls) {
  /* نص حي بخط Reem Kufi Bold المحمّل محليًا — المتصفح بيعمل الوصلات بنفسه */
  return '<b class="wm ' + (cls || '') + '">بشري ماركت</b>';
}

/* حالة فاضية: رسمة بأسلوب الهوية + عنوان + سطر توضيحي */
function emptyState(kind, title, sub) {
  const ico = { search: ICO.search, cart: ICO.cart, receipt: ICO.receipt, bike: ICO.bike,
                offline: ICO.wifioff, box: ICO.pkg, clock: ICO.clock }[kind] || ICO.pkg;
  return '<div class="empty"><div class="empty-art">' + ico + '</div><b>' + esc(title) + '</b>' +
         (sub ? '<span>' + esc(sub) + '</span>' : '') + '</div>';
}

const _I = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + d + '</svg>';
const ICO = {
  cart: _I('<path d="M2.8 3.6h2.5l2.2 10.6a2 2 0 0 0 2 1.6h8.1a2 2 0 0 0 2-1.6l1.5-7.2H6"/><circle cx="9.8" cy="19.6" r="1.6"/><circle cx="17.4" cy="19.6" r="1.6"/>'),
  bag: _I('<path d="M4.6 8h14.8l-1.1 11.4a2 2 0 0 1-2 1.8H7.7a2 2 0 0 1-2-1.8z"/><path d="M9 8V6.2a3 3 0 0 1 6 0V8"/>'),
  bike: _I('<circle cx="5.6" cy="17.4" r="3.2"/><circle cx="18.4" cy="17.4" r="3.2"/><path d="M8.8 17.4h5.9l-2.3-6.6H8.2"/><path d="M12.4 10.8 15 5.6h3.4"/><path d="M9 5.6h3.6"/>'),
  receipt: _I('<path d="M6 3.2h12v17.6l-3-1.9-3 1.9-3-1.9-3 1.9z"/><path d="M9 8.4h6"/><path d="M9 12.2h6"/>'),
  chart: _I('<path d="M3.6 20.4h16.8"/><path d="M7 20.4v-6.2"/><path d="M12 20.4V9.6"/><path d="M17 20.4V5.4"/>'),
  repeat: _I('<path d="M4.4 12a7.6 7.6 0 0 1 13-5.4l2 2"/><path d="M19.4 4.4v4.4H15"/><path d="M19.6 12a7.6 7.6 0 0 1-13 5.4l-2-2"/><path d="M4.6 19.6v-4.4H9"/>'),
  truck: _I('<path d="M2.6 6.4h11.2v9.8H2.6z"/><path d="M13.8 9.8h3.9l3.7 3.8v2.6h-7.6"/><circle cx="6.6" cy="18.4" r="1.8"/><circle cx="17.4" cy="18.4" r="1.8"/>'),
  pin: _I('<path d="M12 21c0-4.8 6.8-6.6 6.8-11.2A6.8 6.8 0 0 0 5.2 9.8C5.2 14.4 12 16.2 12 21z"/><circle cx="12" cy="9.6" r="2.5"/>'),
  note: _I('<path d="M4.4 19.6h4L20 8a2.2 2.2 0 0 0-3.1-3.1L5.3 16.5z"/><path d="M14.4 6.4 17.6 9.6"/>'),
  lock: _I('<rect x="4.6" y="10.2" width="14.8" height="10.2" rx="2.8"/><path d="M8 10.2V7.8a4 4 0 0 1 8 0v2.4"/>'),
  search: _I('<circle cx="10.8" cy="10.8" r="6.6"/><path d="M19.6 19.6 15.3 15.3"/>'),
  pkg: _I('<path d="M12 2.8 20.6 7.4v9.2L12 21.2 3.4 16.6V7.4z"/><path d="M3.4 7.4 12 12l8.6-4.6"/><path d="M12 12v9.2"/>'),
  wifioff: _I('<path d="M3.2 8.4a15.6 15.6 0 0 1 17.6 0"/><path d="M6.6 12.2a10.8 10.8 0 0 1 10.8 0"/><path d="M9.8 15.8a5.8 5.8 0 0 1 4.4 0"/><circle cx="12" cy="19.2" r="1.2" fill="currentColor" stroke="none"/><path d="M3.4 3.4 20.6 20.6"/>'),
  check: _I('<path d="M4.6 12.6 9.6 17.6 19.4 6.6"/>'),
  plus: _I('<path d="M12 5.2v13.6"/><path d="M5.2 12h13.6"/>'),
  minus: _I('<path d="M5.2 12h13.6"/>'),
  trash: _I('<path d="M4.6 6.8h14.8"/><path d="M9.4 6.8V4.6h5.2v2.2"/><path d="M6.6 6.8 7.6 20a1.6 1.6 0 0 0 1.6 1.4h5.6a1.6 1.6 0 0 0 1.6-1.4l1-13.2"/>'),
  clock: _I('<circle cx="12" cy="12" r="8.6"/><path d="M12 7.2V12l3.2 2"/>'),
  user: _I('<circle cx="12" cy="8.4" r="3.8"/><path d="M4.8 20.4a7.2 7.2 0 0 1 14.4 0"/>'),
  phone: _I('<path d="M7.2 3.6 9.6 8 7.9 9.9a12 12 0 0 0 6.2 6.2L16 14.4l4.4 2.4-1 3a1.8 1.8 0 0 1-2 1.2A16.6 16.6 0 0 1 3 6.6a1.8 1.8 0 0 1 1.2-2z"/>'),
  arrowL: _I('<path d="M19 12H5"/><path d="M11 6 5 12l6 6"/>'),
  alert: _I('<path d="M12 3.6 21.2 20H2.8z"/><path d="M12 9.6v4.4"/><circle cx="12" cy="17.2" r="1" fill="currentColor" stroke="none"/>'),
  refresh: _I('<path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4.4V10h-5.6"/>'),
  copy: _I('<rect x="8.6" y="8.6" width="11.8" height="11.8" rx="2.4"/><path d="M15.4 8.6V6.2a2.4 2.4 0 0 0-2.4-2.4H6.2a2.4 2.4 0 0 0-2.4 2.4v6.8a2.4 2.4 0 0 0 2.4 2.4h2.4"/>'),
  home: _I('<path d="M3.6 10.4 12 3.6l8.4 6.8v9.2a1.6 1.6 0 0 1-1.6 1.6H5.2a1.6 1.6 0 0 1-1.6-1.6z"/><path d="M9.4 21.2v-6.4h5.2v6.4"/>'),
  star: _I('<path d="M12 3.4 14.7 9l6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.9 9.3 9z"/>'),
  cup: _I('<path d="M5 8.4h11v5.2a4.6 4.6 0 0 1-4.6 4.6H9.6A4.6 4.6 0 0 1 5 13.6z"/><path d="M16 9.6h1.6a2.4 2.4 0 0 1 0 4.8H16"/><path d="M4 20.4h14"/>')
};


/* رسومات الأقسام — خطوط بسيطة بنفس باليتة العلامة */
const ART = {
  'بقالة': '<path d="M5.8 8.4h12.4l-1 11.2a1.6 1.6 0 0 1-1.6 1.4H8.4a1.6 1.6 0 0 1-1.6-1.4z"/><path d="M9.2 8.4V6.6a2.8 2.8 0 0 1 5.6 0v1.8"/><path d="M9.6 13.2h4.8"/>',
  'ألبان وأجبان': '<path d="M9.2 3.2h5.6v2.6l2 4.2v10.4a1.4 1.4 0 0 1-1.4 1.4H8.6a1.4 1.4 0 0 1-1.4-1.4V10l2-4.2z"/><path d="M9.2 3.2h5.6"/><path d="M7.2 12.2h9.6"/>',
  'تلاجات': '<rect x="6.2" y="2.8" width="11.6" height="18.4" rx="2.4"/><path d="M6.2 9.4h11.6"/><path d="M9.2 5.6v2.2M9.2 11.8v2.6"/>',
  'مخبوزات': '<path d="M4.4 12.4c0-3.4 3.4-6.4 7.6-6.4s7.6 3 7.6 6.4v5.8a1.8 1.8 0 0 1-1.8 1.8H6.2a1.8 1.8 0 0 1-1.8-1.8z"/><path d="M8.4 10.4c1.2 1 2.6 1.4 3.6 1.4s2.4-.4 3.6-1.4"/>',
  'مجمدات': '<path d="M12 3v18"/><path d="M4.2 7.5 19.8 16.5"/><path d="M19.8 7.5 4.2 16.5"/><path d="M9.4 5.6 12 8.2l2.6-2.6M9.4 18.4 12 15.8l2.6 2.6"/>',
  'لحوم ودواجن': '<ellipse cx="14.2" cy="9.4" rx="4.1" ry="5" transform="rotate(-38 14.2 9.4)"/><path d="M10.9 13.1 6.9 17.1"/><circle cx="5.9" cy="18.1" r="1.7"/><circle cx="7.9" cy="20.1" r="1.7"/>',
  'خضار وفاكهة': '<path d="M12 8.2c2.9-3 6.8-2 6.8 2 0 4-3.9 8.6-6.8 8.6S5.2 14.2 5.2 10.2c0-4 3.9-5 6.8-2z"/><path d="M12 8.2V5.2"/><path d="M12 5.2c1-1.9 3-1.9 4-1"/>',
  'مشروبات': '<path d="M8.2 3.4h7.6l-1 5.6a4.6 4.6 0 0 1-5.6 0z"/><path d="M12 13.4v7"/><path d="M9.4 20.4h5.2"/>',
  'مياه': '<path d="M10 3.2h4v2.4l1.2 2.2v11.6a1.6 1.6 0 0 1-1.6 1.6h-3.2a1.6 1.6 0 0 1-1.6-1.6V7.8L10 5.6z"/><path d="M10 3.2h4"/><circle cx="12" cy="13.6" r="1"/>',
  'سناكس': '<path d="M7.6 5.6 9 3.4l1.6 2 1.4-2 1.4 2 1.6-2 1.4 2.2-1.2 14.4a1.5 1.5 0 0 1-1.5 1.3H9.3a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M9.4 11.6c1.7.9 3.5.9 5.2 0"/><path d="M10.6 15.4h2.8"/>',
  'بسكوت وحلويات': '<circle cx="12" cy="12" r="7.6"/><circle cx="9.6" cy="10" r=".9"/><circle cx="14" cy="9.6" r=".9"/><circle cx="11" cy="14.6" r=".9"/><circle cx="14.8" cy="14" r=".9"/>',
  'سلطات وميكسات': '<path d="M4.6 11.4h14.8a7.4 7.4 0 0 1-7.4 7.6 7.4 7.4 0 0 1-7.4-7.6z"/><path d="M9.4 11.4c0-2.4 1.2-4 2.6-5.2 1.4 1.2 2.6 2.8 2.6 5.2"/><path d="M8.6 21.4h6.8"/>',
  'منظفات': '<path d="M9.2 8.4h5.6v11.2a1.4 1.4 0 0 1-1.4 1.4h-2.8a1.4 1.4 0 0 1-1.4-1.4z"/><path d="M10.4 8.4V5.2h3.2v3.2"/><path d="M15.8 6.4h4.2"/><path d="M18 6.4v3.2"/><path d="M11 12.4h2"/>',
  'عناية شخصية': '<path d="M9.6 10.4h4.8v8.2a1.6 1.6 0 0 1-1.6 1.6h-1.6a1.6 1.6 0 0 1-1.6-1.6z"/><path d="M10.8 10.4V7.6h2.4v2.8"/><path d="M12 7.6V5.2h3.2"/><path d="M15.2 5.2v2"/>',
  'ورقيات ومستلزمات منزلية': '<ellipse cx="12" cy="12" rx="4.8" ry="7.8"/><ellipse cx="12" cy="12" rx="1.9" ry="2.9"/>',
  'مستلزمات أطفال': '<path d="M10 8.4h4v2.8l1 2v6.4a1.4 1.4 0 0 1-1.4 1.4h-3.2a1.4 1.4 0 0 1-1.4-1.4v-6.4l1-2z"/><path d="M12 8.4V6.6"/><circle cx="12" cy="4.8" r="1.6"/>',
  'معلبات': '<rect x="6.4" y="4.2" width="11.2" height="15.6" rx="2.2"/><path d="M6.4 8.2h11.2M6.4 15.8h11.2"/><path d="M10.4 12h3.2"/>',
  'سجائر': '<rect x="4.6" y="12.4" width="14.8" height="4.6" rx="2.3"/><rect x="7.2" y="7.2" width="9.6" height="4.6" rx="2.3"/><path d="M16.4 4.2c1.4.6 1.4 2 0 2.6"/>'
};
function catArt(cat) {
  const body = ART[cat] || ART['بقالة'];
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>';
}

/* ===== صور الأصناف: images/products/p-<id>.webp — ولو الملف مش موجود بترجع الرسمة ===== */
function imgSrc(p) {
  // اسم الصورة من عمود img في الداتابيز — ثابت ومش متعلق بشكل المعرّف
  if (p.img) return 'images/products/' + encodeURIComponent(String(p.img)) + '.webp';
  // احتياطي للنسخة المحلية اللي معرّفاتها p-1..p-194
  const id = String(p.id || '').replace(/^p-/, '');
  return 'images/products/p-' + encodeURIComponent(id) + '.webp';
}
document.addEventListener('error', e => {
  const el = e.target;
  if (el && el.tagName === 'IMG' && el.classList && el.classList.contains('pimg-i')) {
    const host = el.parentElement;
    el.remove();
    if (host && !host.querySelector('.ph-icon')) {
      const ph = document.createElement('span');
      ph.className = 'ph-icon';
      ph.innerHTML = ICO.pkg;
      host.appendChild(ph);
    }
  }
}, true);
document.addEventListener('load', e => {
  const el = e.target;
  if (el && el.tagName === 'IMG' && el.classList && el.classList.contains('pimg-i')) el.classList.add('in');
}, true);

/* الأرقام العربية (٠-٩) والفارسية (۰-۹) بتتحول للاتيني قبل أي تنضيف.
   من غير كده أي حد بيكتب على كيبورد عربي مش يقدر يطلب ولا يتابع طلبه. */
function arDigits(v) {
  return String(v == null ? '' : v)
    .replace(/[\u0660-\u0669]/g, c => String(c.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, c => String(c.charCodeAt(0) - 0x06F0));
}
function digitsOnly(v) { return arDigits(v).replace(/[^0-9]/g, ''); }

/* الأرقام اللي بتتعرض للعميل: من بيانات المحل، وإلا الافتراضي */
function complaintsPhone() { return digitsOnly(SET.complaints_phone || COMPLAINTS_PHONE_DEFAULT); }
function whatsappPhone() { return digitsOnly(SET.whatsapp_phone || WHATSAPP_PHONE_DEFAULT); }
/* عرض الرقم بأرقام عربية زي باقي التطبيق */
function arNum(v) { return String(v == null ? '' : v).replace(/[0-9]/g, d => String.fromCharCode(0x0660 + Number(d))); }
/* وقت الختمة بصيغة عربية بتوقيت القاهرة — الكاشير بيقول للعميل إمتى اتختم */
function arTime(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('ar-EG', { hour: 'numeric', minute: '2-digit', timeZone: 'Africa/Cairo' });
  } catch (e) { return ''; }
}
function arDay(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', timeZone: 'Africa/Cairo' });
  } catch (e) { return ''; }
}

function complaintsRow(label) {
  const ph = complaintsPhone();
  if (!ph) return '';
  return `<div class="lrow"><span>${esc(label || 'للشكاوي')}</span><b><a href="tel:${esc(ph)}" dir="ltr" style="color:inherit;text-decoration:none;border-bottom:1px dotted currentColor"><span class="phnum">${esc(ph)}</span></a></b></div>`;
}

function normAr(t) {
  return String(t || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ').trim().toLowerCase();
}

/* مسودة الطلب: الاسم والتليفون والعنوان والملاحظة بيتحفظوا أول ما تتكتب،
   فإعادة تحميل في نص الطلب مش بتضيّعهم. بتتمسح بعد ما الطلب يتم. */
const DRAFT_KEY = 'beshry_draft';
function loadDraftFields() {
  try { const o = JSON.parse(localStorage.getItem(DRAFT_KEY) || '{}'); return o && typeof o === 'object' ? o : {}; }
  catch (e) { return {}; }
}
function saveDraftFields() {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({
      name: (($('#cName') || {}).value || ''),
      phone: (($('#cPhone') || {}).value || ''),
      address: (($('#cAddr') || {}).value || ''),
      note: (($('#cNote') || {}).value || '')
    }));
  } catch (e) {}
}
function clearDraftFields() { try { localStorage.removeItem(DRAFT_KEY); } catch (e) {} }

function saveCart() { try { localStorage.setItem('beshry_cart', JSON.stringify(cart)); } catch (e) {} }
function loadCart() { try { const r = localStorage.getItem('beshry_cart'); if (r) cart = JSON.parse(r) || []; } catch (e) { cart = []; } }

/* ===== اطلب تاني — آخر طلب محفوظ على الجهاز ===== */
function lastOrder() {
  try { return JSON.parse(localStorage.getItem('beshry_last_order') || 'null'); } catch (e) { return null; }
}
function saveLastOrder(items) {
  try { localStorage.setItem('beshry_last_order', JSON.stringify({ items: items, at: new Date().toISOString() })); } catch (e) {}
}
function againChip(prods) {
  const lo = lastOrder();
  if (!lo || !lo.items || !lo.items.length) return '';
  const live = lo.items.filter(i => prods.some(p => p.id === i.pid));
  if (!live.length) return '';
  let tot = 0, n = 0;
  live.forEach(i => { const p = prods.find(x => x.id === i.pid); tot += p.price * i.qty; n += i.qty; });
  tot = Math.round(tot * 100) / 100;
  return `<button class="qchip act" data-again="1"><span class="q-ico">${ICO.repeat}</span><span class="q-tx"><b>اطلب تاني</b><i>${qty(n)} صنف — ${money(tot)} ج.م</i></span></button>`;
}
function reorderAgain() {
  const prods = window.__PRODS || [];
  const lo = lastOrder();
  if (!lo || !lo.items || !lo.items.length) return;
  let added = 0;
  lo.items.forEach(i => {
    const p = prods.find(x => x.id === i.pid);
    if (!p) return;
    added++;
    if (cart.some(c => c.pid === p.id)) return;
    cart.push({ pid: p.id, name: p.name, price: p.price, unit: p.unit, qty: i.qty });
  });
  saveCart();
  render();
  if (added) { openCart(); toast('السلة اتجددت من آخر طلب'); }
  else toast('مفيش صنف من آخر طلب متاح دلوقتي');
}
function saveSession() {
  try {
    if (session) localStorage.setItem('beshry_session', JSON.stringify(session));
    else localStorage.removeItem('beshry_session');
  } catch (e) { console.error('saveSession failed', e && e.message); }
}
function loadSession() { try { const r = localStorage.getItem('beshry_session'); if (r) session = JSON.parse(r); } catch (e) { session = null; } }

/* الجلسة مربوطة ببصمة الكود + وقت الإصدار. أي جلسة مكتوبة بالإيد أو قديمة بتترفض. */
const SESSION_HOURS = 12;
async function sha256hex(s) {
  if (!(window.crypto && window.crypto.subtle)) return null;
  try {
    const buf = new TextEncoder().encode(s);
    const dig = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(dig)).map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) { return null; }
}
async function startSession(role, id, name, secret) {
  const issued = Date.now();
  const sig = await sha256hex([secret, role, id, issued].join('|'));
  if (!sig) return false;
  session = { role: role, id: id, name: name, issued: issued, sig: sig };
  saveSession();
  return true;
}
async function verifySession() {
  if (!session || !session.sig || !session.issued) return false;
  if (Date.now() - session.issued > SESSION_HOURS * 3600 * 1000) return false;
  let secret = null;
  if (session.role === 'supervisor') {
    secret = SET && SET.supervisor_code_hash;
  } else if (session.role === 'driver') {
    const d = await API.driver(session.id);
    if (!d || !d.active || !d.code_hash) return false;
    secret = d.code_hash;
  }
  if (!secret) return false;
  const sig = await sha256hex([secret, session.role, session.id, session.issued].join('|'));
  return !!sig && sig === session.sig;
}
function clearSession() {
  session = null; saveSession();
  try { localStorage.removeItem('beshry_sb_session'); } catch (e) {}
  try { if (typeof API !== 'undefined' && API.logout) API.logout(); } catch (e) {}
}
function cartCount() { return cart.reduce((a, i) => a + i.qty, 0); }
function cartTotal() { return Math.round(cart.reduce((a, i) => a + i.price * i.qty, 0) * 100) / 100; }

/* السجاير مستثناة من كل الخصومات ومن حساب الـ٢٠٠/٥٠٠ */
function isCigCat(cat) { return /(سجا|سجائر|cig|tobacco)/i.test(String(cat || '')); }
function prodCat(pid) {
  const p = (window.__PRODS || []).find(x => x.id === pid);
  return p ? p.cat : '';
}
function cartHasCig() { return cart.some(i => isCigCat(prodCat(i.pid))); }
function cartEligibleTotal() {
  return Math.round(cart.reduce((a, i) => a + (isCigCat(prodCat(i.pid)) ? 0 : i.price * i.qty), 0) * 100) / 100;
}

/* ===== الكوبون ===== */
function couponOff() {
  if (!coupon) return 0;
  return Math.min(cartTotal(), Math.max(0, Number(coupon.amount) || 0));
}
/* خصم أول طلب: بيتحسب على الإجمالي قبل الكوبون، ومجموع الخصمين مينزلش تحت الصفر */
function firstTierNow() {
  if (!firstEligible || !cust) return 0;
  const t = cartEligibleTotal();
  const t1min = Number(cust.first_min) || 200, t1 = Number(cust.tier1_amount) || 25;
  const t2min = Number(cust.tier2_min) || 500, t2 = Number(cust.tier2_amount) || 75;
  if (t >= t2min) return t2;
  if (t >= t1min) return t1;
  return 0;
}
function firstOffNow() { return Math.min(cartTotal(), Math.max(0, firstTierNow())); }
function cartPayable() { return Math.round(Math.max(0, cartTotal() - firstOffNow() - couponOff()) * 100) / 100; }
function hmAr(hm) {
  const m = String(hm || '').match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return hm || '';
  let h = Number(m[1]);
  const mm = m[2];
  const tail = h < 12 ? 'ص' : 'م';
  if (h === 0) h = 12; else if (h > 12) h = h - 12;
  return arNum(h) + (mm === '00' ? '' : ':' + arNum(mm)) + ' ' + tail;
}
function couponMsg(r) {
  const e = (r && r.error) || '';
  if (e === 'empty') return 'اكتب كود الكوبون الأول.';
  if (e === 'not-found') return 'الكود غلط — اتأكد من الحروف والأرقام.';
  if (e === 'off') return 'الكوبون مقفول دلوقتي.';
  if (e === 'closed') return 'الكوبون شغال من ' + hmAr(r.from) + ' لحد ' + hmAr(r.to) + ' بس.';
  if (e === 'used') return 'الكوبون اتستخدم من الجهاز ده قبل كده.';
  if (e === 'order-locked') return 'الطلب اتقفل — مش ينفع يتضاف له خصم.';
  if (e === 'no-eligible') return 'الكوبون ما بيتطبقش على السجاير — السلة مفيهاش حاجة تانية.';
  return 'الكوبون مش اتطبق — جرّب تاني.';
}

/* ===== رقم العميل + خصم أول طلب =====
   الرقم بيتاخد أول مرة الجهاز يفتح التطبيق، وخصم أول طلب بيتحقق قبل الطلب
   وبيتطبق بعده بدالة منفصلة (زي الكوبون) عشان order_create ما تتلمسش. */
async function refreshCustomer() {
  if (window.__LOCAL) { cust = null; firstEligible = false; firstOff = 0; return; }
  try {
    const r = await API.customerOpen();
    if (r && r.ok) cust = r;
  } catch (e) {}
  try {
    const f = await API.firstOrderCheck(cartEligibleTotal());
    firstEligible = !!(f && f.ok && f.eligible);
  } catch (e) { firstEligible = false; }
  firstOff = firstTierNow();
}

/* رقم العميل على الرئيسية — والعميل اللي رقمه رقم الهدية بيشوف هديته */
function custBanner() {
  /* مفيش سطر رقم عميل ولا تكرار للعدّاد — العدّاد فوق لوحده */
  if (!cust) return '';
  const gift = Number(cust.gift_amount) || 0;
  if (gift > 0) {
    return `<div class="gift-banner">
      <b>إنت العميل رقم ${arNum(cust.no)} في بشري</b>
      <span>هديتك ${money(gift)} ج.م مستنياك في المحل — قول للكاشير إنك رقم ${arNum(cust.no)}.</span>
    </div>`;
  }
  return '';
}

/* سطر العروض: قبل الحملة بنقول إمتى بتبدأ، وبعدها بنقول إنها خلصت */
function promoNote() {
  if (!cust || cust.promo_open || cust.streak_active) return '';
  const start = String(cust.campaign_start || '');
  if (!start) return '';
  const today = new Date().toISOString().slice(0, 10);
  if (start > today) return `<div class="cust-no promo">عروض الافتتاح بتبدأ ${arDay(start + 'T00:00:00')} — خصم أول طلب وسلسلة ٧ أيام</div>`;
  return `<div class="cust-no promo">حملة العروض خلصت — شكرًا لكل اللي شارك</div>`;
}

/* عدّاد السلسلة: «إنت في يوم ٣ من ٧» */
function streakChip() {
  /* العدّاد بقى كارت كامل فوق، فمش بنكرر السطر تحت */
  return '';
  if (!cust || !cust.promo_open) return '';
  const d = Number(cust.streak) || 0, max = Number(cust.streak_days) || 7;
  if (d <= 0) return '';
  const left = Math.max(0, max - d);
  return `<div class="cust-no streak">إنت في يوم <b>${arNum(d)}</b> من ${arNum(max)}` +
    (left > 0 ? ` — فاضل ${arNum(left)} يوم وتاخد خصم ${money(cust.streak_amount || 50)} ج.م` : '') + '</div>';
}

/* سعر العرض بيظهر بس لو موجود وفعليًا أقل من السعر — غير كده مفيش بادج ولا سعر مشطوب */
/* ===== بانر رأس السنة: الشجرة + عروض الحملة =====
   بيظهر من ٣١ ديسمبر لحد ١٠ يناير وبعدها بيختفي لوحده.
   تاريخ آخر يوم بيتاخد من حملة القاعدة نفسها (campaign_end) عشان
   مايبقاش في التطبيق تاريخين مختلفين لو الحملة اتمدت أو قصرت. */
const NY_START = '2026-12-31';
const NY_LAST = '2027-01-10';
const NY_TREE = `<svg class="ny-tree" viewBox="0 0 128 172" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="شجرة كريسمس بهوية بشري ماركت">
  <defs>
    <linearGradient id="nyGold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#FFC928"/>
      <stop offset="1" stop-color="#D9A514"/>
    </linearGradient>
    <radialGradient id="nyGlow" cx="50%" cy="42%" r="52%">
      <stop offset="0" stop-color="#FFC928" stop-opacity=".20"/>
      <stop offset="1" stop-color="#FFC928" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <circle cx="64" cy="88" r="60" fill="url(#nyGlow)"/>
  <path d="M64 9 L66.7 16.3 L74.5 16.6 L68.4 21.4 L70.5 28.9 L64 24.6 L57.5 28.9 L59.6 21.4 L53.5 16.6 L61.3 16.3 Z" fill="url(#nyGold)"/>
  <path d="M64 33 L46 73 L82 73 Z" fill="#0C3445" stroke="url(#nyGold)" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M64 57 L38 105 L90 105 Z" fill="#0C3445" stroke="url(#nyGold)" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M64 87 L28 139 L100 139 Z" fill="#0C3445" stroke="url(#nyGold)" stroke-width="2.4" stroke-linejoin="round"/>
  <rect x="57" y="139" width="14" height="13" rx="2.5" fill="#7A5C0A"/>
  <path d="M42 155 H86" stroke="url(#nyGold)" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>
  <g fill="#FFC928">
    <circle cx="56" cy="65" r="2.7"/>
    <circle cx="72" cy="69" r="2.3"/>
    <circle cx="48" cy="96" r="2.7"/>
    <circle cx="80" cy="93" r="2.3"/>
    <circle cx="64" cy="99" r="2.2"/>
    <circle cx="41" cy="129" r="2.7"/>
    <circle cx="88" cy="127" r="2.3"/>
    <circle cx="64" cy="121" r="2.2"/>
  </g>
  <g fill="#F8F7F2" opacity=".9">
    <circle cx="64" cy="47" r="1.6"/>
    <circle cx="60" cy="82" r="1.6"/>
    <circle cx="68" cy="112" r="1.6"/>
  </g>
</svg>`;
function nyOn() {
  const t = new Date().toISOString().slice(0, 10);
  return t >= NY_START && t <= NY_LAST;
}
function nyBanner() {
  if (!nyOn()) return '';
  const end = String((cust && cust.campaign_end) || '');
  const endTxt = end ? arDay(end + 'T00:00:00') : '';
  const sub = (endTxt
    ? 'عروض الافتتاح مستمرة لحد ' + endTxt + ' — '
    : 'عروض الافتتاح مستمرة — ')
    + '٢٥ ج.م على أوردر ٢٠٠+ و٧٥ ج.م على ٥٠٠+.';
  return `<div class="ny-banner">
    <div class="ny-txt">
      <span class="ny-kicker">بشري ماركت · رأس السنة</span>
      <div class="ny-title">كل سنة وإنت طيب</div>
      <div class="ny-sub">${sub}</div>
      <div class="ny-chips"><span class="ny-chip">توصيل مجاني</span><span class="ny-chip">سلسلة ٧ أيام</span></div>
      <div class="ny-note">أول أوردر من التطبيق · السجاير مستبعدة</div>
    </div>
    <span class="ny-tree-wrap">${NY_TREE}</span>
  </div>`;
}

function offerOf(p) {
  const pr = Number(p && p.price) || 0;
  const of = (p && p.offer_price != null && p.offer_price !== '') ? Number(p.offer_price) : null;
  return (of != null && isFinite(of) && of > 0 && of < pr) ? of : null;
}
/* «السعر عند الطلب»: صنف من غير سعر (price = 0). بيظهر للعميل بس لو فلاج
   BESHRY_FLAGS.priceOnRequest مفتوح؛ غير كده الصنف مخفي زي ما هو. */
function isPor(p) { return porOn() && !(Number(p && p.price) > 0); }
function askPriceLink(p) {
  const nm = String((p && p.name) || '');
  const un = String((p && p.unit) || '');
  return waChat(whatsappPhone(), 'السلام عليكم، عايز أعرف سعر: ' + nm + (un ? ' (' + un + ')' : ''));
}
function priceHtml(p, compact) {
  if (isPor(p)) return '<span class="price por">السعر عند الطلب</span>';
  const of = offerOf(p);
  if (of == null) return `<span class="price">${money(p.price)} <small>ج.م</small></span>`;
  /* على الكارت المساحة ضيقة: السعر الجديد فوق، والسعر القديم والبادج تحته */
  if (compact) {
    return `<span class="pblock"><span class="price">${money(of)} <small>ج.م</small></span>` +
           `<span class="poldrow"><span class="price-old">${money(p.price)}</span><span class="badge-offer">عرض</span></span></span>`;
  }
  return `<span class="price">${money(of)} <small>ج.م</small></span>` +
         `<span class="price-old">${money(p.price)}</span><span class="badge-offer">عرض</span>`;
}
function myOrders() { try { const a = JSON.parse(localStorage.getItem('beshry_my_orders') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
function rememberOrder(o) {
  const a = myOrders().filter(x => x.code !== o.code);
  a.unshift(o);
  try { localStorage.setItem('beshry_my_orders', JSON.stringify(a.slice(0, 20))); } catch (e) {}
}

/* ===== سكاي لاين إسكندرية — SVG بسيط، كحلي أفتح درجة، تباين منخفض جدًا ===== */
/* سكايلاين القاهرة — ٣ طبقات: بعيد/وسط/قريب، تدرجات كحلي، حبش، ونور ناعم من النص.
   كله SVG مضمّن (مفيش صورة تتحمل) وحجمه ~2 كيلو. */
const SKYLINE = `<svg class="skyline" viewBox="0 0 390 74" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="sk-far" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0E3A4C" stop-opacity=".42"/><stop offset="1" stop-color="#0A2A38" stop-opacity=".42"/>
    </linearGradient>
    <linearGradient id="sk-mid" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#0A2E3D"/><stop offset="1" stop-color="#07222E"/>
    </linearGradient>
    <linearGradient id="sk-near" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#08202B"/><stop offset="1" stop-color="#061B29"/>
    </linearGradient>
    <radialGradient id="sk-glow" cx="50%" cy="8%" r="62%">
      <stop offset="0" stop-color="#D9A514" stop-opacity=".12"/><stop offset="1" stop-color="#D9A514" stop-opacity="0"/>
    </radialGradient>
    <filter id="sk-grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="matrix" values="0 0 0 0 .82 0 0 0 0 .84 0 0 0 0 .88 0 0 0 .07 0"/></filter>
  </defs>
  <rect width="390" height="74" fill="url(#sk-glow)"/>
  <g fill="url(#sk-far)">
    <rect x="0" y="46" width="30" height="28"/><rect x="30" y="40" width="22" height="34"/>
    <rect x="58" y="50" width="34" height="24"/><rect x="96" y="44" width="18" height="30"/>
    <rect x="120" y="52" width="40" height="22"/><rect x="166" y="42" width="26" height="32"/>
    <rect x="198" y="48" width="34" height="26"/><rect x="238" y="38" width="20" height="36"/>
    <rect x="264" y="50" width="44" height="24"/><rect x="314" y="44" width="26" height="30"/>
    <rect x="346" y="52" width="44" height="22"/>
    <path d="M118 44l4-10 4 10z"/><path d="M236 38l4-9 4 9z"/>
  </g>
  <g fill="url(#sk-mid)">
    <rect x="0" y="58" width="24" height="16"/><rect x="24" y="52" width="20" height="22"/>
    <rect x="44" y="60" width="28" height="14"/>
    <rect x="76" y="34" width="6" height="40"/><rect x="72" y="50" width="14" height="3"/><path d="M79 24l5 10H74z"/>
    <path d="M98 62a12 11 0 0 1 24 0z"/><rect x="98" y="62" width="24" height="12"/><rect x="108" y="48" width="4" height="6"/>
    <rect x="128" y="56" width="24" height="18"/><rect x="152" y="62" width="18" height="12"/>
    <rect x="170" y="54" width="28" height="20"/><rect x="198" y="60" width="22" height="14"/>
    <rect x="226" y="42" width="5" height="32"/><rect x="222" y="56" width="13" height="3"/><path d="M228.5 34l4 8h-8z"/>
    <rect x="236" y="58" width="26" height="16"/><rect x="262" y="62" width="20" height="12"/>
    <rect x="284" y="52" width="30" height="22"/><rect x="314" y="58" width="34" height="16"/>
    <rect x="348" y="54" width="42" height="20"/>
  </g>
  <g fill="url(#sk-near)">
    <path d="M268 74v-6h84v6z"/>
    <path d="M274 68v-7h72v7z"/>
    <rect x="280" y="57" width="7" height="4"/><rect x="293" y="57" width="7" height="4"/>
    <rect x="306" y="57" width="7" height="4"/><rect x="319" y="57" width="7" height="4"/>
    <rect x="332" y="57" width="7" height="4"/>
    <rect x="0" y="70" width="390" height="4"/>
    <rect x="0" y="68" width="390" height="2" opacity=".7"/>
  </g>
  <rect width="390" height="74" filter="url(#sk-grain)" opacity=".3"/>
</svg>`;

function hdrSkyline() { return SKYLINE; }

function go(r, fromPop) {
  if (r !== route) seenOrders = null;
  route = r; render(); window.scrollTo(0, 0);
  if (r === 'sup' || r === 'drv') startPolling(); else stopPolling();
  /* كل تنقل بيتسجل في تاريخ المتصفح، فالرجوع بيرجع للشاشة اللي قبلها
     بدل ما يقفل التطبيق (على أندرويد الرجوع إيماءة نظام). */
  if (!fromPop) { try { history.pushState({ r: r }, '', '#' + r); } catch (e) {} }
}
window.addEventListener('popstate', function (e) {
  /* الرجوع بيقفل الشيت اللي مفتوح الأول (مراجعة → سلة → الشاشة) */
  if (reviewOpen) { reviewOpen = false; paintCartSheet(); return; }
  if (cartOpen) { closeCart(true); return; }
  const r = (e.state && e.state.r) || 'cust';
  go(r, true);
});

function storageError(e) {
  const code = (e && e.message) || 'storage-error';
  const map = {
    'storage-corrupt': 'البيانات المحفوظة على الجهاز ده تالفة. مش بنمسحها لوحدنا عشان منضيّعش طلبات.',
    'storage-unavailable': 'المتصفح مش بيسمح بالحفظ على الجهاز ده (وضع تصفح خاص مثلاً).',
    'storage-write-failed': 'الجهاز رفض يحفظ البيانات — يمكن المساحة كاملة.'
  };
  document.getElementById('app').innerHTML =
    '<div class="wrap narrow"><div class="card" style="margin-top:20px">' +
    '<h1 class="q">مش قادرين نفتح البيانات</h1>' +
    '<p class="sub">' + esc(map[code] || 'حصلت مشكلة في تخزين الجهاز.') + '</p>' +
    '<p class="tiny">كود المشكلة: ' + esc(code) + '</p>' +
    '<button class="btn primary wide" id="errExport" style="margin-top:12px">حاول تصدير نسخة JSON</button>' +
    '<button class="btn wide" id="errReload" style="margin-top:10px">إعادة تحميل</button>' +
    '</div></div>';
  const ex = document.getElementById('errExport');
  if (ex) ex.onclick = async function () {
    try {
      const raw = localStorage.getItem('beshry_app_v4') || '';
      if (!raw) { toast('مفيش بيانات محفوظة تتصدّر'); return; }
      const blob = new Blob([raw], { type: 'application/json' });
      const a2 = document.createElement('a');
      a2.href = URL.createObjectURL(blob);
      a2.download = 'beshry-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      a2.click();
    } catch (err) { toast('التصدير فشل'); }
  };
  const rl = document.getElementById('errReload');
  if (rl) rl.onclick = function () { location.reload(); };
  if (!window.__onlineHooked) {
    window.__onlineHooked = true;
    window.addEventListener('online', function () {
      /* رجع النت: بنعيد المحاولة لوحدنا بدل ما المستخدم يدوس */
      if (window.__LOCAL || document.querySelector('.off-card')) setTimeout(function () { location.reload(); }, 600);
    });
  }
}

/* ============================================================
   الشاشات
   ============================================================ */
function toast(msg, kind) {
  let box = document.getElementById('toastBox');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toastBox';
    document.body.appendChild(box);
  }
  while (box.children.length >= 2) box.removeChild(box.firstChild);
  const el = document.createElement('div');
  el.className = 'toast' + (kind === 'err' ? ' err' : '');
  el.textContent = msg;
  box.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 400); }, 3600);
}

/* ---------- مودال السر اللي بيظهر مرة واحدة ----------
   الكود المؤقت وكود الاسترجاع بيظهروا مرة واحدة بس. ممنوع يبقوا توست بيختفي:
   مفيش timer، مفيش إغلاق بالضغط برة، بيتقفل بس بزرار «حفظته». */
function showOnceCode(opt) {
  const old = document.getElementById('onceM');
  if (old) old.remove();
  const m = document.createElement('div');
  m.id = 'onceM';
  m.className = 'oncem';
  m.innerHTML = `
    <div class="oncem-card" role="dialog" aria-modal="true" aria-labelledby="onceTitle">
      <h2 class="oncem-title" id="onceTitle">${esc(opt.title || 'الكود')}</h2>
      <p class="oncem-sub">${esc(opt.sub || '')}</p>
      <div class="oncem-code" id="onceCode" dir="ltr">${esc(opt.code)}</div>
      <button class="btn wide" id="onceCopy" type="button">انسخه</button>
      <p class="oncem-warn">${esc(opt.warn || 'الكود ده مش هيظهر تاني.')}</p>
      <button class="btn primary wide" id="onceOk" type="button">حفظته</button>
    </div>`;
  document.body.appendChild(m);
  const codeEl = m.querySelector('#onceCode');
  const copyBtn = m.querySelector('#onceCopy');
  copyBtn.onclick = async function () {
    try {
      await navigator.clipboard.writeText(opt.code);
      copyBtn.textContent = 'اتنسخ ✓';
    } catch (e) {
      /* مفيش نسخ تلقائي: بنحدد الكود نفسه، مبنحطوش في توست */
      try {
        const r = document.createRange(); r.selectNodeContents(codeEl);
        const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      } catch (e2) {}
      copyBtn.textContent = 'الكود محدد — اضغط عليه مطول وانسخه';
    }
  };
  m.querySelector('#onceOk').onclick = function () {
    m.remove();
    if (typeof opt.onDone === 'function') opt.onDone();
  };
  return m;
}

function freeChip() {
  if (SET.free_delivery !== 'on') return '';
  const until = SET.free_delivery_until ? new Date(SET.free_delivery_until + 'T23:59:59') : null;
  const d = until ? until.toLocaleDateString('ar-EG-u-nu-latn', { day: 'numeric', month: 'long' }) : '';
  return `<div class="qchip"><span class="q-ico">${ICO.truck}</span><span class="q-tx"><b>${esc(SET.free_delivery_note || 'التوصيل مجاني')}</b>${d ? '<i>لحد ' + d + '</i>' : ''}</span></div>`;
}

function genRecovery() {
  const al = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = '';
  const buf = new Uint8Array(12);
  if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(buf);
  else for (let i = 0; i < 12; i++) buf[i] = Math.floor(Math.random() * 256);
  for (let i = 0; i < 12; i++) out += al[buf[i] % al.length];
  return out;
}
function prettyRecovery(r) { return r.replace(/(.{4})(?=.)/g, '$1-'); }
function rand4() {
  const b = new Uint8Array(4);
  if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(b);
  else for (let i = 0; i < 4; i++) b[i] = Math.floor(Math.random() * 256);
  const n = ((b[0] << 24) >>> 0) + (b[1] << 16) + (b[2] << 8) + b[3];
  return String(1000 + (n % 9000));
}
async function genDriverCode() {
  const hashes = (await API.driverCodeHashes()).filter(Boolean).concat([SET.supervisor_code_hash].filter(Boolean));
  for (let i = 0; i < 40; i++) {
    const c = rand4();
    if (!codeProblem(c, hashes)) return c;
  }
  return '';
}
function normRecovery(v) { return String(v || '').toUpperCase().replace(/[^0-9A-Z]/g, ''); }
function codeProblem(code, hashes) {
  code = digitsOnly(code);
  if (!/^[0-9]{4}$/.test(code)) return 'الكود لازم 4 أرقام بالظبط';
  const dg = code.split('');
  if (new Set(dg).size === 1) return 'ضعيف: نفس الرقم أربع مرات';
  const seq = ['0123','1234','2345','3456','4567','5678','6789','9876','8765','7654','6543','5432','4321','3210'];
  if (seq.indexOf(code) > -1) return 'ضعيف: أرقام متسلسلة';
  if (/^(19|20)\d\d$/.test(code)) return 'ضعيف: شكله سنة';
  const phone = digitsOnly((SET && SET.shop_phone) || '');
  if (phone && phone.indexOf(code) > -1) return 'الكود ده جزء من رقم المحل';
  if ((hashes || []).indexOf(hashCode4(code)) > -1) return 'الكود ده مستخدم بالفعل';
  return '';
}

function screenCodeSet(mode) {
  const isDriver = mode === 'drvchange';
  const isChange = mode === 'change' || isDriver;
  return `
  <div class="wrap narrow">
    <button class="back" data-go="cust">‹ رجوع للأصناف</button>
    <h1 class="q">${isDriver ? 'حدد كودك' : (isChange ? 'تغيير كود المشرف' : 'حدد كود المشرف')}</h1>
    <p class="sub">4 أرقام إنت اللي بتختارها. مفيش كود جاهز في التطبيق.</p>
    <div class="card">
      <div class="field"><label>الكود الجديد</label><input id="ncA" inputmode="numeric" maxlength="4" type="password" autocomplete="new-password"></div>
      <div class="field" style="margin-top:10px"><label>تأكيد الكود</label><input id="ncB" inputmode="numeric" maxlength="4" type="password" autocomplete="new-password"></div>
      <button class="btn primary wide" id="ncSave" style="margin-top:14px">${isDriver ? 'احفظ وادخل' : 'احفظ'}</button>
    </div>
    <div class="err" id="loginErr"></div>
    <p class="tiny">مرفوض: 0000، 1111، 1234، أرقام متسلسلة، رقم المحل، أو كود مستخدم قبل كده.</p>
  </div>`;
}

function screenRecover() {
  return `
  <div class="wrap narrow">
    <button class="back" data-go="cust">‹ رجوع للأصناف</button>
    <h1 class="q">نسيت الكود؟</h1>
    <p class="sub">اكتب كود الاسترجاع اللي ظهرلك مرة واحدة وقت ما حددت كودك.</p>
    <div class="card">
      <div class="field"><label>كود الاسترجاع</label><input id="rcCode" dir="ltr" placeholder="XXXX-XXXX-XXXX" autocapitalize="characters"></div>
      <button class="btn primary wide" id="rcSave" style="margin-top:14px">تحقق</button>
    </div>
    <div class="err" id="loginErr"></div>
  </div>`;
}

function screenShowRecovery() {
  return `
  <div class="wrap narrow">
    <h1 class="q">كود الاسترجاع</h1>
    <p class="sub">صوّره أو احفظه دلوقتي — بيه ترجّع حسابك لو نسيت الكود.</p>
    <div class="card center">
      <div id="recBox" class="oncem-code rec" dir="ltr">${esc(prettyRecovery(shownRecovery))}</div>
      <button class="btn wide" id="recCopy" style="margin-top:12px">انسخه</button>
      <p class="oncem-warn">الكود ده مش هيظهر تاني. متسيبش الشاشة قبل ما تحفظه.</p>
    </div>
    <button class="btn primary wide" id="recOk" style="margin-top:14px">حفظته — كمّل</button>
    <p class="tiny">لو ضاع الكود والاسترجاع، مفيش طريق من التطبيق — إعادة التعيين بتتعمل من قاعدة البيانات (Supabase) وبتضيّع الطلبات والطيارين معاها.</p>
  </div>`;
}

function screenLogin() {
  if (loginMode === 'setup') return screenCodeSet('setup');
  if (loginMode === 'change') return screenCodeSet('change');
  if (loginMode === 'drvchange') return screenCodeSet('drvchange');
  if (loginMode === 'recover') return screenRecover();
  if (loginMode === 'showrec') return screenShowRecovery();
  if (!SET.supervisor_code_hash) return screenCodeSet('setup');
  return `
  <div class="wrap narrow center">
    <button class="back" data-go="cust">‹ رجوع للأصناف</button>
    <h1 class="q">دخول الإدارة</h1>
    <p class="sub">اكتب الكود بتاعك — 4 أرقام</p>
    <div class="pin">${[0, 1, 2, 3].map(i => `<span class="dot ${pin.length > i ? 'on' : ''}"></span>`).join('')}</div>
    <div class="keypad">
      ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button class="key" data-key="${n}">${n}</button>`).join('')}
      <button class="key ghost" data-key="del">⌫</button>
      <button class="key" data-key="0">0</button>
      <button class="key ok" data-key="ok">دخول</button>
    </div>
    <div class="err" id="loginErr"></div>
    <button class="quiet" id="forgotBtn" style="margin-top:14px">نسيت الكود؟</button>
  </div>`;
}

/* ============================================================
   كرت القهوة
   العميل بيفتح التطبيق → كارت بكود شخصي و٦ خانات، أول ختمة هدية.
   الكاشير بيدخّل الكود من لوحة الإدارة → الختمة بتتحسب على كارت العميل.
   الختمة مرة واحدة في اليوم، والكارت لما يتم بيتصفّر وبتتسجل قهوة هدية.
   ============================================================ */
function coffeeSlots(n, big) {
  const v = Math.max(0, Math.min(COFFEE_MAX, Number(n) || 0));
  let h = '';
  for (let i = 0; i < COFFEE_MAX; i++) {
    h += '<span class="cc-slot' + (i < v ? ' on' : '') + '">' + (i < v ? ICO.cup : '') + '</span>';
  }
  return '<div class="cc-slots' + (big ? ' big' : '') + '">' + h + '</div>';
}

/* حالة الحملة بالتاريخ: شغالة / مستنية ميعادها / خلصت / مقفولة */
function campaignState(c) {
  if (!c) return '';
  if (c.open_now) return 'شغالة';
  if (!c.active) return 'مقفولة';
  const today = String(c.today || ''), start = String(c.start || ''), end = String(c.end || '');
  if (start && today && today < start) return 'مستنية ميعادها';
  if (end && today && today > end) return 'خلصت';
  return 'مقفولة';
}

/* عدّاد السلسلة — ٧ سجمنتس بهوية المحل، في مكان كارت القهوة القديم */
const STREAK_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>';
const STREAK_GIFT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h16v3.2H4zM5.5 12.7h13V20H5.5zM12 9.5V20"/><path d="M12 9.5S10.8 5 8.4 5a2.2 2.2 0 0 0 0 4.5H12zM12 9.5s1.2-4.5 3.6-4.5a2.2 2.2 0 0 1 0 4.5H12z"/></svg>';

function streakSegments(d, max) {
  let h = '';
  for (let i = 0; i < max; i++) {
    const isLast = (i === max - 1);
    const done = i < d;
    const cur = (i === d);
    const cls = 'sg' + (done ? ' done' : '') + (cur ? ' cur' : '') + (isLast ? ' gift' : '');
    const inner = done ? STREAK_CHECK : (isLast ? STREAK_GIFT + '<i>' + arNum(i + 1) + '</i>' : '<i>' + arNum(i + 1) + '</i>');
    h += `<span class="${cls}">${inner}</span>`;
  }
  return `<div class="sh-seg">${h}</div>`;
}

function streakCardHome() {
  if (!cust || !cust.no) return '';
  const max = Number(cust.streak_days) || 7;
  /* السلسلة ممكن تكون شغالة بعد ما الحملة تقفل — لو بدأت جوه النافذة */
  const open = !!cust.promo_open || !!cust.streak_active;
  const d = open ? (Number(cust.streak) || 0) : 0;
  const amt = Number(cust.streak_amount) || 50;
  const start = String(cust.campaign_start || '');
  const today = new Date().toISOString().slice(0, 10);
  const left = Math.max(0, max - d);
  let foot;
  if (!open) foot = (start && start > today ? ('الحملة بتبدأ ' + arDay(start + 'T00:00:00')) : 'الحملة خلصت');
  else if (left <= 0) foot = 'النهاردة يوم الخصم — <b>' + money(amt) + ' ج.م</b> مع الأوردر';
  else if (left === 1) foot = 'فاضل يوم واحد على خصم <b>' + money(amt) + ' ج.م</b>';
  else foot = 'فاضل ' + arNum(left) + ' أيام على خصم <b>' + money(amt) + ' ج.م</b>';
  return `<div class="streak-home${open ? '' : ' off'}">
    <div class="sh-top">
      <span class="sh-ttl">سلسلة ${arNum(max)} أيام</span>
      <span class="sh-count">${arNum(d)} من ${arNum(max)}</span>
    </div>
    ${streakSegments(open ? d : -1, max)}
    <div class="sh-foot">${foot}</div>
  </div>`;
}

function coffeeCardHome() {
  if (!coffee || !coffee.code) return '';
  const n = Number(coffee.stamps) || 0;
  const full = n >= COFFEE_MAX;
  return `<button class="coffee-home" data-go="coffee">
    <span class="ch-top">
      <span class="ch-ico">${ICO.cup}</span>
      <b>كرت القهوة</b>
      <span class="ch-n">${arNum(n)}/${arNum(COFFEE_MAX)}</span>
    </span>
    ${coffeeSlots(n)}
    <span class="ch-bot">
      <span class="ch-code"><i>كودك</i><b dir="ltr">${arNum(coffee.code)}</b></span>
      <span class="ch-go">${full ? 'قهوتك الهدية جاهزة' : 'اعرض الكارت'} ›</span>
    </span>
  </button>`;
}

function screenCoffee() {
  if (!coffee || !coffee.code) {
    return `<div class="wrap narrow">
      <button class="back" data-go="cust">‹ رجوع للأصناف</button>
      <h1 class="q">كرت القهوة</h1>
      <p class="sub">بنجهز كرتك دلوقتي — محتاجين نت لحظة.</p>
      <button class="btn primary wide" id="cofRefresh">حاول تاني</button>
    </div>`;
  }
  const n = Number(coffee.stamps) || 0;
  const full = n >= COFFEE_MAX;
  const last = coffee.last_stamp_at
    ? ('آخر ختمة: ' + arDay(coffee.last_stamp_at) + ' — ' + arTime(coffee.last_stamp_at))
    : 'لسه مفيش ختمة من الكاشير';
  return `
  <div class="wrap narrow">
    <button class="back" data-go="cust">‹ رجوع للأصناف</button>
    <h1 class="q">كرت القهوة</h1>
    <p class="sub">${full ? 'كارتك كامل — قهوتك الجاية هدية. قول للكاشير يختم.' : 'كل ختمة = قهوة من المحل. أول ختمة هدية مننا.'}</p>
    <div class="coffee-big">
      <div class="cb-head"><span class="cb-wm">${wordmark()}</span><span class="cb-n">${arNum(n)}/${arNum(COFFEE_MAX)}</span></div>
      ${coffeeSlots(n, true)}
      <div class="cb-codebox">
        <i>كودك الشخصي — قوله للكاشير</i>
        <b dir="ltr">${arNum(coffee.code)}</b>
        <button class="btn sm" data-copy-code="1">انسخ الكود</button>
      </div>
      <div class="cb-meta"><span>${last}</span></div>
    </div>
    <div class="card" style="margin-top:14px">
      <b>إزاي بتاخد قهوتك؟</b>
      <ol class="cof-steps">
        <li>قول للكاشير الكود اللي فوق، أو ورّيه الشاشة.</li>
        <li>الكاشير يدخّل الكود في لوحة الإدارة ويختم.</li>
        <li>الختمة تظهر هنا — دوس «حدّث الختمات» لو مش باينة.</li>
        <li>الورقة المطبوعة تتختم بإيد الكاشير كإثبات تاني.</li>
      </ol>
      <p class="tiny">ختمة واحدة كل يوم. لما الـ٦ خانات يتموا، القهوة الجاية هدية والكارت يبدأ من جديد.</p>
    </div>
    <button class="btn wide" id="cofRefresh" style="margin-top:12px">حدّث الختمات</button>
    <button class="quiet" id="cofAttachToggle" style="margin-top:16px">عندك كود قديم من موبايل تاني؟</button>
    <div id="cofAttachBox" class="cof-attach" hidden>
      <div class="field" style="margin-top:10px"><label>كودك القديم</label>
        <input id="cofAttachCode" inputmode="numeric" maxlength="6" placeholder="٥ أرقام" dir="ltr"></div>
      <button class="btn primary wide" id="cofAttachBtn" style="margin-top:10px">اربط الكارت بالجهاز ده</button>
    </div>
  </div>`;
}

function coffeeResultHTML() {
  const r = cofUI.res;
  if (!r) return '';
  if (r.kind === 'ok') {
    const n = Number(r.stamps) || 0;
    if (r.type === 'reward') {
      return `<div class="cof-res ok"><b>قهوة هدية ✓</b>
        <p>الكارت كان كامل — اتصفّر وبدأ من جديد. إجمالي الهدايا: ${arNum(r.rewards || 0)}</p>
        ${coffeeSlots(0)}</div>`;
    }
    return `<div class="cof-res ok"><b>تم الختم ✓</b>
      <p>الكارت بقى ${arNum(n)} من ${arNum(COFFEE_MAX)}${n >= COFFEE_MAX ? ' — القهوة الجاية هدية' : ''}</p>
      ${coffeeSlots(n)}
      <p class="tiny" style="margin-top:6px">اتختم ${arTime(r.last_stamp_at)}</p></div>`;
  }
  if (r.kind === 'look') {
    const n = Number(r.stamps) || 0;
    return `<div class="cof-res look"><b>كارت ${esc(r.code)}</b>
      <p>${arNum(n)} من ${arNum(COFFEE_MAX)} ختمات — ${r.stamped_today ? ('اتختم النهاردة ' + arTime(r.last_stamp_at)) : 'جاهز للختم'}</p>
      ${coffeeSlots(n)}</div>`;
  }
  const e = r.error || '';
  let msg = 'حصلت مشكلة — جرّب تاني.';
  if (e === 'empty') msg = 'اكتب كود العميل الأول.';
  else if (e === 'not-found') msg = 'مفيش كارت بالكود ده. اتأكد من الأرقام.';
  else if (e === 'already-today') msg = 'الكود ده اتختم النهاردة الساعة ' + arTime(r.last_stamp_at) + ' — الختمة بتتاخد مرة واحدة في اليوم.';
  else if (e === 'streak-day') msg = 'العميل ده النهاردة يوم خصم سلسلة ٧ أيام — بياخد خصم بدل ختمة القهوة، فمفيش ختمة النهاردة.';
  else if (e === 'offline') msg = 'مفيش اتصال بالقاعدة — جرّب تاني.';
  else if (e === 'session') msg = 'الجلسة خلصت — سجّل دخول تاني.';
  else if (e === 'device-busy') msg = 'الجهاز ده عليه كارت تاني فيه ختمات — مش هنستبدله.';
  return `<div class="cof-res err"><b>مش هينفع</b><p>${esc(msg)}</p>${r.stamps != null ? coffeeSlots(r.stamps) : ''}</div>`;
}

function paintCoffeeRes() {
  const el = $('#cofRes');
  if (el) el.innerHTML = coffeeResultHTML();
}

function saveCoffeeCache() {
  try { if (coffee) localStorage.setItem(COFFEE_KEY, JSON.stringify(coffee)); } catch (e) {}
}
function loadCoffeeCache() {
  try { const r = JSON.parse(localStorage.getItem(COFFEE_KEY) || 'null'); if (r && r.code) coffee = r; } catch (e) {}
}

async function refreshCoffee(repaint) {
  if (coffeeRefreshing) return;
  coffeeRefreshing = true;
  try {
    const r = await API.coffeeOpen();
    if (r && r.ok && r.code) { coffee = r; saveCoffeeCache(); }
  } catch (e) {
    /* مفيش نت: الكارت المحفوظ على الجهاز بيفضل زي ما هو */
  }
  coffeeRefreshing = false;
  if (repaint) {
    const app = $('#app');
    if (app && route === 'coffee') app.innerHTML = screenCoffee();
    else if (app && route === 'cust') render();
  }
}

async function doCoffeeLookup() {
  const inp = $('#cofCode');
  const code = digitsOnly(inp ? inp.value : '');
  if (!code) { cofUI.res = { kind: 'err', error: 'empty' }; paintCoffeeRes(); return; }
  cofUI.code = code;
  try {
    const r = await API.coffeeLookup(code);
    cofUI.res = (r && r.ok) ? Object.assign({ kind: 'look' }, r) : Object.assign({ kind: 'err' }, r || { error: 'offline' });
  } catch (e) {
    cofUI.res = { kind: 'err', error: (e && e.status === 403) ? 'session' : 'offline' };
  }
  paintCoffeeRes();
}

async function doCoffeeStamp() {
  const inp = $('#cofCode');
  const code = digitsOnly(inp ? inp.value : '');
  if (!code) { cofUI.res = { kind: 'err', error: 'empty' }; paintCoffeeRes(); return; }
  cofUI.code = code;
  cofUI.res = null; cofUI.busy = true;
  paintCoffeeRes();
  try {
    const r = await API.coffeeStamp(code, (session && session.name) || '');
    cofUI.res = (r && r.ok) ? Object.assign({ kind: 'ok' }, r) : Object.assign({ kind: 'err' }, r || { error: 'offline' });
  } catch (e) {
    cofUI.res = { kind: 'err', error: (e && e.status === 403) ? 'session' : 'offline' };
  }
  cofUI.busy = false;
  if (cofUI.res && cofUI.res.kind === 'ok') {
    cofUI.code = '';
    const i2 = $('#cofCode'); if (i2) i2.value = '';
  }
  paintCoffeeRes();
}

function screenCust() {
  const prods = window.__PRODS || [];
  const DEPT = ['بقالة','ألبان وأجبان','تلاجات','مخبوزات','مجمدات','لحوم ودواجن','خضار وفاكهة','مشروبات','مياه','سناكس','بسكوت وحلويات','سجاير','سلطات وميكسات','منظفات','عناية شخصية','ورقيات ومستلزمات منزلية','مستلزمات أطفال'];
  const present = new Set(prods.map(p => p.cat));
  /* «سجاير» قسم مستقل وظاهر دايمًا حتى لو فاضي — بنملّيه من لستة أحمد */
  const cats = ['الكل', ...DEPT.filter(d => present.has(d) || d === 'سجاير'), ...[...present].filter(c => DEPT.indexOf(c) === -1)];
  const term = normAr(ui.q);
  const list = prods.filter(p => {
    /* لو فيه كلمة بحث، البحث بيمشي على كل الأقسام — القسم بيتجاهل.
       قبل كده كان البحث محبوس جوه القسم، فعميل يختار «بقالة» ويكتب «لبن»
       كان يقول له مفيش صنف، وهو موجود. */
    if (!term && ui.cat !== 'الكل' && p.cat !== ui.cat) return false;
    if (!term) return true;
    const hay = normAr(p.name) + ' ' + normAr(p.cat);
    const words = hay.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    return term.split(' ').filter(Boolean).every(w => words.some(x => x === w));
  });
  return `
  <div class="wrap">
    ${window.__STALE ? '<div style="margin:10px 0 0;padding:8px 12px;border-radius:12px;background:#FFF4D6;border:1px solid #E5A812;font-size:13px;color:#5A5347;text-align:center">بآخر تحديث محفوظ على الجهاز — بنحدّث أول ما الشبكة ترجع</div>' : ''}
    <div class="hdrbar">
      <header class="hdr">
        <div class="hdr-lock">
          <img class="hdr-logo" src="logo-eagle.webp" alt="بشري ماركت">
          <div class="hdr-txt">
            <span class="hdr-wm" aria-label="${esc(SET.shop_name || 'بشري ماركت')}">${wordmark()}</span>
            <span class="hdr-slogan">${esc(SET.slogan || 'كل اللي ناقصك، على بابك')}</span>
          </div>
        </div>
      </header>
      ${hdrSkyline()}
      <div class="hdr-rule"></div>
    </div>
    ${nyBanner()}
    <div class="quick">${againChip(prods)}${freeChip()}</div>
    ${streakCardHome()}
    ${custBanner()}
    <div class="search"><span class="sico">${ICO.search}</span><input id="q" placeholder="بتدور على إيه؟ لبن، أرز، شيبسي…" value="${esc(ui.q)}"></div>
    <div class="tiles">
      ${cats.map(c => `<button class="tile ${c === ui.cat ? 'on' : ''}" data-cat="${esc(c)}">
        <span class="tile-art">${c === 'الكل' ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M4 7h7v7H4zM13 7h7v7h-7zM4 16h7v4H4zM13 16h7v4h-7z"/></svg>' : catArt(c)}</span>
        <span class="tile-t">${esc(c)}</span>
      </button>`).join('')}
    </div>
    ${ui.cat !== 'الكل' ? '<div class="secrow"><b>' + esc(ui.cat) + '</b><span>' + (list.length ? list.length + ' صنف' : 'قريب') + '</span></div>' : ''}
    ${ui.cat !== 'الكل' && list.some(p => p.sub) ? '<div class="subrow">' + Array.from(new Set(list.map(p => p.sub).filter(Boolean))).map(sb => '<span class="subchip">' + esc(sb) + '</span>').join('') + '</div>' : ''}
    <div class="grid">
      ${list.length ? list.map(p => {
        const n = cart.find(i => i.pid === p.id);
        return `<article class="pcard">
          <div class="pimg" data-prod="${esc(p.id)}">${catArt(p.cat)}<img class="pimg-i" src="${imgSrc(p)}" alt="${esc(p.name)}" loading="lazy" decoding="async"></div>
          <div class="pname" data-prod="${esc(p.id)}">${esc(p.name)}</div>
          <div class="pmeta">${esc(p.unit)}</div>
          <div class="prow">
            ${priceHtml(p, true)}
            ${n ? `<div class="step"><button data-dec="${p.id}">−</button><span>${qty(n.qty)}</span><button data-inc="${p.id}">+</button></div>`
                : (isPor(p) ? `<a class="ask" href="${esc(askPriceLink(p))}" target="_blank" rel="noopener" aria-label="اسأل عن سعر ${esc(p.name)}">اسأل</a>`
                            : `<button class="add" data-inc="${p.id}" aria-label="أضف ${esc(p.name)}">+</button>`)}
          </div>
        </article>`;
      }).join('') : (ui.cat === 'سجاير' && !term
          ? emptyState('box', 'منتجات السجاير بتتضاف قريب', 'بنجهّز القائمة والأسعار — هتلاقيها هنا قريب')
          : emptyState('search', 'مفيش صنف بالاسم ده', 'جرب كلمة تانية أو اختار قسم من فوق'))}
    </div>
    <div class="admin-door"><button class="quiet" data-go="about">عن التطبيق</button></div>
    <nav class="custfoot">
      <button class="cf" data-go="myorders">طلباتي</button>
      <button class="cf admin" data-go="login"><span class="lock">${ICO.lock}</span>دخول الإدارة</button>
      <button class="cf" data-go="about">عن التطبيق</button>
    </nav>
    ${cartCount() ? `<div class="cartbar" data-cart="1"><span class="cb-count">${cartCount()}</span><span class="cb-txt">السلة</span><b>${money(cartTotal())} ج.م</b><span class="cb-go">اعرض ›</span></div>` : ''}
  </div>`;
}

/* ===== واتساب المحل: إرسال الطلب كرسالة منظمة ===== */
function waNumber(raw) {
  let d = digitsOnly(raw);
  if (d.indexOf('00') === 0) d = d.slice(2);
  if (d.indexOf('20') === 0) return d;
  if (d.charAt(0) === '0') return '20' + d.slice(1);
  if (d.length === 10) return '20' + d;
  return d;
}
function waText(order, items) {
  const L = [];
  L.push('طلب جديد من ' + (SET.shop_name || 'بشري ماركت'));
  L.push('رقم الطلب: ' + (order.code || ''));
  L.push('الاسم: ' + (order.customer_name || ''));
  L.push('التليفون: ' + (order.customer_phone || ''));
  L.push('العنوان: ' + (order.address || ''));
  if (order.note) L.push('ملاحظة: ' + order.note);
  L.push('');
  L.push('الأصناف:');
  (Array.isArray(items) ? items : []).forEach(i => L.push('• ' + qty(i.qty) + ' × ' + i.name + ' = ' + money(i.line_total) + ' ج.م'));
  L.push('');
  L.push('الإجمالي: ' + money(order.total) + ' ج.م');
  if (order.delivery_free) L.push('التوصيل: مجاني');
  return L.join('\n');
}
function waChat(phone, text) {
  return 'https://wa.me/' + waNumber(phone) + '?text=' + encodeURIComponent(String(text || ''));
}
function waLink(order, items) {
  return 'https://wa.me/' + waNumber(whatsappPhone()) + '?text=' + encodeURIComponent(waText(order, items));
}

function screenTrack(order) {
  const st = STATUS[order.status] || STATUS.new;
  const steps = [['new', 'اتسجل'], ['assigned', 'مع الطيار'], ['onway', 'في الطريق'], ['done', 'اتسلّم']];
  return `
  <div class="wrap narrow">
    <button class="back" data-go="cust">‹ رجوع للأصناف</button>
    <div class="track-head">
      <span class="pill ${st.cls}">${st.label}</span>
      <h1 class="q">طلب ${esc(order.code)}</h1>
      <p class="sub">${(order.items || []).length} صنف — ${money(order.total)} ج.م</p>
    </div>
    <div class="timeline">
      ${steps.map((s, i) => `<div class="tl ${(STATUS[order.status].step >= i + 1) ? 'on' : ''}"><span class="dot"></span><b>${s[1]}</b></div>`).join('')}
    </div>
    <div class="card">
      ${(order.items || []).map(i => `<div class="lrow"><span>${qty(i.qty)} × ${esc(i.name)}</span><b>${money(i.line_total)}</b></div>`).join('')}
      <div class="lrow tot"><span>الإجمالي</span><b>${money(order.total)} ج.م</b></div>
      ${order.delivery_free ? '<div class="lrow small"><span>التوصيل</span><b>مجاني</b></div>' : ''}
      <div class="lrow small"><span>العنوان</span><b>${esc(order.address)}</b></div>
    </div>
    ${order.driver_name ? `<div class="card drvcard"><div class="lrow2"><b>الطيار</b><span>${esc(order.driver_name)}</span></div>
      ${order.driver_phone ? `<div class="lrow"><span>تليفونه</span><b dir="ltr">${esc(order.driver_phone)}</b></div>
      <a class="btn wide" href="tel:${esc(order.driver_phone)}" style="margin-top:10px;display:block;text-align:center;text-decoration:none">اتصل بالطيار</a>` : ''}
      <p class="tiny" style="margin:8px 0 0">لو محتاج تطمن على الطلب، كلمه على الرقم ده.</p></div>` : ''}
    <div class="card" style="margin-top:12px"><div class="lrow2"><b>رقم طلبك</b><span class="code">${esc(order.code)}</span></div>
      <p class="tiny" style="margin:8px 0 0">احتفظ بالرقم ده — المحل بيعرفه بيه. مش محتاج تسجل دخول ولا تعمل حساب.</p></div>
    <div class="card" style="margin-top:12px">
      <div class="lrow"><span>المحل</span><b>${esc(SET.shop_name || 'بشري ماركت')}</b></div>
      ${complaintsRow()}
      <p class="tiny" style="margin:8px 0 0">لو فيه أي مشكلة في الطلب، كلمنا على رقم الشكاوي.</p>
    </div>
    ${waBlocked ? '<div class="card" style="margin-top:12px;border-color:var(--bm-gold)"><b>واتساب مفتحش لوحده</b><p class="tiny" style="margin:6px 0 0">المتصفح منع الفتح التلقائي. اضغط الزرار الأسود تحت عشان تبعت الطلب للمحل.</p></div>' : ''}
    <a class="btn primary wide" style="margin-top:12px;display:block;text-align:center;text-decoration:none" href="${waLink(order, order.items || [])}" target="_blank" rel="noopener">ابعت الطلب على واتساب المحل</a>
    <button class="btn wide" style="margin-top:10px" data-go="cust">اطلب تاني</button>
    <button class="btn wide" style="margin-top:10px" data-go="myorders">كل طلباتي</button>
  </div>`;
}

function screenSup() {
  return `
  <div class="wrap">
    <div class="hdrbar">
      <header class="hdr sm">
        <div class="hdr-lock">
          <img class="hdr-logo" src="logo-eagle.webp" alt="بشري ماركت">
          <div class="hdr-txt">
            <b class="hdr-name">${esc((session && session.name) || 'لوحة المشرف')}</b>
            <span class="hdr-slogan">لوحة المشرف — ${esc(SET.shop_name)}</span>
          </div>
          <button class="hdr-out" data-logout="1">خروج</button>
        </div>
      </header>
      ${hdrSkyline()}
      <div class="hdr-rule"></div>
    </div>
    <div class="tabs">
      <button class="tab ${ui.supTab === 'orders' ? 'on' : ''}" data-tab="orders"><span class="t-ico">${ICO.receipt}</span>الطلبات</button>
      <button class="tab ${ui.supTab === 'drivers' ? 'on' : ''}" data-tab="drivers"><span class="t-ico">${ICO.bike}</span>الطيارين</button>
      <button class="tab ${ui.supTab === 'reports' ? 'on' : ''}" data-tab="reports"><span class="t-ico">${ICO.chart}</span>التقارير</button>
      <button class="tab ${ui.supTab === 'store' ? 'on' : ''}" data-tab="store"><span class="t-ico">${ICO.cart}</span>المتجر</button>
      <button class="tab ${ui.supTab === 'coffee' ? 'on' : ''}" data-tab="coffee"><span class="t-ico">${ICO.cup}</span>السلسلة</button>
    </div>
    <div id="supBody"></div>
  </div>`;
}

function screenProd() {
  const p = (window.__PRODS || []).find(x => x.id === prodId);
  if (!p) return `<div class="wrap narrow"><button class="back" data-go="cust">‹ رجوع للأصناف</button>${emptyState('box', 'الصنف مش موجود', 'يمكن اتشال من المتجر')}</div>`;
  const n = cart.find(i => i.pid === p.id);
  const of = offerOf(p);
  return `
  <div class="wrap narrow">
    <button class="back" data-go="cust">‹ رجوع للأصناف</button>
    <div class="pd-card">
      <div class="pd-img">${catArt(p.cat)}<img class="pimg-i" src="${imgSrc(p)}" alt="${esc(p.name)}"></div>
      <div class="pd-body">
        <div class="pd-cat">${esc(p.cat)}${p.sub ? ' · ' + esc(p.sub) : ''}</div>
        <h1 class="pd-name">${esc(p.name)}</h1>
        <div class="pd-unit">${esc(p.unit)}</div>
        <div class="pd-price">${priceHtml(p)}</div>
        ${of != null ? `<div class="pd-save">بتوفر ${money(Math.round((Number(p.price) - of) * 100) / 100)} ج.م</div>` : ''}
        ${isPor(p) ? `
        <a class="btn primary wide" href="${esc(askPriceLink(p))}" target="_blank" rel="noopener" style="margin-top:16px;display:block;text-align:center">اسأل عن السعر على واتساب</a>
        <p class="tiny">السعر بيتحدد في المحل. ابعتلنا اسم الصنف على واتساب ونقولك السعر ونجهزه لك — الدفع عند الاستلام.</p>`
        : `
        <div class="pd-qty"><span>الكمية</span>
          <div class="step big"><button data-dec="${esc(p.id)}">−</button><span>${n ? qty(n.qty) : '0'}</span><button data-inc="${esc(p.id)}">+</button></div>
        </div>
        <button class="btn primary wide" data-inc="${esc(p.id)}" style="margin-top:12px">${n ? 'زوّد واحدة' : 'أضف للسلة'}</button>
        <p class="tiny">السعر والوحدة من كتالوج المحل. الدفع عند الاستلام.</p>`}
        ${cartCount() ? `<button class="btn wide" data-cart="1" style="margin-top:10px">اعرض السلة (${cartCount()})</button>` : ''}
      </div>
    </div>
  </div>`;
}

function screenMyOrders() {
  const list = myOrders();
  return `
  <div class="wrap narrow">
    <button class="back" data-go="cust">‹ رجوع للأصناف</button>
    <h1 class="q" style="margin:4px 0 12px">طلباتي</h1>
    ${list.length ? list.map(o => `<button class="card mo" data-openorder="${esc(o.code)}" data-tail="${esc(o.tail || '')}">
        <span class="ohead"><b>${esc(o.code)}</b><span class="ago">${timeAgo(o.at)}</span></span>
        <span class="mo-sum">${esc(o.summary || '')}</span>
        <span class="mo-go">اعرض حالة الطلب ›</span>
      </button>`).join('') : emptyState('receipt', 'لسه ماعملتش طلب', 'أول طلب هتعمله هيظهر هنا بكوده')}
    <div class="card" style="margin-top:14px">
      <h3 class="h3">دوّر على طلب بكوده</h3>
      <div class="grid2" style="margin-top:10px">
        <div class="field"><label>كود الطلب</label><input id="findCode" placeholder="B-123456" inputmode="text"></div>
        <div class="field"><label>آخر ٤ أرقام من تليفونك</label><input id="findTail" inputmode="numeric" maxlength="4" placeholder="1234"></div>
      </div>
      <button class="btn primary wide" id="findOrder" style="margin-top:12px">اعرض الطلب</button>
      <p class="tiny">من غير حساب ولا تسجيل دخول — الكود وآخر ٤ أرقام بس.</p>
    </div>
  </div>`;
}

function screenAbout() {
  return `
  <div class="wrap narrow">
    <button class="back" data-go="cust">‹ رجوع للأصناف</button>
    <div class="about-card">
      <img class="about-logo" src="logo-full.webp" alt="بازار — بشري">
      <p class="about-slogan">${esc(SET.slogan || 'كل اللي ناقصك، على بابك')}</p>
      <div class="lrow"><span>المحل</span><b>${esc(SET.shop_name)}</b></div>
      <div class="lrow"><span>اتصال وتوصيل</span><b><a href="tel:${esc(shopPhone())}" dir="ltr" style="color:inherit;text-decoration:none;border-bottom:1px dotted currentColor"><span class="phnum">${esc(shopPhone())}</span></a></b></div>
      <div class="lrow"><span>واتساب</span><b><a href="${waChat(whatsappPhone(), 'أهلاً ' + (SET.shop_name || 'بشري ماركت'))}" target="_blank" rel="noopener" dir="ltr" style="color:inherit;text-decoration:none;border-bottom:1px dotted currentColor"><span class="phnum">${esc(whatsappPhone())}</span></a></b></div>
      ${complaintsRow('شكاوى')}
      <div class="lrow"><span>النسخة</span><b>${esc(APP_VERSION)}</b></div>
      ${window.__LOCAL ? '<p class="tiny">نسخة معاينة محلية — بيانات الطلبات على الجهاز ده بس.</p>' : ''}
      <p class="tiny">بتطلب من غير حساب. بتتابع طلبك بكود الطلب وآخر ٤ أرقام من تليفونك.</p>
      <div class="trust">
        <div class="tr"><span class="tr-ico">${ICO.lock}</span><b>آمن وموثوق</b></div>
        <div class="tr"><span class="tr-ico">${ICO.bike}</span><b>تجربة سريعة</b></div>
        <div class="tr"><span class="tr-ico">${ICO.chart}</span><b>أسعار مميزة</b></div>
      </div>
    </div>
  </div>`;
}

function screenDrv() {
  return `
  <div class="wrap">
    <div class="hdrbar">
      <header class="hdr sm">
        <div class="hdr-lock">
          <img class="hdr-logo" src="logo-eagle.webp" alt="بشري ماركت">
          <div class="hdr-txt">
            <b class="hdr-name">${esc(session ? session.name : '')}</b>
            <span class="hdr-slogan">طلباتك النهاردة</span>
          </div>
          <button class="hdr-out" data-logout="1">خروج</button>
        </div>
      </header>
      <div class="hdr-rule"></div>
    </div>
    <div id="drvBody"><div class="empty">بيحمّل…</div></div>
  </div>`;
}

/* شاشة «مفيش اتصال» — بدل أي شاشة تانية لما القاعدة مش متاحة. مفيش أرقام أصناف ولا أسعار. */
/* سكيليتون تحميل: نفس شكل الكروت بدل شاشة فاضية */
function screenSkeleton() {
  const card = '<div class="sk-card"><div class="sk-img"></div><div class="sk-line"></div><div class="sk-line short"></div><div class="sk-row"><div class="sk-price"></div><div class="sk-btn"></div></div></div>';
  return `
  <div class="wrap">
    <div class="hdrbar"><header class="hdr"><div class="hdr-lock">
      <img class="hdr-logo" src="logo-eagle.webp" alt="">
      <div class="hdr-txt"><span class="hdr-wm">${wordmark()}</span><span class="sk-line short" style="margin-top:8px"></span></div>
    </div></header>${hdrSkyline()}<div class="hdr-rule"></div></div>
    <div class="sk-search"></div>
    <div class="sk-chips">${[0,1,2,3].map(() => '<div class="sk-chip"></div>').join('')}</div>
    <div class="pgrid" style="margin-top:12px">${[0,1,2,3,4,5].map(() => card).join('')}</div>
  </div>`;
}

/* ===== كاش آخر كتالوج ناجح =====
   الشاشة ممنوع تقف على السكيلتون: بنعرض آخر كتالوج اتحمّل بنجاح من الجهاز
   فورًا، وبنحدّث من القاعدة في الخلفية. لو الشبكة علّقت، العميل لسه شايف
   الأصناف والأسعار. لو مفيش كاش خالص، بتظهر شاشة «مفيش اتصال». */
const BOOT_CACHE_KEY = 'beshry_boot_cache_v1';
function saveBootCache(prods) {
  try {
    const slim = (prods || []).map(function (p) {
      return { id: p.id, name: p.name, price: p.price, offer_price: p.offer_price, unit: p.unit,
               cat: p.cat, sub: p.sub, sort: p.sort, img: p.img, active: true };
    });
    const set = SET ? { shop_name: SET.shop_name, shop_phone: SET.shop_phone, slogan: SET.slogan,
                        free_delivery: SET.free_delivery, free_delivery_until: SET.free_delivery_until,
                        free_delivery_note: SET.free_delivery_note } : null;
    localStorage.setItem(BOOT_CACHE_KEY, JSON.stringify({ at: Date.now(), set: set, prods: slim }));
  } catch (e) {}
}
function loadBootCache() {
  try {
    const r = JSON.parse(localStorage.getItem(BOOT_CACHE_KEY) || 'null');
    if (r && r.prods && r.prods.length) return r;
  } catch (e) {}
  return null;
}

/* رقم المحل: من القاعدة لو متاحة، وإلا آخر رقم محفوظ على الجهاز */
function shopPhone() {
  if (SET && SET.shop_phone) return SET.shop_phone;
  try { const c = JSON.parse(localStorage.getItem('beshry_shop_cache') || '{}'); return (c && c.phone) || SHOP_PHONE_DEFAULT; }
  catch (e) { return SHOP_PHONE_DEFAULT; }
}

function screenOffline() {
  return `
  <div class="wrap narrow">
    <div class="hdrbar">
      <header class="hdr center">
        <div class="hdr-lock">
          <img class="hdr-logo" src="logo-eagle.webp" alt="${esc(SET.shop_name || 'بشري ماركت')}">
          <div class="hdr-txt">
            <span class="hdr-wm" aria-label="${esc(SET.shop_name || 'بشري ماركت')}">${wordmark()}</span>
          </div>
        </div>
      </header>
      ${hdrSkyline()}
      <div class="hdr-rule"></div>
    </div>
    <div class="card off-card">
      <span class="off-ico">${ICO.wifioff}</span>
      <h1 class="q">مفيش اتصال</h1>
      <p class="sub">التطبيق مش قادر يوصل لبيانات المحل دلوقتي. اتأكد من النت وجرّب تاني.</p>
      <button class="btn primary wide" id="retryBtn" style="margin-top:14px">حاول تاني</button>
      ${shopPhone()
        ? `<a class="btn wide" href="tel:${esc(shopPhone())}" style="margin-top:10px">كلم المحل — ${esc(shopPhone())}</a>`
        : '<p class="tiny" style="margin-top:10px">رقم المحل هيتسجل أول ما تفتح التطبيق والنت شغال.</p>'}
      <p class="tiny">سلة الطلبات اللي على جهازك محفوظة زي ما هي، وهترجع لوحدها لما النت يرجع.</p>
    </div>
  </div>`;
}

/* ============================================================
   الرسم
   ============================================================ */
async function render() {
  const app = $('#app');
  if (window.__LOCAL) { app.innerHTML = screenOffline(); return; }
  if (route === 'login') app.innerHTML = screenLogin();
  else if (route === 'cust') {
    if (!window.__PRODS) app.innerHTML = screenSkeleton();
    try {
      const fresh = await API.products();
      if (fresh && fresh.length) { window.__PRODS = fresh; window.__STALE = false; saveBootCache(fresh); }
    } catch (e) {
      if (!window.__PRODS) { app.innerHTML = screenOffline(); return; }
      window.__STALE = true;   /* الكاش اللي على الشاشة بيفضل مكانه */
    }
    app.innerHTML = screenCust();
  }
  else if (route === 'track') { const o = trackOrder || (lastOrderId ? await API.order(lastOrderId) : null); app.innerHTML = o ? screenTrack(o) : emptyState('receipt', 'الطلب مش موجود', 'اتأكد من الكود وآخر ٤ أرقام من تليفونك'); }
  else if (route === 'prod') { window.__PRODS = await API.products(); app.innerHTML = screenProd(); }
  else if (route === 'myorders') { app.innerHTML = screenMyOrders(); }
  else if (route === 'coffee') { app.innerHTML = screenCoffee(); refreshCoffee(true); }
  else if (route === 'sup') { app.innerHTML = screenSup(); await paintSup(); }
  else if (route === 'drv') { app.innerHTML = screenDrv(); await paintDrv(); }
  else if (route === 'about') { app.innerHTML = screenAbout(); }
  else app.innerHTML = screenCust();
  if (route === 'cust') paintCartState();
  if (cartOpen) paintCartSheet();
}

/* ---------- المشرف ---------- */
async function paintSup() {
  const body = $('#supBody');
  if (!body) return;
  if (window.__LOCAL) { body.innerHTML = emptyState('offline', 'مفيش اتصال بالقاعدة', 'جرّب تاني بعد شوية'); return; }
  if (ui.supTab === 'coffee') {
    /* تبويب السلسلة — الأختام بقت ورقية في المحل، الكارت اتشال من التطبيق */
    let cs = null;
    try { cs = await API.customersGet(); } catch (e) { cs = null; }
    body.innerHTML = (cs && cs.ok)
      ? `<div class="card" style="margin-top:12px">
          <h3 class="h3">سلسلة ${arNum(cs.streak_days || 7)} أيام</h3>
          <div class="lrow"><span>عملاء في السلسلة</span><b>${arNum(cs.in_streak)}</b></div>
          <div class="lrow"><span>خدوا خصم اليوم السابع</span><b>${arNum(cs.streak_rewards)} مرة — ${money(cs.streak_sum || 0)} ج.م</b></div>
          <div class="lrow"><span>إجمالي الخصومات</span><b>${money(cs.discounts_total || 0)} ج.م</b></div>
          <div class="lrow"><span>حالة الحملة</span><b>${campaignState({ open_now: cs.promo_open, active: cs.campaign_active, today: new Date().toISOString().slice(0,10), start: cs.campaign_start, end: cs.campaign_end })}</b></div>
        </div>
        <div class="list" style="margin-top:12px">
          ${(cs.streak_list || []).length ? (cs.streak_list || []).map(x => `<div class="card gift-row">
              <span><b>عميل رقم ${arNum(x.serial)}</b><small>${x.streak > 0 ? 'يوم ' + arNum(x.streak) + ' من ' + arNum(cs.streak_days || 7) : 'لسه ما بدأش'}</small></span>
              <span class="tiny">${x.rewards ? 'خد الخصم ' + arNum(x.rewards) + ' مرة' : ''}</span>
            </div>`).join('') : '<p class="tiny" style="margin:0">مفيش عملاء في السلسلة لسه.</p>'}
        </div>`
      : emptyState('offline', 'مفيش اتصال بالقاعدة', 'جرّب تاني بعد شوية');
    return;
  }
  if (ui.supTab === 'orders') {
    const all = await API.orders({});
    const drivers = await API.drivers();
    const counts = { all: all.length };
    ['new', 'assigned', 'onway', 'done'].forEach(k => counts[k] = all.filter(o => o.status === k).length);
    const list = ui.filter === 'all' ? all : all.filter(o => o.status === ui.filter);
    body.innerHTML = `
      <div class="chips wrap" style="margin-top:12px">
        ${[['all', 'الكل'], ['new', 'جديد'], ['assigned', 'مع الطيار'], ['onway', 'في الطريق'], ['done', 'اتسلّم']]
          .map(f => `<button class="chip ${ui.filter === f[0] ? 'on' : ''}" data-filter="${f[0]}">${f[1]} ${counts[f[0]] ? '· ' + counts[f[0]] : ''}</button>`).join('')}
      </div>
      <div class="list">
        ${list.length ? list.map(o => {
          const st = STATUS[o.status] || STATUS.new;
          const drv = drivers.find(d => d.id === o.driver_id);
          return `<div class="card order">
            <div class="ohead"><b>${esc(o.code)}</b><span class="pill ${st.cls}">${st.label}</span><span class="ago">${timeAgo(o.created_at)}</span></div>
            <div class="oname">${esc(o.customer_name)} — <span dir="ltr">${esc(o.customer_phone)}</span></div>
            <div class="oaddr">${esc(o.address)}</div>
            <div class="oitems">${o.items.map(i => qty(i.qty) + '× ' + esc(i.name)).join(' · ')}</div>
            ${(o.discount_first || o.discount) ? `<div class="olines">${o.discount_first ? `<span class="cp-tag fo-tag">خصم أول طلب −${money(o.discount_first)} ج.م</span>` : ''}${o.discount ? `<span class="cp-tag">كوبون حظ٢٥ −${money(o.discount)} ج.م</span>` : ''}<span class="tiny">قبل الخصم ${money(o.total + (o.discount || 0) + (o.discount_first || 0))} ج.م</span></div>` : ''}
            <div class="ofoot">
              <b class="otot">${money(o.total)} ج.م</b>
              ${o.status === 'new' ? `<div class="assignrow">${
                  drivers.length
                    ? drivers.map(d => `<button class="btn sm primary" data-assign2="${o.id}" data-drv-id="${d.id}">أسند لـ ${esc(d.name)}</button>`).join('')
                    : '<span class="tiny">مفيش طيار شغال — ضيف طيار من تبويب الطيارين</span>'
                }</div>` : (drv ? `<span class="drvtag">🛵 ${esc(drv.name)}</span>` : '')}
              <a class="btn sm ghost" href="tel:${esc(o.customer_phone)}">اتصال</a>
            </div>
          </div>`;
        }).join('') : emptyState('receipt', 'مفيش طلبات في القسم ده', 'الطلبات الجديدة بتظهر هنا أول ما توصل')}
      </div>`;
    return;
  }
  if (ui.supTab === 'drivers') {
    let allDrv = null;
    try { allDrv = await API.allDrivers(); } catch (e) { allDrv = null; }
    if (allDrv === null) {
      /* القايمة من القاعدة بس — لو القاعدة ما ردّتش، بنقولها صريح بدل ما نرسم أي حاجة من الجهاز */
      body.innerHTML = emptyState('offline', 'مفيش اتصال بالقاعدة', 'قايمة الطيارين مش هتتقرا من الجهاز');
      return;
    }
    body.innerHTML = `
      <div class="card" style="margin-top:12px">
        <div class="grid2">
          <div class="field"><label>اسم الطيار</label><input id="dName" placeholder="اسم الطيار"></div>
          <div class="field"><label>تليفونه</label><input id="dPhone" inputmode="tel" placeholder="01xxxxxxxxx"></div>
          <div class="field"><label>كود مؤقت (4 أرقام)</label><input id="dCode" inputmode="numeric" maxlength="4" placeholder="اختار 4 أرقام"></div>
          <button class="btn primary" id="dAdd">أضف طيار</button>
        </div>
      </div>
      <div class="list" style="margin-top:12px">
        ${allDrv.map(d => `<div class="card drvrow">
          <div class="drvwho"><b>${esc(d.name)}</b>${d.phone ? `<span dir="ltr">${esc(d.phone)}</span>` : `<span>مفيش رقم لسه</span>`}</div>
          <div class="drvacts">
            ${d.phone ? '' : `<input class="pinput" inputmode="tel" placeholder="رقم الطيار" data-drv-phone-input="${d.id}"><button class="btn sm" data-drv-phone="${d.id}">احفظ الرقم</button>`}
            ${d.code_hash ? '<span class="code">الكود متعيّن</span>' : ''}
            <button class="btn sm" data-drv-code="${d.id}">${d.code_hash ? 'كود جديد' : 'كود مؤقت'}</button>
            <button class="btn sm ${d.active ? '' : 'primary'}" data-drv-toggle="${d.id}">${d.active ? 'وقفه' : 'شغّله'}</button>
          </div>
        </div>`).join('')}
      </div>
      <p class="tiny">الطيار بيتضاف من هنا بس — مفيش تسجيل ذاتي في التطبيق. اللي توقفه مش هيقدر يدخل بكوده. الكود المؤقت بيظهرلك مرة واحدة في شاشة بتقفل بزرار «حفظته» — لو ضاع، اضغط «كود جديد» جنب اسمه ويتولّد واحد تاني.</p>`;
    return;
  }
  if (ui.supTab === 'reports') {
    let cpRep = null;
    try { cpRep = await API.couponGet(); } catch (e) { cpRep = null; }
    let cr = null;
    try { cr = await API.customersGet(); } catch (e) { cr = null; }
    const repHtml = await reportHTML();
    const cpCard = (cpRep && cpRep.ok)
      ? `<div class="card" style="margin-top:12px"><h3 class="h3">كوبون حظ٢٥</h3>
          <div class="lrow"><span>مرات الاستخدام</span><b>${arNum(cpRep.used_total)} (النهاردة ${arNum(cpRep.used_today)})</b></div>
          <div class="lrow"><span>إجمالي الخصم</span><b>${money(cpRep.used_sum || 0)} ج.م</b></div>
          <div class="lrow"><span>الحالة</span><b>${cpRep.active ? (cpRep.open_now ? 'شغال دلوقتي' : 'مفتوح بس برة الساعة') : 'مقفول'}</b></div>
        </div>`
      : '';
    const custCard = (cr && cr.ok)
      ? `<div class="card" style="margin-top:12px"><h3 class="h3">عملاء التطبيق</h3>
          <div class="lrow"><span>عدد العملاء</span><b>${arNum(cr.total)} <small>(النهاردة ${arNum(cr.today)})</small></b></div>
          <div class="lrow"><span>خصم أول طلب (٢٥/٧٥)</span><b>${arNum(cr.first_used)} استخدام — ${money(cr.first_sum || 0)} ج.م</b></div>
          <div class="lrow"><span>في سلسلة ${arNum(cr.streak_days || 7)} أيام</span><b>${arNum(cr.in_streak)} عميل</b></div>
          <div class="lrow"><span>خصم اليوم السابع</span><b>${arNum(cr.streak_rewards)} مرة — ${money(cr.streak_sum || 0)} ج.م</b></div>
          <div class="lrow"><span>إجمالي الخصومات</span><b>${money(cr.discounts_total || 0)} ج.م</b></div>
          <div class="lrow"><span>هدية العميل رقم ${arNum(cr.gift_serial)}</span><b>${money(cr.gift_amount)} ج.م</b></div>
          ${(cr.gifts || []).length ? (cr.gifts || []).map(g => `<div class="gift-row">
              <span><b>عميل رقم ${arNum(g.serial)}</b><small>${g.claimed ? 'الهدية اتصرفت' + (g.claimed_by ? ' — ' + esc(g.claimed_by) : '') : 'هدية مستنية في المحل'}</small></span>
              ${g.claimed ? '<span class="tiny">خلصت</span>' : `<button class="btn sm primary" data-gift-claim="${g.serial}">أكد الصرف</button>`}
            </div>`).join('')
            : `<p class="tiny" style="margin:8px 0 0">مفيش هدايا لسه — أول ما العميل رقم ${arNum(cr.gift_serial)} يدخل التطبيق هتظهر هنا.</p>`}
        </div>`
      : '';
    body.innerHTML = repHtml + custCard + cpCard;
    return;
  }
  const prods = await API.allProducts();
  const me = (await API.me()) || {};
  let cp = null;
  try { cp = await API.couponGet(); } catch (e) { cp = null; }
  let cpCamp = null;
  try { cpCamp = await API.campaignGet(); } catch (e) { cpCamp = null; }
  body.innerHTML = `
    <div class="card" style="margin-top:12px">
      <label class="switch">
        <input type="checkbox" id="freeOn" ${SET.free_delivery === 'on' ? 'checked' : ''}>
        <span class="sl"></span>
        <span><b>التوصيل مجاني</b><small>اقفلها في أي وقت وترجع رسوم التوصيل</small></span>
      </label>
      <div class="grid2" style="margin-top:14px">
        <div class="field"><label>مجاني لحد تاريخ</label><input type="date" id="freeUntil" value="${esc(SET.free_delivery_until || '')}"></div>
        <div class="field"><label>الجملة اللي تظهر للعميل</label><input id="freeNote" value="${esc(SET.free_delivery_note || '')}"></div>
      </div>
      <div class="field" style="margin-top:12px"><label>الشعار اللي تحت الاسم</label><input id="shopSlogan" value="${esc(SET.slogan || '')}" placeholder="كل اللي ناقصك، على بابك"></div>
      <button class="btn primary" id="freeSave" style="margin-top:12px">حفظ</button>
    </div>

    <div class="card" style="margin-top:12px">
      <h3 class="h3">حملة العروض</h3>
      ${cpCamp && cpCamp.ok ? `
      <div class="lrow"><span>الحالة</span><b>${campaignState(cpCamp)}</b></div>
      <div class="lrow"><span>فاضل</span><b>${arNum(cpCamp.days_left)} يوم</b></div>
      <div class="grid2" style="margin-top:12px">
        <div class="field"><label>تبدأ</label><input type="date" id="cmpStart" value="${esc(cpCamp.start || '')}"></div>
        <div class="field"><label>تخلص</label><input type="date" id="cmpEnd" value="${esc(cpCamp.end || '')}"></div>
      </div>
      <label class="switch" style="margin-top:12px">
        <input type="checkbox" id="cmpOn" ${cpCamp.active ? 'checked' : ''}>
        <span class="sl"></span>
        <span><b>الحملة مفعّلة</b><small>اقفلها في أي وقت — الخصومات تقف فورًا</small></span>
      </label>
      <button class="btn primary" id="cmpSave" style="margin-top:12px">حفظ الحملة</button>
      <p class="tiny" style="margin:8px 0 0">خصم أول طلب: ${money(cpCamp.tier1_amount)} ج.م من ${money(cpCamp.first_min)}، و${money(cpCamp.tier2_amount)} ج.م من ${money(cpCamp.tier2_min)}. سلسلة ${arNum(cpCamp.streak_days)} أيام = ${money(cpCamp.streak_amount)} ج.م في اليوم السابع.</p>
      ` : '<p class="tiny" style="margin:0">مفيش حملة متسجلة.</p>'}
    </div>

    <div class="card" style="margin-top:12px">
      <h3 class="h3">كوبون «حظ٢٥»</h3>
      ${cp && cp.ok ? `
      <label class="switch">
        <input type="checkbox" id="cpOn" ${cp.active ? 'checked' : ''}>
        <span class="sl"></span>
        <span><b>تشغيل الكوبون</b><small>${cp.open_now ? 'مفتوح دلوقتي' : 'مقفول دلوقتي'} · اتستخدم ${arNum(cp.used_total)} مرة (النهاردة ${arNum(cp.used_today)})</small></span>
      </label>
      <div class="grid2" style="margin-top:12px">
        <div class="field"><label>من الساعة</label><input type="time" id="cpFrom" value="${esc(cp.from)}"></div>
        <div class="field"><label>لحد الساعة</label><input type="time" id="cpTo" value="${esc(cp.to)}"></div>
        <div class="field"><label>قيمة الخصم (ج.م)</label><input type="number" step="1" inputmode="decimal" id="cpAmount" value="${esc(String(cp.amount))}"></div>
      </div>
      <button class="btn primary" id="cpSave" style="margin-top:12px">حفظ الكوبون</button>
      <p class="tiny" style="margin:8px 0 0">مرة واحدة لكل جهاز، والخصم بيتسجل على الطلب بعد ما يتسجل.</p>
      ` : '<p class="tiny" style="margin:0">مفيش كوبون متسجل.</p>'}
    </div>

    <div class="card" style="margin-top:12px">
      <h3 class="h3">حساب المشرف</h3>
      <div class="lrow"><span>الاسم</span><b>${esc(SET.supervisor_name || (session && session.name) || 'المشرف')}</b></div>
      <div class="lrow"><span>التليفون</span><b>${esc(SET.supervisor_phone || SET.shop_phone || '')}</b></div>
      <p class="tiny" style="margin:8px 0 0">حساب واحد ثابت — الدخول بكود 4 أرقام، وهو الوحيد اللي يقدر يغيّره.</p>
    </div>

    <div class="card" style="margin-top:12px">
      <h3 class="h3">بيانات المحل</h3>
      <div class="grid2" style="margin-top:12px">
        <div class="field"><label>اسم المحل</label><input id="setShop" value="${esc(SET.shop_name || '')}"></div>
        <div class="field"><label>تليفون المحل (اتصال وتوصيل)</label><input id="setPhone" inputmode="tel" value="${esc(SET.shop_phone || '')}"></div>
        <div class="field"><label>إيميل الإدارة</label><input id="setEmail" type="email" inputmode="email" dir="ltr" value="${esc(me.email || SET.shop_email || '')}" placeholder="name@example.com"></div>
        <div class="field"><label>اسم المشرف</label><input id="setSupName" value="${esc(SET.supervisor_name || (session && session.name) || '')}" placeholder="الاسم اللي يظهر في اللوحة"></div>
      </div>
      <div class="lrow" style="margin-top:10px"><span>كود الدخول</span><b>${SET.supervisor_code_hash ? 'محدد' : 'لسه ما اتحددش'}</b></div>
      ${complaintsRow('رقم الشكاوي')}
      <button class="btn" id="codeChange" style="margin-top:10px">تغيير كودي</button>
      <button class="btn primary" id="shopSave" style="margin-top:12px">حفظ بيانات المحل</button>
      <button class="btn" id="backupBtn" style="margin-top:10px">تصدير نسخة احتياطية</button>
      <p class="tiny" style="margin:8px 0 0">النسخة بتنزل ملف JSON على الجهاز. خدها قبل أي تحديث مهم.</p>
    </div>

    <div class="card" style="margin-top:12px">
      <h3 class="h3">الأصناف (${prods.filter(p => p.active).length} ظاهر للعميل)</h3>
      <div class="grid2" style="margin-top:12px">
        <div class="field"><label>صنف جديد — الاسم</label><input id="pName" placeholder="مثال: جبنة قريش 500 جم"></div>
        <div class="field"><label>السعر</label><input id="pPrice" type="number" step="0.5" inputmode="decimal" placeholder="0"></div>
        <div class="field"><label>الوحدة</label><input id="pUnit" placeholder="علبة / كجم / كيس"></div>
        <div class="field"><label>القسم</label><input id="pCat" placeholder="بقالة"></div>
        <div class="field"><label>سعر عرض (اختياري)</label><input id="pOffer" type="number" step="0.5" inputmode="decimal" placeholder="سيبه فاضي لو مفيش عرض"></div>
      </div>
      <button class="btn primary" id="pAdd" style="margin-top:12px">أضف الصنف</button>
      <div class="plist" style="margin-top:14px">
        ${prods.map(p => `<div class="prow2 ${p.active ? '' : 'off'}">
          <span class="pn">${esc(p.name)}</span>
          <input class="pinput" type="number" step="0.5" inputmode="decimal" value="${esc(String(p.price))}" data-price="${esc(p.id)}">
          <input class="pinput offer" type="number" step="0.5" inputmode="decimal" placeholder="سعر عرض" value="${p.offer_price == null ? '' : esc(String(p.offer_price))}" data-offer="${esc(p.id)}">
          <button class="btn sm" data-saveprod="${p.id}">حفظ</button>
          <button class="btn sm ${p.active ? 'ghost' : 'primary'}" data-toggleprod="${p.id}">${p.active ? 'اخفيه' : 'شغّله'}</button>
        </div>`).join('')}
      </div>
      <p class="tiny">عدّل السعر واكتب حفظ — العميل هيشوف السعر الجديد على طول. أي تعديل بيتسجل تحت باسم الصنف والسعر القديم والجديد والوقت.</p>
    </div>

    <div class="card" style="margin-top:12px">
      <h3 class="h3">آخر تعديلات الأسعار</h3>
      ${(await API.priceLog()).length ? (await API.priceLog()).map(c => `<div class="rl"><span>${esc(c.name)}<i>${timeAgo(c.at)}</i></span><b>من ${money(c.old_price)} لـ ${money(c.new_price)} ج.م</b></div>`).join('') : '<p class="tiny" style="margin:0">مفيش تعديلات لسه.</p>'}
    </div>`;
}

/* ---------- الطيار ---------- */
async function paintDrv() {
  const body = $('#drvBody');
  if (!body || !session) return;
  if (window.__LOCAL) { body.innerHTML = emptyState('offline', 'مفيش اتصال بالقاعدة', 'جرّب تاني بعد شوية'); return; }
  const mine = await API.orders({ driver_id: session.id });
  const active = mine.filter(o => o.status === 'assigned' || o.status === 'onway');
  const done = mine.filter(o => o.status === 'done');
  body.innerHTML = `
    <h2 class="sec">شغلك دلوقتي (${active.length})</h2>
    ${active.length ? active.map(o => {
      const st = STATUS[o.status];
      return `<div class="card order">
        <div class="ohead"><b>${esc(o.code)}</b><span class="pill ${st.cls}">${st.label}</span><span class="ago">${timeAgo(o.created_at)}</span></div>
        <div class="oname">${esc(o.customer_name)}</div>
        <div class="oaddr"><span class="iico">${ICO.pin}</span>${esc(o.address)}</div>
        ${o.note ? `<div class="onote"><span class="iico">${ICO.note}</span>${esc(o.note)}</div>` : ''}
        <div class="oitems">${o.items.map(i => qty(i.qty) + '× ' + esc(i.name)).join(' · ')}</div>
        <div class="ofoot">
          <b class="otot">${money(o.total)} ج.م</b>
          <a class="btn sm ghost" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.address)}" target="_blank" rel="noopener">الخريطة</a>
          <a class="btn sm ghost" href="tel:${esc(o.customer_phone)}">اتصل</a>
          <a class="btn sm ghost" href="${waChat(o.customer_phone, 'أهلاً، أنا طيار ' + (SET.shop_name || '') + ' ومعايا طلبك ' + o.code)}" target="_blank" rel="noopener">واتساب</a>
          ${o.status === 'assigned' ? `<button class="btn sm primary" data-drv="onway" data-id="${o.id}">استلمت من المحل</button>`
            : `<button class="btn sm primary" data-drv="done" data-id="${o.id}">سلّمت</button>`}
        </div>
      </div>`;
    }).join('') : emptyState('bike', 'مفيش طلبات عليك دلوقتي', 'أول ما المشرف يسندلك طلب هيظهر هنا')}
    ${done.length ? `<h2 class="sec">خلصت النهاردة (${done.length})</h2>` + done.slice(0, 6).map(o =>
      `<div class="card lrow2"><div><b>${esc(o.code)}</b><span>${esc(o.customer_name)}</span></div><b>${money(o.total)} ج.م</b></div>`).join('') : ''}`;
}

/* ============================================================
   السلة
   ============================================================ */
let cartOpen = false;
let sheetPushed = false;
function openCart() {
  cartOpen = true; paintCartSheet();
  try { history.pushState({ sheet: 'cart' }, '', '#cart'); sheetPushed = true; } catch (e) {}
}
function closeCart(fromPop) {
  cartOpen = false; reviewOpen = false;
  const el = $('#cartSheet'); if (el) el.remove();
  const sc = $('#scrim'); if (sc) sc.remove();
  if (!fromPop && sheetPushed) { sheetPushed = false; try { history.back(); } catch (e) {} }
  else sheetPushed = false;
}

/* سطر خصم أول طلب — فوق السلة، وبان من غير سكرول */
function firstOrderBarHTML() {
  if (!firstEligible || !cust) return '';
  const fo = firstOffNow();
  if (fo > 0) return `<div class="cp-bar on fo"><b>خصم أول طلب من التطبيق −${money(fo)} ج.م اتطبق</b></div>`;
  const need = (Number(cust.first_min) || 200) - cartEligibleTotal();
  if (need <= 0) return '';
  const amt = money(Number(cust.tier1_amount) || 25);
  /* لو السلة فيها سجاير، لازم نقول إنها مش بتتحسب — غير كده العميل يضيف سجاير أكتر ومايجيلوش خصم */
  if (cartHasCig()) return `<div class="cp-bar fo-hint"><b>السجاير مش بتتحسب في الخصم — ضيف ${money(need)} ج.م من باقي الأقسام عشان تاخد خصم ${amt} ج.م</b></div>`;
  return `<div class="cp-bar fo-hint"><b>ضيف ${money(need)} ج.م عشان تاخد خصم ${amt} ج.م</b></div>`;
}

/* سطور الخصم فوق الإجمالي في السلة */
function cartDiscountLines() {
  if (!cart.length) return '';
  const fo = firstOffNow();
  if (fo <= 0 && !coupon) return '';
  return (cartHasCig() ? `<div class="lrow small"><span>السجاير مستثناة من الخصم</span><b>${money(cartTotal() - cartEligibleTotal())} ج.م</b></div>` : '')
    + `<div class="lrow small"><span>قبل الخصم</span><b>${money(cartTotal())} ج.م</b></div>`
    + (fo > 0 ? `<div class="lrow small" style="color:var(--bm-success)"><span>خصم أول طلب من التطبيق</span><b>−${money(fo)} ج.م</b></div>` : '')
    + (coupon ? `<div class="lrow small" style="color:var(--bm-success)"><span>خصم ${esc(coupon.code)}</span><b>−${money(couponOff())} ج.م</b></div>` : '');
}

/* شريط الكوبون — فوق السلة على طول، مش محتاج سكرول */
function couponBarHTML() {
  if (coupon) {
    return `<div class="cp-bar on">
      <b>كوبون ${esc(coupon.code)} — خصم ${money(couponOff())} ج.م اتطبق</b>
      <button class="quiet" id="cpClear">شيله</button>
    </div>`;
  }
  return `<div class="cp-bar">
    <input id="cpCode" placeholder="عندك كوبون؟ اكتبه هنا" autocomplete="off">
    <button class="btn sm" id="cpApply">تطبيق</button>
  </div>${couponNote ? `<p class="cp-msg">${esc(couponNote)}</p>` : ''}`;
}

function paintCartSheet() {
  const DF = loadDraftFields();
  let sc = $('#scrim'), sheet = $('#cartSheet');
  if (!sc) { sc = document.createElement('div'); sc.id = 'scrim'; sc.className = 'scrim'; sc.addEventListener('click', closeCart); document.body.appendChild(sc); }
  if (!sheet) { sheet = document.createElement('div'); sheet.id = 'cartSheet'; sheet.className = 'sheet'; document.body.appendChild(sheet); }
  sc.classList.add('on'); sheet.classList.add('on');
  sheet.innerHTML = `
    <div class="sheet-head"><b>سلة الطلب</b><button class="x" data-cart-close="1">✕</button></div>
    ${cart.length ? firstOrderBarHTML() : ''}
    ${cart.length ? couponBarHTML() : ''}
    <div class="sheet-body">
      ${cart.length ? cart.map(i => `<div class="citem">
        <img class="ci-i" src="${imgSrc((window.__PRODS || []).find(x => x.id === i.pid) || i)}" alt="" loading="lazy" decoding="async">
        <div class="ci-t"><b>${esc(i.name)}</b><span>${money(i.price)} ج.م × ${qty(i.qty)}</span></div>
        <div class="step"><button data-dec="${i.pid}">−</button><span>${qty(i.qty)}</span><button data-inc="${i.pid}">+</button></div>
        <b class="ci-l">${money(i.price * i.qty)}</b>
      </div>`).join('') : emptyState('cart', 'السلة فاضية', 'ضيف أصناف من المتجر وارجع هنا')}
      ${cart.length ? `
      ${reviewOpen && draft ? `
      <div class="review">
        <h3 class="h3">راجع طلبك</h3>
        <div class="rv-row"><span>الاسم</span><b>${esc(draft.name)}</b></div>
        <div class="rv-row"><span>التليفون</span><b dir="ltr">${esc(draft.phone)}</b></div>
        <div class="rv-row"><span>العنوان</span><b>${esc(draft.address)}</b></div>
        ${draft.note ? `<div class="rv-row"><span>ملاحظات</span><b>${esc(draft.note)}</b></div>` : ''}
        <div class="rv-row"><span>عدد الأصناف</span><b>${cart.length}</b></div>
        <div class="rv-row"><span>طريقة الدفع</span><b>عند الاستلام — كاش</b></div>
        ${cartDiscountLines()}
        <div class="lrow tot" style="margin-top:12px"><span>الإجمالي</span><b>${money(cartPayable())} ج.م</b></div>
        ${SET.free_delivery === 'on' ? '<div class="lrow small"><span>التوصيل</span><b>مجاني</b></div>' : ''}
        <button class="btn primary wide" id="confirmOrder" style="margin-top:12px">أكد وابعت الطلب</button>
        <button class="btn wide" id="editOrder" style="margin-top:10px">تعديل البيانات</button>
        <p class="tiny" style="margin:10px 0 0">بالضغط على «أكد وابعت» الطلب بيتسجل عند المحل ومش بيتلغى من التطبيق — كلم المحل لو عايز تغيّره.</p>
      </div>
      ` : `
      <div class="grid2" style="margin-top:14px">
        <div class="field"><label>اسمك</label><input id="cName" placeholder="الاسم" value="${esc(DF.name || LAST.name || '')}"></div>
        <div class="field"><label>تليفونك</label><input id="cPhone" inputmode="tel" placeholder="01xxxxxxxxx" value="${esc(DF.phone || LAST.phone || '')}"></div>
      </div>
      <div class="field" style="margin-top:10px"><label>العنوان بالتفصيل</label><input id="cAddr" placeholder="الشارع — رقم العمارة — الدور" value="${esc(DF.address || LAST.address || '')}"></div>
      <div class="field" style="margin-top:10px"><label>ملاحظات (اختياري)</label><input id="cNote" placeholder="مثال: من غير شطة" value="${esc(DF.note || '')}"></div>
      ${cartDiscountLines()}
      <div class="lrow tot" style="margin-top:14px"><span>الإجمالي</span><b>${money(cartPayable())} ج.م</b></div>
      ${SET.free_delivery === 'on' ? '<div class="lrow small"><span>التوصيل</span><b>مجاني</b></div>' : ''}
      <button class="btn primary wide" id="placeOrder" style="margin-top:12px">راجع الطلب</button>`}
      ` : '<button class="btn wide" data-cart-close="1">ارجع للأصناف</button>'}
    </div>`;
  ['cName', 'cPhone', 'cAddr', 'cNote'].forEach(function (id) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', saveDraftFields);
  });
}

function paintCartState() {
  const bar = $('.cartbar');
  if (bar) {
    if (!cartCount()) bar.remove();
    else {
      bar.querySelector('.cb-count').textContent = cartCount();
      bar.querySelector('b').textContent = money(cartTotal()) + ' ج.م';
    }
  }
}

/* بيقرا الفورم ويتأكد منه. بيرجّع البيانات أو null لو فيه حاجة ناقصة */
function collectDraft() {
  const name = ($('#cName') || {}).value || '';
  const phone = ($('#cPhone') || {}).value || '';
  const addr = ($('#cAddr') || {}).value || '';
  const note = ($('#cNote') || {}).value || '';
  if (!cart.length) return null;
  if (!name.trim()) { toast('اكتب اسمك'); return null; }
  const ph = digitsOnly(phone);
  if (ph.length < 10) { toast('اكتب رقم تليفون صح'); return null; }
  if (!addr.trim()) { toast('اكتب العنوان'); return null; }
  return { name: name.trim(), phone: ph, address: addr.trim(), note: note.trim() };
}

/* ترجمة أخطاء السيرفر لرسالة عربي مفهومة */
function orderError(e) {
  const m = String((e && e.message) || '');
  const map = {
    'too-many-orders': 'طلبات كتير من الجهاز ده — استنى شوية وجرب تاني',
    'bad-name': 'اكتب اسمك صح — حرفين على الأقل',
    'bad-phone': 'رقم التليفون مش مظبوط — راجع الأرقام',
    'bad-address': 'اكتب عنوان أوضح — ٥ حروف على الأقل',
    'bad-note': 'الملاحظة طويلة — اختصرها',
    'too-many-items': 'الطلب فيه أصناف كتير — قسّمه على طلبين',
    'bad-qty': 'الكمية مش مظبوطة',
    'total-too-big': 'إجمالي الطلب كبير — اتصل بالمحل',
    'empty-order': 'السلة فاضية',
    'code-collision': 'حصل تعارض في كود الطلب — جرّب تاني',
    'save-failed': 'الطلب مااتحفظش على الجهاز. جرّب تاني — لو كرر، التخزين ممتلئ.'
  };
  if (m.indexOf('product-unknown') === 0) return 'صنف مش متاح دلوقتي — حدّث السلة وجرّب تاني';
  if (map[m]) return map[m];
  if (/too-many/i.test(m)) return 'محاولات كتير — استنى دقيقة وجرب تاني';
  return 'حصلت مشكلة والطلب مااتحفظش. جرّب تاني.';
}

async function placeOrder() {
  const d = draft || collectDraft();
  if (!d) return;
  const name = d.name, ph = d.phone, addr = d.address, note = d.note;
  if (!cart.length) return;
  const items = cart.map(i => ({
    product_id: i.pid, name: i.name, price: i.price, qty: i.qty, unit: i.unit,
    line_total: Math.round(i.price * i.qty * 100) / 100
  }));
  let order = null;
  try {
    order = await API.createOrder({
      customer_name: name.trim(),
      customer_phone: ph,
      address: addr.trim(),
      note: note.trim(),
      total: cartTotal(),
      delivery_free: SET.free_delivery === 'on'
    }, items);
  } catch (e) {
    toast(orderError(e));
    return;
  }
  /* خصم أول طلب: التحقق قبل الطلب، والتطبيق بعده (دالة منفصلة، زي الكوبون) */
  const foNow = firstOffNow();
  if (foNow > 0) {
    try {
      const fo = await API.firstOrderApply(order.id, order.code);
      if (fo && fo.ok) { order.total = Number(fo.total) || order.total; }
    } catch (e) {}
    firstOff = 0;
  }
  /* سلسلة ٧ أيام: بتتحسب بعد الخصم الأول، ولو اليوم السابع بتدي خصم ٥٠ بدل الختمة */
  try {
    const st = await API.streakApply(order.id, order.code);
    if (st && st.ok && st.reward) {
      order.total = Number(st.total) || order.total;
      toast('خصم سلسلة ٧ أيام −' + money(st.amount) + ' ج.م اتطبق');
    }
  } catch (e) {}
  /* الكوبون: التحقق قبل الطلب، والخصم بعد ما الطلب يتسجل (دالة منفصلة) */
  if (coupon) {
    try {
      const ap = await API.couponApply(coupon.code, order.id, order.code);
      if (ap && ap.ok) { order.total = Number(ap.total) || order.total; }
      else { toast(couponMsg(ap)); }
    } catch (e) { toast('الكوبون مش اتطبق — كلم المحل'); }
    coupon = null; couponNote = '';
  }
  saveLastOrder(cart.map(i => ({ pid: i.pid, qty: i.qty })));
  try { localStorage.setItem('beshry_last_cust', JSON.stringify({ name: name.trim(), phone: ph })); } catch (e) {}
  LAST = { name: name.trim(), phone: ph, address: addr.trim() };
  rememberOrder({ code: order.code, tail: ph.slice(-4), at: new Date().toISOString(),
                  summary: items.map(i => qty(i.qty) + '× ' + i.name).join(' · ') + ' — ' + money(order.total) + ' ج.م' });
  cart = []; saveCart(); clearDraftFields(); closeCart(); reviewOpen = false; draft = null;
  lastOrderId = order.id;
  let full = null;
  try { full = await API.track(order.code, ph.slice(-4)); } catch (e) { full = null; }
  trackOrder = full || { id: order.id, code: order.code, status: 'new', total: order.total,
                         address: addr, customer_name: name, customer_phone: ph,
                         delivery_free: SET.free_delivery === 'on',
                         items: items.map(i => ({ name: i.name, qty: i.qty, line_total: i.line_total })) };
  let waOpened = false;
  try { const w = window.open(waLink(order, items), '_blank'); waOpened = !!w; } catch (e) { waOpened = false; }
  waBlocked = !waOpened;
  go('track');
}

/* ============================================================
   الأحداث
   ============================================================ */
function addToCart(pid) {
  const p = (window.__PRODS || []).find(x => x.id === pid);
  if (!p) return;
  /* صنف من غير سعر: مفيش حاجة تتحط في السلة بسعر 0 */
  if (isPor(p)) { toast('الصنف ده سعره عند الطلب — اسألنا عليه على واتساب'); return; }
  const it = cart.find(i => i.pid === pid);
  if (it) it.qty = Math.round((it.qty + 1) * 100) / 100;
  else cart.push({ pid: p.id, name: p.name, price: p.price, unit: p.unit, qty: 1 });
  saveCart();
  render();
  const box = document.querySelector('.step span');
  if (box) { box.classList.add('bump'); setTimeout(() => box.classList.remove('bump'), 240); }
}
function decFromCart(pid) {
  const it = cart.find(i => i.pid === pid);
  if (!it) return;
  it.qty = Math.round((it.qty - 1) * 100) / 100;
  if (it.qty <= 0) cart = cart.filter(i => i.pid !== pid);
  saveCart();
  render();
}

/* تابين مفتوحين: تغيير السلة أو الطلبات في تاب بيتحدّث في التاني */
window.addEventListener('storage', function (e) {
  if (e.key === 'beshry_cart') {
    loadCart(); paintCartState();
    if (cartOpen) paintCartSheet();
  } else if (e.key === 'beshry_my_orders' && route === 'myorders') {
    render();
  }
});

document.addEventListener('click', async e => {
  const t = e.target;

  /* ===== الكوبون ===== */
  if (t.closest('#cpApply')) {
    const inp = $('#cpCode');
    const raw = inp ? inp.value.trim() : '';
    if (!raw) { couponNote = 'اكتب كود الكوبون الأول.'; paintCartSheet(); return; }
    try {
      const r = await API.couponCheck(raw);
      if (r && r.ok) { coupon = { code: r.code, amount: Number(r.amount) || 0 }; couponNote = ''; toast('الكوبون اتطبق — خصم ' + money(r.amount) + ' ج.م'); }
      else { coupon = null; couponNote = couponMsg(r); }
    } catch (err) { coupon = null; couponNote = 'مفيش اتصال — جرّب تاني.'; }
    paintCartSheet();
    return;
  }
  if (t.closest('#cpClear')) { coupon = null; couponNote = ''; paintCartSheet(); return; }
  if (t.closest('#cmpSave')) {
    const on = $('#cmpOn') ? $('#cmpOn').checked : false;
    const start = $('#cmpStart') ? $('#cmpStart').value : '';
    const end = $('#cmpEnd') ? $('#cmpEnd').value : '';
    const btn = $('#cmpSave');
    if (btn) { btn.disabled = true; btn.textContent = 'بيتحفظ…'; }
    try {
      const r = await API.campaignSet({ active: !!on, start: start, end: end });
      if (r && r.ok) toast(r.open_now ? 'الحملة شغالة' : (r.active ? 'الحملة مستنية ميعادها' : 'الحملة اتقفلت'));
      else toast(r && r.error === 'bad-range' ? 'التاريخ غلط — النهاية قبل البداية' : 'مش اتجفظ — جرّب تاني', 'err');
    } catch (err) { toast('مفيش اتصال — جرّب تاني', 'err'); }
    await paintSup();
    return;
  }
  if (t.closest('#cpSave')) {
    const on = $('#cpOn') ? $('#cpOn').checked : false;
    const from = $('#cpFrom') ? $('#cpFrom').value : '';
    const to = $('#cpTo') ? $('#cpTo').value : '';
    const amount = $('#cpAmount') ? $('#cpAmount').value : '';
    const btn = $('#cpSave');
    if (btn) { btn.disabled = true; btn.textContent = 'بيتحفظ…'; }
    try {
      const r = await API.couponSet({ active: !!on, from: from, to: to, amount: Number(amount) });
      if (r && r.ok) toast(on ? 'الكوبون شغال' : 'الكوبون اتقفل');
      else toast(r && r.error === 'bad-time' ? 'الوقت غلط — اكتب من/لحد صح' : 'مش اتجفظ — جرّب تاني', 'err');
    } catch (err) { toast('مفيش اتصال — جرّب تاني', 'err'); }
    await paintSup();
    return;
  }

  /* ===== هدية العميل رقم المئة ===== */
  if (t.closest('[data-gift-claim]')) {
    const btn = t.closest('[data-gift-claim]');
    const serial = Number(btn.getAttribute('data-gift-claim')) || 0;
    btn.disabled = true; btn.textContent = 'بيتسجل…';
    try {
      const r = await API.customerClaim(serial, SET.supervisor_name || (session && session.name) || '');
      if (r && r.ok) toast('اتسجل صرف هدية العميل رقم ' + arNum(serial));
      else toast(r && r.error === 'already' ? 'الهدية دي اتصرفت قبل كده' : 'مش اتسجل — جرّب تاني', 'err');
    } catch (e) { toast('مفيش اتصال — جرّب تاني', 'err'); }
    await paintSup();
    return;
  }

  /* ===== كرت القهوة ===== */
  if (t.closest('#cofStamp')) { await doCoffeeStamp(); return; }
  if (t.closest('#cofLook')) { await doCoffeeLookup(); return; }
  if (t.closest('#cofRefresh')) { await refreshCoffee(true); return; }
  if (t.closest('[data-copy-code]')) {
    const code = (coffee && coffee.code) || '';
    try {
      if (navigator.clipboard && code) { await navigator.clipboard.writeText(code); toast('الكود اتنسخ'); }
      else toast('الكود: ' + arNum(code));
    } catch (err) { toast('الكود: ' + arNum(code)); }
    return;
  }
  if (t.closest('#cofAttachToggle')) {
    const box = $('#cofAttachBox');
    if (box) box.hidden = !box.hidden;
    return;
  }
  if (t.closest('#cofAttachBtn')) {
    const inp = $('#cofAttachCode');
    const code = digitsOnly(inp ? inp.value : '');
    if (!code) { toast('اكتب الكود الأول', 'err'); return; }
    try {
      const r = await API.coffeeAttach(code);
      if (r && r.ok) {
        coffee = r; saveCoffeeCache(); toast('الكارت اتربط بالجهاز ده');
        const a = $('#app'); if (a && route === 'coffee') a.innerHTML = screenCoffee();
      } else if (r && r.error === 'device-busy') toast('الجهاز ده عليه كارت تاني فيه ختمات', 'err');
      else toast('مفيش كارت بالكود ده', 'err');
    } catch (err) { toast('مفيش اتصال — جرّب تاني', 'err'); }
    return;
  }

  const goEl = t.closest('[data-go]');
  if (goEl) {
    if (goEl.dataset.go === 'login') { pin = ''; loginMode = 'pin'; }
    go(goEl.dataset.go);
    return;
  }
  if (t.id === 'retryBtn') { location.reload(); return; }
  if (t.closest('[data-logout]')) { clearSession(); ui.supTab = 'orders'; ui.filter = 'all'; go('cust'); return; }
  if (t.closest('[data-cart]')) { openCart(); return; }
  if (t.closest('[data-again]')) { reorderAgain(); return; }
  const asg = t.closest('[data-assign2]');
  if (asg) {
    try { await API.updateOrder(asg.dataset.assign2, { driver_id: asg.dataset.drvId, status: 'assigned', assigned_at: new Date().toISOString() }); }
    catch (e) { toast('الطلب مااتسندش — جرّب تاني'); return; }
    toast('الطلب اتسند للطيار');
    await paintSup();
    return;
  }
  if (t.closest('[data-cart-close]')) { closeCart(); return; }
  const inc = t.closest('[data-inc]'), dec = t.closest('[data-dec]');
  if (inc) { addToCart(inc.dataset.inc); return; }
  if (dec) { decFromCart(dec.dataset.dec); return; }
  const cat = t.closest('[data-cat]');
  if (cat) { ui.cat = cat.dataset.cat; render(); return; }
  const tab = t.closest('[data-tab]');
  if (tab) { ui.supTab = tab.dataset.tab; render(); return; }
  const filt = t.closest('[data-filter]');
  if (filt) { ui.filter = filt.dataset.filter; await paintSup(); return; }
  const key = t.closest('[data-key]');
  if (key) { pressKey(key.dataset.key); return; }
  const drvBtn = t.closest('[data-drv]');
  if (drvBtn) {
    const isDone = drvBtn.dataset.drv === 'done';
    if (isDone && !confirm('متأكد إنك سلّمت الطلب للعميل؟')) return;
    const patch = isDone
      ? { status: 'done', delivered_at: new Date().toISOString() }
      : { status: 'onway', picked_at: new Date().toISOString() };
    try { await API.updateOrder(drvBtn.dataset.id, patch); }
    catch (e) { toast('ما اتحفظش — اتأكد من النت وجرّب تاني'); return; }
    toast(isDone ? 'تمام — الطلب اتسلّم' : 'تمام — الطلب معاك دلوقتي');
    await paintDrv();
    return;
  }
  if (t.id === 'placeOrder') {
    const d = collectDraft();
    if (d) {
      draft = d; reviewOpen = true; paintCartSheet();
      try { history.pushState({ sheet: 'review' }, '', '#review'); } catch (e) {}
    }
    return;
  }
  if (t.id === 'confirmOrder') { placeOrder(); return; }
  if (t.id === 'editOrder') { reviewOpen = false; paintCartSheet(); return; }
  const prodEl = t.closest('[data-prod]');
  if (prodEl) { prodId = prodEl.dataset.prod; go('prod'); return; }
  const mo = t.closest('[data-openorder]');
  if (mo) {
    toast('بندوّر على الطلب…');
    let o = null;
    try { o = await API.track(mo.dataset.openorder, mo.dataset.tail || ''); } catch (e) { o = null; }
    if (!o) { toast('مش لاقيين الطلب — جرّب الكود وآخر ٤ أرقام'); return; }
    trackOrder = o; lastOrderId = o.id; go('track'); return;
  }
  if (t.id === 'findOrder') {
    const c = ($('#findCode') || {}).value || '';
    const tl = ($('#findTail') || {}).value || '';
    if (!c.trim() || digitsOnly(tl).length !== 4) { toast('اكتب الكود وآخر ٤ أرقام'); return; }
    let o = null;
    try { o = await API.track(c, tl); } catch (e) { o = null; }
    if (!o) { toast('مفيش طلب بالكود ده'); return; }
    trackOrder = o; lastOrderId = o.id; go('track'); return;
  }
  if (t.id === 'forgotBtn') { loginMode = 'recover'; render(); return; }
  if (t.id === 'rcSave') {
    const rec = normRecovery(($('#rcCode').value || ''));
    if (rec.length !== 12) { $('#loginErr').textContent = 'كود الاسترجاع 12 حرف/رقم'; return; }
    if (await API.checkSupervisorRecovery(rec)) { loginMode = 'change'; render(); return; }
    $('#loginErr').textContent = 'كود الاسترجاع مش صح';
    return;
  }
  if (t.id === 'recCopy') {
    try { await navigator.clipboard.writeText(prettyRecovery(shownRecovery)); $('#recCopy').textContent = 'اتنسخ ✓'; }
    catch (e) {
      /* مفيش نسخ تلقائي: بنحدد الكود نفسه بدل ما نحطه في توست بيختفي */
      try {
        const box = $('#recBox');
        const r = document.createRange(); r.selectNodeContents(box);
        const sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
        $('#recCopy').textContent = 'الكود محدد — اضغط عليه مطول وانسخه';
      } catch (e2) { toast('انسخه بإيدك من الشاشة'); }
    }
    return;
  }
  if (t.id === 'recOk') {
    if (session && session.role === 'supervisor') { loginMode = 'pin'; justSetCode = ''; go('sup'); return; }
    if (justSetCode) {
      const c = justSetCode; justSetCode = '';
      const r = await API.supervisorByCode(c);
      if (r) {
        await startSession('supervisor', 'sup', (r.name || 'المشرف'), SET.supervisor_code_hash);
        loginMode = 'pin'; ui.supTab = 'orders'; ui.filter = 'all'; go('sup'); return;
      }
    }
    loginMode = 'pin'; render(); return;
  }
  if (t.id === 'ncSave') {
    const c1 = digitsOnly($('#ncA').value), c2 = digitsOnly($('#ncB').value);
    if (c1 !== c2) { $('#loginErr').textContent = 'الكودين مش زي بعض'; return; }
    const hashes = (await API.driverCodeHashes()).filter(Boolean);
    const bad = codeProblem(c1, hashes);
    if (bad) { $('#loginErr').textContent = bad; return; }
    if (loginMode === 'drvchange') {
      if (!pendingDriver) { loginMode = 'pin'; render(); return; }
      await API.setDriverCode(pendingDriver.id, c1);
      await startSession('driver', pendingDriver.id, pendingDriver.name, pendingDriver.code_hash || 'sb');
      pendingDriver = null; pin = ''; loginMode = 'pin'; go('drv');
      return;
    }
    const rec = genRecovery();
    let res = true;
    try { res = await API.setSupervisorCode(c1, rec); }
    catch (e) {
      $('#loginErr').textContent = /too-many/i.test(String(e && e.message))
        ? 'محاولات كتير — استنى دقيقة وجرب تاني'
        : 'حصلت مشكلة في الاتصال، جرب تاني';
      return;
    }
    if (res && res.error) {
      if (res.error === 'wrong-recovery') { SB_PENDING_RECOVERY = null; loginMode = 'recover'; render(); $('#loginErr').textContent = 'كود الاسترجاع مش صح'; return; }
      if (res.error === 'wrong-code') { $('#loginErr').textContent = 'الكود القديم مش صح'; return; }
      $('#loginErr').textContent = res.error;
      return;
    }
    justSetCode = c1;
    SET = await API.settings();
    shownRecovery = (typeof window.__SB_NEW_RECOVERY === 'string' && window.__SB_NEW_RECOVERY) || rec;
    loginMode = 'showrec'; render();
    return;
  }
  if (t.id === 'backupBtn') {
    try {
      const raw = await API.exportJSON();
      const blob = new Blob([raw], { type: 'application/json' });
      const el = document.createElement('a');
      el.href = URL.createObjectURL(blob);
      el.download = 'beshry-backup-' + new Date().toISOString().slice(0, 10) + '.json';
      el.click();
      toast('النسخة نزلت');
    } catch (e) { toast('التصدير فشل'); }
    return;
  }
  if (t.id === 'codeChange') { pin = ''; loginMode = 'change'; go('login'); return; }
  const drvPhoneBtn = t.closest('[data-drv-phone]');
  if (drvPhoneBtn) {
    const id = drvPhoneBtn.dataset.drvPhone;
    const inp = document.querySelector('[data-drv-phone-input="' + id + '"]');
    const ph = digitsOnly((inp && inp.value) || '');
    if (ph.length < 10) { toast('رقم الطيار لازم 10 أرقام على الأقل'); return; }
    await API.setDriverPhone(id, ph);
    toast('رقم الطيار اتحفظ');
    await paintSup();
    return;
  }
  const drvCodeBtn = t.closest('[data-drv-code]');
  if (drvCodeBtn) {
    const id = drvCodeBtn.dataset.drvCode;
    const all = await API.allDrivers();
    const dr = all.find(x => x.id === id) || {};
    const had = !!dr.code_hash;
    if (had && !confirm('كود جديد هيغيّر كود ' + (dr.name || 'الطيار') + ' الحالي، وهيتقفل من أي جهاز داخل بيه. تكمّل؟')) return;
    const code = await genDriverCode();
    if (!code) { toast('مش عارف أولّد كود، جرب تاني'); return; }
    try { await API.setDriverTempCode(id, code); }
    catch (e) { toast('الكود ما اتحفظش، جرب تاني'); return; }
    await paintSup();
    showOnceCode({
      title: 'كود ' + (dr.name || 'الطيار') + (had ? ' الجديد' : ' المؤقت'),
      sub: 'قوله للطيار دلوقتي. أول دخول هيكتب الكود ده، وبعدها التطبيق هيطلب منه يغيّره لكوده.',
      code: code
    });
    return;
  }
  if (t.id === 'dAdd') {
    const nm = ($('#dName').value || '').trim(), ph = digitsOnly($('#dPhone').value), cd = digitsOnly($('#dCode').value);
    if (!nm || ph.length < 10) { toast('اكتب اسم الطيار وتليفونه'); return; }
    const hashes = (await API.driverCodeHashes()).concat([SET.supervisor_code_hash].filter(Boolean));
    const bad = codeProblem(cd, hashes);
    if (bad) { toast(bad); return; }
    try { await API.addDriver({ name: nm, phone: ph, code: cd }); }
    catch (e) { toast('الطيار ما اتضافش، جرب تاني'); return; }
    await paintSup();
    showOnceCode({
      title: 'كود ' + nm + ' المؤقت',
      sub: 'الطيار اتضاف. قوله الكود ده — أول دخول هيطلب منه يغيّره لكوده.',
      code: cd
    });
    return;
  }
  const tog = t.closest('[data-drv-toggle]');
  if (tog) {
    const willStop = tog.textContent.indexOf('وقفه') > -1;
    if (willStop && !confirm('توقف الطيار؟ مش هيقدر يدخل بكوده لحد ما تشغّله تاني.')) return;
  }
  if (tog) {
    const id = tog.dataset.drvToggle;
    const all = await API.allDrivers();
    const d = all.find(x => x.id === id);
    await API.setDriverActive(id, !d.active);
    await paintSup();
    return;
  }
  const saveProd = t.closest('[data-saveprod]');
  if (saveProd) {
    const id = saveProd.dataset.saveprod;
    const inp = document.querySelector('[data-price="' + id + '"]');
    const v = parseFloat(inp.value);
    if (!(v >= 0)) { toast('اكتب سعر صح'); return; }
    const offInp = document.querySelector('[data-offer="' + id + '"]');
    const offRaw = offInp ? String(offInp.value).trim() : '';
    const off = offRaw === '' ? null : parseFloat(offRaw);
    if (off != null && !(off >= 0)) { toast('سعر العرض مش رقم صح'); return; }
    if (off != null && off >= v) { toast('سعر العرض لازم يكون أقل من السعر — أو سيبه فاضي'); return; }
    await API.updateProduct(id, { price: Math.round(v * 100) / 100, offer_price: off == null ? '' : Math.round(off * 100) / 100 });
    await paintSup();
    return;
  }
  const toggleProd = t.closest('[data-toggleprod]');
  if (toggleProd) {
    const id = toggleProd.dataset.toggleprod;
    const all = await API.allProducts();
    const p = all.find(x => x.id === id);
    await API.updateProduct(id, { active: !p.active });
    await paintSup();
    return;
  }
  if (t.id === 'pAdd') {
    const nm = ($('#pName').value || '').trim();
    const pr = parseFloat(($('#pPrice').value || '').replace(',', '.'));
    const un = ($('#pUnit').value || '').trim() || 'قطعة';
    const ct = ($('#pCat').value || '').trim() || 'بقالة';
    if (!nm || !(pr >= 0)) { toast('اكتب اسم الصنف والسعر'); return; }
    const offA = parseFloat(($('#pOffer').value || '').replace(',', '.'));
    await API.addProduct({ name: nm, price: Math.round(pr * 100) / 100, unit: un, cat: ct,
                           offer_price: (isFinite(offA) && offA > 0 && offA < pr) ? Math.round(offA * 100) / 100 : '' });
    await paintSup();
    return;
  }
  if (t.id === 'shopSave') {
    const supName = ($('#setSupName').value || '').trim();
    SET = await API.saveSettings({
      shop_name: ($('#setShop').value || '').trim() || SET.shop_name,
      shop_phone: digitsOnly($('#setPhone').value),
      shop_email: ($('#setEmail').value || '').trim(),
      supervisor_name: supName
    });
    if (session && session.role === 'supervisor') { session.name = supName || SET.supervisor_name || 'المشرف'; saveSession(); }
    const hn = document.querySelector('.hdr-name');
    if (hn && session) hn.textContent = session.name;   /* الهيدر بيتحدّث على طول */
    await paintSup();
    toast('اتحفظ');
    return;
  }
  if (t.id === 'freeSave') {
    const on = $('#freeOn').checked ? 'on' : 'off';
    SET = await API.saveSettings({ free_delivery: on, free_delivery_until: $('#freeUntil').value, free_delivery_note: $('#freeNote').value, slogan: ($('#shopSlogan').value || '').trim() });
    await paintSup();
    toast('اتحفظ');
    return;
  }
});

document.addEventListener('change', async e => {
  const sel = e.target.closest('[data-assign]');
  if (!sel || !sel.value) return;
  await API.updateOrder(sel.dataset.assign, { driver_id: sel.value, status: 'assigned', assigned_at: new Date().toISOString() });
  await paintSup();
});

document.addEventListener('input', e => {
  if (e.target.id === 'q') { ui.q = e.target.value; if (ui.q.trim()) ui.cat = 'الكل'; render(); }
});

async function pressKey(k) {
  const err = $('#loginErr');
  if (k === 'del') { pin = pin.slice(0, -1); }
  else if (k === 'ok') { await submitPin(); return; }
  else if (pin.length < 4) pin += k;
  const dots = $$('.pin .dot');
  dots.forEach((d, i) => d.classList.toggle('on', pin.length > i));
  if (pin.length === 4) await submitPin();
}

async function submitPin() {
  const err = $('#loginErr');
  try { return await submitPinInner(err); }
  catch (e) {
    pin = '';
    $$('.pin .dot').forEach(d => d.classList.remove('on'));
    if (err) err.textContent = (e && e.message === 'too-many-attempts')
      ? 'محاولات كتير — استنى دقيقة وجرب تاني'
      : 'حصلت مشكلة في الاتصال، جرب تاني';
  }
}

async function submitPinInner(err) {
  const supLogin = await API.supervisorByCode(pin);
  if (supLogin) {
    await startSession('supervisor', 'sup', ((supLogin && supLogin.name) || (SET && SET.supervisor_name) || 'المشرف'), SET.supervisor_code_hash);
    ui.supTab = 'orders'; ui.filter = 'all';
    pin = ''; go('sup'); return;
  }
  const d = await API.driverByCode(pin);
  if (d) {
    if (d.must_change) { pendingDriver = d; pin = ''; loginMode = 'drvchange'; render(); return; }
    await startSession('driver', d.id, d.name, d.code_hash);
    pin = ''; go('drv'); return;
  }
  pin = '';
  $$('.pin .dot').forEach(d => d.classList.remove('on'));
  if (err) err.textContent = 'الكود مش مظبوط، جرب تاني';
}

/* ============================================================
   تنبيه الطلب الجديد — صوت + اهتزاز
   ============================================================ */
let seenOrders = null;
let pollTimer = null;
let audioCtx = null;

function ding() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      audioCtx = audioCtx || new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      [0, 0.24].forEach((t, i) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        const at = audioCtx.currentTime + t;
        o.type = 'sine';
        o.frequency.value = i ? 1046 : 784;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.28, at + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(at); o.stop(at + 0.22);
      });
    }
  } catch (e) {}
  try { if (navigator.vibrate) navigator.vibrate([200, 100, 200]); } catch (e) {}
}

function startPolling() { stopPolling(); pollTimer = setInterval(pollTick, 6000); }
function stopPolling() { if (pollTimer) { clearInterval(pollTimer); pollTimer = null; } }

async function pollTick() {
  try {
    if (route === 'sup') {
      const all = await API.orders({});
      const ids = all.map(o => o.id);
      if (seenOrders === null) { seenOrders = new Set(ids); return; }
      const fresh = ids.filter(id => !seenOrders.has(id));
      if (!fresh.length) return;
      ids.forEach(id => seenOrders.add(id));
      ding();
      toast(fresh.length === 1 ? 'طلب جديد وصل' : fresh.length + ' طلبات جديدة');
      if (ui.supTab === 'orders') await paintSup();
      return;
    }
    if (route === 'drv' && session) {
      const mine = await API.orders({ driver_id: session.id });
      const act = mine.filter(o => o.status === 'assigned' || o.status === 'onway').map(o => o.id);
      if (seenOrders === null) { seenOrders = new Set(act); return; }
      const fresh = act.filter(id => !seenOrders.has(id));
      if (!fresh.length) return;
      act.forEach(id => seenOrders.add(id));
      ding();
      toast('عليك طلب جديد');
      await paintDrv();
    }
  } catch (e) {}
}

/* ============================================================
   التقارير — كل رقم من طلبات حقيقية، ومفيش تقديرات
   ============================================================ */
function dkey(d) { const x = new Date(d); return x.getFullYear() + '-' + (x.getMonth() + 1) + '-' + x.getDate(); }
function mkey(d) { const x = new Date(d); return x.getFullYear() * 100 + x.getMonth(); }
function sumT(a) { return Math.round(a.reduce((s, o) => s + (Number(o.total) || 0), 0) * 100) / 100; }
function minsBetween(a, b) { if (!a || !b) return null; const m = (new Date(b) - new Date(a)) / 60000; return (m > 0 && m < 1440) ? m : null; }
function avgOf(a) { const v = a.filter(x => x != null); if (!v.length) return null; return Math.round((v.reduce((s, x) => s + x, 0) / v.length) * 10) / 10; }
function hourLabel(h) { const h12 = ((h + 11) % 12) + 1; return h12 + (h < 12 ? ' الصبح' : h < 17 ? ' الضهر' : ' بالليل'); }
const NOT_ENOUGH = '<div class="card"><p class="tiny" style="margin:0">مش كفاية داتا</p></div>';

async function reportHTML() {
  const all = await API.orders({});
  const prods = await API.allProducts();
  const drivers = await API.allDrivers();
  const now = new Date();
  const live = all.filter(o => o.status !== 'canceled');
  const today = live.filter(o => dkey(o.created_at) === dkey(now));
  const tm = mkey(now), pm = mkey(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  const thisM = live.filter(o => mkey(o.created_at) === tm);
  const prevM = live.filter(o => mkey(o.created_at) === pm);
  const cut = Date.now() - 30 * 86400000;
  const m30 = live.filter(o => new Date(o.created_at).getTime() >= cut);

  const byName = new Map();
  m30.forEach(o => (o.items || []).forEach(i => {
    const r = byName.get(i.name) || { name: i.name, q: 0, v: 0 };
    r.q += Number(i.qty) || 0; r.v += Number(i.line_total) || 0;
    byName.set(i.name, r);
  }));
  const rows = Array.from(byName.values());
  const topQ = rows.slice().sort((a, b) => b.q - a.q).slice(0, 10);
  const topV = rows.slice().sort((a, b) => b.v - a.v).slice(0, 10);
  const moved = new Set(rows.map(r => r.name));
  const slow = prods.filter(p => p.active && !moved.has(p.name));

  const drv = drivers.map(d => {
    const mine = live.filter(o => o.driver_id === d.id);
    const done = mine.filter(o => o.status === 'done');
    const canc = all.filter(o => o.driver_id === d.id && o.status === 'canceled').length;
    return { name: d.name, n: mine.length, avg: avgOf(done.map(o => minsBetween(o.assigned_at, o.delivered_at))), cancel: (mine.length + canc) ? Math.round(canc / (mine.length + canc) * 1000) / 10 : null };
  }).filter(r => r.n || r.cancel);

  const hours = new Array(24).fill(0);
  m30.forEach(o => hours[new Date(o.created_at).getHours()]++);
  const peak = hours.map((c, h) => ({ h: h, c: c })).filter(x => x.c).sort((a, b) => b.c - a.c).slice(0, 3);

  const diff = prevM.length ? Math.round(((sumT(thisM) - sumT(prevM)) / (sumT(prevM) || 1)) * 1000) / 10 : null;
  const avgToday = today.length ? Math.round(sumT(today) / today.length * 100) / 100 : null;

  return `
    <h2 class="sec">النهاردة</h2>
    ${today.length ? `<div class="rep">
      <div class="rep-c"><span>طلبات</span><b>${today.length}</b></div>
      <div class="rep-c"><span>مبيعات</span><b>${money(sumT(today))}<small>ج.م</small></b></div>
      <div class="rep-c"><span>متوسط الطلب</span><b>${money(avgToday)}<small>ج.م</small></b></div>
    </div>` : '<div class="card"><p class="tiny" style="margin:0">مفيش طلبات النهاردة لسه</p></div>'}

    <h2 class="sec">الشهر ده مقابل اللي فات</h2>
    <div class="card">
      <div class="lrow"><span>طلبات الشهر ده</span><b>${thisM.length}</b></div>
      <div class="lrow"><span>مبيعات الشهر ده</span><b>${money(sumT(thisM))} ج.م</b></div>
      <div class="lrow"><span>طلبات الشهر اللي فات</span><b>${prevM.length}</b></div>
      <div class="lrow"><span>مبيعات الشهر اللي فات</span><b>${money(sumT(prevM))} ج.م</b></div>
      ${diff === null ? '<div class="lrow small"><span>الفرق</span><b>مفيش شهر سابق للمقارنة</b></div>'
        : `<div class="lrow small"><span>الفرق في المبيعات</span><b>${diff > 0 ? '+' : ''}${diff}%</b></div>`}
    </div>

    <h2 class="sec">أعلى 10 أصناف بالكمية (30 يوم)</h2>
    ${m30.length >= 3 && topQ.length ? `<div class="card">${topQ.map((r, i) => `<div class="rl"><span>${i + 1}. ${esc(r.name)}<i>${qty(r.q)}</i></span><b>${money(r.v)} ج.م</b></div>`).join('')}</div>` : NOT_ENOUGH}

    <h2 class="sec">أعلى 10 أصناف بالقيمة (30 يوم)</h2>
    ${m30.length >= 3 && topV.length ? `<div class="card">${topV.map((r, i) => `<div class="rl"><span>${i + 1}. ${esc(r.name)}<i>${qty(r.q)}</i></span><b>${money(r.v)} ج.م</b></div>`).join('')}</div>` : NOT_ENOUGH}

    <h2 class="sec">أصناف مالهاش حركة 30 يوم</h2>
    ${m30.length >= 3 ? (slow.length ? `<div class="card"><div class="rl"><span>عدد الأصناف</span><b>${slow.length}</b></div>${slow.slice(0, 12).map(p => `<div class="rl"><span>${esc(p.name)}<i>${esc(p.unit || '')}</i></span><b>${money(p.price)} ج.م</b></div>`).join('')}${slow.length > 12 ? `<p class="tiny">و${slow.length - 12} صنف كمان</p>` : ''}</div>` : '<div class="card"><p class="tiny" style="margin:0">كل الأصناف اتحركت في آخر 30 يوم</p></div>') : NOT_ENOUGH}

    <h2 class="sec">أداء الطيارين</h2>
    ${drv.length ? `<div class="card">${drv.map(r => `<div class="rl"><span>${esc(r.name)}<i>${r.n} طلب</i></span><b>${r.avg == null ? '—' : r.avg + ' دقيقة'}</b></div>`).join('')}<p class="tiny">الدقايق = من لحظة الإسناد لحد التسليم. ${drv.some(r => r.cancel) ? 'ونسبة الإلغاء: ' + drv.filter(r => r.cancel).map(r => r.name + ' ' + r.cancel + '%').join(' — ') : 'مفيش طلبات ملغية.'}</p></div>` : '<div class="card"><p class="tiny" style="margin:0">مفيش طلبات اتسندت لطيار لسه</p></div>'}

    <h2 class="sec">ساعات الذروة (30 يوم)</h2>
    ${m30.length >= 3 && peak.length ? `<div class="card">${peak.map(p => `<div class="rl"><span>${hourLabel(p.h)}</span><b>${p.c} طلب</b></div>`).join('')}</div>` : NOT_ENOUGH}

    <p class="tiny">كل الأرقام محسوبة من الطلبات الحقيقية بس — والطلبات الملغية مستبعدة من المبيعات.</p>
  `;
}

/* ============================================================
   التشغيل
   ============================================================ */
/* تنظيف مرة واحدة: النسخ القديمة كانت بتحفظ قاعدة محلية كاملة على الجهاز تحت
   المفتاح beshry_app_v4 (وفيها كانت بتتزرع طيارين). التطبيق ممنوع يرسم أي
   حاجة من الجهاز، فالمفتاح ده بيتمسح بالكامل مرة واحدة وخلاص.
   اللي مش بيتلمس: beshry_device_id، جلسة المشرف (beshry_sb_session/beshry_session)،
   سلة العميل (beshry_cart)، آخر عميل، وطلباتي. */
function cleanupLocalLeftovers() {
  try {
    if (localStorage.getItem('beshry_schema_v') === '2') return;
    try { localStorage.removeItem('beshry_app_v4'); } catch (e) {}
    localStorage.setItem('beshry_schema_v', '2');
  } catch (e) {}
}

async function boot() {
  cleanupLocalLeftovers();
  /* أول حاجة: لو فيه كتالوج محفوظ على الجهاز، بنرسمه على طول قبل أي طلب شبكة.
     السكيلتون بيظهر بس لما مفيش كاش خالص. */
  const app0 = document.getElementById('app');
  const bootCache = loadBootCache();
  if (bootCache) {
    try {
      if (bootCache.set) SET = Object.assign({}, SET, bootCache.set);
      window.__PRODS = bootCache.prods;
      window.__STALE = true;
      if (app0) app0.innerHTML = screenCust();
    } catch (e) {}
  } else {
    try { if (app0) app0.innerHTML = screenSkeleton(); } catch (e) {}
  }
  try {
    window.__MODE = await API.probe();
    window.__LOCAL = (window.__MODE === 'local');
  } catch (e) { window.__LOCAL = true; }
  try {
    SET = await API.settings();
    /* بنحفظ اسم المحل ورقمه على الجهاز — شاشة «مفيش اتصال» بتعرضهم
       عشان العميل يلاقي حد يكلمه وهو مش قادر يوصل للقاعدة. */
    try {
      if (SET && SET.shop_phone) {
        localStorage.setItem('beshry_shop_cache', JSON.stringify({ phone: SET.shop_phone || '', name: SET.shop_name || '' }));
      }
    } catch (e2) {}
  } catch (e) {
    storageError(e);
    return;
  }
  loadCart();
  try { LAST = JSON.parse(localStorage.getItem('beshry_last_cust') || '{}') || {}; } catch (e) { LAST = {}; }
  loadSession();
  if (session && !(await verifySession())) clearSession();
  if (session && session.role === 'supervisor') route = 'sup';
  else if (session && session.role === 'driver') route = 'drv';
  else route = 'cust';
  loadCoffeeCache();
  if (route === 'cust') await refreshCoffee(false);
  if (route === 'cust') await refreshCustomer();
  await render();
  /* لو الصفحة طلعت «مفيش اتصال»، أول ما النت يرجع بنعيد التحميل لوحدنا */
  if (window.__LOCAL) {
    window.addEventListener('online', function () { location.reload(); }, { once: true });
  }
  if (route === 'sup' || route === 'drv') startPolling();
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    navigator.serviceWorker.register('beshry-sw.js').catch(() => {});
  }
}
/* الكاشير ختم والتطبيق في الخلفية؟ أول ما العميل يرجّع التطبيق، الختمة تبان */
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState !== 'visible') return;
  if (route === 'coffee' || route === 'cust') refreshCoffee(true);
});

document.addEventListener('DOMContentLoaded', boot);
