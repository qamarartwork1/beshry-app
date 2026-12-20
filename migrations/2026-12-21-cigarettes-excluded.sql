-- =====================================================================
-- بشري ماركت — السجاير مستثناة من كل الخصومات (٢١ ديسمبر ٢٠٢٦)
-- السجاير ما بتحسبش في الـ٢٠٠/٥٠٠ (استحقاق خصم أول طلب والسلسلة)،
-- وما بياخدش عليها خصم أول طلب ولا سلسلة ولا كوبون.
-- الفلترة على قسم الصنف (products.cat) — قسم «سجاير».
-- آمن للتشغيل المتكرر.
-- =====================================================================

/* هل القسم بتاع سجاير؟ (بيغطي سجاير/سجائر/cigarettes) */
create or replace function private._is_cig(p_cat text)
returns boolean language sql immutable as $$
  select coalesce(p_cat, '') ~* '(سجا|سجائر|cig|tobacco)'
$$;

/* إجمالي الطلب من غير السجاير */
create or replace function private._non_cig_total(p_order uuid)
returns numeric language sql stable security definer set search_path = public, extensions as $$
  select coalesce(sum(oi.line_total), 0)
  from order_items oi
  left join products p on p.id = oi.product_id
  where oi.order_id = p_order
    and not private._is_cig(coalesce(p.cat, ''))
$$;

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

  /* الأساس = إجمالي الطلب من غير السجاير (السجاير مستثناة من الخصم ومن الحساب) */
  base := private._non_cig_total(o.id);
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
  select * into c from app_customers where device_id = d for update;
  if not found then return json_build_object('ok', false, 'error', 'no-customer'); end if;

  base := private._non_cig_total(o.id);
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

/* الكوبون كمان ما بيتطبقش على السجاير: الخصم محدود بقيمة الجزء غير السجائر */
create or replace function order_apply_coupon(p_code text, p_device text, p_order uuid, p_order_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare c coupons; o orders; k text := private._coupon_key(p_code);
        d text := left(btrim(coalesce(p_device, '')), 80); new_total numeric(10,2);
        base numeric(10,2); amt numeric(10,2);
begin
  if k = '' then return json_build_object('ok', false, 'error', 'empty'); end if;

  select * into o from orders where id = p_order and code = btrim(coalesce(p_order_code, '')) for update;
  if not found then return json_build_object('ok', false, 'error', 'order-not-found'); end if;
  if o.status <> 'new' then return json_build_object('ok', false, 'error', 'order-locked'); end if;
  if o.created_at < now() - interval '2 hours' then return json_build_object('ok', false, 'error', 'order-old'); end if;

  select * into c from coupons where code = k;
  if not found then return json_build_object('ok', false, 'error', 'not-found'); end if;
  if not c.active then return json_build_object('ok', false, 'error', 'off'); end if;
  if not private._coupon_in_window(c.from_hm, c.to_hm) then return json_build_object('ok', false, 'error', 'closed'); end if;
  if d <> '' and exists (select 1 from coupon_uses u where u.code = c.code and u.device_id = d) then
    return json_build_object('ok', false, 'error', 'used');
  end if;

  base := private._non_cig_total(o.id);
  if base <= 0 then return json_build_object('ok', false, 'error', 'no-eligible'); end if;

  amt := least(c.amount, base, o.total);
  new_total := greatest(0, o.total - amt);

  insert into coupon_uses (code, device_id, order_id, amount) values (c.code, d, o.id, amt);
  update orders set total = new_total, discount = amt where id = o.id;

  return json_build_object('ok', true, 'amount', amt, 'total', new_total);
exception when unique_violation then
  return json_build_object('ok', false, 'error', 'used');
end $$;

revoke all on function private._is_cig(text) from public, anon, authenticated;
revoke all on function private._non_cig_total(uuid) from public, anon, authenticated;
grant execute on function order_apply_first_order(text, uuid, text) to anon, authenticated;
grant execute on function order_streak_apply(text, uuid, text)     to anon, authenticated;
grant execute on function order_apply_coupon(text, text, uuid, text) to anon, authenticated;
