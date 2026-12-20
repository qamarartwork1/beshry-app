-- =====================================================================
-- بشري ماركت — نافذة حملة العروض (٢١ ديسمبر ٢٠٢٦)
-- العروض (خصم أول طلب ٢٥/٧٥ + سلسلة ٧ أيام) بتشتغل جوه نافذة بس:
-- من ٢٨ ديسمبر ٢٠٢٦ لحد ٣ يناير ٢٠٢٧. بره النافذة مفيش خصم خالص،
-- ومفيش حاجة بتتفتح لوحدها بعد النهاية.
-- المشرف يقدر يمدّد أو يقفل بدري من غير نشر.
-- آمن للتشغيل المتكرر (idempotent).
-- =====================================================================

alter table app_promo add column if not exists campaign_start  date not null default '2026-12-28';
alter table app_promo add column if not exists campaign_end    date not null default '2027-01-03';
alter table app_promo add column if not exists campaign_active boolean not null default true;

/* هل الحملة شغالة النهاردة؟ (يوم القاهرة، شامل الطرفين) */
create or replace function private._promo_open()
returns boolean language plpgsql stable set search_path = public, extensions as $$
declare pr app_promo; today date := private._coffee_day();
begin
  select * into pr from app_promo where id = 1;
  return coalesce(pr.campaign_active, false)
     and pr.campaign_start is not null and pr.campaign_end is not null
     and today >= pr.campaign_start and today <= pr.campaign_end;
end $$;

create or replace function first_order_check(p_device text, p_total numeric default 0)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare d text := left(btrim(coalesce(p_device, '')), 80); pr app_promo; used boolean; amt numeric;
        open_now boolean := private._promo_open();
begin
  select * into pr from app_promo where id = 1;
  if d = '' then return json_build_object('ok', false, 'error', 'device-required'); end if;
  used := exists (select 1 from first_order_uses u where u.device_id = d);
  amt := private._first_amount(coalesce(p_total, 0));
  return json_build_object(
    'ok', true,
    'eligible', (pr.first_active and open_now and not used),
    'amount', case when pr.first_active and open_now and not used then amt else 0 end,
    'reason', case when not pr.first_active then 'off' when not open_now then 'closed'
                   when used then 'used' when amt = 0 then 'below-min' else '' end,
    'promo_open', open_now,
    'min_total', pr.first_min,
    'tier1_amount', pr.first_tier1_amount,
    'tier2_min', pr.first_tier2_min,
    'tier2_amount', pr.first_tier2_amount,
    'streak_days', pr.streak_days,
    'streak_min', pr.streak_min,
    'streak_amount', pr.streak_amount);
end $$;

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
  if not private._promo_open() then return json_build_object('ok', false, 'error', 'closed'); end if;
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
  if not private._promo_open() then
    return json_build_object('ok', true, 'counted', false, 'reason', 'closed', 'day', 0, 'days', pr.streak_days);
  end if;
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
                           'promo_open', private._promo_open(),
                           'campaign_start', pr.campaign_start,
                           'campaign_end', pr.campaign_end,
                           'campaign_active', pr.campaign_active,
                           'first_min', pr.first_min,
                           'tier1_amount', pr.first_tier1_amount,
                           'tier2_min', pr.first_tier2_min,
                           'tier2_amount', pr.first_tier2_amount,
                           'streak', eff, 'streak_days', pr.streak_days,
                           'streak_min', pr.streak_min, 'streak_amount', pr.streak_amount,
                           'streak_rewards', c.streak_rewards);
end $$;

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
    'promo_open', private._promo_open(),
    'campaign_start', pr.campaign_start,
    'campaign_end', pr.campaign_end,
    'campaign_active', pr.campaign_active,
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

-- ---------- المشرف: كارت حملة العروض ----------
create or replace function supervisor_campaign_get(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; pr app_promo; today date := private._coffee_day();
begin
  s := private._sess(p_token, 'supervisor');
  select * into pr from app_promo where id = 1;
  return json_build_object('ok', true,
    'start', pr.campaign_start, 'end', pr.campaign_end, 'active', pr.campaign_active,
    'open_now', private._promo_open(), 'today', today,
    'days_left', greatest(0, (pr.campaign_end - today)),
    'first_min', pr.first_min, 'tier1_amount', pr.first_tier1_amount,
    'tier2_min', pr.first_tier2_min, 'tier2_amount', pr.first_tier2_amount,
    'streak_days', pr.streak_days, 'streak_amount', pr.streak_amount, 'streak_min', pr.streak_min);
end $$;

create or replace function supervisor_campaign_set(p_token text, p jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; pr app_promo; v_start date; v_end date;
begin
  s := private._sess(p_token, 'supervisor');
  select * into pr from app_promo where id = 1;
  v_start := coalesce(nullif(btrim(coalesce(p->>'start', '')), '')::date, pr.campaign_start);
  v_end   := coalesce(nullif(btrim(coalesce(p->>'end', '')), '')::date, pr.campaign_end);
  if v_end < v_start then return json_build_object('ok', false, 'error', 'bad-range'); end if;
  if v_end - v_start > 120 then return json_build_object('ok', false, 'error', 'too-long'); end if;

  update app_promo
     set campaign_start = v_start,
         campaign_end = v_end,
         campaign_active = coalesce((p->>'active')::boolean, pr.campaign_active),
         updated_at = now()
   where id = 1;

  return supervisor_campaign_get(p_token);
end $$;

revoke all on function private._promo_open() from public, anon, authenticated;
grant execute on function supervisor_campaign_get(text)        to anon, authenticated;
grant execute on function supervisor_campaign_set(text, jsonb) to anon, authenticated;
