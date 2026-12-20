-- ============================================================
-- بشري ماركت — سكيما كاملة (تركيب جديد من الصفر)
-- بعد تنفيذ الملف ده، نفّذ ملفات migrations/ بالترتيب الزمني.
-- آخر ملف تأمين مطلوب: migrations/2026-12-19-hardening.sql ثم 2026-12-19-cooldown-v6.sql ثم 2026-12-19-track-cooldown-v9.sql
--   (قفل المحاولات، حصة الطلبات، تحقق المدخلات، صلاحيات الأعمدة، نسخة التسليم)
-- بعده: migrations/2026-12-19-order-idempotency.sql — منع تكرار الطلب. لازم يتنفّذ بعد hardening لأنه بيعيد تعريف order_create.
-- بعده: migrations/2026-12-20-order-ratings.sql — تقييم العميل بعد التسليم. بيعيد تعريف order_track ويضيف rated و my_stars.
-- ============================================================
-- ==========================================================
-- بشري ماركت — مخطط قاعدة البيانات (Supabase / Postgres)
-- نفّذه مرة واحدة من SQL Editor. آمن للتشغيل المتكرر (idempotent).
--
-- الفكرة: العميل ملوش حساب ولا جلسة. كل الكتابات بتمر من دوال
-- SECURITY DEFINER بتتحقق من توكن جلسة (المشرف أو الطيار)، والجداول
-- نفسها مقفولة على anon. القراءة العامة الوحيدة هي كتالوج المنتجات.
-- ==========================================================

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------- الجداول ----------
create table if not exists settings (
  id                int primary key default 1 check (id = 1),
  shop_name         text not null default 'بشري ماركت',
  shop_phone        text not null default '',
  shop_email        text not null default '',   -- إيميل المحل
  slogan            text not null default '',   -- الشعار تحت اسم المحل
  supervisor_name   text not null default '',
  supervisor_phone  text not null default '',
  supervisor_code   text,                       -- bcrypt hash
  supervisor_recovery text,                     -- bcrypt hash of the 12-char recovery code
  free_delivery     boolean not null default false,   -- مفيش عرض توصيل من الأول
  free_delivery_until date,
  free_delivery_note text default '',
  updated_at        timestamptz not null default now()
);
insert into settings (id) values (1) on conflict (id) do nothing;

alter table settings add column if not exists shop_email text not null default '';
alter table settings add column if not exists slogan text not null default '';

create table if not exists products (
  id          uuid primary key default extensions.gen_random_uuid(),
  name        text not null,
  price       numeric(10,2) not null check (price >= 0),
  offer_price numeric(10,2) check (offer_price is null or offer_price >= 0), -- سعر عرض اختياري
  unit        text not null default 'قطعة',
  img         text,                              -- اسم ملف الصورة في images/products بدون امتداد (p-1 … p-194)
  cat         text not null,
  sub         text default '',
  sort        int not null default 0,
  active      boolean not null default true,
  source_url  text,                              -- where the price came from
  price_read_on date,                            -- the day that price was read
  created_at  timestamptz not null default now()
);
alter table products add column if not exists offer_price numeric(10,2);
create index if not exists products_cat_idx on products (cat, sort) where active;
create index if not exists products_active_idx on products (active);

create table if not exists drivers (
  id            uuid primary key default extensions.gen_random_uuid(),
  name          text not null,
  phone         text default '',
  code_hash     text,                            -- bcrypt hash, null until the supervisor issues a temp code
  must_change   boolean not null default true,   -- first login forces a new code
  active        boolean not null default true,
  last_login_at timestamptz,
  created_at    timestamptz not null default now()
);
create index if not exists drivers_active_idx on drivers (active);

create table if not exists orders (
  id             uuid primary key default extensions.gen_random_uuid(),
  code           text unique not null,           -- B-1001 style, what the customer keeps
  customer_name  text not null,
  customer_phone text not null,
  address        text not null,
  note           text default '',
  total          numeric(10,2) not null check (total >= 0),
  delivery_free  boolean not null default true,
  status         text not null default 'new'
                 check (status in ('new','assigned','onway','done','cancel')),
  driver_id      uuid references drivers(id) on delete set null,
  created_at     timestamptz not null default now(),
  assigned_at    timestamptz,
  accepted_at    timestamptz,   -- المشرف عيّن / الطيار استلم الإشعار
  picked_at      timestamptz,   -- الطيار قال «استلمت من المحل»
  delivered_at   timestamptz,
  cancelled_at   timestamptz
);
create index if not exists orders_created_idx on orders (created_at desc);
create index if not exists orders_status_idx on orders (status, created_at desc);
create index if not exists orders_driver_idx on orders (driver_id, status);
create index if not exists orders_phone_idx on orders (customer_phone);

