-- =====================================================================
-- بشري ماركت — خصم أول طلب + عدّاد عملاء التطبيق (2026-12-20)
-- إضافة فقط: ٣ جداول + عمود خصم أول طلب على الطلبات + ٥ دوال.
-- مفيش أي لمس لدالة إنشاء الطلب (order_create) ولا لحصة الطلبات،
-- ولا لكوبون حظ٢٥ (الخصمين بيتطبقوا كل واحد بدالته بعد إنشاء الطلب).
-- آمن للتشغيل المتكرر (idempotent).
-- =====================================================================

-- ---------- [١] الإعدادات اللي البوستر بيوعد بيها ----------
create table if not exists app_promo (
  id            int primary key default 1 check (id = 1),
  first_amount  numeric(10,2) not null default 20,     -- خصم أول طلب من التطبيق
  first_active  boolean not null default true,
  gift_serial   int not null default 100,              -- العميل رقم كام اللي بياخد الهدية
  gift_amount   numeric(10,2) not null default 500,    -- قيمة هدية العميل رقم ١٠٠
  updated_at    timestamptz not null default now()
);
insert into app_promo (id) values (1) on conflict (id) do nothing;
alter table app_promo enable row level security;

-- ---------- [٢] عملاء التطبيق + رقم تسلسلي لكل جهاز ----------
create sequence if not exists app_customers_serial_seq start with 1;

create table if not exists app_customers (
  id              uuid primary key default extensions.gen_random_uuid(),
  device_id       text not null unique,          -- جهاز واحد = عميل واحد
  serial          int  not null unique,          -- رقم العميل اللي بيشوفه في التطبيق
  created_at      timestamptz not null default now(),
  gift_amount     numeric(10,2) not null default 0,   -- الهدية لو رقمه هو رقم الهدية
  gift_claimed    boolean not null default false,
  gift_claimed_at timestamptz,
  gift_claimed_by text not null default ''
);
alter table app_customers enable row level security;

-- ---------- [٣] استخدام خصم أول طلب (مرة واحدة لكل جهاز) ----------
create table if not exists first_order_uses (
  id        bigserial primary key,
  device_id text not null unique,
  order_id  uuid not null unique references orders(id) on delete cascade,
  amount    numeric(10,2) not null,
  used_at   timestamptz not null default now()
);
alter table first_order_uses enable row level security;

-- الخصم بيتسجل على الطلب في عمود لوحده، عشان يبان في لوحة المشرف والتقارير
alter table orders add column if not exists discount_first numeric(10,2) not null default 0;

