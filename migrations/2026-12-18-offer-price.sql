-- ============================================================
-- بشري ماركت — تحديث 2026-12-18
-- ينفّذ مرة واحدة في Supabase → SQL Editor.
-- آمن لو اتنفّذ أكتر من مرة (create or replace + if not exists).
--
-- (1) إصلاح غموض دوال القفل: النسخة القديمة بمَعامل واحد كانت بتخلي كل نداء غامض
--     → function private._throttle(unknown) is not unique
-- (2) safeupdate: delete from sessions بقت delete from sessions where true
--     (كانت بترجع 21000 DELETE requires a WHERE clause)
-- (3) عمود سعر العرض offer_price على products
-- (4) order_create بيسعّر بسعر العرض لو فعليًا أقل من السعر
-- (5) order_track بيرجّع اسم وتليفون الطيار
-- (6) supervisor_upsert_product بيحفظ/يمسح سعر العرض
-- ============================================================

-- (1)
drop function if exists private._throttle(text);
drop function if exists private._attempt(text, boolean);

-- (3)
alter table products add column if not exists offer_price numeric(10,2);
alter table products drop constraint if exists products_offer_price_check;
alter table products add constraint products_offer_price_check
  check (offer_price is null or offer_price >= 0);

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
      raise exception 'wrong-code' using errcode = '28000';
    end if;
  end if;

  prob := private._code_problem(p_new);
  if prob is not null then
    perform private._attempt('code-set', false, null);
    raise exception '%', prob using errcode = '22023';
  end if;

  update settings
     set supervisor_code = extensions.crypt(p_new, extensions.gen_salt('bf')),
         supervisor_recovery = extensions.crypt(upper(p_recovery), extensions.gen_salt('bf')),
         updated_at = now()
   where id = 1;

  perform private._attempt('code-set', true, null);
  delete from sessions where true;   -- safeupdate بيمنع DELETE من غير WHERE                       -- كل الجلسات القديمة بتبطل مع تغيير الكود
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
    raise exception 'wrong-recovery' using errcode = '28000';
  end if;
  prob := private._code_problem(p_new);
  if prob is not null then raise exception '%', prob using errcode = '22023'; end if;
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
    raise exception 'wrong-code' using errcode = '28000';
  end if;
  perform private._attempt('supervisor', true, null);
  return json_build_object('token', private._new_session('supervisor', null),
                           'name', st.supervisor_name, 'shop_name', st.shop_name);
end $$;

create or replace function supervisor_change_code(p_token text, p_new text, p_recovery_new text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions; prob text;
begin
  s := private._sess(p_token, 'supervisor');      -- الجلسة هي الإذن هنا
  perform private._throttle('code-set', null);
  prob := private._code_problem(p_new);
  if prob is not null then
    perform private._attempt('code-set', false, null);
    raise exception '%', prob using errcode = '22023';
  end if;
  update settings
     set supervisor_code = extensions.crypt(p_new, extensions.gen_salt('bf')),
         supervisor_recovery = extensions.crypt(upper(p_recovery_new), extensions.gen_salt('bf')),
         updated_at = now()
   where id = 1;
  perform private._attempt('code-set', true, null);
  delete from sessions where true;   -- safeupdate بيمنع DELETE من غير WHERE                   -- كل الجلسات القديمة بتبطل
  return json_build_object('ok', true);
end $$;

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

-- الصلاحيات (create or replace بيحافظ عليها، دي للتأكيد بس):
grant execute on function supervisor_set_code(text, text, text) to anon, authenticated;
grant execute on function supervisor_reset_by_recovery(text, text, text) to anon, authenticated;
grant execute on function supervisor_login(text) to anon, authenticated;
grant execute on function supervisor_change_code(text, text, text) to anon, authenticated;
grant execute on function order_create(jsonb, jsonb) to anon, authenticated;
grant execute on function order_track(text, text) to anon, authenticated;
grant execute on function supervisor_upsert_product(text, jsonb) to anon, authenticated;
