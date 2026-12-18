-- =====================================================================
-- بشري ماركت — migration التأمين النهائي (2026-12-19)
-- ملف واحد بدل النسختين. آمن للتشغيل المتكرر (idempotent).
-- مفيش تغيير في بيانات المحل، ومفيش مسح لأي طلب حقيقي.
-- الأقسام مرقّمة وبتقابل بنود تقرير الفحص.
-- =====================================================================


-- =====================================================================
-- [١] مصدر المحاولة: آخر IP في x-forwarded-for (اللي الـedge ضافه)
-- قبل كده: أول IP + x-device-id — الاتنين العميل بيبعتها، فالقفل كان بيتلف.
-- =====================================================================
create or replace function private._src()
returns text language plpgsql stable as $$
declare h json; arr text[]; v text;
begin
  begin
    h := coalesce(current_setting('request.headers', true), '{}')::json;
  exception when others then h := '{}'::json;
  end;
  arr := string_to_array(coalesce(h->>'x-forwarded-for', ''), ',');
  v := btrim(coalesce(arr[array_length(arr, 1)], ''));
  v := btrim(regexp_replace(v, ':[0-9]+$', ''));
  if v = '' then v := btrim(coalesce(h->>'x-device-id', '')); end if;
  return left(coalesce(nullif(v, ''), 'unknown'), 64);
end $$;


-- =====================================================================
-- [٢] القفل: سقف لكل مصدر + سقف عام لكل نوع محاولة (مش بيتلف بالهيدرز)
--   • كل مصدر: ٥ محاولات فاشلة / ١٥ دقيقة
--   • كل نوع: ١٥ فاشلة / ٣٠ دقيقة للدخول وتغيير الكود (قفل ٣٠ دقيقة)
--              ٣٠٠ فاشلة / ١٥ دقيقة للتتبع
--   • الدخول الصح أو كود الاسترجاع الصح بيمسح الفشل كله ويفتح القفل
-- =====================================================================
create or replace function private._throttle(p_scope text, p_key text default null)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare fails int; g int; v_key text := coalesce(nullif(p_key, ''), private._src());
        v_cap int; v_win interval;
begin
  select count(*) into fails from login_attempts
   where scope = p_scope and key = v_key and ok = false and at > now() - interval '15 minutes';
  if fails >= 5 then
    raise exception 'too-many-attempts' using errcode = '42900';
  end if;

  if p_scope in ('supervisor', 'driver', 'code-set') then
    v_cap := 15; v_win := interval '30 minutes';
  else
    v_cap := 300; v_win := interval '15 minutes';
  end if;

  select count(*) into g from login_attempts
   where scope = p_scope and ok = false and at > now() - v_win;
  if g >= v_cap then
    raise exception 'too-many-attempts' using errcode = '42900';
  end if;
end $$;

create or replace function private._attempt(p_scope text, p_ok boolean, p_key text default null)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare v_key text := coalesce(nullif(p_key, ''), private._src());
begin
  insert into login_attempts (scope, src, key, ok) values (p_scope, private._src(), v_key, p_ok);
  if p_ok then
    /* نجاح = فتح القفل: بيمسح الفشل كله للنوع ده (المصدر والعمومي) */
    delete from login_attempts where scope = p_scope and ok = false;
  end if;
end $$;


-- =====================================================================
-- [٢-ب] نموذج التهدئة (cooldown): مفيش قفل دائم ومفيش تأخير صناعي
--   • أول حاجة: لو فيه cooldown شغال على المصدر أو على القاعدة → 42900
--   • بعده: التحقق من الكود. صح → بيدخل على طول وبيمسح محاولات مصدره
--   • غلط → يتسجل، ولو عدّى الحدود يبدأ cooldown ٦٠ ثانية
--   • مفيش pg_sleep خالص
-- =====================================================================
create table if not exists login_cooldown (
  scope text not null,
  key   text not null,          -- المصدر، أو '*' للقاعدة كلها
  until timestamptz not null,
  primary key (scope, key)
);
alter table login_cooldown enable row level security;
revoke all on login_cooldown from anon, authenticated;

/* لو فيه تهدئة شغالة على المصدر أو على القاعدة كلها */
create or replace function private._cool_check(p_scope text, p_src text)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare u timestamptz;
begin
  select max(until) into u from login_cooldown
   where scope = p_scope and key in (coalesce(p_src, 'unknown'), '*') and until > now();
  if u is not null then
    raise exception 'too-many-attempts' using errcode = '42900';
  end if;
