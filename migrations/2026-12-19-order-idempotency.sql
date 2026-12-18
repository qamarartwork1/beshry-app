-- ============================================================
-- بشري ماركت — منع تكرار الطلب (idempotency)
-- نفّذه مرة واحدة في Supabase → SQL Editor. آمن لو اتنفّذ أكتر من مرة.
--
-- المشكلة: لو التطبيق بعت order_create والسيرفر استلمه وبعدها الرد ضاع
-- (مهلة أو الشبكة قطعت)، أي إعادة محاولة بتعمل طلب تاني لنفس العميل.
--
-- الحل:
--   1) عمود client_ref على orders + فهرس فريد عليه.
--   2) order_create بترجّع نفس الطلب لو نفس المرجع وصل تاني.
--   3) التطبيق بيولّد client_ref واحد لكل محاولة إرسال (db-v41.js).
--
-- مهم: جسم order_create هنا هو نسخة 2026-12-19-hardening.sql [٤] **بالحرف**،
-- واتضاف عليه سطور الـidempotency بس. مفيش أي حاجة من الهاردنينج اتشالت:
-- حصة الطلبات، فحص إن p_items مصفوفة، سقف ١٠٠ صنف، تنظيف الحقول،
-- سقف الكمية ٩٩٩، سقف الإجمالي ١٠٠٠٠٠، وأخطاء bad-qty.
-- ============================================================

alter table orders add column if not exists client_ref text;

create unique index if not exists orders_client_ref_uidx
  on orders (client_ref)
  where client_ref is not null;

create or replace function order_create(p_order jsonb, p_items jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare
  v_order uuid; v_code text; v_total numeric(10,2) := 0; v_line numeric(10,2);
  item jsonb; v_price numeric(10,2); v_offer numeric(10,2); v_pname text; v_punit text;
  v_pid uuid; v_ref text; v_qty numeric(10,3);
  v_name text; v_phone text; v_addr text; v_note text;
  tries int := 0;
  /* [idempotency] مرجع العميل + الطلب الموجود بنفس المرجع */
  v_client_ref text; v_exist_id uuid; v_exist_code text; v_exist_total numeric(10,2);
begin
  /* [idempotency] لو المرجع ده اتسجل قبل كده، نرجّع نفس الطلب بدل ما نعمل جديد.
     بيتنفّذ قبل حصة الطلبات عشان إعادة الإرسال م تستهلكش حصة العميل. */
  v_client_ref := left(nullif(btrim(coalesce(p_order->>'client_ref', '')), ''), 64);
  if v_client_ref is not null then
    select id, code, total into v_exist_id, v_exist_code, v_exist_total
      from orders where client_ref = v_client_ref;
    if v_exist_id is not null then
      return json_build_object('id', v_exist_id, 'code', v_exist_code,
                               'total', v_exist_total, 'duplicate', true);
    end if;
  end if;

  perform private._order_quota();

  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'empty-order' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) > 100 then
    raise exception 'too-many-items' using errcode = '22023';
  end if;

  /* تنظيف محارف التحكم وحدود الطول */
  v_name  := btrim(regexp_replace(regexp_replace(coalesce(p_order->>'customer_name', ''), '[<>]', '', 'g'), '[[:cntrl:]]', '', 'g'));
  v_phone := regexp_replace(coalesce(p_order->>'customer_phone', ''), '\D', '', 'g');
  v_addr  := btrim(regexp_replace(regexp_replace(coalesce(p_order->>'address', ''), '[<>]', '', 'g'), '[[:cntrl:]]', '', 'g'));
  v_note  := btrim(regexp_replace(regexp_replace(coalesce(p_order->>'note', ''), '[<>]', '', 'g'), '[[:cntrl:]]', '', 'g'));

  if length(v_name) < 2  or length(v_name) > 60  then raise exception 'bad-name'    using errcode = '22023'; end if;
  if length(v_phone) < 8 or length(v_phone) > 15 then raise exception 'bad-phone'   using errcode = '22023'; end if;
  if length(v_addr) < 5  or length(v_addr) > 300 then raise exception 'bad-address' using errcode = '22023'; end if;
  if length(v_note) > 300 then raise exception 'bad-note' using errcode = '22023'; end if;

  loop
    tries := tries + 1;
    v_code := 'B-' || lpad((floor(random() * 900000) + 100000)::int::text, 6, '0');
    exit when not exists (select 1 from orders where code = v_code);
    if tries > 20 then raise exception 'code-collision' using errcode = '23505'; end if;
  end loop;

  begin
    insert into orders (code, customer_name, customer_phone, address, note, total, delivery_free, client_ref)
    values (v_code, v_name, v_phone, v_addr, v_note, 0,
            coalesce((p_order->>'delivery_free')::boolean, true), v_client_ref)
    returning id into v_order;
  exception when unique_violation then
    /* [idempotency] اتنين نداءات بنفس المرجع في نفس اللحظة: نرجّع اللي كسب */
    select id, code, total into v_exist_id, v_exist_code, v_exist_total
      from orders where client_ref = v_client_ref;
    if v_exist_id is not null then
      return json_build_object('id', v_exist_id, 'code', v_exist_code,
                               'total', v_exist_total, 'duplicate', true);
    end if;
    raise;
  end;

  for item in select * from jsonb_array_elements(p_items) loop
    v_ref := nullif(btrim(item->>'product_id'), '');
    if v_ref is null or length(v_ref) > 64 then
      raise exception 'product-required' using errcode = '22023';
    end if;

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

    if v_offer is not null and v_offer > 0 and v_offer < v_price then v_price := v_offer; end if;

    begin
      v_qty := coalesce((item->>'qty')::numeric, 0);
    exception when others then
      raise exception 'bad-qty' using errcode = '22023';
    end;

    if v_qty <= 0 or v_qty > 999 then
      raise exception 'bad-qty' using errcode = '22023';
    end if;

    v_line := round(v_price * v_qty, 2);
    v_total := v_total + v_line;

    insert into order_items (order_id, product_id, name, price, qty, unit, line_total)
    values (v_order, v_pid, v_pname, v_price, v_qty, coalesce(v_punit, ''), v_line);
  end loop;

  if v_total > 100000 then
    raise exception 'total-too-big' using errcode = '22023';
  end if;

  update orders set total = v_total where id = v_order;
  return json_build_object('id', v_order, 'code', v_code, 'total', v_total);
end $$;

grant execute on function order_create(jsonb, jsonb) to anon, authenticated;
