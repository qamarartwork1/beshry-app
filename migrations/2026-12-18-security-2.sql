-- ============================================================
-- بشري ماركت — إصلاحات أمان وبيانات (18 ديسمبر، دفعة 2)
-- نفّذ الملف كله مرة واحدة في Supabase → SQL Editor. آمن للتكرار.
--
-- (1) مفتاح قفل المحاولات بقى ثابت: x-device-id من التطبيق، وإلا أول IP، وإلا unknown.
--     قبل كده المفتاح كان بيتغير مع كل نداء فالقفل ماكانش بيشتغل خالص.
-- (2) supervisor_products بترجّع offer_price.
-- (3) supervisor_me(p_token): اسم وتليفون وإيميل المشرف بجلسة.
-- (4) session_logout(p_token): الخروج بيمسح الجلسة من السيرفر.
-- (5) supervisor_state مبقتش ترجّع shop_email.
-- ============================================================

create or replace function private._src()
returns text language plpgsql stable as $$
declare h json;
begin
  begin
    h := coalesce(current_setting('request.headers', true), '{}')::json;
  exception when others then h := '{}'::json;
  end;
  /* مفتاح ثابت: معرّف الجهاز اللي التطبيق بيبعته، وإلا أول IP في x-forwarded-for، وإلا unknown.
     معرّف الجهاز الأول عشان لو أكتر من جهاز ورا نفس الشبكة ما يقفلوش على بعض. */
  return coalesce(
    nullif(btrim(coalesce(h->>'x-device-id','')), ''),
    nullif(btrim(split_part(split_part(coalesce(h->>'x-forwarded-for',''), ',', 1), ':', 1)), ''),
    'unknown');
end $$;

create or replace function supervisor_state()
returns json language sql security definer set search_path = public, extensions as $$
  /* بيانات عامة للعميل بس: مفيش اسم ولا تليفون مشرف هنا.
     اسم المشرف بييجي من supervisor_login (بجلسة) مش من الدالة المفتوحة دي. */
  select json_build_object('has_code', supervisor_code is not null,
                           'shop_name', shop_name, 'shop_phone', shop_phone,
                           'slogan', slogan,
                           'free_delivery', free_delivery,
                           'free_delivery_until', free_delivery_until,
                           'free_delivery_note', free_delivery_note)
  from settings where id = 1;
$$;

-- أول مرة: مفيش كود. بعد كده لازم الكود القديم (لو موجود).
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
  delete from sessions where true;   -- safeupdate بيمنع DELETE من غير WHERE — وكل الجلسات القديمة بتبطل مع تغيير الكود
  return json_build_object('ok', true);
end $$;

create or replace function supervisor_products(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  return coalesce((
    select json_agg(json_build_object(
      'id', id, 'name', name, 'price', price, 'offer_price', offer_price, 'unit', unit, 'cat', cat,
      'sub', sub, 'sort', sort, 'active', active, 'img', img) order by sort)
    from products
  ), '[]'::json);
end $$;

create or replace function supervisor_me(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  return (select json_build_object('name', supervisor_name, 'phone', supervisor_phone, 'email', shop_email)
          from settings where id = 1);
end $$;

create or replace function session_logout(p_token text)
returns json language plpgsql security definer set search_path = public, extensions as $$
begin
  if p_token is not null and length(p_token) > 0 then
    delete from sessions where token_hash = encode(extensions.digest(p_token,'sha256'),'hex');
  end if;
  return json_build_object('ok', true);
end $$;

grant execute on function supervisor_state() to anon, authenticated;
grant execute on function supervisor_products(text) to anon, authenticated;
grant execute on function supervisor_me(text) to anon, authenticated;
grant execute on function session_logout(text) to anon, authenticated;
