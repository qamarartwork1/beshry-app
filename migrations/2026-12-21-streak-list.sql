-- =====================================================================
-- بشري ماركت — قائمة السلسلة في تقرير المشرف (٢١ ديسمبر ٢٠٢٦)
-- إضافة حقل streak_list لدالة تقرير العملاء. آمن للتشغيل المتكرر.
-- =====================================================================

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
    'streak_list', (select coalesce(json_agg(json_build_object(
                       'serial', serial, 'streak', case when last_streak_day is not null and last_streak_day >= (today - 1) then streak else 0 end,
                       'last_day', last_streak_day, 'rewards', streak_rewards, 'sum', streak_sum) order by serial), '[]'::json)
                     from app_customers where streak > 0 or streak_rewards > 0),
    'gift_pending', (select count(*) from app_customers where gift_amount > 0 and not gift_claimed),
    'gift_claimed', (select count(*) from app_customers where gift_amount > 0 and gift_claimed),
    'gifts', (select coalesce(json_agg(json_build_object(
                 'serial', serial, 'amount', gift_amount, 'claimed', gift_claimed,
                 'claimed_at', gift_claimed_at, 'claimed_by', gift_claimed_by,
                 'created_at', created_at) order by serial), '[]'::json)
              from app_customers where gift_amount > 0));
end $$;
