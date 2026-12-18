-- ============================================================
-- بشري ماركت — منع تكرار الطلب (idempotency)
-- نفّذه مرة واحدة في Supabase → SQL Editor. آمن لو اتنفّذ أكتر من مرة.
--
-- المشكلة اللي بيحلها:
--   لو التطبيق بعت order_create والسيرفر استلمه، وبعدها الرد ضاع (مهلة،
--   أو الشبكة قطعت في نص الرد)، أي إعادة محاولة بتعمل طلب تاني لنفس العميل.
--   النتيجة: طلبين، المحل بيتصل مرتين، والطيار ممكن يوصّل مرتين.
--
-- الحل:
--   1) عمود client_ref على orders + فهرس فريد عليه (بيسمح بـNULL متعدد).
--   2) order_create بتستقبل client_ref؛ لو اتبعتت قبل كده بترجّع نفس الطلب
--      بدل ما تعمل واحد جديد.
--   3) التطبيق بيولّد client_ref واحد لكل محاولة إرسال (في db.js).
--
-- ملاحظة: التطبيق بيبعت client_ref من غير ما ينفّذ الـmigration دي، لأن
-- الدالة القديمة بتتجاهل المفاتيح الزيادة في p_order. يعني مفيش كسر لو
-- الـmigration اتأخرت؛ بس الحماية نفسها مش بتشتغل غير بعد تنفيذها.
-- ============================================================

alter table orders add column if not exists client_ref text;

create unique index if not exists orders_client_ref_uidx
  on orders (client_ref)
  where client_ref is not null;

create or replace function order_create(p_order jsonb, p_items jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare
  v_order uuid; v_code text; v_total numeric(10,2) := 0; v_line numeric(10,2);
  item jsonb; v_price numeric(10,2); v_offer numeric(10,2); v_pname text; v_punit text; v_pid uuid; v_ref text; v_qty numeric(10,3);
  tries int := 0;
  v_client_ref text;
  v_exist_id uuid; v_exist_code text; v_exist_total numeric(10,2);
begin
  if p_items is null or jsonb_array_length(p_items) = 0 then
    raise exception 'empty-order' using errcode = '22023';
  end if;

  -- مرجع العميل: لو اتبعت، نشوف الطلب موجود ولا لأ
  v_client_ref := nullif(btrim(coalesce(p_order->>'client_ref', '')), '');
  if v_client_ref is not null then
    select id, code, total into v_exist_id, v_exist_code, v_exist_total
      from orders where client_ref = v_client_ref;
    if v_exist_id is not null then
      return json_build_object('id', v_exist_id, 'code', v_exist_code,
                               'total', v_exist_total, 'duplicate', true);
    end if;
  end if;

  loop
    tries := tries + 1;
    v_code := 'B-' || lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');
    exit when not exists (select 1 from orders where code = v_code);
    if tries > 20 then raise exception 'code-collision' using errcode = '23505'; end if;
  end loop;

  begin
    insert into orders (code, customer_name, customer_phone, address, note, total, delivery_free, client_ref)
    values (v_code,
            coalesce(p_order->>'customer_name',''),
            regexp_replace(coalesce(p_order->>'customer_phone',''), '\D', '', 'g'),
            coalesce(p_order->>'address',''),
            coalesce(p_order->>'note',''),
            0,
            coalesce((p_order->>'delivery_free')::boolean, true),
            v_client_ref)
    returning id into v_order;
  exception when unique_violation then
    -- اتنين نداءات وصلوا في نفس اللحظة بنفس المرجع: نرجّع اللي اتسجل الأول
    select id, code, total into v_exist_id, v_exist_code, v_exist_total
      from orders where client_ref = v_client_ref;
    if v_exist_id is not null then
      return json_build_object('id', v_exist_id, 'code', v_exist_code,
                               'total', v_exist_total, 'duplicate', true);
    end if;
    raise;
  end;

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

grant execute on function order_create(jsonb, jsonb) to anon, authenticated;
