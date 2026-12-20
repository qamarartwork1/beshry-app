-- =====================================================================
-- بشري ماركت — خصم أول طلب بمستويات + سلسلة ٧ أيام (٢١ ديسمبر ٢٠٢٦)
-- بيحل محل خصم الـ٢٠ الثابت. إضافة فقط: أعمدة + جدول واحد + دوال.
-- مفيش أي لمس لدالة إنشاء الطلب (order_create) ولا لكوبون حظ٢٥.
-- آمن للتشغيل المتكرر (idempotent).
--
-- المستويات (على إجمالي السلة قبل أي خصم):
--   أقل من ٢٠٠  → مفيش خصم
--   ٢٠٠ وأكتر   → ٢٥ ج.م
--   ٥٠٠ وأكتر   → ٧٥ ج.م
-- مرة واحدة لكل عميل/جهاز.
--
-- السلسلة: كل يوم فيه أوردر بسلة ٢٠٠+ = يوم محسوب. ٧ أيام متواصلة →
-- اليوم السابع بياخد ٥٠ ج.م بدل ختمة القهوة، والسلسلة ترجع صفر.
-- لو فوّت يوم، السلسلة ترجع صفر.
-- =====================================================================

-- ---------- [١] إعدادات العروض ----------
alter table app_promo add column if not exists first_min          numeric(10,2) not null default 200;
alter table app_promo add column if not exists first_tier1_amount numeric(10,2) not null default 25;
alter table app_promo add column if not exists first_tier2_min    numeric(10,2) not null default 500;
alter table app_promo add column if not exists first_tier2_amount numeric(10,2) not null default 75;
alter table app_promo add column if not exists streak_days        int           not null default 7;
alter table app_promo add column if not exists streak_amount      numeric(10,2) not null default 50;
alter table app_promo add column if not exists streak_min         numeric(10,2) not null default 200;
update app_promo set first_amount = first_tier1_amount where id = 1;

-- ---------- [٢] السلسلة على العميل ----------
alter table app_customers add column if not exists streak          int not null default 0;
alter table app_customers add column if not exists last_streak_day date;
alter table app_customers add column if not exists streak_rewards  int not null default 0;
alter table app_customers add column if not exists streak_sum      numeric(10,2) not null default 0;

-- يوم خصم السلسلة: الكاشير ما يختمش قهوة في اليوم ده
alter table coffee_cards add column if not exists streak_skip_day date;

create table if not exists streak_rewards (
  id        bigserial primary key,
  device_id text not null,
  order_id  uuid not null unique references orders(id) on delete cascade,
  day       date not null,
  amount    numeric(10,2) not null,
  at        timestamptz not null default now()
);
alter table streak_rewards enable row level security;

-- ---------- [٣] قيمة خصم أول طلب حسب إجمالي السلة ----------
create or replace function private._first_amount(p_total numeric)
returns numeric language plpgsql stable set search_path = public, extensions as $$
declare pr app_promo;
begin
  select * into pr from app_promo where id = 1;
  if coalesce(p_total, 0) >= pr.first_tier2_min then return pr.first_tier2_amount; end if;
  if coalesce(p_total, 0) >= pr.first_min then return pr.first_tier1_amount; end if;
  return 0;
end $$;

-- ---------- [٤] فحص قبل الطلب ----------
create or replace function first_order_check(p_device text, p_total numeric default 0)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare d text := left(btrim(coalesce(p_device, '')), 80); pr app_promo; used boolean; amt numeric;
begin
  select * into pr from app_promo where id = 1;
  if d = '' then return json_build_object('ok', false, 'error', 'device-required'); end if;
  used := exists (select 1 from first_order_uses u where u.device_id = d);
  amt := private._first_amount(coalesce(p_total, 0));
  return json_build_object(
    'ok', true,
    'eligible', (pr.first_active and not used),
    'amount', case when pr.first_active and not used then amt else 0 end,
    'reason', case when not pr.first_active then 'off' when used then 'used'
                   when amt = 0 then 'below-min' else '' end,
    'min_total', pr.first_min,
    'tier1_amount', pr.first_tier1_amount,
    'tier2_min', pr.first_tier2_min,
    'tier2_amount', pr.first_tier2_amount,
    'streak_days', pr.streak_days,
    'streak_min', pr.streak_min,
    'streak_amount', pr.streak_amount);
end $$;

