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
const SEED_PRODUCTS = [{"name": "المزاج أرز أبيض مصري - 1 كجم", "price": 25.99, "cat": "بقالة", "sub": "أرز", "unit": "1 كجم", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/egyptian-rice/el-mazag-egyptian-rice-1kg/p/606746", "read": "2026-12-17"}, {"name": "سكر أبيض المزاج - 1 كجم", "price": 30.99, "cat": "بقالة", "sub": "سكر", "unit": "1 كجم", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/white-sugar/el-mazag-white-sugar-1k/p/604274", "read": "2026-12-17"}, {"name": "مكرونة فرن الملكة - 400 جرام", "price": 16.99, "cat": "بقالة", "sub": "مكرونة", "unit": "400 جرام", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/short-cut-pasta/elmaleka-pasta-stripy-penne-400g/p/46863", "read": "2026-12-17"}, {"name": "الخير ملح طعام يودي مكرر ناعم - 200 جرام", "price": 2.5, "cat": "بقالة", "sub": "خل وتوابل", "unit": "200 جرام", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/salt/al-khair-table-salt-200g/p/405794", "read": "2026-12-17"}, {"name": "زيت ظاظا خليط - 700 مل", "price": 62.99, "cat": "بقالة", "sub": "زيوت", "unit": "700 مل", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/frying-oil/zaza-mixed-oil-700ml/p/604570", "read": "2026-12-17"}, {"name": "شعرية الملكة - 400 جرام", "price": 16.99, "cat": "بقالة", "sub": "منتجات", "unit": "400 جرام", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/vermicelli/elmaleka-vermicelli-400g/p/46903", "read": "2026-12-17"}, {"name": "علبة تونة قطعة واحدة سهلة الفتح دولفين - 200 جم", "price": 76.99, "cat": "بقالة", "sub": "معلبات", "unit": "200 جم", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/tuna/dolphin-tuna-solid-easy-open-200g/p/206198", "read": "2026-12-17"}, {"name": "سردين صن شاين حار - 125جم", "price": 58.99, "cat": "بقالة", "sub": "مشروبات ساخنة", "unit": "125جم", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/sardine/sunshine-hot-sardine-125g/p/258933", "read": "2026-12-17"}, {"name": "الساعة أرز ابيض - 1 كجم", "price": 47.99, "cat": "بقالة", "sub": "أرز", "unit": "1 كجم", "sort": 8, "src": "https://www.carrefouregypt.com/mafegy/ar/egyptian-rice/elsaa-rice-1k/p/334177", "read": "2026-12-17"}, {"name": "مكرونة اسباجتي الملكة - 400 جرام", "price": 16.99, "cat": "بقالة", "sub": "مكرونة", "unit": "400 جرام", "sort": 9, "src": "https://www.carrefouregypt.com/mafegy/ar/spaghetti/elmaleka-pasta-spaghetti-400g/p/16904", "read": "2026-12-17"}, {"name": "عافية تونة معلبة مفتتة في زيت نباتي - 140 جرام", "price": 39.99, "cat": "بقالة", "sub": "زيوت", "unit": "140 جرام", "sort": 10, "src": "https://www.carrefouregypt.com/mafegy/ar/tuna/afia-tuna-shredded-in-soya-oil-140g/p/594656", "read": "2026-12-17"}, {"name": "لسان عصفور الملكة - 400 جرام", "price": 16.99, "cat": "بقالة", "sub": "منتجات", "unit": "400 جرام", "sort": 11, "src": "https://www.carrefouregypt.com/mafegy/ar/vermicelli/elmaleka-pasta-rice-400g/p/46902", "read": "2026-12-17"}, {"name": "صانشاين تونة قطع دايت - 185 جرام", "price": 70.5, "cat": "بقالة", "sub": "معلبات", "unit": "185 جرام", "sort": 12, "src": "https://www.carrefouregypt.com/mafegy/ar/tuna/sunshine-diet-tuna-185g/p/185452", "read": "2026-12-17"}, {"name": "شاي ليبتون ناعم - 250 جرام", "price": 62.99, "cat": "بقالة", "sub": "مشروبات ساخنة", "unit": "250 جرام", "sort": 13, "src": "https://www.carrefouregypt.com/mafegy/ar/loose-tea/lipton-fine-tea-250-g/p/17081", "read": "2026-12-17"}, {"name": "مكرونة اسباجيتى من الملكة - 1 كجم", "price": 39.99, "cat": "بقالة", "sub": "مكرونة", "unit": "1 كجم", "sort": 14, "src": "https://www.carrefouregypt.com/mafegy/ar/spaghetti/elmaleka-pasta-spaghetti-1kg/p/131615", "read": "2026-12-17"}, {"name": "عافية تونة مقطعة بزيت دوار الشمس - 170 جرام", "price": 79.99, "cat": "بقالة", "sub": "زيوت", "unit": "170 جرام", "sort": 15, "src": "https://www.carrefouregypt.com/mafegy/ar/tuna/afia-tuna-chunk-in-sunfloweroil185g/p/594652", "read": "2026-12-17"}, {"name": "قطع تونة لايت بلو ماري - 140 جرام", "price": 52.99, "cat": "بقالة", "sub": "معلبات", "unit": "140 جرام", "sort": 16, "src": "https://www.carrefouregypt.com/mafegy/ar/tuna/bluemare-light-meat-tuna-chunk-140g/p/667571", "read": "2026-12-17"}, {"name": "شاي العروسة اسود - 250 جم", "price": 51.99, "cat": "بقالة", "sub": "مشروبات ساخنة", "unit": "250 جم", "sort": 17, "src": "https://www.carrefouregypt.com/mafegy/ar/loose-tea/elarosa-tea-carton-250-g/p/18809", "read": "2026-12-17"}, {"name": "مكرونة مرمرية الملكة - 400 جم", "price": 16.99, "cat": "بقالة", "sub": "مكرونة", "unit": "400 جم", "sort": 18, "src": "https://www.carrefouregypt.com/mafegy/ar/short-cut-pasta/elmaleka-pasta-small-rings-400g/p/46905", "read": "2026-12-17"}, {"name": "تونة هاينز قطعة واحدة في زيت دوار الشمس - 185 جرام", "price": 84.99, "cat": "بقالة", "sub": "زيوت", "unit": "185 جرام", "sort": 19, "src": "https://www.carrefouregypt.com/mafegy/ar/tuna/heinz-tuna-solid-in-sun-oil185g/p/647804", "read": "2026-12-17"}, {"name": "صن شاين تونة قطع سهلة الفتح - 185 جرام", "price": 73.99, "cat": "بقالة", "sub": "معلبات", "unit": "185 جرام", "sort": 20, "src": "https://www.carrefouregypt.com/mafegy/ar/tuna/sunshine-chunks-tuna-easy-open-185g/p/18916", "read": "2026-12-17"}, {"name": "شاي ليبتون أسود - 500 جرام", "price": 119.99, "cat": "بقالة", "sub": "مشروبات ساخنة", "unit": "500 جرام", "sort": 21, "src": "https://www.carrefouregypt.com/mafegy/ar/loose-tea/lipton-dust-tea-500g/p/608707", "read": "2026-12-17"}, {"name": "مكرونة فرن أهل القمة - 300 جرام", "price": 8.99, "cat": "بقالة", "sub": "مكرونة", "unit": "300 جرام", "sort": 22, "src": "https://www.carrefouregypt.com/mafegy/ar/short-cut-pasta/ahl-alqema-pasta-penne-300g/p/644722", "read": "2026-12-17"}, {"name": "قطع تونة هاينز في زيت دوار الشمس - 185 جرام", "price": 83.99, "cat": "بقالة", "sub": "زيوت", "unit": "185 جرام", "sort": 23, "src": "https://www.carrefouregypt.com/mafegy/ar/tuna/heinz-tuna-chunks-in-sun-oil185g/p/647803", "read": "2026-12-17"}, {"name": "دولفين تونة مفتتة - 200 جم", "price": 46.5, "cat": "بقالة", "sub": "معلبات", "unit": "200 جم", "sort": 24, "src": "https://www.carrefouregypt.com/mafegy/ar/tuna/dolphin-tuna-shredded-200g/p/554288", "read": "2026-12-17"}, {"name": "شاي ليبتون - 100 جم", "price": 29.99, "cat": "بقالة", "sub": "مشروبات ساخنة", "unit": "100 جم", "sort": 25, "src": "https://www.carrefouregypt.com/mafegy/ar/loose-tea/lipton-fine-tea-100-g/p/168513", "read": "2026-12-17"}, {"name": "عبور لاند حليب كامل الدسم - 1 لتر", "price": 54.5, "cat": "ألبان وأجبان", "sub": "لبن", "unit": "1 لتر", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/full-cream-milk/obour-land-full-cream-milk-1l/p/482375", "read": "2026-12-17"}, {"name": "زبدة خليط فيرن - 1 كجم", "price": 178.99, "cat": "ألبان وأجبان", "sub": "قشطة وسمنة", "unit": "1 كجم", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/mixed-butter/fern-mixed-butter-1k/p/195679", "read": "2026-12-17"}, {"name": "بيض رويال احمر - 30 قطعه", "price": 141.99, "cat": "ألبان وأجبان", "sub": "بيض", "unit": "قطعة", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/red-eggs/royal-red-eggs-30-pcs/p/659533", "read": "2026-12-17"}, {"name": "جبنة شيدر نيوزلندي", "price": 115.0, "cat": "ألبان وأجبان", "sub": "جبن", "unit": "قطعة", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/cheddar-cheese/cheddar-newzeland-import/p/30619", "read": "2026-12-17"}, {"name": "المراعي زبادي طبيعي - 105 جرام - 12 علبة", "price": 103.99, "cat": "ألبان وأجبان", "sub": "زبادي", "unit": "105 جرام", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/full-fat-yogurt/almarai-natural-yoghurt-105g-9-3/p/468738", "read": "2026-12-17"}, {"name": "بخيره حليب كامل الدسم - 1 لتر", "price": 43.99, "cat": "ألبان وأجبان", "sub": "لبن", "unit": "1 لتر", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/full-cream-milk/bekhero-full-cream-milk-pouch-1l/p/181144", "read": "2026-12-17"}, {"name": "جنة زبدة خليط - 1 كجم", "price": 158.99, "cat": "ألبان وأجبان", "sub": "قشطة وسمنة", "unit": "1 كجم", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/mixed-butter/ganna-mixed-butter-1k/p/466793", "read": "2026-12-17"}, {"name": "بيض أبيض هيلثي تشويس - 30 بيضة", "price": 154.99, "cat": "ألبان وأجبان", "sub": "بيض", "unit": "قطعة", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/white-eggs/helthy-choice-30-eggs-white/p/644111", "read": "2026-12-17"}, {"name": "جبنة موتزاريلا مبشورة", "price": 50.0, "cat": "ألبان وأجبان", "sub": "جبن", "unit": "قطعة", "sort": 8, "src": "https://www.carrefouregypt.com/mafegy/ar/local-cheese/shreeded-mozzarela/p/420316", "read": "2026-12-17"}, {"name": "زبادي دانون سادة - 85 جرام - 12 علبة", "price": 93.99, "cat": "ألبان وأجبان", "sub": "زبادي", "unit": "85 جرام", "sort": 9, "src": "https://www.carrefouregypt.com/mafegy/ar/full-fat-yogurt/danone-plain-yogurt-85g-12-pc/p/659140", "read": "2026-12-17"}, {"name": "حليب كامل الدسم بشاير - 1 لتر", "price": 50.99, "cat": "ألبان وأجبان", "sub": "لبن", "unit": "1 لتر", "sort": 10, "src": "https://www.carrefouregypt.com/mafegy/ar/full-cream-milk/bashayer-full-cream-milk-1l/p/247648", "read": "2026-12-17"}, {"name": "بيض بني هيلثي تشويس - 30 بيضة", "price": 163.99, "cat": "ألبان وأجبان", "sub": "بيض", "unit": "قطعة", "sort": 11, "src": "https://www.carrefouregypt.com/mafegy/ar/red-eggs/helthy-choice-30-eggs-brown/p/644115", "read": "2026-12-17"}, {"name": "جبن رومي سوفت", "price": 80.0, "cat": "ألبان وأجبان", "sub": "جبن", "unit": "قطعة", "sort": 12, "src": "https://www.carrefouregypt.com/mafegy/ar/local-cheese/romy-cheese-soft/p/323519", "read": "2026-12-17"}, {"name": "المراعي زبادي طبيعي - 105 جرام - 6 علب", "price": 57.5, "cat": "ألبان وأجبان", "sub": "زبادي", "unit": "105 جرام", "sort": 13, "src": "https://www.carrefouregypt.com/mafegy/ar/full-fat-yogurt/almarai-plain-yoghurt-105-g-5-1/p/575827", "read": "2026-12-17"}, {"name": "لبن جهينة كامل الدسم - 1 لتر", "price": 53.5, "cat": "ألبان وأجبان", "sub": "لبن", "unit": "1 لتر", "sort": 14, "src": "https://www.carrefouregypt.com/mafegy/ar/full-cream-milk/juhayna-full-cream-milk-1l/p/12721", "read": "2026-12-17"}, {"name": "بيض أبيض رويال - 30 بيضة", "price": 132.99, "cat": "ألبان وأجبان", "sub": "بيض", "unit": "قطعة", "sort": 15, "src": "https://www.carrefouregypt.com/mafegy/ar/white-eggs/royal-white-eggs-30-pcs/p/659534", "read": "2026-12-17"}, {"name": "جبنة موتزاريلا مبشورة", "price": 50.0, "cat": "تلاجات", "sub": "أجبان مبردة", "unit": "قطعة", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/local-cheese/shreeded-mozzarela/p/420316", "read": "2026-12-17"}, {"name": "بخيره حليب كامل الدسم - 1 لتر", "price": 43.99, "cat": "تلاجات", "sub": "ألبان مبردة", "unit": "1 لتر", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/full-cream-milk/bekhero-full-cream-milk-pouch-1l/p/181144", "read": "2026-12-17"}, {"name": "بيض رويال احمر - 30 قطعه", "price": 141.99, "cat": "تلاجات", "sub": "بيض", "unit": "قطعة", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/red-eggs/royal-red-eggs-30-pcs/p/659533", "read": "2026-12-17"}, {"name": "كارفور جبنة رومي بطارخ", "price": 98.75, "cat": "تلاجات", "sub": "أجبان مبردة", "unit": "قطعة", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/local-cheese/c4-romy-batarekh-cheese/p/681276", "read": "2026-12-17"}, {"name": "بودينج دانيت بالشوكولاتة والبندق - 85 جم", "price": 9.99, "cat": "تلاجات", "sub": "ألبان مبردة", "unit": "85 جم", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/cream-desserts/danette-pudding-hazelnut-chocola85g/p/688310", "read": "2026-12-17"}, {"name": "جبنة شيدر نيوزلندي", "price": 115.0, "cat": "تلاجات", "sub": "أجبان مبردة", "unit": "قطعة", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/cheddar-cheese/cheddar-newzeland-import/p/30619", "read": "2026-12-17"}, {"name": "المراعي زبادي طبيعي - 105 جرام - 12 علبة", "price": 103.99, "cat": "تلاجات", "sub": "ألبان مبردة", "unit": "105 جرام", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/full-fat-yogurt/almarai-natural-yoghurt-105g-9-3/p/468738", "read": "2026-12-17"}, {"name": "جبنة براميلي طازة", "price": 40.0, "cat": "تلاجات", "sub": "أجبان مبردة", "unit": "قطعة", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/egyptian-white-cheese/cheese-bramily-fresh/p/345956", "read": "2026-12-17"}, {"name": "لبن جهينة كامل الدسم - 1 لتر", "price": 53.5, "cat": "تلاجات", "sub": "ألبان مبردة", "unit": "1 لتر", "sort": 8, "src": "https://www.carrefouregypt.com/mafegy/ar/full-cream-milk/juhayna-full-cream-milk-1l/p/12721", "read": "2026-12-17"}, {"name": "جبنة براميلي بالفلفل", "price": 48.75, "cat": "تلاجات", "sub": "أجبان مبردة", "unit": "قطعة", "sort": 9, "src": "https://www.carrefouregypt.com/mafegy/ar/egyptian-white-cheese/bramily-cheese-capsicum/p/327043", "read": "2026-12-17"}, {"name": "جهينة زبادي طبيعي - 105 جرام - 12 علبة", "price": 101.99, "cat": "تلاجات", "sub": "ألبان مبردة", "unit": "105 جرام", "sort": 10, "src": "https://www.carrefouregypt.com/mafegy/ar/full-fat-yogurt/juhayna-natural-yoghurt-105g-9-3/p/442823", "read": "2026-12-17"}, {"name": "لمار حليب كامل الدسم - 1 لتر", "price": 53.99, "cat": "تلاجات", "sub": "ألبان مبردة", "unit": "1 لتر", "sort": 11, "src": "https://www.carrefouregypt.com/mafegy/ar/full-cream-milk/lamar-full-cream-milk-1l/p/362475", "read": "2026-12-17"}, {"name": "عيش بلدي، كبير الحجم، قطعة", "price": 4.5, "cat": "مخبوزات", "sub": "خبز", "unit": "قطعة", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/local-white-bread/large-baladi-bread-x1/p/300329", "read": "2026-12-17"}, {"name": "فطير كبير", "price": 39.99, "cat": "مخبوزات", "sub": "كرواسون ومعجنات", "unit": "قطعة", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/local-white-bread/large-feteer/p/119221", "read": "2026-12-17"}, {"name": "بريد واي توست القمح الكامل - 500 جرام", "price": 53.5, "cat": "مخبوزات", "sub": "خبز", "unit": "500 جرام", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/brown-sliced-bread/breadway-wheat-brown-toast-500g/p/545411", "read": "2026-12-17"}, {"name": "دومتي كرواسون شوكولاتة - 1 قطعة", "price": 13.99, "cat": "مخبوزات", "sub": "كرواسون ومعجنات", "unit": "قطعة", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/sweet-products/domty-croissant-chocolate-1-p/p/611993", "read": "2026-12-17"}, {"name": "ريتش بيك توست بالردة - 500 جرام", "price": 58.99, "cat": "مخبوزات", "sub": "خبز", "unit": "500 جرام", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/brown-sliced-bread/richbake-brown-toast-500g/p/38152", "read": "2026-12-17"}, {"name": "كرواسون مارجرين - 5 قطعة", "price": 64.99, "cat": "مخبوزات", "sub": "كرواسون ومعجنات", "unit": "قطعة", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/croissants-pate-pastry/croissant-x5/p/473922", "read": "2026-12-17"}, {"name": "ريتش بيك خبز توست بالردة بدون سكر - 500 جرام", "price": 62.99, "cat": "مخبوزات", "sub": "خبز", "unit": "500 جرام", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/brown-sliced-bread/rick-bake-wheat-sugar-free-500-g/p/611081", "read": "2026-12-17"}, {"name": "كرواسون بالجبنة", "price": 39.99, "cat": "مخبوزات", "sub": "كرواسون ومعجنات", "unit": "قطعة", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/croissants-pate-pastry/sv-cheese-crois/p/44586", "read": "2026-12-17"}, {"name": "بيف برجر المراعي جريت - 1 كجم", "price": 188.99, "cat": "مجمدات", "sub": "معجنات مجمدة", "unit": "1 كجم", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/beef-burger/al-marai-beef-burger-25p/p/228879", "read": "2026-12-17"}, {"name": "مونتانا ملوخية مجمدة - 400 جرام", "price": 19.99, "cat": "مجمدات", "sub": "خضار مجمدة", "unit": "400 جرام", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/frozen-molokhia/montana-molokhya-400g/p/12485", "read": "2026-12-17"}, {"name": "بامية خضراء مجمدة ممتازة بسمة - 400 جرام", "price": 31.5, "cat": "مجمدات", "sub": "منتجات", "unit": "400 جرام", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/okra/basma-okra-momtaza-400g/p/11656", "read": "2026-12-17"}, {"name": "فارم فريتس بطاطس بوم فريت - 2.5 كجم", "price": 177.99, "cat": "مجمدات", "sub": "بطاطس مجمدة", "unit": "2.5 كجم", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/french-fries/farm-frites-pommes-frites-2-5k/p/12056", "read": "2026-12-17"}, {"name": "أطياب برجر دجاج - 450 جرام - 6 قطع", "price": 149.99, "cat": "مجمدات", "sub": "دواجن مجمدة", "unit": "450 جرام", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/chicken-burger/atyab-chicken-burger-6p/p/371149", "read": "2026-12-17"}, {"name": "شيكيتيتا كفتة بقري - 900 جرام", "price": 203.99, "cat": "مجمدات", "sub": "معجنات مجمدة", "unit": "900 جرام", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/kofta/chicketita-beef-kofta-900g/p/585168", "read": "2026-12-17"}, {"name": "بسمة بسلة بالجزر مجمدة - 400 جرام", "price": 31.5, "cat": "مجمدات", "sub": "خضار مجمدة", "unit": "400 جرام", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/frozen-green-peas/basma-peas-carrots-400g/p/11654", "read": "2026-12-17"}, {"name": "مونتانا فراولة مجمدة - 400 جم", "price": 27.99, "cat": "مجمدات", "sub": "منتجات", "unit": "400 جم", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/frozen-fruits/montana-strawberry-400g/p/12495", "read": "2026-12-17"}, {"name": "برجر الدجاج بالبقسماط الحار الوطنية - 450 جم", "price": 122.99, "cat": "مجمدات", "sub": "دواجن مجمدة", "unit": "450 جم", "sort": 8, "src": "https://www.carrefouregypt.com/mafegy/ar/chicken-burger/al-watania-rusk-ch-burger-spicy450g/p/457044", "read": "2026-12-17"}, {"name": "شيكيتيتا برجر بقري - 1 كجم", "price": 200.99, "cat": "مجمدات", "sub": "معجنات مجمدة", "unit": "1 كجم", "sort": 9, "src": "https://www.carrefouregypt.com/mafegy/ar/beef-burger/chicketita-beef-burger-1k/p/480557", "read": "2026-12-17"}, {"name": "مكعبات لحم بقري بلدي قليل الدسم", "price": 262.5, "cat": "لحوم ودواجن", "sub": "لحوم", "unit": "قطعة", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/beef/bal-beef-cubes-low-fat/p/426177", "read": "2026-12-17"}, {"name": "صدور دجاج بانيه", "price": 140.0, "cat": "لحوم ودواجن", "sub": "دواجن", "unit": "قطعة", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/chicken/chicken-breast-fillet-kg/p/31776", "read": "2026-12-17"}, {"name": "هيلثيست كفتة مجمدة - 850-1000 جرام", "price": 274.99, "cat": "لحوم ودواجن", "sub": "منتجات", "unit": "1000 جرام", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/frozen-beef/h-kofta-850-gm/p/581342", "read": "2026-12-17"}, {"name": "سجق بقري", "price": 270.0, "cat": "لحوم ودواجن", "sub": "لحوم", "unit": "قطعة", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/prepared-beef/beef-sausage/p/32400", "read": "2026-12-17"}, {"name": "أوراك دجاج", "price": 57.5, "cat": "لحوم ودواجن", "sub": "دواجن", "unit": "قطعة", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/chicken/chicken-legs-kg/p/31779", "read": "2026-12-17"}, {"name": "مكعبات لحم بقري بلدي", "price": 215.0, "cat": "لحوم ودواجن", "sub": "لحوم", "unit": "قطعة", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/beef/bal-beef-cubes/p/426174", "read": "2026-12-17"}, {"name": "صدور دجاج كوكي بالعظم - 1 كجم", "price": 269.99, "cat": "لحوم ودواجن", "sub": "دواجن", "unit": "1 كجم", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/chicken/koki-chicken-breast-bone-in/p/323864", "read": "2026-12-17"}, {"name": "لحم بقري مفروم بلدي", "price": 215.0, "cat": "لحوم ودواجن", "sub": "لحوم", "unit": "قطعة", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/minced-meat/bal-beef-mince/p/31991", "read": "2026-12-17"}, {"name": "لحمة مفرومة - قليلة الدهن", "price": 282.5, "cat": "لحوم ودواجن", "sub": "لحوم", "unit": "قطعة", "sort": 8, "src": "https://www.carrefouregypt.com/mafegy/ar/minced-meat/bal-beef-mince-low-fat/p/611987", "read": "2026-12-17"}, {"name": "ستروجانوف باللحم بلدي", "price": 280.0, "cat": "لحوم ودواجن", "sub": "لحوم", "unit": "قطعة", "sort": 9, "src": "https://www.carrefouregypt.com/mafegy/ar/beef/bal-beef-stroganoff/p/431751", "read": "2026-12-17"}, {"name": "طماطم بلدي", "price": 14.5, "cat": "خضار وفاكهة", "sub": "خضروات", "unit": "قطعة", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/tomato/a-tomato-local/p/32631", "read": "2026-12-17"}, {"name": "موز بلدي", "price": 22.0, "cat": "خضار وفاكهة", "sub": "فواكه", "unit": "قطعة", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/banana/a-banana-local/p/458546", "read": "2026-12-17"}, {"name": "افوكادو", "price": 77.5, "cat": "خضار وفاكهة", "sub": "منتجات", "unit": "قطعة", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/exotic-fruit/a-avocado/p/32588", "read": "2026-12-17"}, {"name": "بطاطس للقلي", "price": 20.0, "cat": "خضار وفاكهة", "sub": "خضروات", "unit": "قطعة", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/potato/a-potato-for-frying/p/157967", "read": "2026-12-17"}, {"name": "برتقال بسرة", "price": 15.0, "cat": "خضار وفاكهة", "sub": "فواكه", "unit": "قطعة", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/orange/a-orange-navel/p/32487", "read": "2026-12-17"}, {"name": "بصل أحمر", "price": 18.0, "cat": "خضار وفاكهة", "sub": "خضروات", "unit": "قطعة", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/onions/a-onion-red/p/32762", "read": "2026-12-17"}, {"name": "تفاح من رويال جالا", "price": 49.5, "cat": "خضار وفاكهة", "sub": "فواكه", "unit": "قطعة", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/apple/a-apple-royal-gala/p/398651", "read": "2026-12-17"}, {"name": "بصل أبيض", "price": 17.75, "cat": "خضار وفاكهة", "sub": "خضروات", "unit": "قطعة", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/onions/a-onion-white/p/32763", "read": "2026-12-17"}, {"name": "برتقال بلدي للعصير", "price": 16.0, "cat": "خضار وفاكهة", "sub": "فواكه", "unit": "قطعة", "sort": 8, "src": "https://www.carrefouregypt.com/mafegy/ar/orange/a-orange-balady-for-juice/p/408653", "read": "2026-12-17"}, {"name": "بطاطس للطبخ", "price": 19.0, "cat": "خضار وفاكهة", "sub": "خضروات", "unit": "قطعة", "sort": 9, "src": "https://www.carrefouregypt.com/mafegy/ar/potato/a-potato-for-cooking/p/32750", "read": "2026-12-17"}, {"name": "تفاح اصفر - وسط", "price": 56.5, "cat": "خضار وفاكهة", "sub": "فواكه", "unit": "قطعة", "sort": 10, "src": "https://www.carrefouregypt.com/mafegy/ar/apple/a-apple-golden-70-75-medium/p/398517", "read": "2026-12-17"}, {"name": "كابوتشا", "price": 9.99, "cat": "خضار وفاكهة", "sub": "خضروات", "unit": "قطعة", "sort": 11, "src": "https://www.carrefouregypt.com/mafegy/ar/salads/iceberg-pc/p/218900", "read": "2026-12-17"}, {"name": "تفاح أحمر", "price": 54.0, "cat": "خضار وفاكهة", "sub": "فواكه", "unit": "قطعة", "sort": 12, "src": "https://www.carrefouregypt.com/mafegy/ar/apple/a-apple-red/p/369185", "read": "2026-12-17"}, {"name": "باذنجان كبير", "price": 9.5, "cat": "خضار وفاكهة", "sub": "خضروات", "unit": "قطعة", "sort": 13, "src": "https://www.carrefouregypt.com/mafegy/ar/eggplant/a-eggplant-big-size/p/32606", "read": "2026-12-17"}, {"name": "تفاح أحمر صغير", "price": 45.0, "cat": "خضار وفاكهة", "sub": "فواكه", "unit": "قطعة", "sort": 14, "src": "https://www.carrefouregypt.com/mafegy/ar/apple/a-apple-red-small-/p/395527", "read": "2026-12-17"}, {"name": "فلفل رومي بلدي", "price": 12.25, "cat": "خضار وفاكهة", "sub": "خضروات", "unit": "قطعة", "sort": 15, "src": "https://www.carrefouregypt.com/mafegy/ar/capsicum-chilli/a-capsicum-local/p/32652", "read": "2026-12-17"}, {"name": "فراولة - 750 جرام", "price": 62.99, "cat": "خضار وفاكهة", "sub": "فواكه", "unit": "750 جرام", "sort": 16, "src": "https://www.carrefouregypt.com/mafegy/ar/berries/strawberry-750gm/p/447663", "read": "2026-12-17"}, {"name": "فلفل أحمر", "price": 24.5, "cat": "خضار وفاكهة", "sub": "خضروات", "unit": "قطعة", "sort": 17, "src": "https://www.carrefouregypt.com/mafegy/ar/capsicum-chilli/a-capsicum-red/p/32615", "read": "2026-12-17"}, {"name": "تمر وادي", "price": 48.5, "cat": "خضار وفاكهة", "sub": "فواكه", "unit": "قطعة", "sort": 18, "src": "https://www.carrefouregypt.com/mafegy/ar/dates/a-wadi-dates-weight/p/576691", "read": "2026-12-17"}, {"name": "فلفل أصفر", "price": 24.5, "cat": "خضار وفاكهة", "sub": "خضروات", "unit": "قطعة", "sort": 19, "src": "https://www.carrefouregypt.com/mafegy/ar/capsicum-chilli/a-capsicum-yellow/p/32613", "read": "2026-12-17"}, {"name": "فيمتو سيرب - 650 مل", "price": 133.99, "cat": "مشروبات", "sub": "عصائر", "unit": "650 مل", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/cordial-drinks/vimto-syrup-650m/p/168832", "read": "2026-12-17"}, {"name": "زجاجة بلاستيك كوكا كولا مشروب غازي - 300 مل", "price": 11.99, "cat": "مشروبات", "sub": "مشروبات غازية", "unit": "300 مل", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/cola/coca-cola-pt-300ml/p/569509", "read": "2026-12-17"}, {"name": "باربيكان مشروب شعير تفاح - 330 مل", "price": 28.99, "cat": "مشروبات", "sub": "منتجات", "unit": "330 مل", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/malt-beverages/barbican-apple-malt-drink-330ml/p/89623", "read": "2026-12-17"}, {"name": "شربات الخروب فيتراك - 635 مل", "price": 99.99, "cat": "مشروبات", "sub": "عصائر", "unit": "635 مل", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/flavour-syrups/vitrac-kharoub-syrup-635m/p/3891", "read": "2026-12-17"}, {"name": "مشروب غازي ماكسي بالبرتقال - 1 لتر", "price": 24.99, "cat": "مشروبات", "sub": "منتجات", "unit": "1 لتر", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/lemonade-mixers/maxi-soft-drink-orange-1-l/p/649590", "read": "2026-12-17"}, {"name": "فيتراك شربات نعناع - 640 مل", "price": 108.99, "cat": "مشروبات", "sub": "عصائر", "unit": "640 مل", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/flavour-syrups/vitrac-mint-syrup-640m/p/3894", "read": "2026-12-17"}, {"name": "مشروب شنايدر شعير بطعم التفاح - 385 مل", "price": 16.5, "cat": "مشروبات", "sub": "منتجات", "unit": "385 مل", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/malt-beverages/shnider-apple-malt-drink-385ml/p/651300", "read": "2026-12-17"}, {"name": "فيتراك شربات ورد - 640 مل", "price": 83.5, "cat": "مشروبات", "sub": "عصائر", "unit": "640 مل", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/flavour-syrups/vitrac-rose-syrup-640m/p/3890", "read": "2026-12-17"}, {"name": "شنايدر مشروب شعير بطعم الخوخ - 1 لتر", "price": 32.5, "cat": "مشروبات", "sub": "منتجات", "unit": "1 لتر", "sort": 8, "src": "https://www.carrefouregypt.com/mafegy/ar/malt-beverages/shnider-peach-malt-drink-1-l/p/651296", "read": "2026-12-17"}, {"name": "شربات التمر الهندي فيتراك - 635 مل", "price": 99.99, "cat": "مشروبات", "sub": "عصائر", "unit": "635 مل", "sort": 9, "src": "https://www.carrefouregypt.com/mafegy/ar/flavour-syrups/vitrac-tamarind-syrup-635m/p/3892", "read": "2026-12-17"}, {"name": "ريد بُل مشروب الطاقة - 250 مل", "price": 59.99, "cat": "مشروبات", "sub": "منتجات", "unit": "250 مل", "sort": 10, "src": "https://www.carrefouregypt.com/mafegy/ar/energy-drinks/redbull-energy-drink-250m/p/218919", "read": "2026-12-17"}, {"name": "فيتراك شربات مانجو - 635 مل", "price": 88.99, "cat": "مشروبات", "sub": "عصائر", "unit": "635 مل", "sort": 11, "src": "https://www.carrefouregypt.com/mafegy/ar/flavour-syrups/vitrac-mango-syrup-635m/p/3900", "read": "2026-12-17"}, {"name": "مشروب ريد بُل إصدار الصيف بنكهة الكرز والتوت البري - 250 مل", "price": 59.99, "cat": "مشروبات", "sub": "منتجات", "unit": "250 مل", "sort": 12, "src": "https://www.carrefouregypt.com/mafegy/ar/energy-drinks/red-bull-cherry-wild-berries-250m/p/656142", "read": "2026-12-17"}, {"name": "مشروب الطاقة يد بول بيربل اديشن - 250 مل", "price": 59.99, "cat": "مشروبات", "sub": "منتجات", "unit": "250 مل", "sort": 13, "src": "https://www.carrefouregypt.com/mafegy/ar/energy-drinks/red-bull-purple-edition-250ml/p/621886", "read": "2026-12-17"}, {"name": "بوفانا كرتونة مياه معدنية - 1500 مل - 12 زجاجة", "price": 137.5, "cat": "مياه", "sub": "مياه معدنية", "unit": "1500 مل", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/still-water/puvana-water-pet-1500ml-12/p/589453", "read": "2026-12-17"}, {"name": "بوفانا زجاجة مياه معدنية - 1500 مل", "price": 11.5, "cat": "مياه", "sub": "مياه معدنية", "unit": "1500 مل", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/still-water/puvana-water-pet-1500ml/p/589456", "read": "2026-12-17"}, {"name": "بوفانا زجاجة مياه معدنية - 600 مل", "price": 6.99, "cat": "مياه", "sub": "مياه معدنية", "unit": "600 مل", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/still-water/puvana-water-pet-600ml/p/589457", "read": "2026-12-17"}, {"name": "بوفانا كرتونة مياه معدنية - 600 مل - 20 زجاجة", "price": 139.99, "cat": "مياه", "sub": "مياه معدنية", "unit": "600 مل", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/still-water/puvana-water-pet-600ml-20/p/589454", "read": "2026-12-17"}, {"name": "مياه معدنية طبيعية سان بينيدتو - 1 لتر", "price": 118.99, "cat": "مياه", "sub": "مياه معدنية", "unit": "1 لتر", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/still-water/san-benedetto-water-1-l-glass/p/644202", "read": "2026-12-17"}, {"name": "زجاجه مياه معدنية سان بينيديتو - 500 مل", "price": 38.99, "cat": "مياه", "sub": "مياه معدنية", "unit": "500 مل", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/still-water/san-benedetto-still-water-500m/p/583930", "read": "2026-12-17"}, {"name": "مياه معدنية طبيعية سان بينيدتو - 500 مل", "price": 88.99, "cat": "مياه", "sub": "مياه معدنية", "unit": "500 مل", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/still-water/san-benedetto-water500m-glass/p/644201", "read": "2026-12-17"}, {"name": "بوفانا كرتونة مياه معدنية - 330 مل - 24 زجاجة", "price": 142.99, "cat": "مياه", "sub": "مياه معدنية", "unit": "330 مل", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/kids-water/puvana-water-pet-330ml-24/p/589455", "read": "2026-12-17"}, {"name": "زجاجة مياه معدنية بوفانا - 330 مل", "price": 5.99, "cat": "مياه", "sub": "مياه معدنية", "unit": "330 مل", "sort": 8, "src": "https://www.carrefouregypt.com/mafegy/ar/kids-water/puvana-water-pet-330ml/p/589458", "read": "2026-12-17"}, {"name": "إيلانو كرتونة مياه طبيعية للشرب - 600 مل - 20 زجاجة", "price": 119.99, "cat": "مياه", "sub": "مياه معدنية", "unit": "600 مل", "sort": 9, "src": "https://www.carrefouregypt.com/mafegy/ar/still-water/elano-water-600m-20/p/533152", "read": "2026-12-17"}, {"name": "شيبسي بالجبنة المتبلة - 65 جم", "price": 9.5, "cat": "سناكس", "sub": "شيبسي", "unit": "65 جم", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/chips/chipsy-cheese-onion-65g/p/488207", "read": "2026-12-17"}, {"name": "رقائق بطاطس شيبسي بالطماطم - 65 جم", "price": 9.5, "cat": "سناكس", "sub": "شيبسي", "unit": "65 جم", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/chips/chipsy-tomato-65g/p/488210", "read": "2026-12-17"}, {"name": "رقائق بطاطس شيبسي بالشطة والليمون - 108-118 جرام", "price": 9.99, "cat": "سناكس", "sub": "شيبسي", "unit": "118 جرام", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/chips/chipsy-chili-lemon-65g/p/488208", "read": "2026-12-17"}, {"name": "رقائق بطاطس شيبسي بالخل والملح - 65 جرام", "price": 9.5, "cat": "سناكس", "sub": "شيبسي", "unit": "65 جرام", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/chips/chipsy-salt-vinegar-65g/p/618171", "read": "2026-12-17"}, {"name": "بيج شيبس رقائق بطاطس بالكريمة الحامضة والبصل - 58 جرام", "price": 14.99, "cat": "سناكس", "sub": "شيبسي", "unit": "58 جرام", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/chips/big-chips-sour-cream-58g/p/629896", "read": "2026-12-17"}, {"name": "رقائق بطاطس بيج شيبس كتيل جولد بالفلفل المدخن - 85 جرام", "price": 19.99, "cat": "سناكس", "sub": "شيبسي", "unit": "85 جرام", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/chips/big-chips-kettlegoldsmoked-chili85g/p/684714", "read": "2026-12-17"}, {"name": "بيج شيبس رقائق بطاطس كلاسيكية - 58 جرام", "price": 14.99, "cat": "سناكس", "sub": "شيبسي", "unit": "58 جرام", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/chips/big-chips-classic-58g/p/629898", "read": "2026-12-17"}, {"name": "بطاطس شيبسي بالفلفل الحار والليمون - 105 جم", "price": 13.99, "cat": "سناكس", "sub": "شيبسي", "unit": "105 جم", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/chips/chipsy-potato-chili-lemon-105g/p/633423", "read": "2026-12-17"}, {"name": "بيج شيبس بطعم الجبنة الحارة - 85جم", "price": 19.99, "cat": "سناكس", "sub": "شيبسي", "unit": "85جم", "sort": 8, "src": "https://www.carrefouregypt.com/mafegy/ar/chips/big-chips-spiced-cheese-85g/p/643266", "read": "2026-12-17"}, {"name": "شيبسي رقائق بطاطس بالطماطم - 140 جرام", "price": 18.5, "cat": "سناكس", "sub": "شيبسي", "unit": "140 جرام", "sort": 9, "src": "https://www.carrefouregypt.com/mafegy/ar/chips/chipsy-tomato-140g/p/638120", "read": "2026-12-17"}, {"name": "بطاطس شيبسي بالطماطم - 105 جم", "price": 13.99, "cat": "سناكس", "sub": "شيبسي", "unit": "105 جم", "sort": 10, "src": "https://www.carrefouregypt.com/mafegy/ar/chips/chipsy-potato-tomato-105g/p/633425", "read": "2026-12-17"}, {"name": "رقائق بطاطس بيج شيبس كتيل جولد بالسيراتشا والعسل - 85 جرام", "price": 19.99, "cat": "سناكس", "sub": "شيبسي", "unit": "85 جرام", "sort": 11, "src": "https://www.carrefouregypt.com/mafegy/ar/chips/bigchipskettlegoldhoney-sriracha85g/p/684715", "read": "2026-12-17"}, {"name": "مقرمشات بريك صن شيبس الهندي - 60 جرام", "price": 9.99, "cat": "سناكس", "sub": "شيبسي", "unit": "60 جرام", "sort": 12, "src": "https://www.carrefouregypt.com/mafegy/ar/corn-puffs/break-sunchips-curry-60g/p/654592", "read": "2026-12-17"}, {"name": "برينجلز شيبس بالبصل والكريمة - 40 جم", "price": 46.5, "cat": "سناكس", "sub": "شيبسي", "unit": "40 جم", "sort": 13, "src": "https://www.carrefouregypt.com/mafegy/ar/canned-potato-chips/pringels-potato-sour-cream-onion40g/p/334073", "read": "2026-12-17"}, {"name": "بسكويت أوريو بكريمة الفانيليا 3 كوكيز - 24 جرام - 12 قطعة", "price": 59.99, "cat": "بسكوت وحلويات", "sub": "بسكويت", "unit": "24 جرام", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/chocolate-cream-biscuits/oreo24g1-2-12/p/675119", "read": "2026-12-17"}, {"name": "شوكولاتة كادبوري ديري ميلك بابلي - 24 جم", "price": 27.5, "cat": "بسكوت وحلويات", "sub": "شوكولاتة", "unit": "24 جم", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/chocolates/cadbury-bubbly-chocolate-24g/p/381756", "read": "2026-12-17"}, {"name": "بسكويت أوريو بكريمة الفانيليا - 5 كوكيز - 12 باكيت", "price": 119.5, "cat": "بسكوت وحلويات", "sub": "بسكويت", "unit": "قطعة", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/chocolate-cream-biscuits/oreo-biscuit5-1c-12/p/652177", "read": "2026-12-17"}, {"name": "شيكولاتة جالكسي فلوتس - 22.5 جم", "price": 9.99, "cat": "بسكوت وحلويات", "sub": "شوكولاتة", "unit": "22.5 جم", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/snacking-chocolates/galaxy-flutes-chocolate-22-5g/p/139295", "read": "2026-12-17"}, {"name": "بسكويت بسكو مصر لوكس سادة - 12 قطعة", "price": 4.99, "cat": "بسكوت وحلويات", "sub": "بسكويت", "unit": "قطعة", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/assorted-biscuits/bisco-misr-luxe-biscuit-12p/p/537604", "read": "2026-12-17"}, {"name": "شيكولاتة جالكسي بالحليب - 30جم", "price": 34.99, "cat": "بسكوت وحلويات", "sub": "شوكولاتة", "unit": "30جم", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/chocolates/galaxy-milk-chocolate-30g/p/251334", "read": "2026-12-17"}, {"name": "بسكو مصر بسكويت داتو كينج بالتمر - 4 قطع", "price": 4.99, "cat": "بسكوت وحلويات", "sub": "بسكويت", "unit": "قطعة", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/date-biscuits/bisco-datto-king-biscuit-dates-4p/p/464891", "read": "2026-12-17"}, {"name": "شوكولاتة كادبوري ديري ميلك بالبندق - 85 جم", "price": 89.99, "cat": "بسكوت وحلويات", "sub": "شوكولاتة", "unit": "85 جم", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/chocolates/cadbury-chocolate-hazelnut-85g/p/427913", "read": "2026-12-17"}, {"name": "اولكر فينجر بسكويت سادة - 36 جرام", "price": 4.99, "cat": "بسكوت وحلويات", "sub": "بسكويت", "unit": "36 جرام", "sort": 8, "src": "https://www.carrefouregypt.com/mafegy/ar/assorted-biscuits/ulker-finger-36g/p/436006", "read": "2026-12-17"}, {"name": "شوكولاتة إم أند إمز - 45 جم", "price": 43.99, "cat": "بسكوت وحلويات", "sub": "شوكولاتة", "unit": "45 جم", "sort": 9, "src": "https://www.carrefouregypt.com/mafegy/ar/mini-chocolates/m-m-s-milk-chocolate-45g/p/243923", "read": "2026-12-17"}, {"name": "أولكر بسكويت للشاي - 12 بسكوتة - 12 باكو", "price": 59.5, "cat": "بسكوت وحلويات", "sub": "بسكويت", "unit": "قطعة", "sort": 10, "src": "https://www.carrefouregypt.com/mafegy/ar/assorted-biscuits/ulker-tea-biscuit-12p-12/p/637031", "read": "2026-12-17"}, {"name": "شوكولاتة كادبوري بابلي - 120 جرام", "price": 111.99, "cat": "بسكوت وحلويات", "sub": "شوكولاتة", "unit": "120 جرام", "sort": 11, "src": "https://www.carrefouregypt.com/mafegy/ar/chocolates/cadbury-bubbly-120g-mpaw-12ca/p/662761", "read": "2026-12-17"}, {"name": "اولكر بسكويت محشو بالتمر - 54 جرام - 6 قطع", "price": 56.5, "cat": "بسكوت وحلويات", "sub": "بسكويت", "unit": "54 جرام", "sort": 12, "src": "https://www.carrefouregypt.com/mafegy/ar/date-biscuits/ulker-tamr-54-gm-6/p/597210", "read": "2026-12-17"}, {"name": "شوكولاتة كيندر بوينو مع الحليب والبندق - 43 جرام", "price": 47.99, "cat": "بسكوت وحلويات", "sub": "شوكولاتة", "unit": "43 جرام", "sort": 13, "src": "https://www.carrefouregypt.com/mafegy/ar/snacking-chocolates/kinder-bueno-choco-barhaznt-milk43g/p/19482", "read": "2026-12-17"}, {"name": "برسيل جل السائل برائحة اللافندر - 2.65 لتر", "price": 239.5, "cat": "منظفات", "sub": "منظفات غسيل", "unit": "2.65 لتر", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/detergent-liquid/persil-gel-lavender-2-65l/p/495183", "read": "2026-12-17"}, {"name": "سائل تنظيف الاطباق بريل 5 في 1 - تفاح - 600 مل", "price": 44.5, "cat": "منظفات", "sub": "منظفات أطباق", "unit": "600 مل", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/auto-dishwash-gel/pril-apple-5in1-600m/p/489587", "read": "2026-12-17"}, {"name": "منظف وملمع الأرضيات شايني برائحة الأزهار - 800 جم", "price": 39.99, "cat": "منظفات", "sub": "منظفات أرضيات", "unit": "800 جم", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/multi-purpose-cleaner/shiny-mp-flowers-800-gm/p/642606", "read": "2026-12-17"}, {"name": "معطر جو جليد المركز متعدد الاستخدامات برائحة منعشة - 480 مل", "price": 44.99, "cat": "منظفات", "sub": "معطرات", "unit": "480 مل", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/multi-purpose-cleaner/glade-conc-fragrance-clean-480m/p/666541", "read": "2026-12-17"}, {"name": "جل الغسيل اريال برائحة اللافندر - 3.6 لتر", "price": 378.99, "cat": "منظفات", "sub": "منظفات غسيل", "unit": "3.6 لتر", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/detergent-liquid/ariel-ls-gel-lavender-3-6l/p/657529", "read": "2026-12-17"}, {"name": "أوكسي سائل تنظيف الأطباق برائحة الليمون الأخضر - 2.5 لتر", "price": 129.99, "cat": "منظفات", "sub": "منظفات أطباق", "unit": "2.5 لتر", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/auto-dishwash-gel/oxi-dishwash-green-lemon-2-5l/p/359272", "read": "2026-12-17"}, {"name": "منظف وملمع الأرضيات شايني برائحة الورود - 800 جم", "price": 39.99, "cat": "منظفات", "sub": "منظفات أرضيات", "unit": "800 جم", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/multi-purpose-cleaner/shiny-mp-rose-800-gm/p/642607", "read": "2026-12-17"}, {"name": "منطف ديتول باللافندر متعدد الأغراض 4 في 1، 1.3 لتر - عبوة من 2", "price": 449.99, "cat": "منظفات", "sub": "معطرات", "unit": "1.3 لتر", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/multi-purpose-cleaner/dettol-mpc-lavender-1-3l-p-off/p/518660", "read": "2026-12-17"}, {"name": "برسيل جيل للغسالات الأوتوماتيك للملابس البيضاء - بعطر الزهور - 2.6 لتر", "price": 239.5, "cat": "منظفات", "sub": "منظفات غسيل", "unit": "2.6 لتر", "sort": 8, "src": "https://www.carrefouregypt.com/mafegy/ar/detergent-liquid/persil-rose-gel-2-6k-automatic/p/556301", "read": "2026-12-17"}, {"name": "سائل تنظيف الاطباق بريل بالليمون الاصفر - 600 مل", "price": 44.5, "cat": "منظفات", "sub": "منظفات أطباق", "unit": "600 مل", "sort": 9, "src": "https://www.carrefouregypt.com/mafegy/ar/auto-dishwash-gel/pril-yellow-5in1-600m/p/489585", "read": "2026-12-17"}, {"name": "ماكسيل ماجيك منظف ارضيات برائحة الجريب فروت - 1 لتر", "price": 70.99, "cat": "منظفات", "sub": "منظفات أرضيات", "unit": "1 لتر", "sort": 10, "src": "https://www.carrefouregypt.com/mafegy/ar/multi-purpose-cleaner/maxell-floor-cleaner-grapefruit-1l/p/519322", "read": "2026-12-17"}, {"name": "معطر جو جليد مركز برائحة شرقية - 480 مل", "price": 44.99, "cat": "منظفات", "sub": "معطرات", "unit": "480 مل", "sort": 11, "src": "https://www.carrefouregypt.com/mafegy/ar/multi-purpose-cleaner/glade-conc-fragrance-oriental-480m/p/666540", "read": "2026-12-17"}, {"name": "دوف شامبو للشعر إصلاح مكثف - 1 لتر", "price": 279.5, "cat": "عناية شخصية", "sub": "شامبو", "unit": "1 لتر", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/shampoo/dove-hair-shampoo-inten-1l/p/560976", "read": "2026-12-17"}, {"name": "سيجنال معجون أسنان مكافح للتسوس - 120 مل", "price": 52.5, "cat": "عناية شخصية", "sub": "عناية بالأسنان", "unit": "120 مل", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/regular-toothpaste/signal-tooth-paste-calcium120m/p/372007", "read": "2026-12-17"}, {"name": "لوريال باريس إلفيف شامبو إكسترا اورديناري أويل للشعر شديد الجفاف - 400 مل", "price": 172.99, "cat": "عناية شخصية", "sub": "شامبو", "unit": "400 مل", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/shampoo/elvive-shampoo-oilv-dry-hair-400m/p/423834", "read": "2026-12-17"}, {"name": "معجون أسنان جل كلوز أب تريبل فريش النسيم المنعش - 100 مل", "price": 62.99, "cat": "عناية شخصية", "sub": "عناية بالأسنان", "unit": "100 مل", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/regular-toothpaste/closeup-tp-coolbreeze-eg-100ml/p/686555", "read": "2026-12-17"}, {"name": "لوريال باريس الفيف شامبو هيلرون مرطب 72 ساعة بالهيلرونيك أسيك - 400 مل", "price": 208.5, "cat": "عناية شخصية", "sub": "شامبو", "unit": "400 مل", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/shampoo/elvive-hyaluron-moist-f-shamp-400ml/p/578776", "read": "2026-12-17"}, {"name": "كلوس اب معجون اسنان ريد هوت - 100 مل", "price": 49.5, "cat": "عناية شخصية", "sub": "عناية بالأسنان", "unit": "100 مل", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/regular-toothpaste/close-up-tooth-paste-red-venus-100m/p/368208", "read": "2026-12-17"}, {"name": "شامبو إيفا مارشميلو - 350 مل", "price": 114.99, "cat": "عناية شخصية", "sub": "شامبو", "unit": "350 مل", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/shampoo/eva-shampoo-marshmallow-350ml/p/633382", "read": "2026-12-17"}, {"name": "سيجنال معجون أسنان مكافح للتسوس - 50 مل", "price": 28.99, "cat": "عناية شخصية", "sub": "عناية بالأسنان", "unit": "50 مل", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/regular-toothpaste/signal-tooth-paste-cavity-fighter50/p/310754", "read": "2026-12-17"}, {"name": "مينك شامبو بزيت الزيتون وزيت اللوز والألوفيرا - 400 مل", "price": 61.99, "cat": "عناية شخصية", "sub": "شامبو", "unit": "400 مل", "sort": 8, "src": "https://www.carrefouregypt.com/mafegy/ar/shampoo/mink-shampoo-oliveoil-almondoil400m/p/559112", "read": "2026-12-17"}, {"name": "سنسوداين معجون اسنان للعناية المتعددة والتبييض - 100 مل", "price": 103.99, "cat": "عناية شخصية", "sub": "عناية بالأسنان", "unit": "100 مل", "sort": 9, "src": "https://www.carrefouregypt.com/mafegy/ar/sensitive-toothpaste/sensodyne-multi-care-100ml-25-off/p/629195", "read": "2026-12-17"}, {"name": "هيربل اسنسز بايو رينيو شامبو للشعر بزيت المورينغا الذهبي- 400 مل", "price": 254.99, "cat": "عناية شخصية", "sub": "شامبو", "unit": "400 مل", "sort": 10, "src": "https://www.carrefouregypt.com/mafegy/ar/shampoo/herbal-essences-shamp-moringa400ml/p/495140", "read": "2026-12-17"}, {"name": "معجون أسنان سنسوداين للتسوس والحساسية - 100مل", "price": 83.99, "cat": "عناية شخصية", "sub": "عناية بالأسنان", "unit": "100مل", "sort": 11, "src": "https://www.carrefouregypt.com/mafegy/ar/sensitive-toothpaste/sensodyne-tp-cavity-fighter-100ml/p/665363", "read": "2026-12-17"}, {"name": "مناديل زينه للوجه - 480 منديل", "price": 215.99, "cat": "ورقيات ومستلزمات منزلية", "sub": "مناديل", "unit": "قطعة", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/facial-tissues/zeina-facial-tissues-480t-6/p/659907", "read": "2026-12-17"}, {"name": "ورق مطبخ للتنشيف من فاين تاتش - 6 بكرات", "price": 86.99, "cat": "ورقيات ومستلزمات منزلية", "sub": "ورق مطبخ", "unit": "قطعة", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/kitchen-roll/fine-touch-kitchen-towel-5rolls-1/p/186877", "read": "2026-12-17"}, {"name": "كلاسي سمارت مناديل للوجه - 500 منديل", "price": 43.5, "cat": "ورقيات ومستلزمات منزلية", "sub": "مناديل", "unit": "قطعة", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/facial-tissues/classy-smart-pack-500-tissues/p/616891", "read": "2026-12-17"}, {"name": "ورق مطبخ مضغوط من زينا - 4 بكرات", "price": 77.5, "cat": "ورقيات ومستلزمات منزلية", "sub": "ورق مطبخ", "unit": "قطعة", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/kitchen-roll/zeina-kitchen-compresed-4rolls/p/418554", "read": "2026-12-17"}, {"name": "فاين فلافى مناديل وجه - 480 منديل", "price": 31.5, "cat": "ورقيات ومستلزمات منزلية", "sub": "مناديل", "unit": "قطعة", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/facial-tissues/fine-facial-tissue-fluffy-480/p/642508", "read": "2026-12-17"}, {"name": "فاين برستيج مناديل وجه - 270 منديل", "price": 27.99, "cat": "ورقيات ومستلزمات منزلية", "sub": "مناديل", "unit": "قطعة", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/facial-tissues/fine-facial-tissue-prestige270/p/642501", "read": "2026-12-17"}, {"name": "كلاسي كشمير مناديل للوجه - 550 منديل", "price": 49.99, "cat": "ورقيات ومستلزمات منزلية", "sub": "مناديل", "unit": "قطعة", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/facial-tissues/classy-cashmere-pack-550-tissues/p/616893", "read": "2026-12-17"}, {"name": "مناديل وجه سانيتا جيبسي ستايل - 500 ورقة - 3 قطع", "price": 118.99, "cat": "ورقيات ومستلزمات منزلية", "sub": "مناديل", "unit": "قطعة", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/facial-tissues/sanita-gipsy-facial-500-3/p/677891", "read": "2026-12-17"}, {"name": "هيرو بيبى برطمان فواكة مشكلة - 125 جم", "price": 45.5, "cat": "مستلزمات أطفال", "sub": "أغذية أطفال", "unit": "125 جم", "sort": 0, "src": "https://www.carrefouregypt.com/mafegy/ar/fruit-jars-desserts/hero-baby-food-mixed-fruits-125g/p/209789", "read": "2026-12-17"}, {"name": "بامبرز بريميوم اكسترا كير حفاضات أطفال - مقاس 5 - 11- 25 كجم - 50 حفاضة", "price": 488.5, "cat": "مستلزمات أطفال", "sub": "حفاضات", "unit": "25 كجم", "sort": 1, "src": "https://www.carrefouregypt.com/mafegy/ar/baby-diapers/pampers-diapers-tape-premium-5-50d/p/595174", "read": "2026-12-17"}, {"name": "مناديل مبللة وايت للأطفال - 72 منديل", "price": 57.99, "cat": "مستلزمات أطفال", "sub": "مناديل مبللة", "unit": "قطعة", "sort": 2, "src": "https://www.carrefouregypt.com/mafegy/ar/baby-wipes/white-wipes-baby-72t/p/568639", "read": "2026-12-17"}, {"name": "سيريال هيرو بيبي أرز بدون حليب - 150 جم", "price": 74.5, "cat": "مستلزمات أطفال", "sub": "ألبان أطفال", "unit": "150 جم", "sort": 3, "src": "https://www.carrefouregypt.com/mafegy/ar/baby-food/hero-baby-food-rice-cereal-110g/p/318249", "read": "2026-12-17"}, {"name": "بيبي جوي حفاضات أطفال مرنة - مقاس 4 حجم كبير 10-18 كجم - 80 حفاضة", "price": 548.99, "cat": "مستلزمات أطفال", "sub": "حفاضات", "unit": "18 كجم", "sort": 4, "src": "https://www.carrefouregypt.com/mafegy/ar/baby-diapers/baby-joy-stretch-super-jumbo-s4-80d/p/554686", "read": "2026-12-17"}, {"name": "وايت مناديل مبللة للأطفال للبشرة الحساسة - 72 منديل", "price": 67.99, "cat": "مستلزمات أطفال", "sub": "مناديل مبللة", "unit": "قطعة", "sort": 5, "src": "https://www.carrefouregypt.com/mafegy/ar/baby-wipes/white-wipes-baby-72-sensitive-skin/p/634652", "read": "2026-12-17"}, {"name": "بامبرز حفاضات - مقاس 4 - 80 حفاضة", "price": 549.99, "cat": "مستلزمات أطفال", "sub": "حفاضات", "unit": "قطعة", "sort": 6, "src": "https://www.carrefouregypt.com/mafegy/ar/baby-pants/pampers-diapers-pants-4-80d/p/603015", "read": "2026-12-17"}, {"name": "وايت مناديل مبللة للأطفال - 72 منديل - 2 كيس", "price": 127.99, "cat": "مستلزمات أطفال", "sub": "مناديل مبللة", "unit": "قطعة", "sort": 7, "src": "https://www.carrefouregypt.com/mafegy/ar/baby-wipes/white-wipes-baby-72-2/p/634649", "read": "2026-12-17"}];

