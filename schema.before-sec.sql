-- ==========================================================
-- بشري ماركت — مخطط قاعدة البيانات (Supabase / Postgres)
-- نفّذه مرة واحدة من SQL Editor. آمن للتشغيل المتكرر (idempotent).
--
-- الفكرة: العميل ملوش حساب ولا جلسة. كل الكتابات بتمر من دوال
-- SECURITY DEFINER بتتحقق من توكن جلسة (المشرف أو الطيار)، والجداول
-- نفسها مقفولة على anon. القراءة العامة الوحيدة هي كتالوج المنتجات.
-- ==========================================================

create extension if not exists pgcrypto;

-- ---------- الجداول ----------
create table if not exists settings (
  id                int primary key default 1 check (id = 1),
  shop_name         text not null default 'بشري ماركت',
  shop_phone        text not null default '',
  supervisor_name   text not null default '',
  supervisor_phone  text not null default '',
  supervisor_code   text,                       -- bcrypt hash
  supervisor_recovery text,                     -- bcrypt hash of the 12-char recovery code
  free_delivery     boolean not null default true,
  free_delivery_until date,
  free_delivery_note text default 'التوصيل مجاني لفترة محدودة',
  updated_at        timestamptz not null default now()
);
insert into settings (id) values (1) on conflict (id) do nothing;

create table if not exists products (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  price       numeric(10,2) not null check (price >= 0),
  unit        text not null default 'قطعة',
  cat         text not null,
  sub         text default '',
  sort        int not null default 0,
  active      boolean not null default true,
  source_url  text,                              -- where the price came from
  price_read_on date,                            -- the day that price was read
  created_at  timestamptz not null default now()
);
create index if not exists products_cat_idx on products (cat, sort) where active;
create index if not exists products_active_idx on products (active);