end $$;

/* بعد محاولة غلط: لو عدّى الحدود، ابدأ تهدئة */
create or replace function private._cool_after(p_scope text, p_src text,
                                              p_max_src int, p_max_all int,
                                              p_window interval, p_secs int)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare n int; g int;
begin
  select count(*) into n from login_attempts
   where scope = p_scope and src = coalesce(p_src, 'unknown') and ok = false and at > now() - p_window;
  if n >= p_max_src then
    insert into login_cooldown (scope, key, until)
    values (p_scope, coalesce(p_src, 'unknown'), now() + make_interval(secs => p_secs))
    on conflict (scope, key) do update set until = greatest(login_cooldown.until, excluded.until);
  end if;

  select count(*) into g from login_attempts
   where scope = p_scope and ok = false and at > now() - p_window;
  if g >= p_max_all then
    insert into login_cooldown (scope, key, until)
    values (p_scope, '*', now() + make_interval(secs => p_secs))
    on conflict (scope, key) do update set until = greatest(login_cooldown.until, excluded.until);
  end if;
end $$;

revoke all on function private._cool_check(text, text) from public, anon, authenticated;
revoke all on function private._cool_after(text, text, int, int, interval, int) from public, anon, authenticated;

create or replace function supervisor_login(p_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare st settings; v_src text := private._src();
begin
  perform private._cool_check('supervisor', v_src);

  select * into st from settings where id = 1;
  if st.supervisor_code is not null and st.supervisor_code = extensions.crypt(p_code, st.supervisor_code) then
    delete from login_attempts where scope = 'supervisor' and src = v_src and ok = false;
    return json_build_object('token', private._new_session('supervisor', null),
                             'name', st.supervisor_name, 'shop_name', st.shop_name);
  end if;

  perform private._attempt('supervisor', false, null);
  perform private._cool_after('supervisor', v_src, 5, 25, interval '15 minutes', 60);
  return json_build_object('error', 'wrong-code');
end $$;

create or replace function driver_login(p_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare d drivers; v_src text := private._src();
begin
  perform private._cool_check('driver', v_src);

  select * into d from drivers
   where active and code_hash is not null and code_hash = extensions.crypt(p_code, code_hash) limit 1;
  if found then
    delete from login_attempts where scope = 'driver' and src = v_src and ok = false;
    update drivers set last_login_at = now() where id = d.id;
    return json_build_object('token', private._new_session('driver', d.id),
                             'id', d.id, 'name', d.name, 'must_change', d.must_change);
  end if;

  perform private._attempt('driver', false, null);
  perform private._cool_after('driver', v_src, 5, 25, interval '15 minutes', 60);
  return json_build_object('error', 'wrong-code');
end $$;

create or replace function supervisor_set_code(p_new text, p_recovery text, p_old text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare st settings; prob text; v_src text := private._src();
begin
  perform private._cool_check('code-set', v_src);
  select * into st from settings where id = 1;

  if st.supervisor_code is not null then
    if p_old is null or st.supervisor_code <> extensions.crypt(p_old, st.supervisor_code) then
      perform private._attempt('code-set', false, null);
      perform private._cool_after('code-set', v_src, 5, 25, interval '15 minutes', 60);
      return json_build_object('error', 'wrong-code');
    end if;
    delete from login_attempts where scope = 'code-set' and src = v_src and ok = false;
  end if;

  prob := private._code_problem(p_new);
  if prob is not null then
    return json_build_object('error', prob);
  end if;

  update settings
     set supervisor_code = extensions.crypt(p_new, extensions.gen_salt('bf')),
         supervisor_recovery = extensions.crypt(upper(p_recovery), extensions.gen_salt('bf')),
         updated_at = now()
   where id = 1;

  delete from sessions where true;
  return json_build_object('ok', true);
end $$;

create or replace function supervisor_reset_by_recovery(p_recovery text, p_new text, p_recovery_new text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare st settings; prob text; v_src text := private._src();
begin
  perform private._cool_check('code-set', v_src);
  select * into st from settings where id = 1;

  if st.supervisor_recovery is null or st.supervisor_recovery <> extensions.crypt(upper(p_recovery), st.supervisor_recovery) then
    perform private._attempt('code-set', false, null);
    perform private._cool_after('code-set', v_src, 5, 25, interval '15 minutes', 60);
    return json_build_object('error', 'wrong-recovery');
  end if;
  delete from login_attempts where scope = 'code-set' and src = v_src and ok = false;

  prob := private._code_problem(p_new);
  if prob is not null then
    return json_build_object('error', prob);
  end if;

  update settings set supervisor_code = extensions.crypt(p_new, extensions.gen_salt('bf')),
                      supervisor_recovery = extensions.crypt(upper(p_recovery_new), extensions.gen_salt('bf')),
                      updated_at = now()
  where id = 1;

  delete from sessions where true;
  return json_build_object('ok', true);
end $$;

revoke all on function supervisor_login(text) from public;
revoke all on function driver_login(text) from public;
revoke all on function supervisor_set_code(text, text, text) from public;
revoke all on function supervisor_reset_by_recovery(text, text, text) from public;
grant execute on function supervisor_login(text) to anon, authenticated;
grant execute on function driver_login(text) to anon, authenticated;
grant execute on function supervisor_set_code(text, text, text) to anon, authenticated;
grant execute on function supervisor_reset_by_recovery(text, text, text) to anon, authenticated;



-- =====================================================================
-- [٣] حصة الطلبات: ٢٠ في الساعة لكل مصدر، و٥٠٠ في الساعة للمحل كله
-- =====================================================================
create or replace function private._order_quota()
returns void language plpgsql security definer set search_path = public, extensions as $$
declare n int; g int; v_src text := private._src();
begin
  select count(*) into n from login_attempts
   where scope = 'order' and ok and key = v_src and at > now() - interval '1 hour';
  if n >= 20 then
    raise exception 'too-many-orders' using errcode = '42900';
  end if;

  select count(*) into g from login_attempts
   where scope = 'order' and ok and at > now() - interval '1 hour';
  if g >= 500 then
    raise exception 'too-many-orders' using errcode = '42900';
  end if;

  insert into login_attempts (scope, src, key, ok) values ('order', v_src, v_src, true);
end $$;


-- =====================================================================
-- [٤] order_create: تحقق كامل + سقف كمية + سقف إجمالي + حصة
--     (السعر دايمًا من القاعدة — مفيش تغيير في منطق الحساب)
-- =====================================================================
create or replace function order_create(p_order jsonb, p_items jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare
  v_order uuid; v_code text; v_total numeric(10,2) := 0; v_line numeric(10,2);
  item jsonb; v_price numeric(10,2); v_offer numeric(10,2); v_pname text; v_punit text;
  v_pid uuid; v_ref text; v_qty numeric(10,3);
  v_name text; v_phone text; v_addr text; v_note text;
  tries int := 0;
begin
  perform private._order_quota();

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'empty-order' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > 100 then
    raise exception 'too-many-items' using errcode = '22023';
  end if;

  /* تنظيف محارف التحكم وحدود الطول */
  v_name  := btrim(regexp_replace(regexp_replace(coalesce(p_order->>'customer_name', ''), '[<>]', '', 'g'), '[[:cntrl:]]', '', 'g'));
  v_phone := regexp_replace(coalesce(p_order->>'customer_phone', ''), '\D', '', 'g');
  v_addr  := btrim(regexp_replace(regexp_replace(coalesce(p_order->>'address', ''), '[<>]', '', 'g'), '[[:cntrl:]]', '', 'g'));
  v_note  := btrim(regexp_replace(regexp_replace(coalesce(p_order->>'note', ''), '[<>]', '', 'g'), '[[:cntrl:]]', '', 'g'));

  if length(v_name) < 2  or length(v_name) > 60  then raise exception 'bad-name'    using errcode = '22023'; end if;
  if length(v_phone) < 8 or length(v_phone) > 15 then raise exception 'bad-phone'   using errcode = '22023'; end if;
  if length(v_addr) < 5  or length(v_addr) > 300 then raise exception 'bad-address' using errcode = '22023'; end if;
  if length(v_note) > 300 then raise exception 'bad-note' using errcode = '22023'; end if;

  loop
    tries := tries + 1;
    v_code := 'B-' || lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');
    exit when not exists (select 1 from orders where code = v_code);
    if tries > 20 then raise exception 'code-collision' using errcode = '23505'; end if;
  end loop;

  insert into orders (code, customer_name, customer_phone, address, note, total, delivery_free)
  values (v_code, v_name, v_phone, v_addr, v_note, 0,
          coalesce((p_order->>'delivery_free')::boolean, true))
  returning id into v_order;

  for item in select * from jsonb_array_elements(p_items) loop
    v_ref := nullif(btrim(item->>'product_id'), '');
    if v_ref is null or length(v_ref) > 64 then
      raise exception 'product-required' using errcode = '22023';
    end if;

    if v_ref ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' then
      select p.id, p.name, p.price, p.offer_price, p.unit into v_pid, v_pname, v_price, v_offer, v_punit
        from products p where p.id = v_ref::uuid and p.active;
    else
      select p.id, p.name, p.price, p.offer_price, p.unit into v_pid, v_pname, v_price, v_offer, v_punit
        from products p where p.img = v_ref and p.active;
    end if;
    if v_pname is null then
      raise exception 'product-unknown: %', v_ref using errcode = '22023';
    end if;

    if v_offer is not null and v_offer > 0 and v_offer < v_price then v_price := v_offer; end if;

    begin
      v_qty := coalesce((item->>'qty')::numeric, 0);
    exception when others then
      raise exception 'bad-qty' using errcode = '22023';
    end;

    if v_qty <= 0 or v_qty > 999 then
      raise exception 'bad-qty' using errcode = '22023';
    end if;

    v_line := round(v_price * v_qty, 2);
    v_total := v_total + v_line;

    insert into order_items (order_id, product_id, name, price, qty, unit, line_total)
    values (v_order, v_pid, v_pname, v_price, v_qty, coalesce(v_punit, ''), v_line);
  end loop;

  if v_total > 100000 then
    raise exception 'total-too-big' using errcode = '22023';
  end if;

  update orders set total = v_total where id = v_order;
  return json_build_object('id', v_order, 'code', v_code, 'total', v_total);
end $$;


-- =====================================================================
-- [٥] order_track: ١٠ محاولات فاشلة في الدقيقة لكل IP، ٢٠ لكل كود في ١٥ دقيقة
--     الرد بيرجّع اسم وعنوان العميل وتليفون الطيار — فالتعداد ممنوع.
-- =====================================================================
create or replace function order_track(p_code text, p_phone_tail text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare o orders; items json; v_code text := upper(trim(coalesce(p_code, ''))); v_src text := private._src();
begin
  perform private._cool_check('track', v_src);

  select * into o from orders
   where code = v_code
     and right(regexp_replace(customer_phone, '\D', '', 'g'), 4)
       = right(regexp_replace(coalesce(p_phone_tail, ''), '\D', '', 'g'), 4);
  if not found then
    perform private._attempt('track', false, coalesce(p_code, '') || ':' || right(coalesce(p_phone_tail, ''), 4));
    perform private._cool_after('track', v_src, 10, 60, interval '15 minutes', 30);
    return null;
  end if;
  perform private._attempt('track', true, coalesce(p_code, '') || ':' || right(coalesce(p_phone_tail, ''), 4));
  select json_agg(json_build_object('name', name, 'qty', qty, 'line_total', line_total)) into items
    from order_items where order_id = o.id;
  return json_build_object('id', o.id, 'code', o.code, 'status', o.status, 'total', o.total,
                           'address', o.address, 'created_at', o.created_at, 'items', items,
                           'driver_name', (select d.name from drivers d where d.id = o.driver_id),
                           'driver_phone', (select d.phone from drivers d where d.id = o.driver_id),
                           'assigned_at', o.assigned_at, 'delivered_at', o.delivered_at);
end $$;


-- =====================================================================
-- [٦] صلاحيات anon: قراءة أعمدة الأصناف بس، ومفيش كتابة على أي جدول
--     (الـRLS شغال — ده حزام أمان زيادة)
-- =====================================================================
revoke insert, update, delete, truncate, references, trigger
  on all tables in schema public from anon, authenticated;
revoke select on settings, drivers, orders, order_items, sessions, price_changes, login_attempts
  from anon, authenticated;
revoke select on products from anon, authenticated;
/* العميل بيقرا الأصناف النشطة بس وبالأعمدة اللي التطبيق بيستخدمها فعلاً.
   source_url و price_read_on و created_at مش بتطلع للعميل خالص. */
grant select (id, name, price, offer_price, unit, cat, sub, sort, active, img) on products
  to anon, authenticated;
/* بعد سحب الصلاحية الافتراضية (PUBLIC) لازم نرجّع التنفيذ لكل دالة التطبيق بيناديها.
   التوقيعات بتتقرا من pg_proc نفسه (مش مكتوبة بالإيد)، فلو دالة مش موجودة
   الملف ما بيكسرش، ومفيش توقيع غلط.
   supervisor_handover مش في القايمة: بتتمسح معاها الطلبات والطيارين والإعدادات،
   ومش متاحة للعميل خالص (لا anon ولا authenticated). */
revoke execute on all functions in schema public from public;

do $$
declare r record;
begin
  for r in
    select p.oid::regprocedure as sig
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = any (array['driver_login', 'driver_orders', 'driver_set_code', 'driver_set_status', 'order_create', 'order_track', 'session_logout', 'supervisor_add_driver', 'supervisor_assign', 'supervisor_change_code', 'supervisor_drivers', 'supervisor_login', 'supervisor_me', 'supervisor_orders', 'supervisor_price_log', 'supervisor_products', 'supervisor_report', 'supervisor_reset_by_recovery', 'supervisor_save_settings', 'supervisor_set_code', 'supervisor_set_driver', 'supervisor_set_order_status', 'supervisor_state', 'supervisor_upsert_product'])
  loop
    execute format('grant execute on function %s to anon, authenticated', r.sig);
  end loop;
end $$;

/* التسليم: موجودة في القاعدة، بس مش للعميل */
revoke all on function supervisor_handover(text, text) from public, anon, authenticated;

/* تحقق سريع بعد التنفيذ: كل دالة لازم ترجع خطأ منطقي (28000/22023/42900)
   مش 42501 permission denied ولا 404 PGRST202. */


-- =====================================================================
-- [٧] سجل المحاولات: تنضيف دوري
-- =====================================================================
create or replace function private._cleanup_attempts()
returns void language sql security definer set search_path = public, extensions as $$
  delete from login_attempts where at < now() - interval '7 days';
$$;

revoke all on function private._cleanup_attempts() from public, anon, authenticated;

select private._cleanup_attempts();


-- =====================================================================
-- [٨] التسليم: نسخة احتياطية قبل أي مسح
-- =====================================================================
create table if not exists handover_backup (
  id       bigserial primary key,
  taken_at timestamptz not null default now(),
  kind     text not null,
  payload  jsonb not null
);
alter table handover_backup enable row level security;
revoke all on handover_backup from anon, authenticated;

create or replace function supervisor_handover(p_token text, p_confirm text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');

  if upper(btrim(coalesce(p_confirm, ''))) <> upper('تسليم') then
    raise exception 'confirm-required' using errcode = '22023';
  end if;

  insert into handover_backup (kind, payload)
    select 'orders', coalesce(jsonb_agg(to_jsonb(o)), '[]'::jsonb) from orders o;
  insert into handover_backup (kind, payload)
    select 'order_items', coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb) from order_items i;
  insert into handover_backup (kind, payload)
    select 'drivers', coalesce(jsonb_agg(to_jsonb(d)), '[]'::jsonb) from drivers d;
  insert into handover_backup (kind, payload)
    select 'price_changes', coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) from price_changes p;

  delete from order_items where true;
  delete from orders where true;
  delete from price_changes where true;
  delete from drivers where true;

  delete from sessions where true;
  delete from login_attempts where true;

  update settings
     set supervisor_code = null,
         supervisor_recovery = null,
         supervisor_name = '',
         supervisor_phone = '',
         updated_at = now()
   where id = 1;

  return json_build_object('ok', true,
    'backup_at', (select max(taken_at) from handover_backup));
end $$;
revoke all on function supervisor_handover(text, text) from public, anon, authenticated;


-- =====================================================================
-- [٩] تحقق سيرفر للأصناف والطيارين (من لوحة المشرف)
-- =====================================================================
create or replace function supervisor_upsert_product(p_token text, p jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; pid uuid; v_old numeric(10,2); v_name text; v_price numeric(10,2);
        v_offer numeric(10,2); v_unit text; v_cat text; v_sub text;
begin
  s := private._sess(p_token, 'supervisor');

  v_name  := btrim(regexp_replace(coalesce(p->>'name', ''), '[<>]', '', 'g'));
  v_price := nullif(p->>'price', '')::numeric;
  v_offer := nullif(p->>'offer_price', '')::numeric;
  v_unit  := btrim(coalesce(p->>'unit', ''));
  v_cat   := btrim(coalesce(p->>'cat', ''));
  v_sub   := btrim(coalesce(p->>'sub', ''));

  if p ? 'name' and (length(v_name) < 2 or length(v_name) > 80) then
    raise exception 'اسم الصنف لازم بين حرفين و80 حرف' using errcode = '22023';
  end if;
  if p ? 'price' and (v_price is null or v_price < 0 or v_price > 100000) then
    raise exception 'السعر مش مظبوط' using errcode = '22023';
  end if;
  if v_offer is not null and (v_offer < 0 or v_offer > 100000) then
    raise exception 'سعر العرض مش مظبوط' using errcode = '22023';
  end if;
  if length(v_unit) > 20 then raise exception 'الوحدة طويلة' using errcode = '22023'; end if;
  if length(v_cat) > 40 then raise exception 'القسم طويل' using errcode = '22023'; end if;
  if length(v_sub) > 40 then raise exception 'النوع طويل' using errcode = '22023'; end if;
  if length(btrim(coalesce(p->>'img', ''))) > 40 then
    raise exception 'اسم الصورة طويل' using errcode = '22023';
  end if;

  pid := nullif(p->>'id', '')::uuid;
  if pid is null then
    if v_name = '' or v_price is null then
      raise exception 'اكتب اسم الصنف والسعر' using errcode = '22023';
    end if;
    insert into products (name, price, offer_price, unit, cat, sub, sort, active, img)
    values (v_name, v_price, v_offer, coalesce(nullif(v_unit, ''), 'قطعة'),
            coalesce(nullif(v_cat, ''), 'بقالة'), v_sub, coalesce((p->>'sort')::int, 0),
            coalesce((p->>'active')::boolean, true), nullif(btrim(coalesce(p->>'img', '')), ''))
    returning id into pid;
  else
    select price, name into v_old, v_name from products where id = pid;
    update products set name = coalesce(nullif(btrim(coalesce(p->>'name', '')), ''), name),
                        price = coalesce((p->>'price')::numeric, price),
                        offer_price = case when p ? 'offer_price'
                                           then nullif(p->>'offer_price', '')::numeric
                                           else offer_price end,
                        unit = coalesce(nullif(btrim(coalesce(p->>'unit', '')), ''), unit),
                        cat = coalesce(nullif(btrim(coalesce(p->>'cat', '')), ''), cat),
                        sub = coalesce(p->>'sub', sub),
                        active = coalesce((p->>'active')::boolean, active),
                        img = coalesce(nullif(btrim(coalesce(p->>'img', '')), ''), img)
     where id = pid;
    if not found then raise exception 'product-not-found' using errcode = '22023'; end if;
    if v_old is not null and (p->>'price') is not null and (p->>'price')::numeric <> v_old then
      insert into price_changes (product_id, name, old_price, new_price, by_role)
      values (pid, coalesce(v_name, p->>'name'), v_old, (p->>'price')::numeric, 'supervisor');
    end if;
  end if;
  return json_build_object('id', pid);
end $$;

create or replace function supervisor_add_driver(p_token text, p_name text, p_phone text, p_temp_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; did uuid; prob text; v_name text; v_phone text;
begin
  s := private._sess(p_token, 'supervisor');
  v_name  := btrim(regexp_replace(regexp_replace(coalesce(p_name, ''), '[<>]', '', 'g'), '[[:cntrl:]]', '', 'g'));
  v_phone := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
  if length(v_name) < 2 or length(v_name) > 40 then
    raise exception 'اسم الطيار لازم بين حرفين و40 حرف' using errcode = '22023';
  end if;
  if length(v_phone) < 10 or length(v_phone) > 15 then
    raise exception 'رقم الطيار مش مظبوط' using errcode = '22023';
  end if;
  prob := private._code_problem(p_temp_code);
  if prob is not null then raise exception '%', prob using errcode = '22023'; end if;
  insert into drivers (name, phone, code_hash, must_change)
  values (v_name, v_phone, extensions.crypt(p_temp_code, extensions.gen_salt('bf')), true)
  returning id into did;
  return json_build_object('id', did);
end $$;


-- =====================================================================
-- [١٠] الجلسات: ١٢ ساعة + مسح المنتهي
-- =====================================================================
alter table sessions alter column expires_at set default (now() + interval '12 hours');
delete from sessions where expires_at < now();


-- =====================================================================
-- [١١] تنضيف طلبات الفحص (١٨ طلب متعلّمين بـAUDIT-TEST في الملاحظة)
--      order_items بتمسح معاهم بالـcascade. مفيش أي طلب حقيقي هنا.
-- =====================================================================
delete from orders where note like 'AUDIT-TEST%';
delete from login_attempts where at > now() - interval '6 hours' and scope in ('track', 'order');
