# pages-build — نسخة Cloudflare Pages (beshry-app.pages.dev)

المجلد ده هو بالظبط اللي مرفوع على مشروع Cloudflare Pages اسمه `beshry-app`.
النسخة الأصلية (qamarartwork1.github.io/beshry-app و/beshry-live) لسه شغالة زي ما هي ومحدش لمسها.

الفرق الوحيد عن نسخة المستودع: كل الروابط المطلقة
`https://qamarartwork1.github.io/beshry-app/...` (المانيفست، الأيقونات، الخطوط، اللوجو، og-image وصور الأصناف)
بقت من جذر الموقع، وContent-Security-Policy اتظبطت على `'self'` + Supabase.

## تحديث نسخة Pages بعد أي تعديل أو صنف جديد

خطوة واحدة:

```bash
bash scripts/build-pages.sh
```

وبعدها ارفع محتوى `pages-build/` كـ Direct Upload على مشروع `beshry-app` في Cloudflare Pages.

الصور بتتقرأ من `images/products/<img>.webp` في المستودع، ونفس الاسم اللي في عمود `img`
في جدول `products` على Supabase. يعني صنف جديد: ضيف صورته في `images/products/` وبعدها شغّل
السكربت وارفع. الصور نفسها متكررة هنا (نسخة) عشان الموقع الجديد ما يعتمدش على استضافة جيت هب.

## مهم: pages-build/ هو المصدر الحقيقي للي مرفوع

`pages-build/` هو بالظبط اللي شغال على beshry-app.pages.dev. **متعاملهوش كأنه ناتج بيتولد لوحده.**

البناء من ملفات المستودع (`scripts/build-pages.sh`) **مش بيرجّع نفس النسخة الشغالة**: ملفات زي
`beshry-v40.js` و`beshry.css` في المستودع أحدث من النسخة اللي اتبنت منها beshry-live، وفي المستودع
صور أصناف أكتر من اللي الأصناف الحالية بتشاور عليها. يعني أي إعادة بناء بتطلع **تطبيق مختلف**،
ولازم تتراجع وتتجرّب قبل ما ترفعها — مش خطوة تكرار آمنة.

لو عدّلت في pages-build/ مباشرة، عدّل ونزّل، وبعدها شغّل السكربت بس لو عايز تشوف الفرق.
