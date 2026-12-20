-- =====================================================================
-- بشري ماركت — تقييم العميل بعد التسليم (2026-12-20)
-- آمن للتشغيل المتكرر (idempotent). مش بيمسح ولا بيغيّر أي طلب موجود.
--
-- اللي بيعمله:
--   [١] جدول order_ratings — تقييم واحد لكل طلب، والجدول مقفول على anon.
--   [٢] order_rate(...) — العميل بيكتب تقييمه بكود الطلب + آخر ٤ أرقام،
--       والطلب لازم يكون «اتسلّم». مفيش تقييم مكرر لنفس الطلب.
--   [٣] supervisor_ratings(p_token) — لوحة المشرف بتقرا التقييمات.
--   [٤] order_track بترجع rated و my_stars عشان شاشة التتبع تعرف إن العميل
--       قيّم خلاص. (نفس نسخة v9 بتاعة 2026-12-19 + الحقلين الجداد بس.)
--
-- ملاحظة سياسة: التقييم بيسأل كل عميل استلم طلبه، من غير أي فلترة، وزرار جوجل
-- بيظهر للكل بعد التقييم (مفيش شرط نجوم). الزرار مربوط بمعرّف المكان من إعدادات
-- التطبيق — مش بأي رابط بحث بالاسم.
-- =====================================================================


