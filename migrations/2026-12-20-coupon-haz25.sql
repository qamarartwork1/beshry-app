-- =====================================================================
-- بشري ماركت — كوبون «حظ٢٥» (2026-12-20)
-- إضافة فقط: جدولين + عمود خصم على الطلبات + ٤ دوال.
-- مفيش أي لمس لدالة إنشاء الطلب (order_create) ولا لحصة الطلبات.
-- الخصم بيتسجل على الطلب بعد إنشائه بدالة منفصلة.
-- آمن للتشغيل المتكرر (idempotent).
-- =====================================================================

-- ---------- [١] الجداول ----------
create table if not exists coupons (
  code       text primary key,                 -- مخزّن بصيغة منظّمة (حظ25)
  label      text not null default '',
  amount     numeric(10,2) not null default 25 check (amount > 0),
  active     boolean not null default false,
  from_hm    text not null default '20:00',    -- بداية ساعة العرض (توقيت القاهرة)
  to_hm      text not null default '21:00',
  updated_at timestamptz not null default now()
);
alter table coupons enable row level security;

create table if not exists coupon_uses (
  id        bigserial primary key,
  code      text not null references coupons(code) on delete cascade,
  device_id text not null default '',
  order_id  uuid not null references orders(id) on delete cascade,
  amount    numeric(10,2) not null,
  used_at   timestamptz not null default now()
);
create unique index if not exists coupon_uses_device_idx on coupon_uses (code, device_id);
create unique index if not exists coupon_uses_order_idx  on coupon_uses (order_id);
alter table coupon_uses enable row level security;

-- الخصم بيتسجل على الطلب نفسه عشان الكاشير والتقارير يشوفوه
alter table orders add column if not exists discount numeric(10,2) not null default 0;

insert into coupons (code, label, amount, active, from_hm, to_hm)
values ('حظ25', 'عرض ٦٠ دقيقة حظ', 25, false, '20:00', '21:00')
on conflict (code) do nothing;

-- ---------- [٢] مساعدات ----------
/* توحيد شكل الكود: أرقام عربية/فارسية → لاتينية، شيل المسافات، تطبيع الحروف */
create or replace function private._coupon_key(p text)
returns text language sql immutable as $$
  select lower(regexp_replace(
    translate(coalesce(p, ''),
      '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹أإآٱةى',
      '01234567890123456789ااااهي'),
    '\s+', '', 'g'))
$$;

/* الساعة الحالية بتوقيت القاهرة بصيغة HH24:MI */
create or replace function private._coupon_now()
returns text language sql stable as $$
  select to_char(now() at time zone 'Africa/Cairo', 'HH24:MI')
$$;

/* هل إحنا جوه ساعة العرض؟ (بتشتغل لو الساعة عدّت نص الليل) */
create or replace function private._coupon_in_window(p_from text, p_to text)
returns boolean language sql stable as $$
  select case
    when p_from = p_to then true
    when p_from < p_to then private._coupon_now() >= p_from and private._coupon_now() < p_to
    else private._coupon_now() >= p_from or private._coupon_now() < p_to
  end
$$;