/* مفيش طيارين جاهزين — المشرف هو اللي بيضيفهم */
/* مفيش طيارين مزروعين: كل طيار بيتضاف من لوحة المشرف على القاعدة. */
const SEED_DRIVERS = [];

/* النسخة المحلية (لما القاعدة مش متاحة) بتبدأ فاضية من أي بيانات محلة:
   مفيش تليفون ولا إيميل ولا عرض توصيل مزروع. كل حاجة بتتظبط من اللوحة. */
const SEED_SETTINGS = {
  shop_name: 'بشري ماركت',
  shop_phone: '',
  shop_email: '',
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

async function sbRpc(fn, args) {
  const res = await fetch(SB_URL + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args || {})
  });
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
  const res = await fetch(SB_URL + '/rest/v1/' + path, {
    headers: { 'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY }
  });
  const txt = await res.text();
  if (!res.ok) throw new Error('select-failed');
  return txt ? JSON.parse(txt) : [];
}

function sbOrderRow(o) {
  return {
    id: o.id, code: o.code, status: o.status, driver_id: o.driver_id || null,
    customer_name: o.customer_name || '', customer_phone: o.customer_phone || '',
    address: o.address || '', note: o.note || '', total: Number(o.total) || 0,
    delivery_free: o.delivery_free, created_at: o.created_at,
    assigned_at: o.assigned_at || null, picked_at: o.picked_at || null, delivered_at: o.delivered_at || null,
    items: (o.items || []).map(i => ({ name: i.name, qty: Number(i.qty), line_total: Number(i.line_total) }))
  };
}

