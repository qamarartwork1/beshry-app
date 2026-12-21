-- =====================================================================
-- بشري ماركت — قاعدة السلسلة الجديدة (٢١ ديسمبر ٢٠٢٦)
-- اللي بدأ سلسلة جوه نافذة الحملة (٢٨ ديسمبر – ٣ يناير) يكمّل لحد اليوم
-- السابع حتى لو النافذة قفلت. يعني آخر بداية ٣ يناير بتخلص ٩ يناير.
-- بعد كده مفيش سلسلة جديدة تبدأ.
-- خصم أول طلب لسه بيتشرط إن الحملة مفتوحة (بداية جديدة بس).
-- آمن للتشغيل المتكرر.
-- =====================================================================

-- يوم بداية السلسلة الحالية — عشان نعرف هل بدأت جوه النافذة ولا لأ
alter table app_customers add column if not exists streak_start_day date;

create or replace function order_streak_apply(p_device text, p_order uuid, p_order_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare o orders; pr app_promo; c app_customers; d text := left(btrim(coalesce(p_device, '')), 80);
        today date := private._coffee_day(); base numeric(10,2); ns int; amt numeric(10,2) := 0;
        new_total numeric(10,2); v_open boolean; v_run boolean;
begin
  if d = '' then return json_build_object('ok', false, 'error', 'device-required'); end if;

  select * into o from orders where id = p_order and code = btrim(coalesce(p_order_code, '')) for update;
  if not found then return json_build_object('ok', false, 'error', 'order-not-found'); end if;
  if o.status <> 'new' then return json_build_object('ok', false, 'error', 'order-locked'); end if;
  if o.created_at < now() - interval '2 hours' then return json_build_object('ok', false, 'error', 'order-old'); end if;

  select * into pr from app_promo where id = 1;
  select * into c from app_customers where device_id = d for update;
  if not found then return json_build_object('ok', false, 'error', 'no-customer'); end if;

  /* النافذة مفتوحة = بداية جديدة مسموحة. النافذة قفلت = نكمّل بس لو السلسلة
     بدأت جوه النافذة وامبارح كان آخر يوم فيها. */
  v_open := private._promo_open();
  v_run  := c.streak > 0
            and c.streak_start_day is not null
            and c.streak_start_day between pr.campaign_start and pr.campaign_end
            and c.last_streak_day is not null
            and today = c.last_streak_day + 1;
  if not v_open and not v_run then
    return json_build_object('ok', true, 'counted', false, 'reason', 'closed',
                             'day', c.streak, 'days', pr.streak_days);
  end if;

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
       set streak = 0, last_streak_day = today, streak_start_day = null,
           streak_rewards = streak_rewards + 1, streak_sum = streak_sum + amt
     where id = c.id;
    /* اليوم السابع: خصم بدل ختمة القهوة */
    update coffee_cards set streak_skip_day = today where device_id = d;
    return json_build_object('ok', true, 'counted', true, 'reward', true, 'amount', amt,
                             'total', new_total, 'day', 0, 'days', pr.streak_days);
  end if;

  update app_customers
     set streak = ns, last_streak_day = today,
         streak_start_day = case when ns = 1 then today else coalesce(streak_start_day, today) end
   where id = c.id;
  return json_build_object('ok', true, 'counted', true, 'reward', false,
                           'day', ns, 'days', pr.streak_days);
exception when unique_violation then
  return json_build_object('ok', true, 'counted', false, 'reason', 'today');
end $$;

create or replace function app_customer_open(p_device text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare d text := left(btrim(coalesce(p_device, '')), 80); c app_customers; pr app_promo;
        total int; eff int; today date := private._coffee_day(); v_active boolean;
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
    update app_customers set streak = 0, streak_start_day = null where id = c.id;
    c.streak := 0;
  end if;
  eff := case when c.last_streak_day is not null and c.last_streak_day >= (today - 1) then c.streak else 0 end;

  /* السلسلة شغالة النهاردة؟ إما النافذة مفتوحة، أو سلسلة بدأت جوه النافذة ولسه ماشية */
  v_active := private._promo_open()
              or (eff > 0 and c.streak_start_day is not null
                  and c.streak_start_day between pr.campaign_start and pr.campaign_end
                  and c.last_streak_day is not null and c.last_streak_day >= (today - 1));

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
                           'streak_active', coalesce(v_active, false),
                           'streak_start_day', c.streak_start_day,
                           'streak_rewards', c.streak_rewards);
end $$;

grant execute on function app_customer_open(text) to anon, authenticated;
grant execute on function order_streak_apply(text, uuid, text) to anon, authenticated;