-- ---------- [٥] تطبيق خصم أول طلب بعد إنشاء الطلب ----------
create or replace function order_apply_first_order(p_device text, p_order uuid, p_order_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare o orders; pr app_promo; d text := left(btrim(coalesce(p_device, '')), 80);
        base numeric(10,2); amt numeric(10,2); new_total numeric(10,2);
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

  /* الإجمالي قبل الخصومات = إجمالي الطلب + أي خصم أول طلب سابق (مفيش) */
  base := o.total + coalesce(o.discount_first, 0);
  amt := private._first_amount(base);
  if amt <= 0 then return json_build_object('ok', false, 'error', 'below-min', 'min_total', pr.first_min); end if;

  new_total := greatest(0, o.total - amt);
  insert into first_order_uses (device_id, order_id, amount) values (d, o.id, amt);
  update orders set total = new_total, discount_first = amt where id = o.id;

  return json_build_object('ok', true, 'amount', amt, 'total', new_total, 'cart_total', base);
exception when unique_violation then
  return json_build_object('ok', false, 'error', 'used');
end $$;

-- ---------- [٦] سلسلة ٧ أيام ----------
create or replace function order_streak_apply(p_device text, p_order uuid, p_order_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare o orders; pr app_promo; c app_customers; d text := left(btrim(coalesce(p_device, '')), 80);
        today date := private._coffee_day(); base numeric(10,2); ns int; amt numeric(10,2) := 0;
        new_total numeric(10,2);
begin
  if d = '' then return json_build_object('ok', false, 'error', 'device-required'); end if;

  select * into o from orders where id = p_order and code = btrim(coalesce(p_order_code, '')) for update;
  if not found then return json_build_object('ok', false, 'error', 'order-not-found'); end if;
  if o.status <> 'new' then return json_build_object('ok', false, 'error', 'order-locked'); end if;
  if o.created_at < now() - interval '2 hours' then return json_build_object('ok', false, 'error', 'order-old'); end if;

  select * into pr from app_promo where id = 1;
  select * into c from app_customers where device_id = d for update;
  if not found then return json_build_object('ok', false, 'error', 'no-customer'); end if;

  base := o.total + coalesce(o.discount_first, 0);
  if base < pr.streak_min then
    return json_build_object('ok', true, 'counted', false, 'reason', 'below-min',
                             'day', c.streak, 'days', pr.streak_days);
  end if;
  if c.last_streak_day is not distinct from today then
    return json_build_object('ok', true, 'counted', false, 'reason', 'today',
                             'day', c.streak, 'days', pr.streak_days);
  end if;

  if c.last_streak_day is not distinct from (today - 1) then ns := c.streak + 1; else ns := 1; end if;

  if ns >= pr.streak_days then
    amt := least(pr.streak_amount, o.total);
    new_total := greatest(0, o.total - amt);
    update orders set total = new_total where id = o.id;
    insert into streak_rewards (device_id, order_id, day, amount) values (d, o.id, today, amt);
    update app_customers
       set streak = 0, last_streak_day = today,
           streak_rewards = streak_rewards + 1, streak_sum = streak_sum + amt
     where id = c.id;
    /* اليوم السابع: خصم بدل ختمة القهوة */
    update coffee_cards set streak_skip_day = today where device_id = d;
    return json_build_object('ok', true, 'counted', true, 'reward', true, 'amount', amt,
                             'total', new_total, 'day', 0, 'days', pr.streak_days);
  end if;

  update app_customers set streak = ns, last_streak_day = today where id = c.id;
  return json_build_object('ok', true, 'counted', true, 'reward', false,
                           'day', ns, 'days', pr.streak_days);
exception when unique_violation then
  return json_build_object('ok', true, 'counted', false, 'reason', 'today');
end $$;

-- ---------- [٧] فتح العميل: بيرجّع السلسلة الحالية + إعدادات العروض ----------
create or replace function app_customer_open(p_device text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare d text := left(btrim(coalesce(p_device, '')), 80); c app_customers; pr app_promo;
        total int; eff int; today date := private._coffee_day();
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
      select * into c from app_customers where device_id = d;
      if not found then raise; end if;
    end;
    if c.serial = pr.gift_serial and c.gift_amount = 0 then
      update app_customers set gift_amount = pr.gift_amount where id = c.id returning * into c;
    end if;
  end if;

  /* فوّت يوم؟ السلسلة ترجع صفر */
  if c.streak > 0 and c.last_streak_day is not null and c.last_streak_day < (today - 1) then
    update app_customers set streak = 0 where id = c.id;
    c.streak := 0;
  end if;
  eff := case when c.last_streak_day is not null and c.last_streak_day >= (today - 1) then c.streak else 0 end;

  select count(*) into total from app_customers;
  return json_build_object('ok', true, 'no', c.serial, 'total', total,
                           'gift_amount', c.gift_amount, 'gift_claimed', c.gift_claimed,
                           'gift_serial', pr.gift_serial,
                           'first_active', pr.first_active,
                           'first_min', pr.first_min,
                           'tier1_amount', pr.first_tier1_amount,
                           'tier2_min', pr.first_tier2_min,
                           'tier2_amount', pr.first_tier2_amount,
                           'streak', eff, 'streak_days', pr.streak_days,
                           'streak_min', pr.streak_min, 'streak_amount', pr.streak_amount,
                           'streak_rewards', c.streak_rewards);
end $$;

-- ---------- [٨] المشرف: تقرير العملاء + السلسلة ----------
create or replace function supervisor_customers_get(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; pr app_promo; today date := private._coffee_day();
begin
  s := private._sess(p_token, 'supervisor');
  select * into pr from app_promo where id = 1;
  return json_build_object('ok', true,
    'total', (select count(*) from app_customers),
    'today', (select count(*) from app_customers
               where (created_at at time zone 'Africa/Cairo')::date = (now() at time zone 'Africa/Cairo')::date),
    'gift_serial', pr.gift_serial,
    'gift_amount', pr.gift_amount,
    'first_min', pr.first_min,
    'tier1_amount', pr.first_tier1_amount,
    'tier2_min', pr.first_tier2_min,
    'tier2_amount', pr.first_tier2_amount,
    'first_active', pr.first_active,
    'first_used', (select count(*) from first_order_uses),
    'first_sum', (select coalesce(sum(amount), 0) from first_order_uses),
    'in_streak', (select count(*) from app_customers
                   where streak > 0 and last_streak_day is not null and last_streak_day >= (today - 1)),
    'streak_days', pr.streak_days,
    'streak_amount', pr.streak_amount,
    'streak_rewards', (select count(*) from streak_rewards),
    'streak_sum', (select coalesce(sum(amount), 0) from streak_rewards),
    'discounts_total', (select coalesce(sum(amount), 0) from first_order_uses)
                     + (select coalesce(sum(amount), 0) from streak_rewards),
    'gift_pending', (select count(*) from app_customers where gift_amount > 0 and not gift_claimed),
    'gift_claimed', (select count(*) from app_customers where gift_amount > 0 and gift_claimed),
    'gifts', (select coalesce(json_agg(json_build_object(
                 'serial', serial, 'amount', gift_amount, 'claimed', gift_claimed,
                 'claimed_at', gift_claimed_at, 'claimed_by', gift_claimed_by,
                 'created_at', created_at) order by serial), '[]'::json)
              from app_customers where gift_amount > 0));
end $$;

-- ---------- [٩] الختم: ممنوع في يوم خصم السلسلة ----------
create or replace function supervisor_coffee_stamp(p_token text, p_code text, p_by text default '')
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; c coffee_cards; k text := private._coffee_key(p_code);
        today date := private._coffee_day(); ns int; kind text := 'stamp'; v_by text;
begin
  s := private._sess(p_token, 'supervisor');
  v_by := left(btrim(coalesce(p_by, '')), 40);
  if k = '' then return json_build_object('ok', false, 'error', 'empty'); end if;

  select * into c from coffee_cards where code = k for update;
  if not found then return json_build_object('ok', false, 'error', 'not-found'); end if;

  if c.streak_skip_day is not distinct from today then
    return json_build_object('ok', false, 'error', 'streak-day', 'code', c.code, 'stamps', c.stamps);
  end if;

  if c.last_stamp_day is not distinct from today then
    return json_build_object('ok', false, 'error', 'already-today',
                             'code', c.code, 'stamps', c.stamps, 'rewards', c.rewards,
                             'last_stamp_at', c.last_stamp_at);
  end if;

  if c.stamps >= 6 then ns := 0; kind := 'reward';
  else ns := c.stamps + 1; end if;

  update coffee_cards
     set stamps = ns,
         rewards = c.rewards + (case when kind = 'reward' then 1 else 0 end),
         last_stamp_at = now(),
         last_stamp_day = today,
         last_stamp_by = v_by,
         updated_at = now()
   where id = c.id;

  insert into coffee_stamps (card_id, code, stamps_after, kind, by_name)
  values (c.id, c.code, ns, kind, v_by);

  return json_build_object('ok', true, 'type', kind, 'code', c.code, 'stamps', ns,
                           'rewards', c.rewards + (case when kind = 'reward' then 1 else 0 end),
                           'last_stamp_at', now());
end $$;

-- ---------- [١٠] الصلاحيات ----------
revoke all on function private._first_amount(numeric) from public, anon, authenticated;
grant execute on function first_order_check(text, numeric)               to anon, authenticated;
grant execute on function order_apply_first_order(text, uuid, text)      to anon, authenticated;
grant execute on function order_streak_apply(text, uuid, text)           to anon, authenticated;
grant execute on function supervisor_customers_get(text)                 to anon, authenticated;
grant execute on function supervisor_coffee_stamp(text, text, text)      to anon, authenticated;