-- ---------- [٤] العميل: رقمه التسلسلي وهديته ----------
create or replace function app_customer_open(p_device text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare d text := left(btrim(coalesce(p_device, '')), 80); c app_customers; pr app_promo; total int;
begin
  if d = '' then raise exception 'device-required' using errcode = '22023'; end if;
  select * into pr from app_promo where id = 1;

  select * into c from app_customers where device_id = d;
  if not found then
    begin
      insert into app_customers (device_id, serial)
      values (d, nextval('app_customers_serial_seq'))
      returning * into c;
    exception when unique_violation then
      /* نفس الجهاز فتح مرتين في نفس اللحظة */
      select * into c from app_customers where device_id = d;
      if not found then raise; end if;
    end;
    /* الهدية لصاحب الرقم المعلن عنه في البوستر بس */
    if c.serial = pr.gift_serial and c.gift_amount = 0 then
      update app_customers set gift_amount = pr.gift_amount where id = c.id returning * into c;
    end if;
  end if;

  select count(*) into total from app_customers;
  return json_build_object('ok', true, 'no', c.serial, 'total', total,
                           'gift_amount', c.gift_amount, 'gift_claimed', c.gift_claimed,
                           'gift_serial', pr.gift_serial, 'first_amount', pr.first_amount,
                           'first_active', pr.first_active);
end $$;

-- ---------- [٥] خصم أول طلب: فحص قبل الطلب، وتطبيق بعده ----------
create or replace function first_order_check(p_device text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare d text := left(btrim(coalesce(p_device, '')), 80); pr app_promo; used boolean;
begin
  select * into pr from app_promo where id = 1;
  if d = '' then return json_build_object('ok', false, 'error', 'device-required'); end if;
  if not pr.first_active then return json_build_object('ok', true, 'eligible', false, 'amount', 0, 'reason', 'off'); end if;
  used := exists (select 1 from first_order_uses u where u.device_id = d);
  return json_build_object('ok', true, 'eligible', not used, 'amount', pr.first_amount,
                           'reason', case when used then 'used' else '' end);
end $$;

create or replace function order_apply_first_order(p_device text, p_order uuid, p_order_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare o orders; pr app_promo; d text := left(btrim(coalesce(p_device, '')), 80);
        amt numeric(10,2); new_total numeric(10,2);
begin
  if d = '' then return json_build_object('ok', false, 'error', 'device-required'); end if;

  select * into o from orders where id = p_order and code = btrim(coalesce(p_order_code, '')) for update;
  if not found then return json_build_object('ok', false, 'error', 'order-not-found'); end if;
  if o.status <> 'new' then return json_build_object('ok', false, 'error', 'order-locked'); end if;
  if o.created_at < now() - interval '2 hours' then return json_build_object('ok', false, 'error', 'order-old'); end if;

  select * into pr from app_promo where id = 1;
  if not pr.first_active then return json_build_object('ok', false, 'error', 'off'); end if;
  if exists (select 1 from first_order_uses u where u.device_id = d) then
    return json_build_object('ok', false, 'error', 'used');
  end if;

  /* الإجمالي مينزلش تحت الصفر — لو الطلب أصغر من الخصم، الخصم بيبقى بقيمة الطلب */
  amt := least(pr.first_amount, o.total);
  new_total := greatest(0, o.total - amt);

  insert into first_order_uses (device_id, order_id, amount) values (d, o.id, amt);
  update orders set total = new_total, discount_first = amt where id = o.id;

  return json_build_object('ok', true, 'amount', amt, 'total', new_total);
exception when unique_violation then
  return json_build_object('ok', false, 'error', 'used');
end $$;

-- ---------- [٦] المشرف: العدّاد والهدايا ----------
create or replace function supervisor_customers_get(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; pr app_promo;
begin
  s := private._sess(p_token, 'supervisor');
  select * into pr from app_promo where id = 1;
  return json_build_object('ok', true,
    'total', (select count(*) from app_customers),
    'today', (select count(*) from app_customers
               where (created_at at time zone 'Africa/Cairo')::date = (now() at time zone 'Africa/Cairo')::date),
    'gift_serial', pr.gift_serial,
    'gift_amount', pr.gift_amount,
    'first_amount', pr.first_amount,
    'first_active', pr.first_active,
    'first_used', (select count(*) from first_order_uses),
    'first_sum', (select coalesce(sum(amount), 0) from first_order_uses),
    'gift_pending', (select count(*) from app_customers where gift_amount > 0 and not gift_claimed),
    'gift_claimed', (select count(*) from app_customers where gift_amount > 0 and gift_claimed),
    'gifts', (select coalesce(json_agg(json_build_object(
                 'serial', serial, 'amount', gift_amount, 'claimed', gift_claimed,
                 'claimed_at', gift_claimed_at, 'claimed_by', gift_claimed_by,
                 'created_at', created_at) order by serial), '[]'::json)
              from app_customers where gift_amount > 0));
end $$;

create or replace function supervisor_customer_claim(p_token text, p_serial int, p_by text default '')
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; c app_customers;
begin
  s := private._sess(p_token, 'supervisor');
  select * into c from app_customers where serial = p_serial for update;
  if not found then return json_build_object('ok', false, 'error', 'not-found'); end if;
  if c.gift_amount <= 0 then return json_build_object('ok', false, 'error', 'no-gift'); end if;
  if c.gift_claimed then return json_build_object('ok', false, 'error', 'already'); end if;
  update app_customers
     set gift_claimed = true, gift_claimed_at = now(), gift_claimed_by = left(btrim(coalesce(p_by, '')), 40)
   where id = c.id;
  return json_build_object('ok', true, 'serial', c.serial, 'amount', c.gift_amount);
end $$;

-- ---------- [٧] الصلاحيات ----------
grant execute on function app_customer_open(text)                            to anon, authenticated;
grant execute on function first_order_check(text)                            to anon, authenticated;
grant execute on function order_apply_first_order(text, uuid, text)          to anon, authenticated;
grant execute on function supervisor_customers_get(text)                     to anon, authenticated;
grant execute on function supervisor_customer_claim(text, int, text)         to anon, authenticated;