-- =====================================================================
-- [١] الجدول
-- =====================================================================
create table if not exists order_ratings (
  order_id   uuid primary key references orders(id) on delete cascade,
  stars      int not null check (stars between 1 and 5),
  note       text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists order_ratings_at_idx on order_ratings (created_at desc);

alter table order_ratings enable row level security;
revoke all on order_ratings from anon, authenticated;


-- =====================================================================
-- [٢] العميل بيكتب تقييمه
--   • التحقق زي التتبع بالحرف: كود الطلب + آخر ٤ أرقام من التليفون.
--   • الطلب لازم يكون done (اتسلّم) — قبل كده مفيش تقييم.
--   • نفس الحماية من التخمين: تهدئة على المصدر بعد ١٠ محاولات غلط.
--   • الملاحظة بتتقص على ٥٠٠ حرف.
-- =====================================================================
create or replace function order_rate(p_code text, p_phone_tail text, p_stars int, p_note text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare o orders;
        v_code text := upper(trim(coalesce(p_code, '')));
        v_src  text := private._src();
        v_key  text := coalesce(p_code, '') || ':' || right(coalesce(p_phone_tail, ''), 4);
        v_note text := left(btrim(coalesce(p_note, '')), 500);
begin
  if p_stars is null or p_stars < 1 or p_stars > 5 then
    raise exception 'bad-stars' using errcode = '22023';
  end if;

  select * into o from orders
   where code = v_code
     and right(regexp_replace(customer_phone, '\D', '', 'g'), 4)
       = right(regexp_replace(coalesce(p_phone_tail, ''), '\D', '', 'g'), 4);

  if not found then
    if private._cool_active('rate', v_src) then
      raise exception 'too-many-attempts' using errcode = '42900';
    end if;
    perform private._attempt('rate', false, v_key);
    perform private._cool_hit('rate', v_src, 10, 300, interval '15 minutes', 30, 30);
    return json_build_object('error', 'not-found');
  end if;

  if o.status <> 'done' then
    return json_build_object('error', 'not-delivered');
  end if;

  insert into order_ratings (order_id, stars, note)
  values (o.id, p_stars, v_note)
  on conflict (order_id) do nothing;

  delete from login_cooldown where scope = 'rate' and key = v_src;
  insert into login_attempts (scope, src, key, ok) values ('rate', v_src, v_key, true);

  return json_build_object('ok', true, 'stars', p_stars);
end $$;

revoke all on function order_rate(text, text, int, text) from public;
grant execute on function order_rate(text, text, int, text) to anon, authenticated;


-- =====================================================================
-- [٣] لوحة المشرف: التقييمات
-- =====================================================================
create or replace function supervisor_ratings(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  return coalesce((
    select json_agg(x order by x.created_at desc)
    from (
      select r.order_id, r.stars, r.note, r.created_at,
             o.code, o.customer_name, o.total, o.delivered_at
        from order_ratings r
        join orders o on o.id = r.order_id
       order by r.created_at desc
       limit 200
    ) x
  ), '[]'::json);
end $$;

revoke all on function supervisor_ratings(text) from public;
grant execute on function supervisor_ratings(text) to anon, authenticated;


-- =====================================================================
-- [٤] order_track: نفس نسخة v9 + rated و my_stars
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
-- بشري ماركت — تقييم العميل بعد التسليم (2026-12-20)
-- آمن للتشغيل المتكرر (idempotent). مش بيمسح ولا بيغيّر أي طلب موجود.
--
-- اللي بيعمله:
--   [١] جدول order_ratings — تقييم واحد لكل طلب، والجدول مقفول على anon.
--   [٢] order_rate(...) — العميل بيكتب تقييمه بكود الطلب + آخر ٤ أرقام،
--       والطلب لازم يكون «اتسلّم». مفيش تقييم مكرر لنفس الطلب.
--   [٣] supervisor_ratings(p_token) — لوحة المشرف بتقرا التقييمات.
--   [٤] order_track بترجع rated و my_stars عشان شاشة التتبع تعرف إن العميل
--       قيّم خلاص. (نفس نسخة v9 بتاعة 2026-12-19 + الحقلين الجداد بس.)
--
-- ملاحظة سياسة: التقييم بيسأل كل عميل استلم طلبه، من غير أي فلترة، وزرار جوجل
-- بيظهر للكل بعد التقييم (مفيش شرط نجوم). الزرار مربوط بمعرّف المكان من إعدادات
-- التطبيق — مش بأي رابط بحث بالاسم.
-- =====================================================================


-- =====================================================================
-- [١] الجدول
-- =====================================================================
create table if not exists order_ratings (
  order_id   uuid primary key references orders(id) on delete cascade,
  stars      int not null check (stars between 1 and 5),
  note       text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists order_ratings_at_idx on order_ratings (created_at desc);

alter table order_ratings enable row level security;
revoke all on order_ratings from anon, authenticated;


-- =====================================================================
-- [٢] العميل بيكتب تقييمه
--   • التحقق زي التتبع بالحرف: كود الطلب + آخر ٤ أرقام من التليفون.
--   • الطلب لازم يكون done (اتسلّم) — قبل كده مفيش تقييم.
--   • نفس الحماية من التخمين: تهدئة على المصدر بعد ١٠ محاولات غلط.
--   • الملاحظة بتتقص على ٥٠٠ حرف.
-- =====================================================================
create or replace function order_rate(p_code text, p_phone_tail text, p_stars int, p_note text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare o orders;
        v_code text := upper(trim(coalesce(p_code, '')));
        v_src  text := private._src();
        v_key  text := coalesce(p_code, '') || ':' || right(coalesce(p_phone_tail, ''), 4);
        v_note text := left(btrim(coalesce(p_note, '')), 500);
begin
  if p_stars is null or p_stars < 1 or p_stars > 5 then
    raise exception 'bad-stars' using errcode = '22023';
  end if;

  select * into o from orders
   where code = v_code
     and right(regexp_replace(customer_phone, '\D', '', 'g'), 4)
       = right(regexp_replace(coalesce(p_phone_tail, ''), '\D', '', 'g'), 4);

  if not found then
    if private._cool_active('rate', v_src) then
      raise exception 'too-many-attempts' using errcode = '42900';
    end if;
    perform private._attempt('rate', false, v_key);
    perform private._cool_hit('rate', v_src, 10, 300, interval '15 minutes', 30, 30);
    return json_build_object('error', 'not-found');
  end if;

  if o.status <> 'done' then
    return json_build_object('error', 'not-delivered');
  end if;

  insert into order_ratings (order_id, stars, note)
  values (o.id, p_stars, v_note)
  on conflict (order_id) do nothing;

  delete from login_cooldown where scope = 'rate' and key = v_src;
  insert into login_attempts (scope, src, key, ok) values ('rate', v_src, v_key, true);

  return json_build_object('ok', true, 'stars', p_stars);
end $$;

revoke all on function order_rate(text, text, int, text) from public;
grant execute on function order_rate(text, text, int, text) to anon, authenticated;


-- =====================================================================
-- [٣] لوحة المشرف: التقييمات
-- =====================================================================
create or replace function supervisor_ratings(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  return coalesce((
    select json_agg(x order by x.created_at desc)
    from (
      select r.order_id, r.stars, r.note, r.created_at,
             o.code, o.customer_name, o.total, o.delivered_at
        from order_ratings r
        join orders o on o.id = r.order_id
       order by r.created_at desc
       limit 200
    ) x
  ), '[]'::json);
end $$;

revoke all on function supervisor_ratings(text) from public;
grant execute on function supervisor_ratings(text) to anon, authenticated;


-- =====================================================================
-- [٤] order_track: نفس نسخة v9 + rated و my_stars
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
    /* بنفك تهدئة المصدر بس — ومفيش أي مسح لسجل الفشل */
    delete from login_cooldown where scope = 'track' and key = v_src;
    insert into login_attempts (scope, src, key, ok) values ('track', v_src, v_key, true);

    select json_agg(json_build_object('name', name, 'qty', qty, 'line_total', line_total)) into items
      from order_items where order_id = o.id;

    return json_build_object('id', o.id, 'code', o.code, 'status', o.status, 'total', o.total,
                             'address', o.address, 'created_at', o.created_at, 'items', items,
                             'driver_name', (select d.name from drivers d where d.id = o.driver_id),
                             'driver_phone', (select d.phone from drivers d where d.id = o.driver_id),
                             'assigned_at', o.assigned_at, 'delivered_at', o.delivered_at,
                             'rated', exists(select 1 from order_ratings r where r.order_id = o.id),
                             'my_stars', (select r.stars from order_ratings r where r.order_id = o.id));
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


-- =====================================================================
-- فحص ذاتي: الجدول موجود، والدوال الثلاثة موجودة
-- =====================================================================
do $$
declare n int;
begin
  select count(*) into n from information_schema.tables
   where table_schema = 'public' and table_name = 'order_ratings';
  if n <> 1 then raise exception 'ratings: order_ratings مش موجود'; end if;

  select count(*) into n from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
   where ns.nspname = 'public' and p.proname in ('order_rate', 'supervisor_ratings');
  if n <> 2 then raise exception 'ratings: الدوال ناقصة'; end if;

  if not exists (select 1 from pg_proc p join pg_namespace ns on ns.oid = p.pronamespace
                  where ns.nspname = 'public' and p.proname = 'order_track'
                    and pg_get_functiondef(p.oid) like '%''rated''%') then
    raise exception 'ratings: order_track لسه مش بترجع rated';
  end if;
end $$;