/* ---------- [٣] العميل: يتحقق من الكوبون ---------- */
create or replace function coupon_check(p_code text, p_device text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare c coupons; k text := private._coupon_key(p_code); d text := left(btrim(coalesce(p_device, '')), 80);
begin
  if k = '' then return json_build_object('ok', false, 'error', 'empty'); end if;
  select * into c from coupons where code = k;
  if not found then return json_build_object('ok', false, 'error', 'not-found'); end if;
  if not c.active then
    return json_build_object('ok', false, 'error', 'off', 'amount', c.amount, 'from', c.from_hm, 'to', c.to_hm);
  end if;
  if not private._coupon_in_window(c.from_hm, c.to_hm) then
    return json_build_object('ok', false, 'error', 'closed', 'amount', c.amount, 'from', c.from_hm, 'to', c.to_hm);
  end if;
  if d <> '' and exists (select 1 from coupon_uses u where u.code = c.code and u.device_id = d) then
    return json_build_object('ok', false, 'error', 'used', 'amount', c.amount);
  end if;
  return json_build_object('ok', true, 'code', c.code, 'amount', c.amount, 'label', c.label,
                           'from', c.from_hm, 'to', c.to_hm);
end $$;

/* ---------- [٤] تطبيق الكوبون على طلب اتعمل ----------
   بعد order_create بس: بيتحقق من الطلب والكوبون، بيسجل الاستخدام،
   وبيقلّل إجمالي الطلب. مفيش أي تعديل على دالة إنشاء الطلب. */
create or replace function order_apply_coupon(p_code text, p_device text, p_order uuid, p_order_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare c coupons; o orders; k text := private._coupon_key(p_code);
        d text := left(btrim(coalesce(p_device, '')), 80); new_total numeric(10,2);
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

  new_total := greatest(0, o.total - c.amount);

  insert into coupon_uses (code, device_id, order_id, amount) values (c.code, d, o.id, c.amount);
  update orders set total = new_total, discount = c.amount where id = o.id;

  return json_build_object('ok', true, 'amount', c.amount, 'total', new_total);
exception when unique_violation then
  /* نفس الجهاز أو نفس الطلب استخدم الكوبون في نفس اللحظة */
  return json_build_object('ok', false, 'error', 'used');
end $$;

/* ---------- [٥] المشرف: يشغّل/يوقف ويحدد الساعة ---------- */
create or replace function supervisor_coupon_get(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; c coupons;
begin
  s := private._sess(p_token, 'supervisor');
  select * into c from coupons order by code limit 1;
  if not found then return json_build_object('ok', false, 'error', 'no-coupon'); end if;
  return json_build_object('ok', true, 'code', c.code, 'label', c.label, 'amount', c.amount,
                           'active', c.active, 'from', c.from_hm, 'to', c.to_hm,
                           'open_now', (c.active and private._coupon_in_window(c.from_hm, c.to_hm)),
                           'now', private._coupon_now(),
                           'used_total', (select count(*) from coupon_uses where code = c.code),
                           'used_sum', (select coalesce(sum(amount), 0) from coupon_uses where code = c.code),
                           'used_today', (select count(*) from coupon_uses
                                          where code = c.code
                                            and (used_at at time zone 'Africa/Cairo')::date = (now() at time zone 'Africa/Cairo')::date));
end $$;

create or replace function supervisor_coupon_set(p_token text, p jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; c coupons; v_from text; v_to text; v_amt numeric(10,2);
begin
  s := private._sess(p_token, 'supervisor');
  select * into c from coupons order by code limit 1;
  if not found then return json_build_object('ok', false, 'error', 'no-coupon'); end if;

  v_from := coalesce(nullif(btrim(p->>'from'), ''), c.from_hm);
  v_to   := coalesce(nullif(btrim(p->>'to'), ''), c.to_hm);
  if v_from !~ '^[0-2][0-9]:[0-5][0-9]$' or v_to !~ '^[0-2][0-9]:[0-5][0-9]$' then
    return json_build_object('ok', false, 'error', 'bad-time');
  end if;
  v_amt := coalesce(nullif(p->>'amount', '')::numeric, c.amount);
  if v_amt <= 0 or v_amt > 500 then return json_build_object('ok', false, 'error', 'bad-amount'); end if;

  update coupons
     set active = coalesce((p->>'active')::boolean, c.active),
         from_hm = v_from, to_hm = v_to, amount = v_amt, updated_at = now()
   where code = c.code;

  return supervisor_coupon_get(p_token);
end $$;

-- ---------- [٦] الصلاحيات ----------
revoke all on function private._coupon_key(text) from public, anon, authenticated;
revoke all on function private._coupon_now() from public, anon, authenticated;
revoke all on function private._coupon_in_window(text, text) from public, anon, authenticated;

grant execute on function coupon_check(text, text)                        to anon, authenticated;
grant execute on function order_apply_coupon(text, text, uuid, text)      to anon, authenticated;
grant execute on function supervisor_coupon_get(text)                     to anon, authenticated;
grant execute on function supervisor_coupon_set(text, jsonb)              to anon, authenticated;
