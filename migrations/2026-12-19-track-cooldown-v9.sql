-- =====================================================================
-- بشري ماركت — order_track: منع إعادة تعبئة ميزانية التخمين عند النجاح (v9)
-- 2026-12-19 · migration رقم 9 — بيلغي v8
-- آمن للتشغيل المتكرر (create or replace).
--
-- ليه v9؟ في v8 شلت سطر delete من مسار النجاح، لكن المسار لسه بينادي
-- private._attempt('track', true, v_key) — وده جواه:
--     if p_ok then delete from login_attempts where scope = p_scope and ok = false; end if;
-- يعني بيمسح كل فشل النوع ده على مستوى القاعدة، مش مفتاح واحد. فالنتيجة إن
-- الثغرة فضلت مفتوحة: نجاح واحد كان بيفضّي عدّاد الفشل كله.
--
-- الإصلاح في v9: مسار النجاح بيسجل المحاولة الناجحة بـinsert مباشر (بدون أي مسح)،
-- وبيمسح تهدئة المصدر بس. عدّاد الفشل بيفضل زي ما هو.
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
    /* بنفك تهدئة المصدر بس — ومفيش أي مسح لسجل الفشل:
       insert مباشر بدل private._attempt عشان _attempt بتمسح فشل النوع كله. */
    delete from login_cooldown where scope = 'track' and key = v_src;
    insert into login_attempts (scope, src, key, ok) values ('track', v_src, v_key, true);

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

-- فحص ذاتي
do $$
declare v_def text;
begin
  select pg_get_functiondef(p.oid) into v_def
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'order_track';

  if v_def like '%delete from login_attempts%' then
    raise exception 'track-v9: order_track لسه بتمسح login_attempts';
  end if;
  if v_def like '%_attempt(%true%' then
    raise exception 'track-v9: order_track لسه بتنادي _attempt بنجاح (وبتمسح الفشل)';
  end if;
  if v_def like '%_cool_check%' or v_def like '%_cool_after%' then
    raise exception 'track-v9: order_track لسه بتنادي كود v5';
  end if;
end $$;
