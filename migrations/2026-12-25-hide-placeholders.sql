-- ============================================================
-- بشري ماركت — إخفاء أصناف من غير سعر من المتجر (٢٥ ديسمبر ٢٠٢٦)
-- ============================================================
-- الخلفية: ميجريشن price-on-request بيفتح قراءة كل صف price = 0، فصف
-- active = false وسعره 0 بيفضل ظاهر للعميل «السعر عند الطلب».
-- يعني active = false لوحده مش بيخفي الصف ده.
--
-- عشان نخفي أصناف مش منتجات فعلاً (أسماء أقسام قديمة اتخزنت كصفوف)
-- من غير ما نمسحها، بنضيف عمود hidden وسياسة القراءة بتستثنيه.
-- باقي الصفوف زي ما هي: hidden = false افتراضيًا.

alter table products add column if not exists hidden boolean not null default false;

alter policy products_public_read on products
  using ((active or price = 0) and not hidden);

-- للرجوع عنه: drop column hidden مع إرجاع السياسة لـ (active or price = 0).
