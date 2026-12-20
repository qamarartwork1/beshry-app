-- =====================================================================
-- بشري ماركت — كرت القهوة بكود شخصي (2026-12-20)
-- إضافة فقط: جدولين + الدوال اللي بتشتغل عليهم.
-- مفيش أي لمس لجداول الطلبات أو الأصناف أو الطيارين أو الإعدادات.
-- آمن للتشغيل المتكرر (idempotent).
--
-- الفكرة: العميل ملوش حساب. الكارت مربوط بمعرّف الجهاز اللي التطبيق
-- بيبعته في الهيدر (x-device-id)، والكود الشخصي هو اللي الكاشير بيدخّله.
-- كل كتابة من المشرف بتمر بجلسة مشرف (private._sess).
-- =====================================================================

-- ---------- [١] الجداول ----------
create table if not exists coffee_cards (
  id             uuid primary key default extensions.gen_random_uuid(),
  code           text not null unique,              -- الكود الشخصي اللي بيقوله للكاشير
  device_id      text not null default '',          -- الجهاز اللي الكارت مربوط بيه
  stamps         int  not null default 1,           -- الختمة الأولى هدية وقت أول فتح
  rewards        int  not null default 0,           -- عدد القهاوي الهدية اللي اتاخدت
  last_stamp_at  timestamptz,
  last_stamp_day date,                              -- ختمة واحدة في اليوم لكل كارت
  last_stamp_by  text not null default '',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
-- جهاز واحد = كارت واحد. الفهرس جزئي عشان الكروت المنقولة (device_id = '') تبقى مسموحة.
create unique index if not exists coffee_cards_device_idx on coffee_cards (device_id) where device_id <> '';
alter table coffee_cards enable row level security;

create table if not exists coffee_stamps (
  id           bigserial primary key,
  card_id      uuid not null references coffee_cards(id) on delete cascade,
  code         text not null,
  stamps_after int  not null,
  kind         text not null default 'stamp',       -- gift | stamp | reward
  by_name      text not null default '',
  at           timestamptz not null default now()
);
create index if not exists coffee_stamps_card_idx on coffee_stamps (card_id, at desc);
alter table coffee_stamps enable row level security;

-- ---------- [٢] مساعدات ----------
/* كود شخصي 5 أرقام، مش متسلسل ومش مكرر */
create or replace function private._coffee_code()
returns text language plpgsql security definer set search_path = public, extensions as $$
declare c text; i int;
begin
  for i in 1..80 loop
    c := (10000 + floor(random() * 90000))::int::text;
    if not exists (select 1 from coffee_cards where code = c) then return c; end if;
  end loop;
  raise exception 'coffee-code-collision' using errcode = '23505';
end $$;

/* يوم الختمة بتوقيت القاهرة — عشان «ختمة واحدة في اليوم» تتحسب باليوم المحلي */
create or replace function private._coffee_day()
returns date language sql stable as $$
  select (now() at time zone 'Africa/Cairo')::date
$$;

/* تنظيف الكود من أي حاجة مش رقم (التطبيق بيبعت أرقام لاتينية، وده احتياط) */
create or replace function private._coffee_key(p_code text)
returns text language sql immutable as $$
  select regexp_replace(coalesce(p_code, ''), '[^0-9]', '', 'g')
$$;

-- ---------- [٣] العميل: يفتح كارت / يشوف حالته / ينقل كارت ----------
create or replace function coffee_open(p_device text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare d text := btrim(coalesce(p_device, '')); c coffee_cards;
begin
  if d = '' then raise exception 'device-required' using errcode = '22023'; end if;
  d := left(d, 80);

  select * into c from coffee_cards where device_id = d;
  if found then
    return json_build_object('ok', true, 'code', c.code, 'stamps', c.stamps, 'rewards', c.rewards,
                             'last_stamp_at', c.last_stamp_at, 'created_at', c.created_at);
  end if;

  begin
    insert into coffee_cards (code, device_id, stamps)
    values (private._coffee_code(), d, 1)
    returning * into c;
    insert into coffee_stamps (card_id, code, stamps_after, kind, by_name)
    values (c.id, c.code, 1, 'gift', 'هدية أول فتح');
  exception when unique_violation then
    /* جهازين فتحوا في نفس اللحظة: اللي اتسجل الأول هو الصح */
    select * into c from coffee_cards where device_id = d;
    if not found then raise; end if;
  end;

  return json_build_object('ok', true, 'code', c.code, 'stamps', c.stamps, 'rewards', c.rewards,
                           'last_stamp_at', c.last_stamp_at, 'created_at', c.created_at);
end $$;

create or replace function coffee_status(p_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare c coffee_cards; k text := private._coffee_key(p_code);
begin
  if k = '' then return json_build_object('ok', false, 'error', 'empty'); end if;
  select * into c from coffee_cards where code = k;
  if not found then return json_build_object('ok', false, 'error', 'not-found'); end if;
  return json_build_object('ok', true, 'code', c.code, 'stamps', c.stamps, 'rewards', c.rewards,
                           'last_stamp_at', c.last_stamp_at, 'created_at', c.created_at);
end $$;

/* نقل الكارت لجهاز جديد بكوده (العميل اللي غيّر موبايل أو مسح بيانات المتصفح) */
create or replace function coffee_attach(p_device text, p_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare d text := btrim(coalesce(p_device, '')); k text := private._coffee_key(p_code);
        c coffee_cards; other coffee_cards;
begin
  if d = '' then raise exception 'device-required' using errcode = '22023'; end if;
  d := left(d, 80);
  if k = '' then return json_build_object('ok', false, 'error', 'empty'); end if;

  select * into c from coffee_cards where code = k;
  if not found then return json_build_object('ok', false, 'error', 'not-found'); end if;

  if c.device_id = d then
    return json_build_object('ok', true, 'code', c.code, 'stamps', c.stamps, 'rewards', c.rewards,
                             'last_stamp_at', c.last_stamp_at, 'created_at', c.created_at);
  end if;

  select * into other from coffee_cards where device_id = d and id <> c.id;
  if found then
    /* كارت تاني على الجهاز ده: بنمسحه بس لو لسه ختمة الهدية بس ومفيش هدايا اتاخدت */
    if other.stamps > 1 or other.rewards > 0 then
      return json_build_object('ok', false, 'error', 'device-busy');
    end if;
    delete from coffee_stamps where card_id = other.id;
    delete from coffee_cards where id = other.id;
  end if;

  update coffee_cards set device_id = d, updated_at = now() where id = c.id;
  return json_build_object('ok', true, 'code', c.code, 'stamps', c.stamps, 'rewards', c.rewards,
                           'last_stamp_at', c.last_stamp_at, 'created_at', c.created_at);
end $$;

-- ---------- [٤] المشرف: يعرض الكارت ويختم ----------
create or replace function supervisor_coffee_lookup(p_token text, p_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; c coffee_cards; k text := private._coffee_key(p_code);
begin
  s := private._sess(p_token, 'supervisor');
  if k = '' then return json_build_object('ok', false, 'error', 'empty'); end if;
  select * into c from coffee_cards where code = k;
  if not found then return json_build_object('ok', false, 'error', 'not-found'); end if;
  return json_build_object('ok', true, 'code', c.code, 'stamps', c.stamps, 'rewards', c.rewards,
                           'last_stamp_at', c.last_stamp_at, 'created_at', c.created_at,
                           'stamped_today', (c.last_stamp_day is not distinct from private._coffee_day()));
end $$;

create or replace function supervisor_coffee_stamp(p_token text, p_code text, p_by text default '')
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; c coffee_cards; k text := private._coffee_key(p_code);
        today date := private._coffee_day(); ns int; kind text := 'stamp'; v_by text;
begin
  s := private._sess(p_token, 'supervisor');
  v_by := left(btrim(coalesce(p_by, '')), 40);
  if k = '' then return json_build_object('ok', false, 'error', 'empty'); end if;

  /* قفل الصف: محاولتين في نفس اللحظة على نفس الكود مايختموش مرتين */
  select * into c from coffee_cards where code = k for update;
  if not found then return json_build_object('ok', false, 'error', 'not-found'); end if;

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

-- ---------- [٥] الصلاحيات ----------
revoke all on function private._coffee_code() from public, anon, authenticated;
revoke all on function private._coffee_day()  from public, anon, authenticated;
revoke all on function private._coffee_key(text) from public, anon, authenticated;

grant execute on function coffee_open(text)                       to anon, authenticated;
grant execute on function coffee_status(text)                     to anon, authenticated;
grant execute on function coffee_attach(text, text)               to anon, authenticated;
grant execute on function supervisor_coffee_lookup(text, text)    to anon, authenticated;
grant execute on function supervisor_coffee_stamp(text, text, text) to anon, authenticated;