create table if not exists drivers (
  id            uuid primary key default gen_random_uuid(),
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
  id             uuid primary key default gen_random_uuid(),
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
  id         uuid primary key default gen_random_uuid(),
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

-- لا سياسات كتابة لأي جدول: كل الكتابة عبر الدوال تحت (SECURITY DEFINER).

-- ---------- مساعدات ----------
create or replace function _sess(p_token text, p_role text default null)
returns sessions language plpgsql security definer set search_path = public as $$
declare s sessions;
begin
  select * into s from sessions where token_hash = encode(digest(p_token,'sha256'),'hex');
  if not found then raise exception 'session-invalid' using errcode = '28000'; end if;
  if s.expires_at < now() then
    delete from sessions where token_hash = s.token_hash;
    raise exception 'session-expired' using errcode = '28000';
  end if;
  if p_role is not null and s.role <> p_role then raise exception 'session-role' using errcode = '28000'; end if;
  return s;
end $$;

create or replace function _new_session(p_role text, p_driver uuid)
returns text language plpgsql security definer set search_path = public as $$
declare t text := encode(gen_random_bytes(32),'hex');
begin
  insert into sessions (token_hash, role, driver_id)
  values (encode(digest(t,'sha256'),'hex'), p_role, p_driver);
  return t;
end $$;

-- ---------- الأكواد: قواعد الضعف والقواعد المشتركة ----------
create or replace function _code_problem(p_code text)
returns text language plpgsql security definer set search_path = public as $$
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
  -- ممنوع يتكرر مع كود المشرف أو أي طيار
  if exists (select 1 from settings where id = 1 and supervisor_code is not null
             and supervisor_code = crypt(p_code, supervisor_code)) then
    return 'الكود ده مستخدم بالفعل';
  end if;
  if exists (select 1 from drivers where code_hash is not null
             and code_hash = crypt(p_code, code_hash)) then
    return 'الكود ده مستخدم بالفعل';
  end if;
  return null;
end $$;

-- ---------- المشرف ----------
create or replace function supervisor_state()
returns json language sql security definer set search_path = public as $$
  select json_build_object('has_code', supervisor_code is not null,
                           'name', supervisor_name, 'phone', supervisor_phone,
                           'shop_name', shop_name, 'shop_phone', shop_phone,
                           'free_delivery', free_delivery,
                           'free_delivery_until', free_delivery_until,
                           'free_delivery_note', free_delivery_note)
  from settings where id = 1;
$$;

-- أول مرة: مفيش كود. بعد كده لازم الكود القديم (لو موجود).
create or replace function supervisor_set_code(p_new text, p_recovery text, p_old text default null)
returns json language plpgsql security definer set search_path = public as $$
declare st settings; prob text;
begin
  select * into st from settings where id = 1;
  if st.supervisor_code is not null and p_old is not null then
    if st.supervisor_code <> crypt(p_old, st.supervisor_code) then
      raise exception 'wrong-code' using errcode = '28000';
    end if;
  end if;
  prob := _code_problem(p_new);
  if prob is not null then raise exception '%', prob using errcode = '22023'; end if;
  update settings
     set supervisor_code = crypt(p_new, gen_salt('bf')),
         supervisor_recovery = crypt(upper(p_recovery), gen_salt('bf')),
         updated_at = now()
   where id = 1;
  return json_build_object('ok', true);
end $$;

create or replace function supervisor_reset_by_recovery(p_recovery text, p_new text, p_recovery_new text)
returns json language plpgsql security definer set search_path = public as $$
declare st settings; prob text;
begin
  select * into st from settings where id = 1;
  if st.supervisor_recovery is null or st.supervisor_recovery <> crypt(upper(p_recovery), st.supervisor_recovery) then
    raise exception 'wrong-recovery' using errcode = '28000';
  end if;
  prob := _code_problem(p_new);
  if prob is not null then raise exception '%', prob using errcode = '22023'; end if;
  update settings set supervisor_code = crypt(p_new, gen_salt('bf')),
                      supervisor_recovery = crypt(upper(p_recovery_new), gen_salt('bf')),
                      updated_at = now()
  where id = 1;
  return json_build_object('ok', true);
end $$;

create or replace function supervisor_login(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare st settings;
begin
  select * into st from settings where id = 1;
  if st.supervisor_code is null or st.supervisor_code <> crypt(p_code, st.supervisor_code) then
    raise exception 'wrong-code' using errcode = '28000';
  end if;
  return json_build_object('token', _new_session('supervisor', null),
                           'name', st.supervisor_name, 'shop_name', st.shop_name);
end $$;

-- ---------- الطيار ----------
create or replace function driver_login(p_code text)
returns json language plpgsql security definer set search_path = public as $$
declare d drivers;
begin
  select * into d from drivers
   where active and code_hash is not null and code_hash = crypt(p_code, code_hash) limit 1;
  if not found then raise exception 'wrong-code' using errcode = '28000'; end if;
  update drivers set last_login_at = now() where id = d.id;
  return json_build_object('token', _new_session('driver', d.id),
                           'id', d.id, 'name', d.name, 'must_change', d.must_change);
end $$;

create or replace function driver_set_code(p_token text, p_new text)
returns json language plpgsql security definer set search_path = public as $$
declare s sessions; prob text;
begin
  s := _sess(p_token, 'driver');
  prob := _code_problem(p_new);
  if prob is not null then raise exception '%', prob using errcode = '22023'; end if;
  update drivers set code_hash = crypt(p_new, gen_salt('bf')), must_change = false where id = s.driver_id;
  return json_build_object('ok', true);
end $$;

-- ---------- الطلبات ----------
create or replace function order_create(p_order jsonb, p_items jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare oid uuid; ncode text; total numeric(10,2);
begin
  if jsonb_array_length(p_items) = 0 then raise exception 'empty-order' using errcode = '22023'; end if;
  select coalesce(sum((i->>'line_total')::numeric), 0) into total from jsonb_array_elements(p_items) i;

  select 'B-' || (coalesce(max(substring(code from 3)::int), 1000) + 1) into ncode
    from orders where code ~ '^B-[0-9]+$';

  insert into orders (code, customer_name, customer_phone, address, note, total, delivery_free)
  values (ncode,
          coalesce(p_order->>'customer_name',''),
          coalesce(p_order->>'customer_phone',''),
          coalesce(p_order->>'address',''),
          coalesce(p_order->>'note',''),
          total,
          coalesce((p_order->>'delivery_free')::boolean, true))
  returning id into oid;

  insert into order_items (order_id, product_id, name, price, qty, unit, line_total)
  select oid,
         nullif(i->>'product_id','')::uuid,
         i->>'name', (i->>'price')::numeric, (i->>'qty')::numeric,
         coalesce(i->>'unit',''), (i->>'line_total')::numeric
  from jsonb_array_elements(p_items) i;

  return json_build_object('id', oid, 'code', ncode, 'total', total);
end $$;

-- العميل بيدور على طلبه بالكود + آخر 4 أرقام من تليفونه (من غير حساب)
create or replace function order_track(p_code text, p_phone_tail text)
returns json language plpgsql security definer set search_path = public as $$
declare o orders; items json;
begin
  select * into o from orders
   where code = p_code and right(regexp_replace(customer_phone,'\D','','g'), 4) = right(regexp_replace(p_phone_tail,'\D','','g'), 4);
  if not found then return null; end if;
  select json_agg(json_build_object('name', name, 'qty', qty, 'line_total', line_total)) into items
    from order_items where order_id = o.id;
  return json_build_object('id', o.id, 'code', o.code, 'status', o.status, 'total', o.total,
                           'address', o.address, 'created_at', o.created_at, 'items', items);
end $$;

create or replace function supervisor_orders(p_token text, p_status text default null)
returns json language plpgsql security definer set search_path = public as $$
declare s sessions;
begin
  s := _sess(p_token, 'supervisor');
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
returns json language plpgsql security definer set search_path = public as $$
declare s sessions;
begin
  s := _sess(p_token, 'supervisor');
  update orders set driver_id = p_driver, status = 'assigned', assigned_at = now()
   where id = p_order and status in ('new','assigned');
  return json_build_object('ok', true);
end $$;

create or replace function driver_orders(p_token text)
returns json language plpgsql security definer set search_path = public as $$
declare s sessions;
begin
  s := _sess(p_token, 'driver');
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
returns json language plpgsql security definer set search_path = public as $$
declare s sessions;
begin
  s := _sess(p_token, 'driver');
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
returns json language plpgsql security definer set search_path = public as $$
declare s sessions;
begin
  s := _sess(p_token, 'supervisor');
  if p_status not in ('new','assigned','onway','done','cancel') then raise exception 'bad-status' using errcode = '22023'; end if;
  update orders set status = p_status,
                    cancelled_at = case when p_status = 'cancel' then now() else cancelled_at end
   where id = p_order;
  return json_build_object('ok', true);
end $$;

-- ---------- المشرف: المنتجات والإعدادات والطيارين ----------
create or replace function supervisor_upsert_product(p_token text, p jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare s sessions; pid uuid;
begin
  s := _sess(p_token, 'supervisor');
  pid := nullif(p->>'id','')::uuid;
  if pid is null then
    insert into products (name, price, unit, cat, sub, sort, active)
    values (p->>'name', (p->>'price')::numeric, coalesce(p->>'unit','قطعة'),
            p->>'cat', coalesce(p->>'sub',''), coalesce((p->>'sort')::int,0), coalesce((p->>'active')::boolean,true))
    returning id into pid;
  else
    update products set name = coalesce(p->>'name', name),
                        price = coalesce((p->>'price')::numeric, price),
                        unit = coalesce(p->>'unit', unit),
                        cat = coalesce(p->>'cat', cat),
                        sub = coalesce(p->>'sub', sub),
                        active = coalesce((p->>'active')::boolean, active)
     where id = pid;
  end if;
  return json_build_object('id', pid);
end $$;

create or replace function supervisor_save_settings(p_token text, p jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare s sessions;
begin
  s := _sess(p_token, 'supervisor');
  update settings set
    shop_name = coalesce(p->>'shop_name', shop_name),
    shop_phone = coalesce(p->>'shop_phone', shop_phone),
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
returns json language plpgsql security definer set search_path = public as $$
declare s sessions; did uuid; prob text;
begin
  s := _sess(p_token, 'supervisor');
  prob := _code_problem(p_temp_code);
  if prob is not null then raise exception '%', prob using errcode = '22023'; end if;
  insert into drivers (name, phone, code_hash, must_change)
  values (p_name, coalesce(p_phone,''), crypt(p_temp_code, gen_salt('bf')), true)
  returning id into did;
  return json_build_object('id', did);
end $$;

create or replace function supervisor_set_driver(p_token text, p_id uuid, p jsonb)
returns json language plpgsql security definer set search_path = public as $$
declare s sessions; prob text;
begin
  s := _sess(p_token, 'supervisor');
  if p ? 'temp_code' then
    prob := _code_problem(p->>'temp_code');
    if prob is not null then raise exception '%', prob using errcode = '22023'; end if;
    update drivers set code_hash = crypt(p->>'temp_code', gen_salt('bf')), must_change = true where id = p_id;
  end if;
  update drivers set
    phone = coalesce(p->>'phone', phone),
    active = coalesce((p->>'active')::boolean, active)
  where id = p_id;
  return json_build_object('ok', true);
end $$;

create or replace function supervisor_drivers(p_token text)
returns json language plpgsql security definer set search_path = public as $$
declare s sessions;
begin
  s := _sess(p_token, 'supervisor');
  return coalesce((select json_agg(json_build_object(
      'id', id, 'name', name, 'phone', phone, 'active', active,
      'has_code', code_hash is not null, 'must_change', must_change,
      'last_login_at', last_login_at) order by created_at)
    from drivers), '[]'::json);
end $$;

-- ---------- التقارير ----------
-- كل الأرقام من الطلبات الحقيقية. الحساب هنا مش في الواجهة.
create or replace function supervisor_report(p_token text)
returns json language plpgsql security definer set search_path = public as $$
declare s sessions; r json;
begin
  s := _sess(p_token, 'supervisor');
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
revoke all on function _sess(text, text) from public;
revoke all on function _new_session(text, uuid) from public;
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
grant execute on function driver_set_status(text, text, text) to anon, authenticated;
grant execute on function supervisor_set_order_status(text, text, text) to anon, authenticated;
grant execute on function supervisor_upsert_product(text, jsonb) to anon, authenticated;
grant execute on function supervisor_save_settings(text, jsonb) to anon, authenticated;
grant execute on function supervisor_add_driver(text, text, text, text) to anon, authenticated;
grant execute on function supervisor_set_driver(text, uuid, jsonb) to anon, authenticated;
grant execute on function supervisor_drivers(text) to anon, authenticated;
grant execute on function supervisor_report(text) to anon, authenticated;
