-- ============================================================
-- بشري ماركت — إزالة أي حاجة شكلها ديمو
-- ينفّذ مرة واحدة في Supabase → SQL Editor. آمن لو اتنفّذ أكتر من مرة.
--
-- 1) عرض «التوصيل مجاني لفترة محدودة» بيتقفل، والتاريخ بيتشال،
--    والافتراضي في الجدول بقى false (مفيش عرض من الأول).
--    مفيش أي رسوم توصيل في التطبيق: إجمالي الطلب = مجموع الأصناف بس.
-- 2) عمود slogan: الشعار تحت اسم المحل بقى من القاعدة ومتغيّر من اللوحة.
-- ============================================================

alter table settings add column if not exists slogan text not null default '';
alter table settings alter column free_delivery set default false;
alter table settings alter column free_delivery_note set default '';

update settings
   set free_delivery = false,
       free_delivery_until = null,
       free_delivery_note = '',
       slogan = 'كل اللي ناقصك، على بابك',
       updated_at = now()
 where id = 1;

create or replace function supervisor_state()
returns json language sql security definer set search_path = public, extensions as $$
  /* بيانات عامة للعميل بس: مفيش اسم ولا تليفون مشرف هنا.
     اسم المشرف بييجي من supervisor_login (بجلسة) مش من الدالة المفتوحة دي. */
  select json_build_object('has_code', supervisor_code is not null,
                           'shop_name', shop_name, 'shop_phone', shop_phone, 'shop_email', shop_email,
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
  delete from sessions where true;   -- safeupdate بيمنع DELETE من غير WHERE                       -- كل الجلسات القديمة بتبطل مع تغيير الكود
  return json_build_object('ok', true);
end $$;

create or replace function supervisor_save_settings(p_token text, p jsonb)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare s sessions;
begin
  s := private._sess(p_token, 'supervisor');
  update settings set
    shop_name = coalesce(p->>'shop_name', shop_name),
    shop_phone = coalesce(p->>'shop_phone', shop_phone),
    shop_email = coalesce(p->>'shop_email', shop_email),
    slogan = coalesce(p->>'slogan', slogan),
    supervisor_name = coalesce(p->>'supervisor_name', supervisor_name),
    supervisor_phone = coalesce(p->>'supervisor_phone', supervisor_phone),
    free_delivery = coalesce((p->>'free_delivery')::boolean, free_delivery),
    free_delivery_until = coalesce((p->>'free_delivery_until')::date, free_delivery_until),
    free_delivery_note = coalesce(p->>'free_delivery_note', free_delivery_note),
    updated_at = now()
  where id = 1;
  return json_build_object('ok', true);
end $$;

grant execute on function supervisor_state() to anon, authenticated;
grant execute on function supervisor_save_settings(text, jsonb) to anon, authenticated;