const SB = {
  async exportJSON() { const out = { orders: await SB.orders({}), drivers: await SB.allDrivers(), products: await SB.allProducts() };
    return JSON.stringify(out, null, 1);
  },
  async settings() { const st = await sbRpc('supervisor_state', {});
    return {
      shop_name: st.shop_name || '', shop_phone: st.shop_phone || '', shop_email: st.shop_email || '', slogan: st.slogan || '',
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
    let rows;
    try { rows = await sbSelect('products?select=id,name,price,offer_price,unit,cat,active,sort,img&active=eq.true&order=sort.asc'); }
    catch (e) { rows = await sbSelect('products?select=id,name,price,unit,cat,active,sort,img&active=eq.true&order=sort.asc'); }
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
      sbSaveSession(r.token, 'driver');
      return { id: r.id, name: r.name, must_change: !!r.must_change, code_hash: 'sb' };
    } catch (e) { return null; }
  },
  async driver(id) { return (await SB.allDrivers()).find(d => d.id === id) || null; },
  async driverCodeHashes() { return []; },
  async setDriverCode(id, code) { const r = await sbRpc('driver_set_code', { p_token: sbToken(), p_new: code });
    return (r && r.ok) ? { id: id, must_change: false } : null;
  },
  async supervisorByCode(code) { try {
      const r = await sbRpc('supervisor_login', { p_code: code });
      sbSaveSession(r.token, 'supervisor');
      return true;
    } catch (e) {
      if (e.status === 429) throw new Error('too-many-attempts');
      return false;
    }
  },
  async supervisorHasCode() { return !!(await SB.settings()).supervisor_code_hash; },
  async setSupervisorCode(code, recovery) { const t = sbToken();
    if (t && SB_ROLE === 'supervisor') {
      await sbRpc('supervisor_change_code', { p_token: t, p_new: code, p_recovery_new: recovery });
    } else if (SB_PENDING_RECOVERY) {
      const recNew = genRecovery();
      await sbRpc('supervisor_reset_by_recovery', { p_recovery: SB_PENDING_RECOVERY, p_new: code, p_recovery_new: recNew });
      SB_PENDING_RECOVERY = null;
      window.__SB_NEW_RECOVERY = recNew;
    } else {
      await sbRpc('supervisor_set_code', { p_new: code, p_recovery: recovery, p_old: null });
    }
    return true;
  },
  async setSupervisorRecovery(rec) { return true; },
  async checkSupervisorRecovery(rec) { SB_PENDING_RECOVERY = rec; return true; },
  async createOrder(order, items) { const r = await sbRpc('order_create', { p_order: order, p_items: items.map(i => ({ product_id: i.product_id, qty: i.qty })) });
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
    return dbLoad().products.filter(p => p.active).sort((a, b) => a.sort - b.sort);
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
    'checkSupervisorRecovery','createOrder','orders','order','updateOrder','track','handover'];
  NAMES.forEach(function (k) {
    var local = API[k], remote = SB[k];
    if (typeof local !== 'function' || typeof remote !== 'function') return;
    API[k] = function () {
      if (SB_ON && !LOCAL_MODE) return remote.apply(SB, arguments);
      return local.apply(API, arguments);
    };
  });
})();