create table if not exists order_items (
  id         uuid primary key default extensions.gen_random_uuid(),
  order_id   uuid not null references orders(id) on delete cascade,
  product_id uuid references products(id) on delete set null,
  name       text not null,
  price      numeric(10,2) not null check (price >= 0),
  qty        numeric(10,3) not null check (qty > 0),
  unit       text default '',
  line_total numeric(10,2) not null check (line_total >= 0)
);
create index if not exists order_items_order_idx on order_items (order_id);
create index if not exists order_items_product_idx on order_items (product_id);

-- ---------- جلسات الدخول ----------
-- التوكن بيتبعت للعميل بعد كود صحيح، ومحتواه hash بس.
create table if not exists sessions (
  token_hash text primary key,
  role       text not null check (role in ('supervisor','driver')),
  driver_id  uuid references drivers(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '12 hours'
);
create index if not exists sessions_expiry_idx on sessions (expires_at);

-- ---------- RLS: الجداول مقفولة، والدوال هي الباب ----------
alter table settings     enable row level security;
alter table products     enable row level security;
alter table drivers      enable row level security;
alter table orders       enable row level security;
alter table order_items  enable row level security;
alter table sessions     enable row level security;

drop policy if exists products_public_read on products;
create policy products_public_read on products for select using (active);

-- عمود صورة الصنف: بيتضاف على الجداول الموجودة كمان، مش بس الجديدة
alter table products add column if not exists img text;

-- سجل تعديلات الأسعار: مين عدّل وإمتى وقد إيه
create table if not exists price_changes (
  id         bigserial primary key,
  product_id uuid references products(id) on delete cascade,
  name       text not null,
  old_price  numeric(10,2),
  new_price  numeric(10,2) not null,
  by_role    text not null default 'supervisor',
  at         timestamptz not null default now()
);
create index if not exists price_changes_at_idx on price_changes (at desc);
alter table price_changes enable row level security;

-- لا سياسات كتابة لأي جدول: كل الكتابة عبر الدوال تحت (SECURITY DEFINER).


-- ---------- سكيما خاصة للمساعدات (مش مكشوفة لـPostgREST) ----------
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

/* نسخة قديمة من المساعدات كانت بمَعامل واحد. لو سايبينها، أي نداء بمَعامل
   واحد بيبقى غامض (function is not unique) والدوال كلها بتقع. */
drop function if exists private._throttle(text);
drop function if exists private._attempt(text, boolean);
drop function if exists private._sess(text);
drop function if exists private._code_problem(text);
drop function if exists private._new_session(text, uuid);

-- ---------- قفل المحاولات ----------
create table if not exists login_attempts (
  id       bigserial primary key,
  scope    text not null,             -- supervisor | driver | code-set | track
  src      text not null default '',  -- مصدر المحاولة (IP/جهاز)
  key      text not null default '',  -- مفتاح القفل: جهاز/تليفون/كود تتبع
  ok       boolean not null,
  at       timestamptz not null default now()
);
alter table login_attempts add column if not exists src text not null default '';
alter table login_attempts add column if not exists key text not null default '';
create index if not exists login_attempts_scope_idx on login_attempts (scope, key, at desc);

/* مصدر المحاولة: أول IP في الهيدر، وإلا معرّف الجهاز اللي التطبيق بيبعته، وإلا unknown */
create or replace function private._src()
returns text language plpgsql stable as $$
declare h json;
begin
  begin
    h := coalesce(current_setting('request.headers', true), '{}')::json;
  exception when others then h := '{}'::json;
  end;
  /* مفتاح ثابت: معرّف الجهاز اللي التطبيق بيبعته، وإلا أول IP في x-forwarded-for، وإلا unknown.
     معرّف الجهاز الأول عشان لو أكتر من جهاز ورا نفس الشبكة ما يقفلوش على بعض. */
  return coalesce(
    nullif(btrim(coalesce(h->>'x-device-id','')), ''),
    nullif(btrim(split_part(split_part(coalesce(h->>'x-forwarded-for',''), ',', 1), ':', 1)), ''),
    'unknown');
end $$;

/* p_key = مفتاح القفل (جهاز/تليفون/كود). لو مجاش، بنستخدم مصدر الطلب. */
create or replace function private._throttle(p_scope text, p_key text default null)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare fails int; v_key text := coalesce(nullif(p_key,''), private._src());
begin
  select count(*) into fails from login_attempts
   where scope = p_scope and key = v_key and ok = false and at > now() - interval '15 minutes';
  if fails >= 5 then
    raise exception 'too-many-attempts' using errcode = '42900';
  end if;
end $$;

create or replace function private._attempt(p_scope text, p_ok boolean, p_key text default null)
returns void language plpgsql security definer set search_path = public, extensions as $$
declare v_key text := coalesce(nullif(p_key,''), private._src());
begin
  insert into login_attempts (scope, src, key, ok) values (p_scope, private._src(), v_key, p_ok);
  if p_ok then
    delete from login_attempts where scope = p_scope and key = v_key and ok = false;
  end if;
end $$;

-- ---------- مساعدات ----------
create or replace function private._sess(p_token text, p_role text default null)
returns sessions language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  select * into s from sessions where token_hash = encode(extensions.digest(p_token,'sha256'),'hex');
  if not found then raise exception 'session-invalid' using errcode = '28000'; end if;
  if s.expires_at < now() then
    delete from sessions where token_hash = s.token_hash;
    raise exception 'session-expired' using errcode = '28000';
  end if;
  if p_role is not null and s.role <> p_role then raise exception 'session-role' using errcode = '28000'; end if;
  return s;
end $$;

create or replace function private._new_session(p_role text, p_driver uuid)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare t text := encode(extensions.gen_random_bytes(32),'hex');
begin
  insert into sessions (token_hash, role, driver_id)
  values (encode(extensions.digest(t,'sha256'),'hex'), p_role, p_driver);
  return t;
end $$;

-- ---------- الأكواد: قواعد الضعف والقواعد المشتركة ----------
create or replace function private._code_problem(p_code text)
returns text language plpgsql security definer set search_path = public, extensions as $$
declare ph text; d text[]; i int;
begin
  if p_code !~ '^[0-9]{4}$' then return 'الكود لازم 4 أرقام'; end if;
  if p_code ~ '^(.)\1{3}$' then return 'ضعيف: نفس الرقم أربع مرات'; end if;
  if p_code in ('0123','1234','2345','3456','4567','5678','6789',
                '9876','8765','7654','6543','5432','4321','3210') then
    return 'ضعيف: أرقام متسلسلة';
  end if;
  if p_code ~ '^(19|20)[0-9]{2}$' then return 'ضعيف: شكله سنة'; end if;
  select shop_phone into ph from settings where id = 1;
  if coalesce(ph,'') <> '' and position(p_code in ph) > 0 then
    return 'الكود ده جزء من رقم المحل';
  end if;
  -- ممنوع يتكرر مع كود المشرف أو أي طيار.
  -- الرسالة عامة عن قصد: الدالة دي مش مكشوفة للـanon، وأي رسالة مفصّلة
  -- بتبقى أداة تخمين. القرار هنا كفاية للمشرف وقت ما يحدد كود.
  if exists (select 1 from settings where id = 1 and supervisor_code is not null
             and supervisor_code = extensions.crypt(p_code, supervisor_code)) then
    return 'الكود ده مش مسموح، اختار غيره';
  end if;
  if exists (select 1 from drivers where code_hash is not null
             and code_hash = extensions.crypt(p_code, code_hash)) then
    return 'الكود ده مش مسموح، اختار غيره';
  end if;
  return null;
end $$;

-- ---------- المشرف ----------
create or replace function supervisor_state()
returns json language sql security definer set search_path = public, extensions as $$
  /* بيانات عامة للعميل بس: مفيش اسم ولا تليفون مشرف هنا.
     اسم المشرف بييجي من supervisor_login (بجلسة) مش من الدالة المفتوحة دي. */
  select json_build_object('has_code', supervisor_code is not null,
                           'shop_name', shop_name, 'shop_phone', shop_phone,
                           'slogan', slogan,
                           'free_delivery', free_delivery,
                           'free_delivery_until', free_delivery_until,
                           'free_delivery_note', free_delivery_note)
  from settings where id = 1;
$$;

-- أول مرة: مفيش كود. بعد كده لازم الكود القديم (لو موجود).
create or replace function supervisor_set_code(p_new text, p_recovery text, p_old text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare st settings; prob text;
begin
  perform private._throttle('code-set', null);
  select * into st from settings where id = 1;

  -- لو فيه كود متعيّن، لازم الكود القديم يتبعت ويطابق. مش شرط على وجوده وبس.
  if st.supervisor_code is not null then
    if p_old is null or st.supervisor_code <> extensions.crypt(p_old, st.supervisor_code) then
      perform private._attempt('code-set', false, null);
      return json_build_object('error', 'wrong-code');   -- رجوع عادي مش raise: الـraise بيلغي تسجيل المحاولة
    end if;
  end if;

  prob := private._code_problem(p_new);
  if prob is not null then
    perform private._attempt('code-set', false, null);
    return json_build_object('error', prob);
  end if;

  update settings
     set supervisor_code = extensions.crypt(p_new, extensions.gen_salt('bf')),
         supervisor_recovery = extensions.crypt(upper(p_recovery), extensions.gen_salt('bf')),
         updated_at = now()
   where id = 1;

  perform private._attempt('code-set', true, null);
  delete from sessions where true;   -- safeupdate بيمنع DELETE من غير WHERE — وكل الجلسات القديمة بتبطل مع تغيير الكود
  return json_build_object('ok', true);
end $$;

create or replace function supervisor_reset_by_recovery(p_recovery text, p_new text, p_recovery_new text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare st settings; prob text;
begin
  perform private._throttle('code-set', null);
  select * into st from settings where id = 1;
  if st.supervisor_recovery is null or st.supervisor_recovery <> extensions.crypt(upper(p_recovery), st.supervisor_recovery) then
    perform private._attempt('code-set', false, null);
    return json_build_object('error', 'wrong-recovery');
  end if;
  prob := private._code_problem(p_new);
  if prob is not null then
    perform private._attempt('code-set', false, null);
    return json_build_object('error', prob);
  end if;
  update settings set supervisor_code = extensions.crypt(p_new, extensions.gen_salt('bf')),
                      supervisor_recovery = extensions.crypt(upper(p_recovery_new), extensions.gen_salt('bf')),
                      updated_at = now()
  where id = 1;
  perform private._attempt('code-set', true, null);
  delete from sessions where true;   -- safeupdate بيمنع DELETE من غير WHERE
  return json_build_object('ok', true);
end $$;

create or replace function supervisor_login(p_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare st settings;
begin
  perform private._throttle('supervisor', null);
  select * into st from settings where id = 1;
  if st.supervisor_code is null or st.supervisor_code <> extensions.crypt(p_code, st.supervisor_code) then
    perform private._attempt('supervisor', false, null);
    return json_build_object('error', 'wrong-code');   -- لازم رجوع عادي عشان المحاولة تثبت
  end if;
  perform private._attempt('supervisor', true, null);
  return json_build_object('token', private._new_session('supervisor', null),
                           'name', st.supervisor_name, 'shop_name', st.shop_name);
end $$;

-- ---------- الطيار ----------
create or replace function driver_login(p_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare d drivers;
begin
  perform private._throttle('driver', null);
  select * into d from drivers
   where active and code_hash is not null and code_hash = extensions.crypt(p_code, code_hash) limit 1;
  if not found then
    perform private._attempt('driver', false, null);
    return json_build_object('error', 'wrong-code');   -- رجوع عادي مش raise
  end if;
  perform private._attempt('driver', true, null);
  update drivers set last_login_at = now() where id = d.id;
  return json_build_object('token', private._new_session('driver', d.id),
                           'id', d.id, 'name', d.name, 'must_change', d.must_change);
end $$;

create or replace function driver_set_code(p_token text, p_new text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; prob text;
begin
  s := private._sess(p_token, 'driver');
  prob := private._code_problem(p_new);
  if prob is not null then raise exception '%', prob using errcode = '22023'; end if;
  update drivers set code_hash = extensions.crypt(p_new, extensions.gen_salt('bf')), must_change = false where id = s.driver_id;
  delete from sessions where driver_id = s.driver_id and token_hash <> s.token_hash;
  return json_build_object('ok', true);
end $$;

-- ---------- الطلبات ----------
create or replace function order_create(p_order jsonb, p_items jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare
  v_order uuid; v_code text; v_total numeric(10,2) := 0; v_line numeric(10,2);
  item jsonb; v_price numeric(10,2); v_offer numeric(10,2); v_pname text; v_punit text; v_pid uuid; v_ref text; v_qty numeric(10,3);
  tries int := 0;
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'empty-order' using errcode = '22023';
  end if;

  loop
    tries := tries + 1;
    v_code := 'B-' || lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');
    exit when not exists (select 1 from orders where code = v_code);
    if tries > 20 then raise exception 'code-collision' using errcode = '23505'; end if;
  end loop;

  insert into orders (code, customer_name, customer_phone, address, note, total, delivery_free)
  values (v_code,
          coalesce(p_order->>'customer_name',''),
          regexp_replace(coalesce(p_order->>'customer_phone',''), '\D', '', 'g'),
          coalesce(p_order->>'address',''),
          coalesce(p_order->>'note',''),
          0,
          coalesce((p_order->>'delivery_free')::boolean, true))
  returning id into v_order;

  for item in select * from jsonb_array_elements(p_items) loop
    v_ref := nullif(item->>'product_id','');
    if v_ref is null then raise exception 'product-required' using errcode = '22023'; end if;

    /* الكتالوج المحلي معرّفاته p-1 … p-194 وهي نفسها اسم الصورة.
       لو المعرّف uuid ندوّر بالـid، وإلا ندوّر بالـimg. السعر دايمًا من القاعدة. */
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
    if v_pname is null then raise exception 'product-unavailable' using errcode = '22023'; end if;

    /* سعر العرض بيحسب بس لو موجود وفعليًا أقل من السعر — غير كده السعر العادي */
    if v_offer is not null and v_offer > 0 and v_offer < v_price then v_price := v_offer; end if;

    v_qty := coalesce((item->>'qty')::numeric, 0);
    if v_qty <= 0 then raise exception 'bad-qty' using errcode = '22023'; end if;

    v_line := round(v_price * v_qty, 2);
    v_total := v_total + v_line;

    insert into order_items (order_id, product_id, name, price, qty, unit, line_total)
    values (v_order, v_pid, v_pname, v_price, v_qty, coalesce(v_punit,''), v_line);
  end loop;

  update orders set total = v_total where id = v_order;
  return json_build_object('id', v_order, 'code', v_code, 'total', v_total);
end $$;

-- العميل بيدور على طلبه بالكود + آخر 4 أرقام من تليفونه (من غير حساب)
create or replace function order_track(p_code text, p_phone_tail text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare o orders; items json;
begin
  perform private._throttle('track', coalesce(p_code,'') || ':' || right(coalesce(p_phone_tail,''), 4));
  select * into o from orders
   where code = upper(trim(p_code))
     and right(regexp_replace(customer_phone,'\D','','g'), 4)
       = right(regexp_replace(coalesce(p_phone_tail,''),'\D','','g'), 4);
  if not found then
    perform private._attempt('track', false, coalesce(p_code,'') || ':' || right(coalesce(p_phone_tail,''), 4));
    return null;
  end if;
  perform private._attempt('track', true, coalesce(p_code,'') || ':' || right(coalesce(p_phone_tail,''), 4));
  select json_agg(json_build_object('name', name, 'qty', qty, 'line_total', line_total)) into items
    from order_items where order_id = o.id;
  return json_build_object('id', o.id, 'code', o.code, 'status', o.status, 'total', o.total,
                           'address', o.address, 'created_at', o.created_at, 'items', items,
                           'driver_name', (select d.name from drivers d where d.id = o.driver_id),
                           'driver_phone', (select d.phone from drivers d where d.id = o.driver_id),
                           'assigned_at', o.assigned_at, 'delivered_at', o.delivered_at);
end $$;

create or replace function supervisor_orders(p_token text, p_status text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  return coalesce((
    select json_agg(x order by x.created_at desc)
    from (
      select o.*, (select json_agg(json_build_object('name',name,'qty',qty,'line_total',line_total))
                   from order_items where order_id = o.id) as items
      from orders o
      where p_status is null or o.status = p_status
      order by o.created_at desc limit 200
    ) x
  ), '[]'::json);
end $$;

create or replace function supervisor_assign(p_token text, p_order uuid, p_driver uuid)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  update orders set driver_id = p_driver, status = 'assigned', assigned_at = now()
   where id = p_order and status in ('new','assigned');
  return json_build_object('ok', true);
end $$;

create or replace function driver_orders(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'driver');
  return coalesce((
    select json_agg(x order by x.created_at desc) from (
      select o.*, (select json_agg(json_build_object('name',name,'qty',qty,'line_total',line_total))
                   from order_items where order_id = o.id) as items
      from orders o
      where o.driver_id = s.driver_id and o.status in ('assigned','onway','done')
      order by o.created_at desc limit 100
    ) x
  ), '[]'::json);
end $$;

create or replace function driver_set_status(p_token text, p_order uuid, p_status text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'driver');
  if p_status not in ('onway','done') then raise exception 'bad-status' using errcode = '22023'; end if;
  update orders
     set status = p_status,
         accepted_at = coalesce(accepted_at, now()),
         picked_at = case when p_status = 'onway' then coalesce(picked_at, now()) else picked_at end,
         delivered_at = case when p_status = 'done' then coalesce(delivered_at, now()) else delivered_at end
   where id = p_order and driver_id = s.driver_id;
  return json_build_object('ok', true);
end $$;

create or replace function supervisor_set_order_status(p_token text, p_order uuid, p_status text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  if p_status not in ('new','assigned','onway','done','cancel') then raise exception 'bad-status' using errcode = '22023'; end if;
  update orders set status = p_status,
                    cancelled_at = case when p_status = 'cancel' then now() else cancelled_at end
   where id = p_order;
  return json_build_object('ok', true);
end $$;

-- ---------- المشرف: المنتجات والإعدادات والطيارين ----------
create or replace function supervisor_upsert_product(p_token text, p jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; pid uuid; v_old numeric(10,2); v_name text;
begin
  s := private._sess(p_token, 'supervisor');
  pid := nullif(p->>'id','')::uuid;
  if pid is null then
    insert into products (name, price, offer_price, unit, cat, sub, sort, active, img)
    values (p->>'name', (p->>'price')::numeric, nullif(p->>'offer_price','')::numeric, coalesce(p->>'unit','قطعة'),
            p->>'cat', coalesce(p->>'sub',''), coalesce((p->>'sort')::int,0),
            coalesce((p->>'active')::boolean,true), nullif(p->>'img',''))
    returning id into pid;
  else
    select price, name into v_old, v_name from products where id = pid;
    update products set name = coalesce(p->>'name', name),
                        price = coalesce((p->>'price')::numeric, price),
                        offer_price = case when p ? 'offer_price'
                                           then nullif(p->>'offer_price','')::numeric
                                           else offer_price end,
                        unit = coalesce(p->>'unit', unit),
                        cat = coalesce(p->>'cat', cat),
                        sub = coalesce(p->>'sub', sub),
                        active = coalesce((p->>'active')::boolean, active),
                        img = coalesce(nullif(p->>'img',''), img)
     where id = pid;
    if v_old is not null and (p->>'price') is not null and (p->>'price')::numeric <> v_old then
      insert into price_changes (product_id, name, old_price, new_price, by_role)
      values (pid, coalesce(v_name, p->>'name'), v_old, (p->>'price')::numeric, 'supervisor');
    end if;
  end if;
  return json_build_object('id', pid);
end $$;

create or replace function supervisor_save_settings(p_token text, p jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  update settings set
    shop_name = coalesce(p->>'shop_name', shop_name),
    shop_phone = coalesce(p->>'shop_phone', shop_phone),
    shop_email = coalesce(p->>'shop_email', shop_email),
    slogan = coalesce(p->>'slogan', slogan),
    supervisor_name = coalesce(p->>'supervisor_name', supervisor_name),
    supervisor_phone = coalesce(p->>'supervisor_phone', supervisor_phone),
    free_delivery = coalesce((p->>'free_delivery')::boolean, free_delivery),
    free_delivery_until = coalesce((p->>'free_delivery_until')::date, free_delivery_until),
    free_delivery_note = coalesce(p->>'free_delivery_note', free_delivery_note),
    updated_at = now()
  where id = 1;
  return json_build_object('ok', true);
end $$;

create or replace function supervisor_add_driver(p_token text, p_name text, p_phone text, p_temp_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; did uuid; prob text;
begin
  s := private._sess(p_token, 'supervisor');
  prob := private._code_problem(p_temp_code);
  if prob is not null then raise exception '%', prob using errcode = '22023'; end if;
  insert into drivers (name, phone, code_hash, must_change)
  values (p_name, coalesce(p_phone,''), extensions.crypt(p_temp_code, extensions.gen_salt('bf')), true)
  returning id into did;
  return json_build_object('id', did);
end $$;

create or replace function supervisor_set_driver(p_token text, p_id uuid, p jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; prob text;
begin
  s := private._sess(p_token, 'supervisor');
  if p ? 'temp_code' then
    prob := private._code_problem(p->>'temp_code');
    if prob is not null then raise exception '%', prob using errcode = '22023'; end if;
    update drivers set code_hash = extensions.crypt(p->>'temp_code', extensions.gen_salt('bf')), must_change = true where id = p_id;
  end if;
  update drivers set
    phone = coalesce(p->>'phone', phone),
    active = coalesce((p->>'active')::boolean, active)
  where id = p_id;
  return json_build_object('ok', true);
end $$;

create or replace function supervisor_drivers(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  return coalesce((select json_agg(json_build_object(
      'id', id, 'name', name, 'phone', phone, 'active', active,
      'has_code', code_hash is not null, 'must_change', must_change,
      'last_login_at', last_login_at) order by created_at)
    from drivers), '[]'::json);
end $$;

-- ---------- التقارير ----------
-- كل الأرقام من الطلبات الحقيقية. الحساب هنا مش في الواجهة.
create or replace function supervisor_report(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; r json;
begin
  s := private._sess(p_token, 'supervisor');
  with t as (select date_trunc('day', now()) d),
  today as (
    select count(*) n, coalesce(sum(total),0) sales
    from orders, t where created_at >= t.d and status <> 'cancel'
  ),
  month as (
    select count(*) n, coalesce(sum(total),0) sales
    from orders where date_trunc('month', created_at) = date_trunc('month', now()) and status <> 'cancel'
  ),
  prev as (
    select count(*) n, coalesce(sum(total),0) sales
    from orders
    where date_trunc('month', created_at) = date_trunc('month', now()) - interval '1 month'
      and status <> 'cancel'
  ),
  top_items as (
    select oi.name, sum(oi.qty) qty, sum(oi.line_total) value
    from order_items oi join orders o on o.id = oi.order_id
    where o.created_at >= now() - interval '30 days' and o.status <> 'cancel'
    group by oi.name order by qty desc limit 10
  ),
  slow as (
    select p.name from products p
    where p.active and not exists (
      select 1 from order_items oi join orders o on o.id = oi.order_id
      where oi.product_id = p.id and o.created_at >= now() - interval '30 days'
    )
    limit 20
  ),
  drivers_perf as (
    select d.name,
           count(o.id) filter (where o.status = 'done') done,
           count(o.id) filter (where o.status = 'cancel') cancelled,
           avg(extract(epoch from (o.delivered_at - o.accepted_at))/60)
             filter (where o.delivered_at is not null and o.accepted_at is not null) avg_accept_min,
           avg(extract(epoch from (o.delivered_at - o.picked_at))/60)
             filter (where o.delivered_at is not null and o.picked_at is not null) avg_pickup_min
    from drivers d left join orders o on o.driver_id = d.id
      and o.created_at >= now() - interval '30 days'
    group by d.name
  ),
  hours as (
    select extract(hour from created_at)::int h, count(*) n
    from orders where created_at >= now() - interval '30 days' and status <> 'cancel'
    group by 1 order by 1
  )
  select json_build_object(
    'today', (select json_build_object('orders', n, 'sales', sales,
                 'avg_ticket', case when n > 0 then round(sales / n, 2) else null end) from today),
    'month', (select json_build_object('orders', n, 'sales', sales) from month),
    'prev_month', (select json_build_object('orders', n, 'sales', sales) from prev),
    'top_items', coalesce((select json_agg(top_items) from top_items), '[]'::json),
    'slow_items', coalesce((select json_agg(slow) from slow), '[]'::json),
    'drivers', coalesce((select json_agg(json_build_object(
        'name', name, 'done', done, 'cancelled', cancelled,
        'avg_accept_to_deliver_min', case when avg_accept_min is not null then round(avg_accept_min) else null end,
        'avg_pickup_to_deliver_min', case when avg_pickup_min is not null then round(avg_pickup_min) else null end)) from drivers_perf), '[]'::json),
    'peak_hours', coalesce((select json_agg(json_build_object('hour', h, 'orders', n)) from hours), '[]'::json),
    'window_days', 30,
    'generated_at', now()
  ) into r;
  return r;
end $$;

-- ---------- صلاحيات التنفيذ ----------
alter table login_attempts enable row level security;
-- المساعدات بقت في private ومش مكشوفة: لا anon ولا authenticated ولا public
revoke all on schema private from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function private._code_problem(text) from public, anon, authenticated;
revoke all on function private._throttle(text, text) from public, anon, authenticated;
revoke all on function private._attempt(text, boolean, text) from public, anon, authenticated;
revoke all on function private._new_session(text, uuid) from public, anon, authenticated;
revoke all on function private._sess(text, text) from public, anon, authenticated;
revoke all on function private._src() from public, anon, authenticated;
grant usage on schema private to postgres;
-- مسح النسخ القديمة من public (لو كانت متعملة قبل كده)
drop function if exists public._sess(text, text);
drop function if exists public._code_problem(text);
drop function if exists public._throttle(text);
drop function if exists public._attempt(text, boolean);
drop function if exists public._new_session(text, uuid);
grant execute on function supervisor_state() to anon, authenticated;
grant execute on function supervisor_set_code(text, text, text) to anon, authenticated;
grant execute on function supervisor_reset_by_recovery(text, text, text) to anon, authenticated;
grant execute on function supervisor_login(text) to anon, authenticated;
grant execute on function driver_login(text) to anon, authenticated;
grant execute on function driver_set_code(text, text) to anon, authenticated;
grant execute on function order_create(jsonb, jsonb) to anon, authenticated;
grant execute on function order_track(text, text) to anon, authenticated;
grant execute on function supervisor_orders(text, text) to anon, authenticated;
grant execute on function supervisor_assign(text, uuid, uuid) to anon, authenticated;
grant execute on function driver_orders(text) to anon, authenticated;
grant execute on function driver_set_status(text, uuid, text) to anon, authenticated;
grant execute on function supervisor_set_order_status(text, uuid, text) to anon, authenticated;
grant execute on function supervisor_upsert_product(text, jsonb) to anon, authenticated;
grant execute on function supervisor_save_settings(text, jsonb) to anon, authenticated;
grant execute on function supervisor_add_driver(text, text, text, text) to anon, authenticated;
grant execute on function supervisor_set_driver(text, uuid, jsonb) to anon, authenticated;
grant execute on function supervisor_drivers(text) to anon, authenticated;
grant execute on function supervisor_report(text) to anon, authenticated;

-- ---------- إضافة: كل الأصناف للمشرف + تغيير الكود بجلسة صحيحة ----------
create or replace function supervisor_products(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  return coalesce((
    select json_agg(json_build_object(
      'id', id, 'name', name, 'price', price, 'offer_price', offer_price, 'unit', unit, 'cat', cat,
      'sub', sub, 'sort', sort, 'active', active, 'img', img) order by sort)
    from products
  ), '[]'::json);
end $$;
grant execute on function supervisor_products(text) to anon, authenticated;

-- بيانات المشرف بجلسة: الاسم والتليفون والإيميل (مش من الدالة المفتوحة)
create or replace function supervisor_me(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  return (select json_build_object('name', supervisor_name, 'phone', supervisor_phone, 'email', shop_email)
          from settings where id = 1);
end $$;
grant execute on function supervisor_me(text) to anon, authenticated;

-- خروج: الجلسة بتتمسح من السيرفر مش من المتصفح بس
create or replace function session_logout(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
begin
  if p_token is not null and length(p_token) > 0 then
    delete from sessions where token_hash = encode(extensions.digest(p_token,'sha256'),'hex');
  end if;
  return json_build_object('ok', true);
end $$;
grant execute on function session_logout(text) to anon, authenticated;

create or replace function supervisor_change_code(p_token text, p_new text, p_recovery_new text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; prob text;
begin
  s := private._sess(p_token, 'supervisor');      -- الجلسة هي الإذن هنا
  perform private._throttle('code-set', null);
  prob := private._code_problem(p_new);
  if prob is not null then
    perform private._attempt('code-set', false, null);
    return json_build_object('error', prob);
  end if;
  update settings
     set supervisor_code = extensions.crypt(p_new, extensions.gen_salt('bf')),
         supervisor_recovery = extensions.crypt(upper(p_recovery_new), extensions.gen_salt('bf')),
         updated_at = now()
   where id = 1;
  perform private._attempt('code-set', true, null);
  delete from sessions where true;   -- safeupdate بيمنع DELETE من غير WHERE — كل الجلسات القديمة بتبطل
  return json_build_object('ok', true);
end $$;
grant execute on function supervisor_change_code(text, text, text) to anon, authenticated;

revoke all on function supervisor_products(text) from public;
revoke all on function supervisor_change_code(text, text, text) from public;
grant execute on function supervisor_products(text) to anon, authenticated;
grant execute on function supervisor_change_code(text, text, text) to anon, authenticated;

-- آخر تعديلات الأسعار (للمشرف بس)
create or replace function supervisor_price_log(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  return coalesce((
    select json_agg(json_build_object('name', name, 'old_price', old_price,
                                      'new_price', new_price, 'at', at) order by at desc)
    from (select name, old_price, new_price, at from price_changes order by at desc limit 20) x
  ), '[]'::json);
end $$;
revoke all on function supervisor_price_log(text) from public;
grant execute on function supervisor_price_log(text) to anon, authenticated;

-- ---------- تسليم المحل: مسح كل حاجة وترك الأصناف ----------
-- ملاحظة: مفيش نسخة احتياطية تلقائية. لو اتندت من الواجهة يوم، لازم تصدير JSON قبلها.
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


-- ============================================================
-- تقييم العميل بعد التسليم (2026-12-20)
-- الجدول order_ratings والدوال order_rate / supervisor_ratings، ونسخة
-- order_track اللي بترجع rated و my_stars — كلها في
-- migrations/2026-12-20-order-ratings.sql. نفّذه بعد باقي الـmigrations.
-- ============================================================
