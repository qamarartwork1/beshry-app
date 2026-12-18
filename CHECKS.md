# CHECKS — فحوص لازم تعدي قبل أي دفع

كل فحص له: إيه اللي كان غلط، إزاي اتصلح، وإزاي نتأكد إنه مش رجع.
أي فحص "مفتوح" = الدفعة مش جاهزة للدفع.

| # | الفحص | الحالة |
|---|-------|--------|
| 1 | ميزانية الخطوط | ✅ 85.3 كيلو (4 ملفات) |
| 2 | مفيش 404 | ✅ |
| 3 | CLS | ✅ 0 |
| 4 | LCP | ⚠️ 692ms محلي (مش على شبكة حقيقية) |
| 5 | عرض 360px | ❌ مفتوح |
| 6 | الوضع المحلي الكامل | ✅ |
| 7 | معاينة الطيار قراءة بس | ✅ |
| 8 | السلوجان واحد في كل مكان | ✅ |
| 9 | مصادر الأسعار مخفية | ✅ |

## 1) ميزانية الخطوط
- كان: 12 ملف خط = 402 كيلو، 4 عائلات أوزان ثابتة.
- بقى: Alexandria Variable (عناوين) + IBM Plex Sans Arabic 400/600/700، مقطوعين على العربي+اللاتيني+الأرقام = 4 ملفات 85.3 كيلو.
- ملاحظة: IBM Plex Sans Arabic ملهاش نسخة variable على Google Fonts (اتأكدت من الـAPI: family not found). استخدمت 3 أوزان ثابتة مقطوعة بدلها.
- يتأكد إزاي: `du -cb fonts/*` ≤ 122880 بايت، و`grep -c @font-face beshry.css` = 6 (4 خطوط + 2 بديل).

## 2) مفيش 404
- كل ملف مذكور في CSS/SW موجود فعلًا. `grep -rn 'cairo-\|ibm-plex-sans-arabic-'` لازم يرجع صفر.
- يتأكد إزاي: افتح الصفحة وشوف الكونسول + Network، صفر 404.

## 3) CLS
- السبب المعتاد: خطوط بدون أبعاد محجوزة، وصور بدون width/height.
- الإصلاح: بدائل بـsize-adjust/ascent-override مطابقة، وكل صور المنتجات بأبعاد صريحة.
- يتأكد إزاي: PerformanceObserver layout-shift = 0 (مقيس: 0).

## 4) LCP
- مقيس محليًا (سيرفر محلي، Chrome headless، 390×844): 692 مللي، 22 طلب، 376 كيلو.
- ده مش مقياس 4G حقيقي. لازم قياس على شبكة مصغّرة قبل ما نقول إنه عدّى.

## 5) عرض 360px — مفتوح
- المشكلة: عند 360 الصفحة بتتزحزح لليمين (innerWidth بيطلع 382 والـvisual viewport 360)، والهيدر والبحث والمنتجات مقطوعين من الشمال. موجودة قبل شغل الهوية.
- الحالة: لسه مش متصلحة. الفحص ده بيوقف الدفع.

## 6) الوضع المحلي الكامل
- كان: أي فشل في القاعدة كان بيكسر الطلب (uuid).
- بقى: `API.probe()` بتتأكد مرة واحدة عند الفتح؛ لو القاعدة مش متاحة أو فاضية → كل حاجة محليًا (كتالوج + طلبات + طيارين)، وشريط هادي «نسخة معاينة محلية».
- اتأكدت: طلب اتعمل محليًا ورجع بكود B-710964 بـ2 صنف و80.49 ج.م.

## 7) معاينة الطيار قراءة بس
- زرار «معاينة كطيار» في لوحة المشرف، شريط «معاينة — إنت مش طيار»، أزرار الإجراءات disabled، وأي ضغط بيطلع رسالة «دي معاينة — مفيش أي تغيير».
- يتأكد إزاي: قبل/بعد الضغط، عدد الطلبات وحالاتها مايتغيروش.

## 8) السلوجان واحد
- «كل اللي ناقصك، على بابك» بس، في الهيدر وmanifest وmeta description. مفيش سلوجان تاني.

## 9) مصادر الأسعار مخفية
- source_url وprice_read_on في البيانات بس، مش في الواجهة.

## 10) حِصن: pgcrypto
- كان: `create extension pgcrypto` من غير سكيما، ودوال بتستخدم crypt/digest من غير ما تضمن إنها في الـsearch_path.
- بقى: `create schema if not exists extensions; create extension if not exists pgcrypto with schema extensions;` (سطر ١٠-١١)، وكل دالة بقت `set search_path = public, extensions` (صفر دوال بـpublic لوحدها).
- يتأكد: `select extnamespace::regnamespace from pg_extension where extname='pgcrypto'` = extensions، و`supervisor_login` بترجع بدل ما تفشل.

## 11) حِصن: دوال مساعدة مكشوفة لـanon
- كان: `_code_problem` / `_throttle` / `_new_session` / `_sess` / `_attempt` في public، والـrevoke من public بس. أي حد معاه anon key ينادي `_new_session('supervisor', null)`.
- بقى: كلها في سكيما `private` (تعريفات من سطر ١٥٢)، `revoke all on schema private from public, anon, authenticated` + `revoke all on all functions in schema private` (سطر ٦٦٦)، والنسخ القديمة من public بتتمسح بـ`drop function if exists public._…` (سطر ٦٧٠+).
- يتأكد: `POST /rest/v1/rpc/_new_session` بالـanon key لازم يرجع 404 (الدالة مش في public).

## 12) حِصن: order_create بيرفض معرّفات p-
- كان: `nullif(item->>'product_id','')::uuid` → p-1 بيرمي invalid input syntax for uuid.
- بقى: المعرّف بيتقرا نص، لو uuid يدوّر بالـid، وإلا يدوّر بـ`products.img` (وهي نفسها p-1…p-194) — والسعر دايمًا من القاعدة (سطر ٣٨٢-٣٩٣).
- يتأكد: order_create بعنصر product_id = 'p-1' بيرجع كود طلب.

## 13) حِصن: price_changes
- الجدول موجود في schema.sql من سطر ١٢١ (بالـRLS) ومن سطر ٤٩٥ الدوال بتكتب فيه. المشكلة إن الملف مااتنفذش كامل على القاعدة.
- يتأكد: `select to_regclass('public.price_changes')` مش null بعد تنفيذ الملف.

## 14) حِصن: القفل على الدور مش المصدر (اتحدّث)
- كان: `_throttle` بيعدّ الفشل بـscope بس، فأي حد يفشل ٥ مرات يقفل دخول المشرف للجميع.
- بقى: عمود `src` في login_attempts (سطر ١٤٨)، و`private._src()` بتجيب أول IP من الهيدر أو معرّف الجهاز (سطر ١٥٢)، والعدّ بقى على (scope + src).
- يتأكد: ٥ محاولات فاشلة من جهازين مختلفين متقفلش دخول التالت.

## 15) pgcrypto بالأسماء الكاملة
- دلوقتي كل نداء لـcrypt/gen_salt/digest/gen_random_bytes/gen_random_uuid مكتوب `extensions.` صريح، فمش معتمد على search_path خالص.

## 16) الـkey في القفل
- `login_attempts.key` + العدّ على (scope, key). للدخول الـkey = مصدر الطلب (جهاز/IP)، وللتتبع = كود الطلب + آخر ٤ أرقام من التليفون.
