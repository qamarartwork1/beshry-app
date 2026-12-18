-- ============================================================
-- بشري ماركت — «تسليم المحل»
-- ينفّذ مرة واحدة في Supabase → SQL Editor. آمن لو اتنفّذ أكتر من مرة.
--
-- دالة واحدة: supervisor_handover(p_token, p_confirm)
--   - لازم جلسة مشرف سارية
--   - لازم p_confirm = 'تسليم' بالحرف (تأكيد تاني من السيرفر، مش من الواجهة بس)
--   - بتمسح: order_items, orders, price_changes, drivers, sessions, login_attempts
--   - بتصفّر كود المشرف وكود الاسترجاع واسمه وتليفونه في settings
--   - بتسيب products زي ما هي
-- بعدها التطبيق بيرجع لشاشة أول تشغيل (مفيش كود) وصاحب المحل هو اللي يحدد كوده.
--
-- مهم: الدالة دي مالهاش نسخة احتياطية تلقائية. لو رجعت تتندى من الواجهة يوم،
-- لازم الشاشة تصدّر نسخة JSON الأول (زي زرار «تصدير نسخة احتياطية») وتخلي
-- المستخدم يأكد إنه خدها، وبعدها بس تنادي الدالة.
-- ============================================================

create or replace function supervisor_handover(p_token text, p_confirm text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');

  if upper(btrim(coalesce(p_confirm, ''))) <> upper('تسليم') then
    raise exception 'confirm-required' using errcode = '22023';
  end if;

  -- الطلبات أولًا (order_items بيشاور على orders، والطلبات بتشاور على الطيارين)
  delete from order_items where true;
  delete from orders where true;
  delete from price_changes where true;
  delete from drivers where true;

  -- الجلسات والمحاولات
  delete from sessions where true;
  delete from login_attempts where true;

  -- حساب المشرف بيرجع فاضي، والأصناف زي ما هي
  update settings
     set supervisor_code = null,
         supervisor_recovery = null,
         supervisor_name = '',
         supervisor_phone = '',
         updated_at = now()
   where id = 1;

  return json_build_object('ok', true);
end $$;

revoke all on function supervisor_handover(text, text) from public;
grant execute on function supervisor_handover(text, text) to anon, authenticated;
