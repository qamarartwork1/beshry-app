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
