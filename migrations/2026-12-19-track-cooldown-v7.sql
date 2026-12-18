-- =====================================================================
-- بشري ماركت — order_track: تهدئة per-source بس، بدون قفل عام
-- 2026-12-19 · migration رقم 7
-- آمن للتشغيل المتكرر (create or replace).
--
-- المشكلة: order_track كانت لسه على نمط v5:
--   perform private._cool_check('track', v_src)  ← بتقرا مفتاح '*' كمان
--   perform private._cool_after('track', v_src, 10, 60, '15 minutes', 30) ← بتكتب '*'
-- يعني ٦٠ فشل من أي حد بيقفل تتبع الطلبات على كل الناس.
--
-- الإصلاح بنفس نمط code-set في v6:
--   • البحث بيحصل الأول — الكود الصح بيرجع النتيجة حتى لو فيه تهدئة شغالة.
--   • التهدئة لكل مصدر بس: ٣٠ ثانية بعد ١٠ فشل من نفس المصدر.
--   • السقف العام متعطّل (2147483647) فمفيش أي كتابة على مفتاح '*'.
--   • النجاح بيمسح فشل المصدر وتهدئته.
-- =====================================================================

create or replace function order_track(p_code text, p_phone_tail text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare o orders; items json;
        v_code text := upper(trim(coalesce(p_code, '')));
        v_src  text := private._src();
        v_key  text := coalesce(p_code, '') || ':' || right(coalesce(p_phone_tail, ''), 4);
begin
  /* [التحقق] الأول — البحث قبل أي تهدئة، عشان الكود الصح ما يتقفلش على العميل */
  select * into o from orders
   where code = v_code
     and right(regexp_replace(customer_phone, '\D', '', 'g'), 4)
       = right(regexp_replace(coalesce(p_phone_tail, ''), '\D', '', 'g'), 4);

  if found then
    delete from login_attempts where scope = 'track' and ok = false and src = v_src;
    delete from login_cooldown where scope = 'track' and key = v_src;
    perform private._attempt('track', true, v_key);

    select json_agg(json_build_object('name', name, 'qty', qty, 'line_total', line_total)) into items
      from order_items where order_id = o.id;

    return json_build_object('id', o.id, 'code', o.code, 'status', o.status, 'total', o.total,
                             'address', o.address, 'created_at', o.created_at, 'items', items,
                             'driver_name', (select d.name from drivers d where d.id = o.driver_id),
                             'driver_phone', (select d.phone from drivers d where d.id = o.driver_id),
                             'assigned_at', o.assigned_at, 'delivered_at', o.delivered_at);
  end if;

  /* [التهدئة] بتمنع المحاولات الغلط بس، ولكل مصدر لوحده */
  if private._cool_active('track', v_src) then
    raise exception 'too-many-attempts' using errcode = '42900';
  end if;

  perform private._attempt('track', false, v_key);
  /* السقف العام متعطّل (2147483647): مفيش كتابة على مفتاح '*' من مسار التتبع */
  perform private._cool_hit('track', v_src, 10, 2147483647, interval '15 minutes', 30, 30);

  return null;
end $$;

revoke all on function order_track(text, text) from public;
grant execute on function order_track(text, text) to anon, authenticated;

-- فحص ذاتي: order_track ممنوع تنادي _cool_check أو _cool_after بعد كده
do $$
declare v_def text;
begin
  select pg_get_functiondef(p.oid) into v_def
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'order_track';

  if v_def like '%_cool_check%' then
    raise exception 'track-v7: order_track لسه بتنادي _cool_check';
  end if;
  if v_def like '%_cool_after%' then
    raise exception 'track-v7: order_track لسه بتنادي _cool_after';
  end if;
end $$;
